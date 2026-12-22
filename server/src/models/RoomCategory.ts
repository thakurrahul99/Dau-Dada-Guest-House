import mongoose, { Schema, type Document } from 'mongoose';

export const MAX_PROPERTY_ROOMS = 27;

export interface BilingualField {
  en: string;
  hi: string;
}

export interface RoomImage {
  url: string;
  publicId: string;
  isPlaceholder: boolean;
  alt: BilingualField;
}

export interface IRoomCategory extends Document {
  slug: 'ac' | 'non-ac';
  name: BilingualField;
  description: BilingualField;
  pricePerNight: number | null;
  totalCount: number;
  availableCount: number;
  bookedCount: number;
  maintenanceCount: number;
  availabilityStatus: 'available' | 'limited' | 'booked' | 'maintenance';
  amenities: BilingualField[];
  images: RoomImage[];
  displayOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const BilingualSchema = new Schema<BilingualField>(
  {
    en: { type: String, default: '', trim: true },
    hi: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const RoomImageSchema = new Schema<RoomImage>(
  {
    url: { type: String, required: true, trim: true },
    publicId: { type: String, default: '', trim: true },
    isPlaceholder: { type: Boolean, default: false },
    alt: { type: BilingualSchema, default: () => ({ en: '', hi: '' }) },
  },
  { _id: false }
);

const RoomCategorySchema = new Schema<IRoomCategory>(
  {
    slug: {
      type: String,
      enum: ['ac', 'non-ac'],
      required: true,
      unique: true,
    },
    name: {
      type: BilingualSchema,
      required: true,
    },
    description: {
      type: BilingualSchema,
      required: true,
    },
    pricePerNight: {
      type: Number,
      default: null,
      min: 0,
    },
    totalCount: {
      type: Number,
      default: 0,
      min: 0,
      max: MAX_PROPERTY_ROOMS,
    },
    availableCount: {
      type: Number,
      default: 0,
      min: 0,
      max: MAX_PROPERTY_ROOMS,
    },
    bookedCount: {
      type: Number,
      default: 0,
      min: 0,
      max: MAX_PROPERTY_ROOMS,
    },
    maintenanceCount: {
      type: Number,
      default: 0,
      min: 0,
      max: MAX_PROPERTY_ROOMS,
    },
    availabilityStatus: {
      type: String,
      enum: ['available', 'limited', 'booked', 'maintenance'],
      default: 'available',
    },
    amenities: {
      type: [BilingualSchema],
      default: [],
    },
    images: {
      type: [RoomImageSchema],
      default: [],
    },
    displayOrder: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export const RoomCategory = mongoose.model<IRoomCategory>('RoomCategory', RoomCategorySchema);
