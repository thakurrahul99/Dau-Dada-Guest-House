import { Router } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { RoomCategory } from '../models/RoomCategory.js';
import { Facility } from '../models/Facility.js';
import { NearbyPlace } from '../models/NearbyPlace.js';
import { GalleryItem } from '../models/GalleryItem.js';
import { SiteConfig } from '../models/SiteConfig.js';
import { Enquiry } from '../models/Enquiry.js';
import { PrivateIdProof } from '../models/PrivateIdProof.js';
import { imageUpload } from '../middleware/upload.js';
import {
  deletePrivateIdProofAsset,
  uploadPrivateIdProofBuffer,
} from '../config/cloudinary.js';
import { enquiryRateLimiter, idProofUploadRateLimiter } from '../middleware/rateLimiters.js';
import { sendNewEnquiryNotification } from '../services/mailer.js';

const router = Router();

router.get('/site-data', async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store, must-revalidate');
  const [config, rooms, facilities, nearbyPlaces, gallery] = await Promise.all([
    SiteConfig.findOne({ singletonKey: 'primary' }).lean(),
    RoomCategory.find({ isActive: true }).sort({ displayOrder: 1 }).lean(),
    Facility.find({ isActive: true }).sort({ displayOrder: 1 }).lean(),
    NearbyPlace.find({ isPublished: true }).sort({ displayOrder: 1 }).lean(),
    GalleryItem.find({ isPublished: true }).sort({ displayOrder: 1 }).lean(),
  ]);

  const safeSettings = config?.settings
    ? {
        guestHouseName: config.settings.guestHouseName,
        address: config.settings.address,
        whatsappNumber: config.settings.whatsappNumber,
        contactNumber: config.settings.contactNumber,
        email: config.settings.email,
        indicativePriceRange: config.settings.indicativePriceRange,
        mapsDirectionsUrl: config.settings.mapsDirectionsUrl,
        mapsEmbedUrl: config.settings.mapsEmbedUrl,
        socialLinks: config.settings.socialLinks,
        logoOverrides: config.settings.logoOverrides,
      }
    : null;

  const publicRooms = rooms.map((r) => ({
    _id: r._id,
    slug: r.slug,
    name: r.name,
    description: r.description,
    pricePerNight: r.pricePerNight,
    availabilityStatus: r.availabilityStatus,
    amenities: r.amenities || [],
    images: r.images,
    displayOrder: r.displayOrder,
    isActive: r.isActive,
  }));

  res.json({
    content: config?.content ?? null,
    settings: safeSettings,
    stayInfo: config?.stayInfo ?? null,
    yatraGuide: config?.yatraGuide ?? null,
    howToReach: config?.howToReach ?? null,
    faqs: config?.faqs ?? [],
    rooms: publicRooms,
    facilities,
    nearbyPlaces,
    gallery,
  });
});

const YMD_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const privateIdTypeSchema = z.enum(['masked_aadhaar', 'passport', 'national_id', 'other']);

router.post('/id-proofs', idProofUploadRateLimiter, imageUpload.single('image'), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'Please select an identity document image.' });
    return;
  }

  const parsed = z
    .object({
      guestNumber: z.coerce.number().int().min(1).max(100),
      idType: privateIdTypeSchema,
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid guest number or identity document type.' });
    return;
  }

  const asset = await uploadPrivateIdProofBuffer(req.file.buffer, req.file.mimetype);
  const uploadToken = crypto.randomBytes(32).toString('hex');

  try {
    await PrivateIdProof.create({
      tokenHash: crypto.createHash('sha256').update(uploadToken).digest('hex'),
      storageKey: asset.storageKey,
      storage: asset.storage,
      format: asset.format,
      mimeType: asset.mimeType,
      guestNumber: parsed.data.guestNumber,
      idType: parsed.data.idType,
      enquiryId: null,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });
  } catch (error) {
    try {
      await deletePrivateIdProofAsset(asset.storage, asset.storageKey);
    } catch (cleanupError) {
      console.error('[privacy] Failed to remove an unregistered ID proof upload:', cleanupError);
    }
    throw error;
  }

  res.setHeader('Cache-Control', 'no-store');
  res.status(201).json({
    uploadToken,
    guestNumber: parsed.data.guestNumber,
    idType: parsed.data.idType,
  });
});

const enquirySchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(120),
  mobile: z
    .string()
    .trim()
    .transform((val) => val.replace(/[\s-]/g, ''))
    .refine((val) => /^(\+91)?[6-9]\d{9}$/.test(val), {
      message: 'Please enter a valid 10-digit Indian mobile number.',
    }),
  checkIn: z
    .string()
    .trim()
    .refine(
      (v) => YMD_REGEX.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`)),
      'Invalid check-in date.'
    ),
  checkOut: z
    .string()
    .trim()
    .refine(
      (v) => YMD_REGEX.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`)),
      'Invalid check-out date.'
    ),
  roomType: z.enum(['ac', 'non-ac']),
  numRooms: z.coerce.number().int().min(1).max(27),
  numGuests: z.coerce.number().int().min(1).max(100),
  idProofUploads: z
    .array(z.string().regex(/^[a-f0-9]{64}$/i, 'Invalid identity document upload.'))
    .min(1)
    .max(100),
  idProofConsent: z.literal(true),
  specialRequests: z.string().trim().max(500).optional().default(''),
  language: z.enum(['en', 'hi']).optional().default('en'),
});

