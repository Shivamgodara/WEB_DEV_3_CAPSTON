import crypto from 'node:crypto';
import path from 'node:path';
import multer from 'multer';
import { UPLOADS_EVENTS_DIR, ensureDirectories } from '../utils/fileHelper.ts';
import { AppError } from './errorMiddleware.ts';

ensureDirectories();

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    ensureDirectories();
    cb(null, UPLOADS_EVENTS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext) ? ext : '.jpg';
    const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
    cb(null, `event-${uniqueSuffix}${safeExt}`);
  },
});

const allowedMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

export const uploadEventImage = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
  },
  fileFilter: (_req, file, cb) => {
    if (!allowedMimeTypes.has(file.mimetype)) {
      cb(new AppError('Only JPEG, PNG, and WebP images are supported.', 400));
      return;
    }
    cb(null, true);
  },
});
