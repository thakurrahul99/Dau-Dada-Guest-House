import { Router, type Response } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { SiteConfig } from '../models/SiteConfig.js';
import { Enquiry } from '../models/Enquiry.js';
import { PrivateIdProof } from '../models/PrivateIdProof.js';
import { idProofUpload } from '../middleware/upload.js';
import {
  deletePrivateIdProofAsset,
  isPrivateIdStorageAvailable,
  uploadPrivateIdProofBuffer,
} from '../config/cloudinary.js';
import { idProofUploadRateLimiter } from '../middleware/rateLimiters.js';
import { hashIdUploadToken } from '../services/idUploadTokens.js';

const router = Router();

const ALLOWED_ID_TYPES = new Set(['voter_id', 'driving_licence', 'passport']);
const idTypeSchema = z.enum(['voter_id', 'driving_licence', 'passport']);
const idSideSchema = z.enum(['front', 'back']).optional().default('front');
const TOKEN_PARAM_REGEX = /^[A-Za-z0-9_-]{32,128}$/;

function setPrivateUploadHeaders(res: Response): void {
  res.setHeader('Cache-Control', 'no-store, private');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
}

async function getActiveUploadContext(rawToken: string) {
  const config = await SiteConfig.findOne({ singletonKey: 'primary' }).lean();
  const contactNumber =
    config?.settings?.contactNumber || config?.settings?.whatsappNumber || '+91 9997544294';
  const retentionDays = config?.settings?.idRetentionDays ?? 30;

  if (!TOKEN_PARAM_REGEX.test(rawToken)) {
    return { enquiry: null, tokenHash: '', contactNumber, retentionDays };
  }

  const tokenHash = hashIdUploadToken(rawToken);
  const now = new Date();
  const enquiry = await Enquiry.findOne({
    idUploadTokenHash: tokenHash,
    status: 'Confirmed',
    idUploadStatus: { $in: ['Link created', 'Re-upload requested'] },
    idUploadTokenRevokedAt: null,
    idUploadTokenExpiresAt: { $gt: now },
  }).lean();

  return { enquiry, tokenHash, contactNumber, retentionDays };
}

function sendUniformInvalidLink(res: Response, contactNumber: string): void {
  res.status(404).json({
    error: 'This ID upload link is invalid, expired, or no longer active.',
    contactNumber,
  });
}

router.get('/:token', idProofUploadRateLimiter, async (req, res) => {
  setPrivateUploadHeaders(res);
  const rawToken = typeof req.params.token === 'string' ? req.params.token : '';
  const { enquiry, contactNumber, retentionDays } = await getActiveUploadContext(rawToken);

  if (!enquiry || !isPrivateIdStorageAvailable()) {
    sendUniformInvalidLink(res, contactNumber);
    return;
  }

  const firstName = enquiry.fullName.trim().split(/\s+/)[0] || 'Guest';
  res.json({
    firstName,
    roomType: enquiry.roomType,
    checkIn: enquiry.checkIn,
    checkOut: enquiry.checkOut,
    numGuests: enquiry.numGuests,
    bookingStatus: 'Confirmed',
    retentionDays,
    contactNumber,
  });
});

