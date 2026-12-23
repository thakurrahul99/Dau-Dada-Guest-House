import { Router, type Request, type Response, type NextFunction } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { requireAdminAuth, requireRole, type AuthenticatedRequest } from '../middleware/auth.js';
import { imageUpload } from '../middleware/upload.js';
import {
  uploadImageBuffer,
  deleteUploadedImage,
  fetchPrivateIdProofBuffer,
  isPrivateIdStorageAvailable,
} from '../config/cloudinary.js';
import { RoomCategory, MAX_PROPERTY_ROOMS } from '../models/RoomCategory.js';
import { Enquiry } from '../models/Enquiry.js';
import { PrivateIdProof } from '../models/PrivateIdProof.js';
import { IdAccessLog } from '../models/IdAccessLog.js';
import { GalleryItem } from '../models/GalleryItem.js';
import { Facility } from '../models/Facility.js';
import { NearbyPlace } from '../models/NearbyPlace.js';
import { SiteConfig } from '../models/SiteConfig.js';
import {
  buildGuestIdWhatsAppUrl,
  buildIdUploadUrl,
  deleteEnquiryIdProofs,
  generateIdUploadToken,
} from '../services/idUploadTokens.js';

const router = Router();

// Every admin route requires authenticated owner/staff session
router.use(requireAdminAuth);

function validateObjectId(req: Request, res: Response, next: NextFunction): void {
  if (req.params.id && !mongoose.isValidObjectId(req.params.id)) {
    res.status(400).json({ error: 'Invalid resource ID.' });
    return;
  }
  next();
}

router.param('id', (req, res, next) => validateObjectId(req, res, next));

const bilingualSchema = z.object({
  en: z.string().trim().max(2000).default(''),
  hi: z.string().trim().max(2000).default(''),
});

function isSafeUrlOrPath(val: string): boolean {
  if (!val) return true;
  if (val.startsWith('/') && !val.startsWith('//')) return true;
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

const safeUrlSchema = z
  .string()
  .trim()
  .max(600)
  .refine(isSafeUrlOrPath, 'Invalid or unsafe URL protocol.');

// Serializes concurrent room inventory updates to guarantee total <= 27
let inventoryLockChain: Promise<unknown> = Promise.resolve();
function withInventoryLock<T>(task: () => Promise<T>): Promise<T> {
  const next = inventoryLockChain.then(task, task);
  inventoryLockChain = next.catch(() => undefined);
  return next;
}

// ---------------------------------------------------------------------------
// A. Dashboard Overview
// ---------------------------------------------------------------------------
router.get('/overview', async (_req, res) => {
  const [rooms, totalEnquiries, newEnquiries, statusCounts, recentEnquiries, config] =
    await Promise.all([
      RoomCategory.find({}).sort({ displayOrder: 1 }).lean(),
      Enquiry.countDocuments(),
      Enquiry.countDocuments({ status: 'New' }),
      Enquiry.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Enquiry.find({}).sort({ createdAt: -1 }).limit(8).lean(),
      SiteConfig.findOne({ singletonKey: 'primary' }).lean(),
    ]);

  const inventory = rooms.reduce(
    (acc, room) => {
      acc.configuredTotal += room.totalCount || 0;
      acc.available += room.availableCount || 0;
      acc.booked += room.bookedCount || 0;
      acc.maintenance += room.maintenanceCount || 0;
      return acc;
    },
    {
      propertyTotal: config?.settings?.totalRooms ?? MAX_PROPERTY_ROOMS,
      configuredTotal: 0,
      available: 0,
      booked: 0,
      maintenance: 0,
    }
  );

  res.json({
    inventory,
    rooms,
    enquiries: {
      total: totalEnquiries,
      newCount: newEnquiries,
      byStatus: Object.fromEntries(statusCounts.map((s) => [s._id, s.count])),
      recent: recentEnquiries,
    },
  });
});

// ---------------------------------------------------------------------------
// B. Media Upload (Cloudinary or dev fallback)
// ---------------------------------------------------------------------------
router.post('/upload', imageUpload.single('image'), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'Please select an image file to upload.' });
    return;
  }
  const subfolder =
    typeof req.body?.subfolder === 'string' &&
    ['rooms', 'gallery', 'places', 'brand'].includes(req.body.subfolder)
      ? req.body.subfolder
      : 'general';

  const uploaded = await uploadImageBuffer(req.file.buffer, req.file.mimetype, subfolder);
  res.status(201).json(uploaded);
});

