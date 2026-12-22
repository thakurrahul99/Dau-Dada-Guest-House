import { v2 as cloudinary, type UploadApiResponse } from 'cloudinary';
import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { env } from './env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');
export const PRIVATE_ID_PROOFS_DIR = path.resolve(__dirname, '../../private-uploads/id-proofs');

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

/**
 * Verifies actual file magic bytes against the declared MIME type so spoofed
 * non-image payloads (e.g., HTML/SVG/executables renamed as .jpg) are rejected.
 */
export function hasValidImageMagicBytes(buffer: Buffer, mimetype: string): boolean {
  if (!buffer || buffer.length < 12) return false;

  switch (mimetype) {
    case 'image/jpeg':
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case 'image/png':
      return (
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47 &&
        buffer[4] === 0x0d &&
        buffer[5] === 0x0a &&
        buffer[6] === 0x1a &&
        buffer[7] === 0x0a
      );
    case 'image/webp':
      return (
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    case 'image/avif': {
      if (buffer.subarray(4, 8).toString('ascii') !== 'ftyp') return false;
      const brand = buffer.subarray(8, 12).toString('ascii');
      return brand === 'avif' || brand === 'avis' || brand === 'mif1';
    }
    default:
      return false;
  }
}

export async function compressUploadedImage(buffer: Buffer, mimetype: string): Promise<Buffer> {
  const pipeline = sharp(buffer).rotate().resize({
    width: 1920,
    withoutEnlargement: true,
  });

  switch (mimetype) {
    case 'image/png':
      return pipeline.png({ compressionLevel: 9, palette: true }).toBuffer();
    case 'image/webp':
      return pipeline.webp({ quality: 82 }).toBuffer();
    case 'image/avif':
      return pipeline.avif({ quality: 68 }).toBuffer();
    case 'image/jpeg':
    default:
      return pipeline.jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  }
}

export async function uploadImageBuffer(
  buffer: Buffer,
  mimetype: string,
  subfolder = 'general'
): Promise<UploadedImageResult> {
  const ext = MIME_TO_EXT[mimetype];
  if (!ext) {
    throw new Error('Unsupported image format. Allowed: JPEG, PNG, WebP, AVIF.');
  }
  if (!hasValidImageMagicBytes(buffer, mimetype)) {
    throw new Error('Uploaded file content does not match a valid JPEG, PNG, WebP, or AVIF image.');
  }

  const processedBuffer = await compressUploadedImage(buffer, mimetype);

  if (isCloudinaryConfigured) {
    const result = await new Promise<UploadApiResponse>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: `${env.cloudinary.folder}/${subfolder}`,
          resource_type: 'image',
          allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'avif'],
          transformation: [{ width: 1920, crop: 'limit', quality: 'auto', fetch_format: 'auto' }],
        },
        (err, res) => {
          if (err || !res) return reject(err || new Error('Cloudinary upload failed.'));
          resolve(res);
        }
      );
      stream.end(processedBuffer);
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
  await fs.writeFile(path.join(targetDir, filename), processedBuffer);

  return {
    url: `/uploads/${subfolder}/${filename}`,
    publicId: `local:${subfolder}/${filename}`,
    storage: 'local',
  };
}

export interface PrivateIdProofAsset {
  storageKey: string;
  storage: 'cloudinary' | 'local';
  format: string;
  mimeType: string;
}

export async function uploadPrivateIdProofBuffer(
  buffer: Buffer,
  mimetype: string
): Promise<PrivateIdProofAsset> {
  const ext = MIME_TO_EXT[mimetype];
  if (!ext) {
    throw new Error('Unsupported image format. Allowed: JPEG, PNG, WebP, AVIF.');
  }
  if (!hasValidImageMagicBytes(buffer, mimetype)) {
    throw new Error('Uploaded file content does not match a valid JPEG, PNG, WebP, or AVIF image.');
  }
  let metadata: sharp.Metadata;
  try {
    metadata = await sharp(buffer, { limitInputPixels: 64_000_000 }).metadata();
  } catch (error) {
    throw new Error('Unsupported image format. The identity image could not be decoded.', {
      cause: error,
    });
  }
  const expectedFormats: Record<string, readonly string[]> = {
    'image/jpeg': ['jpeg'],
    'image/png': ['png'],
    'image/webp': ['webp'],
    'image/avif': ['avif', 'heif'],
  };
  if (
    !metadata.width ||
    !metadata.height ||
    !expectedFormats[mimetype]?.includes(metadata.format || '')
  ) {
    throw new Error('Unsupported image format. The identity image content does not match its type.');
  }
  if (env.nodeEnv === 'production' && !isCloudinaryConfigured) {
    throw new Error('Private identity document storage is not configured.');
  }

  const storageKey = crypto.randomUUID();
  const format = ext.slice(1);

  if (isCloudinaryConfigured && env.nodeEnv !== 'test') {
    const result = await new Promise<UploadApiResponse>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: `${env.cloudinary.folder}/private-id-proofs`,
          public_id: storageKey,
          resource_type: 'image',
          type: 'authenticated',
          allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'avif'],
          overwrite: false,
          unique_filename: false,
        },
        (err, res) => {
          if (err || !res) return reject(err || new Error('Private image upload failed.'));
          resolve(res);
        }
      );
      stream.end(buffer);
    });

    return {
      storageKey: result.public_id,
      storage: 'cloudinary',
      format: result.format,
      mimeType: mimetype,
    };
  }

  await fs.mkdir(PRIVATE_ID_PROOFS_DIR, { recursive: true });
  const filename = `${storageKey}${ext}`;
  await fs.writeFile(path.join(PRIVATE_ID_PROOFS_DIR, filename), buffer, { flag: 'wx' });

  return {
    storageKey: filename,
    storage: 'local',
    format,
    mimeType: mimetype,
  };
}

export function getPrivateIdProofDownloadUrl(storageKey: string, format: string): string {
  if (!isCloudinaryConfigured) {
    throw new Error('Private identity document storage is not configured.');
  }
  return cloudinary.utils.private_download_url(storageKey, format, {
    resource_type: 'image',
    type: 'authenticated',
    expires_at: Math.floor(Date.now() / 1000) + 5 * 60,
    attachment: true,
  });
}

export function getPrivateIdProofPath(storageKey: string): string {
  if (!/^[0-9a-f-]{36}\.(jpg|png|webp|avif)$/i.test(storageKey)) {
    throw new Error('Invalid private identity document storage key.');
  }
  return path.join(PRIVATE_ID_PROOFS_DIR, storageKey);
}

export async function deletePrivateIdProofAsset(
  storage: 'cloudinary' | 'local',
  storageKey: string
): Promise<void> {
  if (storage === 'cloudinary') {
    if (!isCloudinaryConfigured) {
      throw new Error('Cloudinary is required to delete this private identity document.');
    }
    const result = await cloudinary.uploader.destroy(storageKey, {
      resource_type: 'image',
      type: 'authenticated',
    });
    if (result.result !== 'ok' && result.result !== 'not found') {
      throw new Error(`Cloudinary did not delete the private identity document (${result.result}).`);
    }
    return;
  }

  const fullPath = getPrivateIdProofPath(storageKey);
  try {
    await fs.unlink(fullPath);
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT') {
      return;
    }
    throw error;
  }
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
