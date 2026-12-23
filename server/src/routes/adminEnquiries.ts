import { Router, type Request, type Response, type NextFunction } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { requireRole, type AuthenticatedRequest } from '../middleware/auth.js';
import {
  fetchPrivateIdProofBuffer,
  isPrivateIdStorageAvailable,
} from '../config/cloudinary.js';
import { Enquiry } from '../models/Enquiry.js';
import { PrivateIdProof } from '../models/PrivateIdProof.js';
import { IdAccessLog } from '../models/IdAccessLog.js';
import {
  buildGuestIdWhatsAppUrl,
  buildIdUploadUrl,
  deleteEnquiryIdProofs,
  generateIdUploadToken,
} from '../services/idUploadTokens.js';

const router = Router();

router.param('id', (req: Request, res: Response, next: NextFunction) => {
  if (req.params.id && !mongoose.isValidObjectId(req.params.id)) {
    res.status(400).json({ error: 'Invalid resource ID.' });
    return;
  }
  next();
});

router.get('/', async (req, res) => {
  const { status, search, sort = 'newest', roomType } = req.query;

  const filter: Record<string, unknown> = {};
  if (typeof status === 'string' && status && status !== 'All') {
    filter.status = status;
  }
  if (typeof roomType === 'string' && (roomType === 'ac' || roomType === 'non-ac')) {
    filter.roomType = roomType;
  }
  if (typeof search === 'string' && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ fullName: regex }, { mobile: regex }, { specialRequests: regex }];
  }

  const sortOrder: Record<string, 1 | -1> =
    sort === 'oldest'
      ? { createdAt: 1 }
      : sort === 'checkin'
      ? { checkIn: 1 }
      : { createdAt: -1 };

  const now = new Date();
  const rawEnquiries = await Enquiry.find(filter).sort(sortOrder).limit(200).lean();
  const enquiries = rawEnquiries.map((e) => {
    const isLinkExpired =
      (e.idUploadStatus === 'Link created' || e.idUploadStatus === 'Re-upload requested') &&
      Boolean(e.idUploadTokenExpiresAt && new Date(e.idUploadTokenExpiresAt) <= now);
    return {
      ...e,
      idUploadStatus: isLinkExpired ? 'Expired' : e.idUploadStatus,
    };
  });
  res.json({ enquiries, privateStorageAvailable: isPrivateIdStorageAvailable() });
});

router.get(
  '/:id/id-proofs',
  requireRole('owner'),
  async (req: AuthenticatedRequest, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    const enquiryExists = await Enquiry.exists({ _id: req.params.id });
    if (!enquiryExists) {
      res.status(404).json({ error: 'Enquiry not found.' });
      return;
    }

    const proofs = await PrivateIdProof.find({
      enquiryId: req.params.id,
      expiresAt: { $gt: new Date() },
    })
      .sort({ guestNumber: 1, side: 1 })
      .select('guestNumber guestName idType side expiresAt')
      .lean();

    if (proofs.length > 0 && req.admin) {
      await IdAccessLog.create({
        enquiryId: String(req.params.id),
        proofId: null,
        adminId: req.admin.userId,
        adminEmail: req.admin.email,
        action: 'view_list',
      });
    }

    const auditLogs = await IdAccessLog.find({ enquiryId: req.params.id })
      .sort({ createdAt: -1 })
      .limit(25)
      .select('adminEmail action proofId createdAt')
      .lean();

    res.json({
      proofs: proofs.map((proof) => ({
        proofId: String(proof._id),
        guestNumber: proof.guestNumber,
        guestName: proof.guestName || '',
        idType: proof.idType,
        side: proof.side || 'front',
        expiresAt: proof.expiresAt,
      })),
      auditLogs,
    });
  }
);

