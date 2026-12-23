import crypto from 'node:crypto';
import type { Types } from 'mongoose';
import { env } from '../config/env.js';
import { Enquiry } from '../models/Enquiry.js';
import { PrivateIdProof } from '../models/PrivateIdProof.js';
import { IdAccessLog, type IdAccessAction } from '../models/IdAccessLog.js';
import { deletePrivateIdProofAsset } from '../config/cloudinary.js';

export const ID_UPLOAD_TOKEN_TTL_MS = 48 * 60 * 60 * 1000;

export function hashIdUploadToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function generateIdUploadToken(now = new Date()): {
  rawToken: string;
  tokenHash: string;
  expiresAt: Date;
} {
  const rawToken = crypto.randomBytes(32).toString('base64url');
  return {
    rawToken,
    tokenHash: hashIdUploadToken(rawToken),
    expiresAt: new Date(now.getTime() + ID_UPLOAD_TOKEN_TTL_MS),
  };
}

export function getPublicSiteBaseUrl(): string {
  if (env.siteUrl) return env.siteUrl.replace(/\/$/, '');
  if (env.clientOrigin) {
    const firstOrigin = env.clientOrigin.split(',')[0]?.trim() || '';
    if (firstOrigin) return firstOrigin.replace(/\/$/, '');
  }
  return '';
}

export function buildIdUploadUrl(rawToken: string): string {
  const base = getPublicSiteBaseUrl();
  const path = `/upload-id/${encodeURIComponent(rawToken)}`;
  return base ? `${base}${path}` : path;
}

export function formatGuestWhatsAppNumber(mobile: string): string {
  const digits = mobile.replace(/[^\d]/g, '');
  if (digits.length === 10) return `91${digits}`;
  if (digits.startsWith('91') && digits.length === 12) return digits;
  return digits;
}

export function buildGuestIdWhatsAppMessage(params: {
  guestName: string;
  language: 'en' | 'hi';
  uploadUrl: string;
}): string {
  const name = params.guestName.trim() || 'Guest';
  if (params.language === 'hi') {
    return `नमस्ते ${name}, श्री दाऊ दादा गेस्ट हाउस में आपकी बुकिंग कन्फर्म हो गई है। कृपया अपने और साथ आने वाले अतिथियों के पहचान पत्र इस सुरक्षित लिंक (48 घंटे तक मान्य) पर अपलोड करें: ${params.uploadUrl}`;
  }
  return `Namaste ${name}, your booking at Shri Dau Dada Guest House is confirmed. Please upload ID proof for yourself and the guests with you using this secure link (valid for 48 hours): ${params.uploadUrl}`;
}

export function buildGuestIdWhatsAppUrl(params: {
  mobile: string;
  guestName: string;
  language: 'en' | 'hi';
  uploadUrl: string;
}): { whatsappMessage: string; whatsappUrl: string } {
  const whatsappMessage = buildGuestIdWhatsAppMessage(params);
  const waNumber = formatGuestWhatsAppNumber(params.mobile);
  const whatsappUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(whatsappMessage)}`;
  return { whatsappMessage, whatsappUrl };
}

export async function deleteEnquiryIdProofs(params: {
  enquiryId: string | Types.ObjectId;
  action: Extract<IdAccessAction, 'delete' | 'auto_delete' | 'cancel_delete'>;
  adminId?: string | Types.ObjectId | null;
  adminEmail?: string;
}): Promise<number> {
  const proofs = await PrivateIdProof.find({ enquiryId: params.enquiryId })
    .select('+storageKey +storage')
    .lean();

  let deletedCount = 0;
  for (const proof of proofs) {
    await deletePrivateIdProofAsset(proof.storage, proof.storageKey);
    await PrivateIdProof.deleteOne({ _id: proof._id });
    deletedCount += 1;
  }

  if (deletedCount > 0) {
    await Enquiry.updateOne(
      { _id: params.enquiryId },
      {
        $set: {
          idProofCount: 0,
          idProofDeletedAt: new Date(),
        },
      }
    );
    await IdAccessLog.create({
      enquiryId: params.enquiryId,
      proofId: null,
      adminId: params.adminId ?? null,
      adminEmail: params.adminEmail || 'system-retention',
      action: params.action,
    });
  }

  return deletedCount;
}