// ---------------------------------------------------------------------------
// C. Room Management (Enforces <= 27 total rooms & AC price > Non-AC price)
// ---------------------------------------------------------------------------
router.get('/rooms', async (_req, res) => {
  const rooms = await RoomCategory.find({}).sort({ displayOrder: 1 }).lean();
  res.json({ rooms, maxPropertyRooms: MAX_PROPERTY_ROOMS });
});

const roomUpdateSchema = z.object({
  name: bilingualSchema.optional(),
  description: bilingualSchema.optional(),
  pricePerNight: z.number().min(0).max(100000).nullable().optional(),
  totalCount: z.number().int().min(0).max(MAX_PROPERTY_ROOMS).optional(),
  availableCount: z.number().int().min(0).max(MAX_PROPERTY_ROOMS).optional(),
  bookedCount: z.number().int().min(0).max(MAX_PROPERTY_ROOMS).optional(),
  maintenanceCount: z.number().int().min(0).max(MAX_PROPERTY_ROOMS).optional(),
  availabilityStatus: z.enum(['available', 'limited', 'booked', 'maintenance']).optional(),
  isActive: z.boolean().optional(),
  amenities: z.array(bilingualSchema).max(16).optional(),
  images: z
    .array(
      z.object({
        url: safeUrlSchema.refine((v) => v.length > 0, 'Image URL is required.'),
        publicId: z.string().trim().default(''),
        isPlaceholder: z.boolean().default(false),
        alt: bilingualSchema.default({ en: '', hi: '' }),
      })
    )
    .optional(),
});

router.put('/rooms/:id', requireRole('owner', 'staff'), async (req, res) => {
  const parsed = roomUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid room payload.' });
    return;
  }

  const outcome = await withInventoryLock(async () => {
    const room = await RoomCategory.findById(req.params.id);
    if (!room) {
      return { status: 404 as const, body: { error: 'Room category not found.' } };
    }

    const data = parsed.data;
    const nextTotal = data.totalCount ?? room.totalCount;
    const nextAvailable = data.availableCount ?? room.availableCount;
    const nextBooked = data.bookedCount ?? room.bookedCount;
    const nextMaintenance = data.maintenanceCount ?? room.maintenanceCount;

    if (nextAvailable + nextBooked + nextMaintenance > nextTotal) {
      return {
        status: 400 as const,
        body: {
          error: `Available (${nextAvailable}) + Booked (${nextBooked}) + Maintenance (${nextMaintenance}) cannot exceed category total (${nextTotal}).`,
        },
      };
    }

    const otherRooms = await RoomCategory.find({ _id: { $ne: room._id } }).lean();
    const otherTotal = otherRooms.reduce((sum, r) => sum + (r.totalCount || 0), 0);
    if (otherTotal + nextTotal > MAX_PROPERTY_ROOMS) {
      return {
        status: 400 as const,
        body: {
          error: `Combined AC and Non-AC rooms (${otherTotal + nextTotal}) cannot exceed ${MAX_PROPERTY_ROOMS} total rooms.`,
        },
      };
    }

    const nextPrice = data.pricePerNight !== undefined ? data.pricePerNight : room.pricePerNight;
    if (nextPrice !== null) {
      const counterpart = otherRooms.find((r) =>
        room.slug === 'ac' ? r.slug === 'non-ac' : r.slug === 'ac'
      );
      if (counterpart && counterpart.pricePerNight !== null) {
        if (room.slug === 'ac' && nextPrice <= counterpart.pricePerNight) {
          return {
            status: 400 as const,
            body: {
              error: `AC room price (₹${nextPrice}) must be higher than Non-AC room price (₹${counterpart.pricePerNight}).`,
            },
          };
        }
        if (room.slug === 'non-ac' && nextPrice >= counterpart.pricePerNight) {
          return {
            status: 400 as const,
            body: {
              error: `Non-AC room price (₹${nextPrice}) must be lower than AC room price (₹${counterpart.pricePerNight}).`,
            },
          };
        }
      }
    }

    if (data.name) room.name = data.name;
    if (data.description) room.description = data.description;
    if (data.pricePerNight !== undefined) room.pricePerNight = data.pricePerNight;
    room.totalCount = nextTotal;
    room.availableCount = nextAvailable;
    room.bookedCount = nextBooked;
    room.maintenanceCount = nextMaintenance;
    if (data.availabilityStatus) room.availabilityStatus = data.availabilityStatus;
    if (data.isActive !== undefined) room.isActive = data.isActive;
    if (data.amenities) {
      room.amenities = data.amenities.filter((a) => a.en.trim() || a.hi.trim());
    }
    if (data.images) {
      const nextIds = new Set(data.images.map((i) => i.publicId).filter(Boolean));
      const removed = room.images.filter((i) => i.publicId && !nextIds.has(i.publicId));
      await Promise.all(removed.map((i) => deleteUploadedImage(i.publicId)));
      room.images = data.images;
    }

    await room.save();
    return { status: 200 as const, body: { room } };
  });

  res.status(outcome.status).json(outcome.body);
});

