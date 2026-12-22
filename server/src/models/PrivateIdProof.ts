import mongoose, { Schema, type Document, type Types } from 'mongoose';

export type PrivateIdType = 'masked_aadhaar' | 'passport' | 'national_id' | 'other';
export type PrivateIdProofStorage = 'cloudinary' | 'local';

export interface IPrivateIdProof extends Document {
  tokenHash: string;
  storageKey: string;
  storage: PrivateIdProofStorage;
  format: string;
  mimeType: string;
  guestNumber: number;
  idType: PrivateIdType;
  enquiryId: Types.ObjectId | null;
  expiresAt: Date;
}

const PrivateIdProofSchema = new Schema<IPrivateIdProof>(
  {
    tokenHash: { type: String, required: true, unique: true, select: false },
    storageKey: { type: String, required: true, select: false },
    storage: { type: String, enum: ['cloudinary', 'local'], required: true, select: false },
    format: { type: String, required: true, select: false },
    mimeType: { type: String, required: true, select: false },
    guestNumber: { type: Number, required: true, min: 1, max: 100 },
    idType: {
      type: String,
      enum: ['masked_aadhaar', 'passport', 'national_id', 'other'],
      required: true,
    },
    enquiryId: { type: Schema.Types.ObjectId, ref: 'Enquiry', default: null, index: true },
    expiresAt: { type: Date, required: true, index: true },
  },
  { timestamps: true }
);

PrivateIdProofSchema.index({ enquiryId: 1, guestNumber: 1 });

export const PrivateIdProof = mongoose.model<IPrivateIdProof>(
  'PrivateIdProof',
  PrivateIdProofSchema
);
