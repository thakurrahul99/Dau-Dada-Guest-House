import { Router } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { RoomCategory } from '../models/RoomCategory.js';
import { Facility } from '../models/Facility.js';
import { NearbyPlace } from '../models/NearbyPlace.js';
import { GalleryItem } from '../models/GalleryItem.js';
import { SiteConfig } from '../models/SiteConfig.js';
import { Enquiry } from '../models/Enquiry.js';
import { enquiryRateLimiter } from '../middleware/rateLimiters.js';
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
  specialRequests: z.string().trim().max(500).optional().default(''),
  language: z.enum(['en', 'hi']).optional().default('en'),
});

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
  const msgLines = [
    `Namaste! Booking Enquiry for Shri Dau Dada Guest House (Anyor, Govardhan):`,
    `• Name: ${data.fullName}`,
    `• Mobile: ${data.mobile}`,
    `• Check-in: ${checkInStr}`,
    `• Check-out: ${checkOutStr}`,
    `• Room Category: ${roomLabel}`,
    `• Rooms Requested: ${data.numRooms}`,
    `• Guests: ${data.numGuests}`,
    data.specialRequests ? `• Special Requests: ${data.specialRequests}` : null,
    ``,
    `Please confirm availability and tariff. Thank you.`,
  ].filter((line): line is string => line !== null);

  const whatsappUrl = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
    msgLines.join('\n')
  )}`;

  const existingRecent = await Enquiry.findOne({ dedupeKey, dedupeBucket }).lean();
  if (existingRecent) {
    res.status(200).json({
      enquiryId: String(existingRecent._id),
      duplicatePrevented: true,
      whatsappUrl,
      message:
        'An identical enquiry was already recorded moments ago. You can send the WhatsApp message directly.',
    });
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
      specialRequests: data.specialRequests,
      language: data.language,
      status: 'New',
      dedupeKey,
      dedupeBucket,
    });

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