// ---------------------------------------------------------------------------
// D. Enquiry Management
// ---------------------------------------------------------------------------
router.get('/enquiries', async (req, res) => {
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
  '/enquiries/:id/id-proofs',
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
  '/enquiries/:id/id-proofs/:proofId',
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
  '/enquiries/:id/id-link',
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
  '/enquiries/:id/id-status',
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
  '/enquiries/:id/id-proofs',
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

router.patch('/enquiries/:id', async (req: AuthenticatedRequest, res) => {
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

// ---------------------------------------------------------------------------
// E. Gallery Management
// ---------------------------------------------------------------------------
router.get('/gallery', async (_req, res) => {
  const items = await GalleryItem.find({}).sort({ displayOrder: 1, createdAt: -1 }).lean();
  res.json({ items });
});

const gallerySchema = z.object({
  title: bilingualSchema,
  description: bilingualSchema.default({ en: '', hi: '' }),
  category: z.enum(['exterior', 'rooms', 'surroundings', 'amenities']).default('exterior'),
  imageUrl: safeUrlSchema.refine((v) => v.length > 0, 'Image URL is required.'),
  publicId: z.string().trim().default(''),
  isPlaceholder: z.boolean().default(false),
  isPublished: z.boolean().default(true),
  displayOrder: z.number().int().default(0),
});

router.post('/gallery', async (req, res) => {
  const parsed = gallerySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid gallery item.' });
    return;
  }
  const item = await GalleryItem.create(parsed.data);
  res.status(201).json({ item });
});

router.put('/gallery/reorder', async (req, res) => {
  const schema = z.object({ orderedIds: z.array(z.string().min(1)) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid reorder list.' });
    return;
  }
  await Promise.all(
    parsed.data.orderedIds.map((id, idx) =>
      GalleryItem.findByIdAndUpdate(id, { $set: { displayOrder: idx + 1 } })
    )
  );
  const items = await GalleryItem.find({}).sort({ displayOrder: 1 }).lean();
  res.json({ items });
});

router.put('/gallery/:id', async (req, res) => {
  const parsed = gallerySchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid gallery update.' });
    return;
  }
  const item = await GalleryItem.findByIdAndUpdate(
    req.params.id,
    { $set: parsed.data },
    { returnDocument: 'after' }
  );
  if (!item) {
    res.status(404).json({ error: 'Gallery item not found.' });
    return;
  }
  res.json({ item });
});

router.delete('/gallery/:id', async (req, res) => {
  const item = await GalleryItem.findByIdAndDelete(req.params.id);
  if (!item) {
    res.status(404).json({ error: 'Gallery item not found.' });
    return;
  }
  await deleteUploadedImage(item.publicId);
  res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// F. Facilities Management
// ---------------------------------------------------------------------------
router.get('/facilities', async (_req, res) => {
  const facilities = await Facility.find({}).sort({ displayOrder: 1 }).lean();
  res.json({ facilities });
});

const facilitySchema = z.object({
  key: z.string().trim().min(2).max(60).optional(),
  title: bilingualSchema,
  description: bilingualSchema.default({ en: '', hi: '' }),
  icon: z.string().trim().default('check'),
  isActive: z.boolean().default(true),
  displayOrder: z.number().int().default(0),
});

router.post('/facilities', async (req, res) => {
  const parsed = facilitySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid facility details.' });
    return;
  }
  const key =
    parsed.data.key ||
    `${parsed.data.title.en.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`;
  const facility = await Facility.create({ ...parsed.data, key });
  res.status(201).json({ facility });
});

router.put('/facilities/reorder', async (req, res) => {
  const schema = z.object({ orderedIds: z.array(z.string().min(1)) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid facility order list.' });
    return;
  }
  await Promise.all(
    parsed.data.orderedIds.map((id, idx) =>
      Facility.findByIdAndUpdate(id, { $set: { displayOrder: idx + 1 } })
    )
  );
  const facilities = await Facility.find({}).sort({ displayOrder: 1 }).lean();
  res.json({ facilities });
});

router.put('/facilities/:id', async (req, res) => {
  const parsed = facilitySchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid facility update.' });
    return;
  }
  const facility = await Facility.findByIdAndUpdate(
    req.params.id,
    { $set: parsed.data },
    { returnDocument: 'after' }
  );
  if (!facility) {
    res.status(404).json({ error: 'Facility not found.' });
    return;
  }
  res.json({ facility });
});

router.delete('/facilities/:id', async (req, res) => {
  const facility = await Facility.findByIdAndDelete(req.params.id);
  if (!facility) {
    res.status(404).json({ error: 'Facility not found.' });
    return;
  }
  res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// G. Nearby Places Management
// ---------------------------------------------------------------------------
router.get('/nearby-places', async (_req, res) => {
  const places = await NearbyPlace.find({}).sort({ displayOrder: 1 }).lean();
  res.json({ places });
});

const nearbyPlaceSchema = z.object({
  name: bilingualSchema,
  description: bilingualSchema.default({ en: '', hi: '' }),
  distanceText: z.string().trim().max(80).default(''),
  isDistanceVerified: z.boolean().default(false),
  mapsUrl: safeUrlSchema.default(''),
  imageUrl: safeUrlSchema.default('/placeholders/temple-placeholder.svg'),
  publicId: z.string().trim().default(''),
  isPlaceholder: z.boolean().default(false),
  isPublished: z.boolean().default(true),
  displayOrder: z.number().int().default(0),
});

router.post('/nearby-places', async (req, res) => {
  const parsed = nearbyPlaceSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid nearby place details.' });
    return;
  }
  const place = await NearbyPlace.create(parsed.data);
  res.status(201).json({ place });
});

router.put('/nearby-places/:id', async (req, res) => {
  const parsed = nearbyPlaceSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid nearby place update.' });
    return;
  }
  const place = await NearbyPlace.findByIdAndUpdate(
    req.params.id,
    { $set: parsed.data },
    { returnDocument: 'after' }
  );
  if (!place) {
    res.status(404).json({ error: 'Nearby place not found.' });
    return;
  }
  res.json({ place });
});

router.delete('/nearby-places/:id', async (req, res) => {
  const place = await NearbyPlace.findByIdAndDelete(req.params.id);
  if (!place) {
    res.status(404).json({ error: 'Nearby place not found.' });
    return;
  }
  await deleteUploadedImage(place.publicId);
  res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// H. Website Content & Property Settings Management
// ---------------------------------------------------------------------------
router.get('/site-config', async (_req, res) => {
  const config = await SiteConfig.findOne({ singletonKey: 'primary' }).lean();
  res.json({ config });
});

const siteConfigUpdateSchema = z.object({
  content: z
    .object({
      heroHeading: bilingualSchema,
      tagline: bilingualSchema,
      heroSubtitle: bilingualSchema,
      galleryHeading: bilingualSchema,
      gallerySubtitle: bilingualSchema,
      aboutHeading: bilingualSchema,
      aboutBody: bilingualSchema,
      aboutSecondaryBody: bilingualSchema,
      contactDescription: bilingualSchema,
      footerNote: bilingualSchema,
    })
    .partial()
    .optional(),
  settings: z
    .object({
      guestHouseName: bilingualSchema,
      address: bilingualSchema,
      whatsappNumber: z.string().trim().min(10).max(24),
      contactNumber: z.string().trim().max(24),
      email: z.string().trim().max(120),
      totalRooms: z.number().int().min(1).max(MAX_PROPERTY_ROOMS),
      indicativePriceRange: z.string().trim().max(80),
      idRetentionDays: z.number().int().min(1).max(365),
      noAdvancePaymentOnSite: z.boolean(),
      googleReviewsUrl: safeUrlSchema,
      mapsDirectionsUrl: safeUrlSchema,
      mapsEmbedUrl: safeUrlSchema,
      socialLinks: z.object({
        instagram: safeUrlSchema.default(''),
        facebook: safeUrlSchema.default(''),
        youtube: safeUrlSchema.default(''),
      }),
      logoOverrides: z.object({
        lightUrl: safeUrlSchema.default(''),
        darkUrl: safeUrlSchema.default(''),
        emblemUrl: safeUrlSchema.default(''),
      }),
    })
    .partial()
    .optional(),
  stayInfo: z
    .object({
      checkInTime: bilingualSchema,
      checkOutTime: bilingualSchema,
      idProof: bilingualSchema,
      cancellationPolicy: bilingualSchema,
      advancePayment: bilingualSchema,
      parkingInfo: bilingualSchema,
      foodNearby: bilingualSchema,
    })
    .partial()
    .optional(),
  yatraGuide: z
    .object({
      parikramaTips: bilingualSchema,
      darshanLastVerified: z.string().trim().max(40).default(''),
      darshanTimings: z
        .array(
          z.object({
            templeName: bilingualSchema,
            timingText: bilingualSchema,
          })
        )
        .max(20),
      festivals: z
        .array(
          z.object({
            name: bilingualSchema,
            note: bilingualSchema,
          })
        )
        .max(20),
    })
    .partial()
    .optional(),
  howToReach: z
    .object({
      fromMathura: z.object({ distanceText: z.string().trim().max(60).default(''), note: bilingualSchema }),
      fromDelhi: z.object({ distanceText: z.string().trim().max(60).default(''), note: bilingualSchema }),
      fromAgra: z.object({ distanceText: z.string().trim().max(60).default(''), note: bilingualSchema }),
    })
    .partial()
    .optional(),
  faqs: z
    .array(
      z.object({
        question: bilingualSchema,
        answer: bilingualSchema,
      })
    )
    .max(25)
    .optional(),
  guestReviews: z
    .array(
      z.object({
        guestName: z.string().trim().min(2).max(80),
        stayDate: z.string().trim().max(40).default(''),
        quote: bilingualSchema,
        isPublished: z.boolean().default(true),
      })
    )
    .max(20)
    .optional(),
});

router.put('/site-config', requireRole('owner'), async (req, res) => {
  const parsed = siteConfigUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid configuration.' });
    return;
  }

  const config = await SiteConfig.findOne({ singletonKey: 'primary' });
  if (!config) {
    res.status(404).json({ error: 'Site configuration record not found.' });
    return;
  }

  if (parsed.data.content) {
    config.content = { ...config.content, ...parsed.data.content };
  }
  if (parsed.data.settings) {
    config.settings = { ...config.settings, ...parsed.data.settings };
  }
  if (parsed.data.stayInfo) {
    config.stayInfo = { ...config.stayInfo, ...parsed.data.stayInfo };
  }
  if (parsed.data.yatraGuide) {
    config.yatraGuide = { ...config.yatraGuide, ...parsed.data.yatraGuide };
  }
  if (parsed.data.howToReach) {
    config.howToReach = { ...config.howToReach, ...parsed.data.howToReach };
  }
  if (parsed.data.faqs) {
    config.faqs = parsed.data.faqs.filter(
      (f) => (f.question.en || f.question.hi) && (f.answer.en || f.answer.hi)
    );
  }
  if (parsed.data.guestReviews) {
    config.guestReviews = parsed.data.guestReviews.filter(
      (r) => r.guestName && (r.quote.en || r.quote.hi)
    );
  }

  await config.save();
  res.json({ config });
});

export default router;
