import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Load server/.env first, then root .env if present
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const isProd = process.env.NODE_ENV === 'production';

function resolveCookieSameSite(): 'lax' | 'none' | 'strict' {
  const raw = (process.env.COOKIE_SAME_SITE || '').toLowerCase();
  if (raw === 'none' || raw === 'lax' || raw === 'strict') return raw;
  // Default to 'none' in production when frontend & backend are split (e.g. Vercel + Render)
  return isProd ? 'none' : 'lax';
}

const FORBIDDEN_ADMIN_PASSWORDS = new Set([
  'changeme@braj2026!',
  'password',
  'password123',
  'password@123',
  'admin123',
  'admin@123456',
  '123456789012',
  'qwertyuiop12',
]);

export function validateAdminPasswordStrength(password: string): string | null {
  if (!password || password.length < 12) {
    return 'Password must be at least 12 characters long.';
  }
  if (password.length > 128) {
    return 'Password must be at most 128 characters long.';
  }
  if (FORBIDDEN_ADMIN_PASSWORDS.has(password.trim().toLowerCase())) {
    return 'This password is a known default or too common. Choose a unique passphrase.';
  }
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasDigitOrSymbol = /[\d\W_]/.test(password);
  if (!hasLower || !hasUpper || !hasDigitOrSymbol) {
    return 'Password must include uppercase letters, lowercase letters, and at least one number or symbol.';
  }
  return null;
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 5000),
  clientOrigin: process.env.CLIENT_ORIGIN || (isProd ? '' : 'http://localhost:5173'),
  siteUrl: (process.env.SITE_URL || '').replace(/\/$/, ''),
  cookieSameSite: resolveCookieSameSite(),
  mongodbUri: process.env.MONGODB_URI || '',
  useMemoryDb: process.env.USE_MEMORY_DB !== 'false',
  jwtSecret:
    process.env.JWT_SECRET ||
    (isProd ? '' : 'dev-only-shri-dau-dada-secret-change-in-prod'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  adminEmail: (
    process.env.ADMIN_EMAIL || (isProd ? '' : 'owner@shridaudadagh.in')
  ).toLowerCase(),
  adminName: process.env.ADMIN_NAME || 'Guest House Owner',
  adminPassword: process.env.ADMIN_PASSWORD || '',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    folder: process.env.CLOUDINARY_FOLDER || 'shri-dau-dada-guesthouse',
  },
  ownerNotifyEmail: (process.env.OWNER_NOTIFY_EMAIL || '').trim(),
  smtp: {
    host: (process.env.SMTP_HOST || '').trim(),
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    user: (process.env.SMTP_USER || '').trim(),
    pass: process.env.SMTP_PASS || '',
    from: (process.env.SMTP_FROM || '').trim(),
  },
};

export function assertProdEnv(): void {
  if (env.nodeEnv !== 'production') return;

  if (!env.jwtSecret || env.jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must be set to at least 32 characters in production.');
  }
  if (!env.mongodbUri) {
    throw new Error('MONGODB_URI must be configured in production.');
  }
  if (!env.clientOrigin || env.clientOrigin.includes('*')) {
    throw new Error('CLIENT_ORIGIN must list explicit allowed origin(s) in production.');
  }
  if (!env.adminEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(env.adminEmail)) {
    throw new Error('ADMIN_EMAIL must be explicitly configured with a valid email in production.');
  }
  const passwordIssue = validateAdminPasswordStrength(env.adminPassword);
  if (passwordIssue) {
    throw new Error(`ADMIN_PASSWORD is invalid in production: ${passwordIssue}`);
  }
  if (!env.cloudinary.cloudName || !env.cloudinary.apiKey || !env.cloudinary.apiSecret) {
    throw new Error('Cloudinary must be configured in production for private identity document storage.');
  }
}
