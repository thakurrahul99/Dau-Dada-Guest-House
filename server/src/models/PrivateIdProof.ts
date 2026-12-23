import mongoose, { Schema, type Document, type Types } from 'mongoose';

export type PrivateIdType = 'voter_id' | 'driving_licence' | 'passport';
export type PrivateIdSide = 'front' | 'back';
export type PrivateIdProofStorage = 'cloudinary' | 'local';

export interface IPrivateIdProof extends Document {
  tokenHash: string;
  uploadLinkTokenHash: string;
  storageKey: string;
  storage: PrivateIdProofStorage;
  format: string;
  mimeType: string;
  guestNumber: number;
  guestName: string;
  idType: PrivateIdType;
  side: PrivateIdSide;
  enquiryId: Types.ObjectId | null;
  expiresAt: Date;
}

const PrivateIdProofSchema = new Schema<IPrivateIdProof>(
  {
    tokenHash: { type: String, required: true, unique: true, select: false },
    uploadLinkTokenHash: { type: String, required: true, select: false, index: true },
    storageKey: { type: String, required: true, select: false },
    storage: { type: String, enum: ['cloudinary', 'local'], required: true, select: false },
    format: { type: String, required: true, select: false },
    mimeType: { type: String, required: true, select: false },
    guestNumber: { type: Number, required: true, min: 1, max: 100 },
    guestName: { type: String, default: '', trim: true, maxlength: 120 },
    idType: {
      type: String,
      enum: ['voter_id', 'driving_licence', 'passport'],
      required: true,
    },
    side: {
      type: String,
      enum: ['front', 'back'],
      default: 'front',
    },
    enquiryId: { type: Schema.Types.ObjectId, ref: 'Enquiry', default: null, index: true },
    expiresAt: { type: Date, required: true, index: true },
  },
  { timestamps: true }
);

PrivateIdProofSchema.index({ enquiryId: 1, guestNumber: 1, side: 1 });

export const PrivateIdProof = mongoose.model<IPrivateIdProof>(
  'PrivateIdProof',
  PrivateIdProofSchema
);
