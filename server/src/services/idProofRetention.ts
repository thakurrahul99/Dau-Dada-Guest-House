import { Enquiry } from '../models/Enquiry.js';
import { PrivateIdProof } from '../models/PrivateIdProof.js';
import { IdAccessLog } from '../models/IdAccessLog.js';
import { deletePrivateIdProofAsset } from '../config/cloudinary.js';

const CLEANUP_BATCH_SIZE = 100;

export async function cleanupExpiredIdProofs(now = new Date()): Promise<number> {
  // 1. Mark expired active upload links as Expired
  await Enquiry.updateMany(
    {
      idUploadStatus: { $in: ['Link created', 'Re-upload requested'] },
      idUploadTokenExpiresAt: { $ne: null, $lte: now },
    },
    { $set: { idUploadStatus: 'Expired' } }
  );

  // 2. Remove expired private ID proof assets & DB records
  const expiredProofs = await PrivateIdProof.find({ expiresAt: { $lte: now } })
    .select('+storageKey +storage')
    .sort({ expiresAt: 1 })
    .limit(CLEANUP_BATCH_SIZE);

  let deletedCount = 0;
  const affectedEnquiries = new Set<string>();

  for (const proof of expiredProofs) {
    try {
      await deletePrivateIdProofAsset(proof.storage, proof.storageKey);
      const deleted = await PrivateIdProof.findOneAndDelete({
        _id: proof._id,
        expiresAt: { $lte: now },
      });
      if (!deleted) continue;

      if (proof.enquiryId) {
        const enquiryIdStr = String(proof.enquiryId);
        affectedEnquiries.add(enquiryIdStr);
        await Enquiry.updateOne(
          { _id: proof.enquiryId, idProofCount: { $gt: 0 } },
          { $inc: { idProofCount: -1 } }
        );
      }
      deletedCount += 1;
    } catch (error) {
      console.error(`[privacy] Failed to delete expired ID proof ${String(proof._id)}:`, error);
    }
  }

  for (const enquiryId of affectedEnquiries) {
    const remaining = await PrivateIdProof.countDocuments({ enquiryId });
    if (remaining === 0) {
      await Enquiry.updateOne(
        { _id: enquiryId },
        { $set: { idProofCount: 0, idProofDeletedAt: now } }
      );
    }
    await IdAccessLog.create({
      enquiryId,
      proofId: null,
      adminId: null,
      adminEmail: 'system-retention',
      action: 'auto_delete',
    });
  }

  return deletedCount;
}

export function startIdProofRetentionWorker(): NodeJS.Timeout {
  const runCleanup = () => {
    void cleanupExpiredIdProofs().catch((error) => {
      console.error('[privacy] ID proof retention cleanup failed:', error);
    });
  };

  runCleanup();
  const timer = setInterval(runCleanup, 15 * 60 * 1000);
  timer.unref();
  return timer;
}
