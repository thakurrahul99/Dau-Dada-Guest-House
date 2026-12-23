import mongoose, { Schema, type Document, type Types } from 'mongoose';

export type IdAccessAction =
  | 'view_list'
  | 'view_file'
  | 'verify'
  | 'request_reupload'
  | 'delete'
  | 'auto_delete'
  | 'cancel_delete';

export interface IIdAccessLog extends Document {
  enquiryId: Types.ObjectId;
  proofId: Types.ObjectId | null;
  adminId: Types.ObjectId | null;
  adminEmail: string;
  action: IdAccessAction;
  createdAt: Date;
}

const IdAccessLogSchema = new Schema<IIdAccessLog>(
  {
    enquiryId: { type: Schema.Types.ObjectId, ref: 'Enquiry', required: true, index: true },
    proofId: { type: Schema.Types.ObjectId, ref: 'PrivateIdProof', default: null },
    adminId: { type: Schema.Types.ObjectId, ref: 'AdminUser', default: null },
    adminEmail: { type: String, required: true, trim: true, maxlength: 120 },
    action: {
      type: String,
      enum: [
        'view_list',
        'view_file',
        'verify',
        'request_reupload',
        'delete',
        'auto_delete',
        'cancel_delete',
      ],
      required: true,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

IdAccessLogSchema.index({ enquiryId: 1, createdAt: -1 });

export const IdAccessLog = mongoose.model<IIdAccessLog>('IdAccessLog', IdAccessLogSchema);
