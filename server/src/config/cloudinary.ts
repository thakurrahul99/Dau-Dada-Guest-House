import { v2 as cloudinary } from 'cloudinary';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { env } from './env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');

export const isCloudinaryConfigured = Boolean(
  env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret
);

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
}

export interface UploadedImageResult {
  url: string;
  publicId: string;
  storage: 'cloudinary' | 'local';
}

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/avif': '.avif',
};

export async function uploadImageBuffer(
  buffer: Buffer,
  mimetype: string,
  subfolder = 'general'
): Promise<UploadedImageResult> {
  const ext = MIME_TO_EXT[mimetype];
  if (!ext) {
    throw new Error('Unsupported image format. Allowed: JPEG, PNG, WebP, AVIF.');
  }

  if (isCloudinaryConfigured) {
    const result = await new Promise<{ secure_url: string; public_id: string }>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: `${env.cloudinary.folder}/${subfolder}`,
          resource_type: 'image',
          transformation: [{ quality: 'auto', fetch_format: 'auto' }],
        },
        (err, res) => {
          if (err || !res) return reject(err || new Error('Cloudinary upload failed.'));
          resolve(res);
        }
      );
      stream.end(buffer);
    });

    return {
      url: result.secure_url,
      publicId: result.public_id,
      storage: 'cloudinary',
    };
  }

  // Local development fallback when Cloudinary credentials are not yet configured
  const targetDir = path.join(UPLOADS_DIR, subfolder);
  await fs.mkdir(targetDir, { recursive: true });
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
  await fs.writeFile(path.join(targetDir, filename), buffer);

  return {
    url: `/uploads/${subfolder}/${filename}`,
    publicId: `local:${subfolder}/${filename}`,
    storage: 'local',
  };
}

export async function deleteUploadedImage(publicId?: string): Promise<void> {
  if (!publicId) return;

  if (publicId.startsWith('local:')) {
    const relative = publicId.slice('local:'.length);
    const fullPath = path.resolve(UPLOADS_DIR, relative);
    // Ensure deletion stays strictly within UPLOADS_DIR
    if (fullPath.startsWith(UPLOADS_DIR)) {
      await fs.unlink(fullPath).catch(() => undefined);
    }
    return;
  }

  if (isCloudinaryConfigured && !publicId.startsWith('placeholder:')) {
    await cloudinary.uploader.destroy(publicId).catch(() => undefined);
  }
}
