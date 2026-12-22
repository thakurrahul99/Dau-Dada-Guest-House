import mongoose, { Schema, type Document } from 'mongoose';
import type { BilingualField } from './RoomCategory.js';

export interface IFacility extends Document {
  key: string;
  title: BilingualField;
  description: BilingualField;
  icon: string;
  isActive: boolean;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const FacilitySchema = new Schema<IFacility>(
  {
    key: { type: String, required: true, unique: true, trim: true },
    title: {
      en: { type: String, required: true, trim: true },
      hi: { type: String, required: true, trim: true },
    },
    description: {
      en: { type: String, default: '', trim: true },
      hi: { type: String, default: '', trim: true },
    },
    icon: { type: String, default: 'check', trim: true },
    isActive: { type: Boolean, default: true },
    displayOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const Facility = mongoose.model<IFacility>('Facility', FacilitySchema);