router.get(
  '/:id/id-proofs/:proofId',
  requireRole('owner'),
  async (req: AuthenticatedRequest, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    if (!mongoose.isValidObjectId(req.params.proofId)) {
      res.status(400).json({ error: 'Invalid identity document ID.' });
      return;
    }

    const proof = await PrivateIdProof.findOne({
      _id: req.params.proofId,
      enquiryId: req.params.id,
      expiresAt: { $gt: new Date() },
    }).select('+storageKey +storage +format +mimeType');
    if (!proof) {
      res.status(404).json({ error: 'Identity document not found or expired.' });
      return;
    }

    let image: Buffer;
    try {
      image = await fetchPrivateIdProofBuffer(proof.storage, proof.storageKey, proof.format);
    } catch (error) {
      if (error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT') {
        res.status(404).json({ error: 'Identity document is no longer available.' });
        return;
      }
      throw error;
    }

    if (req.admin) {
      await IdAccessLog.create({
        enquiryId: String(req.params.id),
        proofId: proof._id,
        adminId: req.admin.userId,
        adminEmail: req.admin.email,
        action: 'view_file',
      });
    }

    res.setHeader(
      'Content-Disposition',
      `inline; filename="guest-${proof.guestNumber}-${proof.side || 'front'}.${proof.format}"`
    );
    res.type(proof.mimeType).send(image);
  }
);

router.post(
  '/:id/id-link',
  requireRole('owner'),
  async (req: AuthenticatedRequest, res) => {
    const modeParsed = z
      .object({ mode: z.enum(['new', 'reupload']).optional().default('new') })
      .safeParse(req.body || {});
    const mode = modeParsed.success ? modeParsed.data.mode : 'new';

    const existing = await Enquiry.findById(req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'Enquiry not found.' });
      return;
    }
    if (existing.status !== 'Confirmed') {
      res.status(400).json({ error: 'Confirm the booking before generating an ID upload link.' });
      return;
    }
    if (!isPrivateIdStorageAvailable()) {
      res.status(503).json({
        error:
          'Private ID document storage (Cloudinary) is not configured for production. Configure CLOUDINARY_* variables first.',
      });
      return;
    }

    const { rawToken, tokenHash, expiresAt } = generateIdUploadToken();
    const nextIdStatus = mode === 'reupload' ? 'Re-upload requested' : 'Link created';

    const updated = await Enquiry.findByIdAndUpdate(
      existing._id,
      {
        $set: {
          idUploadStatus: nextIdStatus,
          idUploadTokenHash: tokenHash,
          idUploadTokenExpiresAt: expiresAt,
          idUploadTokenRevokedAt: null,
        },
      },
      { returnDocument: 'after' }
    );

    if (mode === 'reupload' && req.admin) {
      await IdAccessLog.create({
        enquiryId: existing._id,
        proofId: null,
        adminId: req.admin.userId,
        adminEmail: req.admin.email,
        action: 'request_reupload',
      });
    }

    const idUploadLink = buildIdUploadUrl(rawToken);
    const { whatsappMessage, whatsappUrl } = buildGuestIdWhatsAppUrl({
      mobile: existing.mobile,
      guestName: existing.fullName,
      language: existing.language,
      uploadUrl: idUploadLink,
    });

    res.setHeader('Cache-Control', 'private, no-store');
    res.json({
      enquiry: updated,
      idUploadLink,
      whatsappIdUrl: whatsappUrl,
      whatsappIdMessage: whatsappMessage,
      expiresAt,
    });
  }
);

router.patch(
  '/:id/id-status',
  requireRole('owner'),
  async (req: AuthenticatedRequest, res) => {
    const parsed = z.object({ idUploadStatus: z.literal('Verified') }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid ID status update.' });
      return;
    }

    const enquiry = await Enquiry.findById(req.params.id);
    if (!enquiry) {
      res.status(404).json({ error: 'Enquiry not found.' });
      return;
    }
    if (enquiry.idUploadStatus !== 'Submitted') {
      res.status(400).json({ error: 'Only submitted IDs can be marked as Verified.' });
      return;
    }

    enquiry.idUploadStatus = 'Verified';
    await enquiry.save();

    if (req.admin) {
      await IdAccessLog.create({
        enquiryId: enquiry._id,
        proofId: null,
        adminId: req.admin.userId,
        adminEmail: req.admin.email,
        action: 'verify',
      });
    }

    res.json({ enquiry });
  }
);

