import mongoose, { Schema, type Document } from 'mongoose';
import type { BilingualField } from './RoomCategory.js';

export type GalleryCategory = 'exterior' | 'rooms' | 'surroundings' | 'amenities';

export interface IGalleryItem extends Document {
  title: BilingualField;
  description: BilingualField;
  category: GalleryCategory;
  imageUrl: string;
  publicId: string;
  isPlaceholder: boolean;
  isPublished: boolean;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const GalleryItemSchema = new Schema<IGalleryItem>(
  {
    title: {
      en: { type: String, required: true, trim: true },
      hi: { type: String, default: '', trim: true },
    },
    description: {
      en: { type: String, default: '', trim: true },
      hi: { type: String, default: '', trim: true },
    },
    category: {
      type: String,
      enum: ['exterior', 'rooms', 'surroundings', 'amenities'],
      default: 'exterior',
    },
    imageUrl: { type: String, required: true, trim: true },
    publicId: { type: String, default: '', trim: true },
    isPlaceholder: { type: Boolean, default: false },
    isPublished: { type: Boolean, default: true },
    displayOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const GalleryItem = mongoose.model<IGalleryItem>('GalleryItem', GalleryItemSchema);
