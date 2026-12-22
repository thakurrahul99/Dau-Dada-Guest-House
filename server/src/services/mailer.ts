import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

export interface EnquiryEmailPayload {
  enquiryId: string;
  fullName: string;
  mobile: string;
  checkIn: string;
  checkOut: string;
  roomType: 'ac' | 'non-ac';
  numRooms: number;
  numGuests: number;
  specialRequests?: string;
}

export interface MailResult {
  sent: boolean;
  reason?: string;
}

let testOverrideSender: ((payload: EnquiryEmailPayload, to: string) => Promise<void>) | null = null;

export function setMailTransportForTesting(
  fn: ((payload: EnquiryEmailPayload, to: string) => Promise<void>) | null
): void {
  testOverrideSender = fn;
}

export async function sendNewEnquiryNotification(
  payload: EnquiryEmailPayload,
  propertyEmail?: string
): Promise<MailResult> {
  const recipient = env.ownerNotifyEmail || propertyEmail || env.adminEmail;
  if (!recipient) {
    return { sent: false, reason: 'no_recipient' };
  }

  if (testOverrideSender) {
    try {
      await testOverrideSender(payload, recipient);
      return { sent: true };
    } catch (err) {
      return {
        sent: false,
        reason: err instanceof Error ? err.message : 'email_failed',
      };
    }
  }

  if (!env.smtp.host || !env.smtp.user || !env.smtp.pass) {
    return { sent: false, reason: 'smtp_not_configured' };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
      connectionTimeout: 5000,
      greetingTimeout: 5000,
      socketTimeout: 8000,
    });

    const categoryLabel = payload.roomType === 'ac' ? 'AC Room' : 'Non-AC Room';
    const textLines = [
      `New Room Booking Enquiry — Shri Dau Dada Guest House`,
      ``,
      `Enquiry ID: ${payload.enquiryId}`,
      `Guest Name: ${payload.fullName}`,
      `Mobile: ${payload.mobile}`,
      `Check-in: ${payload.checkIn}`,
      `Check-out: ${payload.checkOut}`,
      `Room Category: ${categoryLabel}`,
      `Rooms Requested: ${payload.numRooms}`,
      `Guests: ${payload.numGuests}`,
      payload.specialRequests ? `Special Requests: ${payload.specialRequests}` : '',
      ``,
      `Note: This enquiry is pending owner verification and confirmation. Inventory has not been deducted automatically.`,
    ]
      .filter(Boolean)
      .join('\n');

    await transporter.sendMail({
      from: env.smtp.from || env.smtp.user,
      to: recipient,
      subject: `New Enquiry: ${payload.fullName} (${payload.checkIn} to ${payload.checkOut})`,
      text: textLines,
    });

    return { sent: true };
  } catch (err) {
    if (env.nodeEnv !== 'production') {
      console.warn('[mailer] Notification failed without blocking enquiry save:', err);
    }
    return {
      sent: false,
      reason: err instanceof Error ? err.message : 'send_failed',
    };
  }
}