async function areProofsLinkedToEnquiry(
  uploadTokenHashes: string[],
  enquiryId: string,
  expectedCount: number
): Promise<boolean> {
  const proofs = await PrivateIdProof.find({
    tokenHash: { $in: uploadTokenHashes },
    expiresAt: { $gt: new Date() },
  }).lean();
  return (
    proofs.length === expectedCount &&
    proofs.every((proof) => String(proof.enquiryId) === enquiryId)
  );
}

function getTodayIstYmd(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

router.post('/enquiries', enquiryRateLimiter, async (req, res) => {
  const parsed = enquirySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid booking enquiry details.',
      issues: parsed.error.issues,
    });
    return;
  }

  const data = parsed.data;
  const checkInStr = data.checkIn;
  const checkOutStr = data.checkOut;
  const todayStr = getTodayIstYmd();

  if (checkInStr < todayStr) {
    res.status(400).json({ error: 'Check-in date cannot be in the past.' });
    return;
  }
  if (checkOutStr <= checkInStr) {
    res.status(400).json({ error: 'Check-out date must be after check-in date.' });
    return;
  }

  const checkInDate = new Date(`${checkInStr}T00:00:00.000Z`);
  const checkOutDate = new Date(`${checkOutStr}T00:00:00.000Z`);
  const uniqueUploadTokens = new Set(data.idProofUploads);
  if (uniqueUploadTokens.size !== data.numGuests) {
    res.status(400).json({ error: 'Please upload one identity document image for each guest.' });
    return;
  }

  const uploadTokenHashes = data.idProofUploads.map((token) =>
    crypto.createHash('sha256').update(token).digest('hex')
  );
  const proofUploads = await PrivateIdProof.find({
    tokenHash: { $in: uploadTokenHashes },
    expiresAt: { $gt: new Date() },
  })
    .select('+tokenHash')
    .lean();
  const guestNumbers = new Set(proofUploads.map((proof) => proof.guestNumber));
  if (
    proofUploads.length !== data.numGuests ||
    guestNumbers.size !== data.numGuests ||
    Array.from({ length: data.numGuests }, (_, index) => index + 1).some(
      (guestNumber) => !guestNumbers.has(guestNumber)
    )
  ) {
    res.status(400).json({ error: 'Please upload one valid identity document image for each guest.' });
    return;
  }

  // Duplicate prevention across 15-minute bucket (atomic unique index protects against double-click races)
  const dedupeKey = crypto
    .createHash('sha256')
    .update(`${data.mobile}|${checkInStr}|${checkOutStr}|${data.roomType}|${data.numRooms}`)
    .digest('hex');
  const dedupeBucket = Math.floor(Date.now() / (15 * 60 * 1000));

  const config = await SiteConfig.findOne({ singletonKey: 'primary' }).lean();
  const whatsappRaw = (config?.settings?.whatsappNumber || '+91 9997544294').replace(/[^\d]/g, '');
  const whatsappDigits = whatsappRaw.startsWith('91') ? whatsappRaw : `91${whatsappRaw}`;

  const roomLabel = data.roomType === 'ac' ? 'AC Room' : 'Non-AC Room';
  const buildWhatsAppUrl = (enquiryId: string) => {
    const msgLines = [
      `Namaste! Booking Enquiry for Shri Dau Dada Guest House (Anyor, Govardhan):`,
      `• Enquiry reference: ${enquiryId}`,
      `• Name: ${data.fullName}`,
      `• Mobile: ${data.mobile}`,
      `• Check-in: ${checkInStr}`,
      `• Check-out: ${checkOutStr}`,
      `• Room Category: ${roomLabel}`,
      `• Rooms Requested: ${data.numRooms}`,
      `• Guests: ${data.numGuests}`,
      `• ID proofs: uploaded privately for all guests; not attached to this WhatsApp message.`,
      data.specialRequests ? `• Special Requests: ${data.specialRequests}` : null,
      ``,
      `Please confirm availability and tariff. Thank you.`,
    ].filter((line): line is string => line !== null);

    return `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(msgLines.join('\n'))}`;
  };

  const existingRecent = await Enquiry.findOne({ dedupeKey, dedupeBucket }).lean();
  if (existingRecent) {
    const existingId = String(existingRecent._id);
    if (existingRecent.numGuests !== data.numGuests) {
      res.status(409).json({
        error: 'A recent enquiry already exists with a different guest count. Please contact us to update it.',
      });
      return;
    }
    if (
      proofUploads.some(
        (proof) => proof.enquiryId && String(proof.enquiryId) !== existingId
      )
    ) {
      res.status(409).json({ error: 'These identity document uploads have already been used.' });
      return;
    }

    const existingProofs = await PrivateIdProof.countDocuments({
      enquiryId: existingRecent._id,
      expiresAt: { $gt: new Date() },
    });
    if (existingProofs === data.numGuests) {
      const whatsappUrl = buildWhatsAppUrl(existingId);
      res.status(200).json({
        enquiryId: existingId,
        duplicatePrevented: true,
        whatsappUrl,
        message:
          'An identical enquiry was already recorded moments ago. You can send the WhatsApp message directly.',
      });
      return;
    }
    if (existingProofs > 0) {
      res.status(409).json({
        error: 'The recent enquiry has incomplete identity documents. Please contact us for help.',
      });
      return;
    }

    const pendingProofCount = proofUploads.filter((proof) => !proof.enquiryId).length;
    if (pendingProofCount === data.numGuests) {
      const linked = await PrivateIdProof.updateMany(
        { tokenHash: { $in: uploadTokenHashes }, enquiryId: null },
        {
          $set: {
            enquiryId: existingRecent._id,
            expiresAt: new Date(checkOutDate.getTime() + 30 * 24 * 60 * 60 * 1000),
          },
        }
      );
      if (linked.modifiedCount !== pendingProofCount) {
        if (!(await areProofsLinkedToEnquiry(uploadTokenHashes, existingId, data.numGuests))) {
          res.status(409).json({
            error: 'These identity document uploads have already been used. Please select them again.',
          });
          return;
        }
      }
      await Enquiry.updateOne(
        { _id: existingRecent._id },
        { $set: { idProofCount: data.numGuests, idProofConsentAt: new Date() } }
      );
    } else {
      res.status(409).json({
        error: 'Please upload one new identity document image for each guest.',
      });
      return;
    }

    const whatsappUrl = buildWhatsAppUrl(String(existingRecent._id));
    res.status(200).json({
      enquiryId: String(existingRecent._id),
      duplicatePrevented: true,
      whatsappUrl,
      message:
        'An identical enquiry was already recorded moments ago. You can send the WhatsApp message directly.',
    });
    return;
  }

  if (proofUploads.some((proof) => proof.enquiryId)) {
    res.status(409).json({ error: 'These identity document uploads have already been used.' });
    return;
  }

  try {
    // Note: Saving an enquiry NEVER auto-deducts room availability.
    const enquiry = await Enquiry.create({
      fullName: data.fullName,
      mobile: data.mobile,
      checkIn: checkInDate,
      checkOut: checkOutDate,
      roomType: data.roomType,
      numRooms: data.numRooms,
      numGuests: data.numGuests,
      idProofCount: data.numGuests,
      idProofConsentAt: new Date(),
      specialRequests: data.specialRequests,
      language: data.language,
      status: 'New',
      dedupeKey,
      dedupeBucket,
    });

    const linkedProofs = await PrivateIdProof.updateMany(
      { tokenHash: { $in: uploadTokenHashes }, enquiryId: null },
      {
        $set: {
          enquiryId: enquiry._id,
          expiresAt: new Date(checkOutDate.getTime() + 30 * 24 * 60 * 60 * 1000),
        },
      }
    );
    const linkedByConcurrentRequest =
      linkedProofs.modifiedCount !== data.numGuests &&
      (await areProofsLinkedToEnquiry(
        uploadTokenHashes,
        String(enquiry._id),
        data.numGuests
      ));
    if (linkedProofs.modifiedCount !== data.numGuests && !linkedByConcurrentRequest) {
      await PrivateIdProof.updateMany(
        { tokenHash: { $in: uploadTokenHashes }, enquiryId: enquiry._id },
        {
          $set: {
            enquiryId: null,
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
          },
        }
      );
      await Enquiry.deleteOne({ _id: enquiry._id });
      res.status(409).json({
        error: 'These identity document uploads have already been used. Please select them again.',
      });
      return;
    }

    // Fire-and-forget owner email notification; enquiry creation never fails if email fails
    void sendNewEnquiryNotification(
      {
        enquiryId: String(enquiry._id),
        fullName: data.fullName,
        mobile: data.mobile,
        checkIn: checkInStr,
        checkOut: checkOutStr,
        roomType: data.roomType,
        numRooms: data.numRooms,
        numGuests: data.numGuests,
        specialRequests: data.specialRequests,
      },
      config?.settings?.email
    ).catch(() => undefined);

    const whatsappUrl = buildWhatsAppUrl(String(enquiry._id));
    res.status(201).json({
      enquiryId: String(enquiry._id),
      duplicatePrevented: false,
      whatsappUrl,
      message: 'Enquiry saved. Please send the pre-filled WhatsApp message to receive confirmation.',
    });
  } catch (err) {
    // Handle concurrent duplicate-key race cleanly
    if (err && typeof err === 'object' && 'code' in err && (err as { code: number }).code === 11000) {
      const winner = await Enquiry.findOne({ dedupeKey, dedupeBucket }).lean();
      const whatsappUrl = buildWhatsAppUrl(winner ? String(winner._id) : '');
      res.status(200).json({
        enquiryId: winner ? String(winner._id) : '',
        duplicatePrevented: true,
        whatsappUrl,
        message:
          'An identical enquiry was already recorded moments ago. You can send the WhatsApp message directly.',
      });
      return;
    }
    throw err;
  }
});

export default router;