router.post(
  '/:token/file',
  idProofUploadRateLimiter,
  idProofUpload.single('image'),
  async (req, res) => {
    setPrivateUploadHeaders(res);
    const rawToken = typeof req.params.token === 'string' ? req.params.token : '';
    const { enquiry, tokenHash, contactNumber } = await getActiveUploadContext(rawToken);

    if (!enquiry || !isPrivateIdStorageAvailable()) {
      sendUniformInvalidLink(res, contactNumber);
      return;
    }

    if (!req.file) {
      res.status(400).json({ error: 'Please select a JPEG, PNG, or WebP image (max 5 MB).' });
      return;
    }

    const rawIdType = typeof req.body?.idType === 'string' ? req.body.idType.trim() : '';
    if (rawIdType.toLowerCase().includes('aadhaar')) {
      res.status(400).json({
        error: 'Please do not upload Aadhaar. If Aadhaar is your only ID, show it at check-in.',
      });
      return;
    }

    const parsed = z
      .object({
        guestNumber: z.coerce.number().int().min(1).max(enquiry.numGuests),
        idType: idTypeSchema,
        side: idSideSchema,
        guestName: z.string().trim().max(120).optional().default(''),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid guest number or accepted ID document type.' });
      return;
    }

    let asset;
    try {
      asset = await uploadPrivateIdProofBuffer(req.file.buffer, req.file.mimetype);
    } catch (error) {
      res.status(400).json({
        error: error instanceof Error ? error.message : 'Unable to process identity document image.',
      });
      return;
    }

    const fileToken = crypto.randomBytes(32).toString('base64url');
    try {
      await PrivateIdProof.create({
        tokenHash: hashIdUploadToken(fileToken),
        uploadLinkTokenHash: tokenHash,
        storageKey: asset.storageKey,
        storage: asset.storage,
        format: asset.format,
        mimeType: asset.mimeType,
        guestNumber: parsed.data.guestNumber,
        guestName: parsed.data.guestName,
        idType: parsed.data.idType,
        side: parsed.data.side,
        enquiryId: null,
        expiresAt: new Date(Date.now() + 2 * 60 * 60 * 1000),
      });
    } catch (error) {
      await deletePrivateIdProofAsset(asset.storage, asset.storageKey).catch(() => undefined);
      throw error;
    }

    res.status(201).json({
      fileToken,
      guestNumber: parsed.data.guestNumber,
      idType: parsed.data.idType,
      side: parsed.data.side,
    });
  }
);

const submitGuestsSchema = z.object({
  consent: z.literal(true),
  consentVersion: z.string().trim().min(1).max(64),
  guests: z
    .array(
      z.object({
        guestNumber: z.coerce.number().int().min(1).max(100),
        guestName: z.string().trim().min(2, 'Guest name is required.').max(120),
        idType: z.string().trim(),
        frontFileToken: z.string().trim().min(20).max(128),
        backFileToken: z.string().trim().min(20).max(128).optional().or(z.literal('')),
      })
    )
    .min(1)
    .max(100),
});

router.post('/:token/submit', idProofUploadRateLimiter, async (req, res) => {
  setPrivateUploadHeaders(res);
  const rawToken = typeof req.params.token === 'string' ? req.params.token : '';
  const config = await SiteConfig.findOne({ singletonKey: 'primary' }).lean();
  const contactNumber =
    config?.settings?.contactNumber || config?.settings?.whatsappNumber || '+91 9997544294';
  const retentionDays = config?.settings?.idRetentionDays ?? 30;

  if (!TOKEN_PARAM_REGEX.test(rawToken) || !isPrivateIdStorageAvailable()) {
    sendUniformInvalidLink(res, contactNumber);
    return;
  }

  const parsed = submitGuestsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Please complete all guest ID fields and accept consent.',
    });
    return;
  }

  for (const guest of parsed.data.guests) {
    if (!ALLOWED_ID_TYPES.has(guest.idType)) {
      res.status(400).json({
        error: 'Please do not upload Aadhaar. If Aadhaar is your only ID, show it at check-in.',
      });
      return;
    }
  }

  const tokenHash = hashIdUploadToken(rawToken);
  const now = new Date();

  const previous = await Enquiry.findOneAndUpdate(
    {
      idUploadTokenHash: tokenHash,
      status: 'Confirmed',
      idUploadStatus: { $in: ['Link created', 'Re-upload requested'] },
      idUploadTokenRevokedAt: null,
      idUploadTokenExpiresAt: { $gt: now },
    },
    {
      $set: {
        idUploadStatus: 'Submitted',
        idUploadSubmittedAt: now,
        idProofConsentAt: now,
        idProofConsentVersion: parsed.data.consentVersion,
        idProofDeletedAt: null,
      },
    },
    { returnDocument: 'before' }
  ).lean();

  if (!previous) {
    sendUniformInvalidLink(res, contactNumber);
    return;
  }

  const rollbackEnquiry = async () => {
    await Enquiry.updateOne(
      { _id: previous._id, idUploadTokenHash: tokenHash, idUploadStatus: 'Submitted' },
      {
        $set: {
          idUploadStatus: previous.idUploadStatus,
          idUploadSubmittedAt: previous.idUploadSubmittedAt ?? null,
          idProofConsentAt: previous.idProofConsentAt ?? null,
          idProofConsentVersion: previous.idProofConsentVersion || '',
        },
      }
    );
  };

  const guests = parsed.data.guests;
  if (guests.length > previous.numGuests) {
    await rollbackEnquiry();
    res.status(400).json({
      error: `You can submit IDs for at most ${previous.numGuests} guest(s) for this booking.`,
    });
    return;
  }

  const seenGuestNumbers = new Set<number>();
  const fileTokenHashes: string[] = [];
  const fileAssignments: Array<{
    tokenHash: string;
    guestNumber: number;
    guestName: string;
    idType: 'voter_id' | 'driving_licence' | 'passport';
    side: 'front' | 'back';
  }> = [];

  for (const guest of guests) {
    if (guest.guestNumber < 1 || guest.guestNumber > previous.numGuests) {
      await rollbackEnquiry();
      res.status(400).json({ error: 'Guest number exceeds the booking guest count.' });
      return;
    }
    if (seenGuestNumbers.has(guest.guestNumber)) {
      await rollbackEnquiry();
      res.status(400).json({ error: 'Duplicate guest entry submitted.' });
      return;
    }
    seenGuestNumbers.add(guest.guestNumber);

    const frontHash = hashIdUploadToken(guest.frontFileToken);
    fileTokenHashes.push(frontHash);
    fileAssignments.push({
      tokenHash: frontHash,
      guestNumber: guest.guestNumber,
      guestName: guest.guestName,
      idType: guest.idType as 'voter_id' | 'driving_licence' | 'passport',
      side: 'front',
    });

    if (guest.backFileToken) {
      const backHash = hashIdUploadToken(guest.backFileToken);
      fileTokenHashes.push(backHash);
      fileAssignments.push({
        tokenHash: backHash,
        guestNumber: guest.guestNumber,
        guestName: guest.guestName,
        idType: guest.idType as 'voter_id' | 'driving_licence' | 'passport',
        side: 'back',
      });
    }
  }

  if (!seenGuestNumbers.has(1)) {
    await rollbackEnquiry();
    res.status(400).json({ error: 'Primary guest ID document is required.' });
    return;
  }

  if (new Set(fileTokenHashes).size !== fileTokenHashes.length) {
    await rollbackEnquiry();
    res.status(400).json({ error: 'Each uploaded document image can only be used once.' });
    return;
  }

  const stagedProofs = await PrivateIdProof.find({
    tokenHash: { $in: fileTokenHashes },
    uploadLinkTokenHash: tokenHash,
    enquiryId: null,
    expiresAt: { $gt: now },
  })
    .select('+tokenHash')
    .lean();

  if (stagedProofs.length !== fileTokenHashes.length) {
    await rollbackEnquiry();
    res.status(400).json({
      error: 'One or more uploaded document images expired or are invalid. Please re-upload them.',
    });
    return;
  }

  const oldProofs = await PrivateIdProof.find({ enquiryId: previous._id })
    .select('+storageKey +storage')
    .lean();
  for (const oldProof of oldProofs) {
    await deletePrivateIdProofAsset(oldProof.storage, oldProof.storageKey).catch(() => undefined);
    await PrivateIdProof.deleteOne({ _id: oldProof._id });
  }

  const retentionExpiry = new Date(
    previous.checkOut.getTime() + retentionDays * 24 * 60 * 60 * 1000
  );

  for (const assignment of fileAssignments) {
    await PrivateIdProof.updateOne(
      { tokenHash: assignment.tokenHash, uploadLinkTokenHash: tokenHash, enquiryId: null },
      {
        $set: {
          enquiryId: previous._id,
          guestNumber: assignment.guestNumber,
          guestName: assignment.guestName,
          idType: assignment.idType,
          side: assignment.side,
          expiresAt: retentionExpiry,
        },
      }
    );
  }

  const leftoverStaged = await PrivateIdProof.find({
    uploadLinkTokenHash: tokenHash,
    enquiryId: null,
  })
    .select('+storageKey +storage')
    .lean();
  for (const leftover of leftoverStaged) {
    await deletePrivateIdProofAsset(leftover.storage, leftover.storageKey).catch(() => undefined);
    await PrivateIdProof.deleteOne({ _id: leftover._id });
  }

  await Enquiry.updateOne(
    { _id: previous._id },
    { $set: { idProofCount: fileAssignments.length } }
  );

  res.status(200).json({
    ok: true,
    submittedGuests: guests.length,
    submittedFiles: fileAssignments.length,
  });
});

export default router;