router.delete(
  '/:id/id-proofs',
  requireRole('owner'),
  async (req: AuthenticatedRequest, res) => {
    const enquiry = await Enquiry.findById(req.params.id);
    if (!enquiry) {
      res.status(404).json({ error: 'Enquiry not found.' });
      return;
    }

    const deletedCount = await deleteEnquiryIdProofs({
      enquiryId: enquiry._id as mongoose.Types.ObjectId,
      action: 'delete',
      adminId: req.admin?.userId ?? null,
      adminEmail: req.admin?.email || 'owner',
    });

    const refreshed = await Enquiry.findById(enquiry._id).lean();
    res.json({ ok: true, deletedCount, enquiry: refreshed });
  }
);

const enquiryUpdateSchema = z.object({
  status: z.enum(['New', 'Contacted', 'Confirmed', 'Cancelled', 'Completed']).optional(),
  ownerNotes: z.string().trim().max(500).optional(),
});

router.patch('/:id', async (req: AuthenticatedRequest, res) => {
  const parsed = enquiryUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid enquiry update payload.' });
    return;
  }

  const existing = await Enquiry.findById(req.params.id);
  if (!existing) {
    res.status(404).json({ error: 'Enquiry not found.' });
    return;
  }

  const updates: Record<string, unknown> = {};
  if (parsed.data.ownerNotes !== undefined) {
    updates.ownerNotes = parsed.data.ownerNotes;
  }
  if (parsed.data.status !== undefined) {
    updates.status = parsed.data.status;
  }

  let idUploadLink: string | undefined;
  let whatsappIdUrl: string | undefined;
  let whatsappIdMessage: string | undefined;
  let privateStorageDisabled = false;
  let privateStorageMessage: string | undefined;

  if (parsed.data.status === 'Confirmed') {
    const shouldGenerateInitialLink =
      existing.status !== 'Confirmed' && existing.idUploadStatus === 'Not sent';
    if (shouldGenerateInitialLink) {
      if (isPrivateIdStorageAvailable()) {
        const { rawToken, tokenHash, expiresAt } = generateIdUploadToken();
        updates.idUploadStatus = 'Link created';
        updates.idUploadTokenHash = tokenHash;
        updates.idUploadTokenExpiresAt = expiresAt;
        updates.idUploadTokenRevokedAt = null;

        idUploadLink = buildIdUploadUrl(rawToken);
        const wa = buildGuestIdWhatsAppUrl({
          mobile: existing.mobile,
          guestName: existing.fullName,
          language: existing.language,
          uploadUrl: idUploadLink,
        });
        whatsappIdUrl = wa.whatsappUrl;
        whatsappIdMessage = wa.whatsappMessage;
      } else {
        privateStorageDisabled = true;
        privateStorageMessage =
          'Booking confirmed, but ID upload link is disabled because private Cloudinary storage is not configured in production.';
      }
    }
  }

  if (parsed.data.status === 'Cancelled') {
    updates.idUploadTokenHash = null;
    updates.idUploadTokenRevokedAt = new Date();
    if (existing.idUploadStatus === 'Link created' || existing.idUploadStatus === 'Re-upload requested') {
      updates.idUploadStatus = 'Not sent';
    }
    await deleteEnquiryIdProofs({
      enquiryId: existing._id as mongoose.Types.ObjectId,
      action: 'cancel_delete',
      adminId: req.admin?.userId ?? null,
      adminEmail: req.admin?.email || 'admin',
    });
  }

  const enquiry = await Enquiry.findByIdAndUpdate(
    req.params.id,
    { $set: updates },
    { returnDocument: 'after' }
  );

  res.setHeader('Cache-Control', 'private, no-store');
  res.json({
    enquiry,
    idUploadLink,
    whatsappIdUrl,
    whatsappIdMessage,
    privateStorageDisabled,
    privateStorageMessage,
  });
});

export default router;
