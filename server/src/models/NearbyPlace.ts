import mongoose, { Schema, type Document } from 'mongoose';
import type { BilingualField } from './RoomCategory.js';

export interface INearbyPlace extends Document {
  name: BilingualField;
  description: BilingualField;
  distanceText: string;
  isDistanceVerified: boolean;
  mapsUrl: string;
  imageUrl: string;
  publicId: string;
  isPlaceholder: boolean;
  isPublished: boolean;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const NearbyPlaceSchema = new Schema<INearbyPlace>(
  {
    name: {
      en: { type: String, required: true, trim: true },
      hi: { type: String, required: true, trim: true },
    },
    description: {
      en: { type: String, default: '', trim: true },
      hi: { type: String, default: '', trim: true },
    },
    distanceText: { type: String, default: '', trim: true },
    isDistanceVerified: { type: Boolean, default: false },
    mapsUrl: { type: String, default: '', trim: true },
    imageUrl: { type: String, default: '', trim: true },
    publicId: { type: String, default: '', trim: true },
    isPlaceholder: { type: Boolean, default: true },
    isPublished: { type: Boolean, default: true },
    displayOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const NearbyPlace = mongoose.model<INearbyPlace>('NearbyPlace', NearbyPlaceSchema);
