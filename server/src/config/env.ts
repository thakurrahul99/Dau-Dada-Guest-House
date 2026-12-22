import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Load server/.env first, then root .env if present
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

function resolveCookieSameSite(): 'lax' | 'none' | 'strict' {
  const raw = (process.env.COOKIE_SAME_SITE || '').toLowerCase();
  if (raw === 'none' || raw === 'lax' || raw === 'strict') return raw;
  // Default to 'none' in production when frontend & backend are split (e.g. Vercel + Render)
  return process.env.NODE_ENV === 'production' ? 'none' : 'lax';
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 5000),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  siteUrl: (process.env.SITE_URL || '').replace(/\/$/, ''),
  cookieSameSite: resolveCookieSameSite(),
  mongodbUri: process.env.MONGODB_URI || '',
  useMemoryDb: process.env.USE_MEMORY_DB !== 'false',
  jwtSecret:
    process.env.JWT_SECRET ||
    (process.env.NODE_ENV === 'production'
      ? ''
      : 'dev-only-shri-dau-dada-secret-change-in-prod'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  adminEmail: (process.env.ADMIN_EMAIL || 'owner@shridaudadagh.in').toLowerCase(),
  adminName: process.env.ADMIN_NAME || 'Guest House Owner',
  adminPassword: process.env.ADMIN_PASSWORD || 'ChangeMe@Braj2026!',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    folder: process.env.CLOUDINARY_FOLDER || 'shri-dau-dada-guesthouse',
  },
};

export function assertProdEnv(): void {
  if (env.nodeEnv === 'production') {
    if (!env.jwtSecret || env.jwtSecret.length < 32) {
      throw new Error('JWT_SECRET must be set to at least 32 characters in production.');
    }
    if (!env.mongodbUri) {
      throw new Error('MONGODB_URI must be configured in production.');
    }
  }
}
