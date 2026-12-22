import mongoose, { Schema, type Document } from 'mongoose';

export type EnquiryStatus = 'New' | 'Contacted' | 'Confirmed' | 'Cancelled' | 'Completed';

export interface IEnquiry extends Document {
  fullName: string;
  mobile: string;
  checkIn: Date;
  checkOut: Date;
  roomType: 'ac' | 'non-ac';
  numRooms: number;
  numGuests: number;
  idProofCount: number;
  idProofConsentAt: Date | null;
  specialRequests: string;
  language: 'en' | 'hi';
  status: EnquiryStatus;
  dedupeKey: string;
  dedupeBucket: number;
  ownerNotes: string;
  createdAt: Date;
  updatedAt: Date;
}

const EnquirySchema = new Schema<IEnquiry>(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    mobile: { type: String, required: true, trim: true, maxlength: 20 },
    checkIn: { type: Date, required: true },
    checkOut: { type: Date, required: true },
    roomType: { type: String, enum: ['ac', 'non-ac'], required: true },
    numRooms: { type: Number, required: true, min: 1, max: 27 },
    numGuests: { type: Number, required: true, min: 1, max: 100 },
    idProofCount: { type: Number, default: 0, min: 0, max: 100 },
    idProofConsentAt: { type: Date, default: null },
    specialRequests: { type: String, default: '', trim: true, maxlength: 500 },
    language: { type: String, enum: ['en', 'hi'], default: 'en' },
    status: {
      type: String,
      enum: ['New', 'Contacted', 'Confirmed', 'Cancelled', 'Completed'],
      default: 'New',
      index: true,
    },
    dedupeKey: { type: String, index: true },
    dedupeBucket: { type: Number, index: true },
    ownerNotes: { type: String, default: '', trim: true, maxlength: 500 },
  },
  { timestamps: true }
);

EnquirySchema.index({ createdAt: -1 });
EnquirySchema.index({ dedupeKey: 1, dedupeBucket: 1 }, { unique: true, sparse: true });

export const Enquiry = mongoose.model<IEnquiry>('Enquiry', EnquirySchema);
