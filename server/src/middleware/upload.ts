import multer from 'multer';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
]);

const ALLOWED_ID_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(new Error('Invalid file type. Only JPEG, PNG, WebP, and AVIF images are allowed.'));
      return;
    }
    cb(null, true);
  },
});

export const idProofUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_ID_MIME_TYPES.has(file.mimetype)) {
      cb(new Error('Invalid file type. Only JPEG, PNG, and WebP images are allowed for ID documents.'));
      return;
    }
    cb(null, true);
  },
});
