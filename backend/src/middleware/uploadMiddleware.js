import multer from 'multer';
import path from 'path';
import { env } from '../config/env.js';

const ALLOWED_EXTENSIONS = new Set(['.csv', '.xlsx', '.xls']);
const ALLOWED_MIME_TYPES = new Set([
  'text/csv',
  'application/csv',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/plain',
  'application/octet-stream', // Some browsers/OS send octet-stream for CSV/XLSX; signature check enforces actual type
]);

const storage = multer.memoryStorage();

export const uploadDatasetMiddleware = multer({
  storage,
  limits: {
    fileSize: env.MAX_FILE_SIZE_MB * 1024 * 1024,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      const err = new Error('Only .csv, .xlsx, and .xls files are allowed.');
      err.statusCode = 400;
      return cb(err);
    }

    if (file.mimetype && !ALLOWED_MIME_TYPES.has(file.mimetype)) {
      const err = new Error(`Unsupported MIME type: ${file.mimetype}`);
      err.statusCode = 400;
      return cb(err);
    }

    cb(null, true);
  },
}).single('file');

/**
 * Validates file magic bytes / signature against the declared extension.
 */
export function validateFileSignature(buffer, ext) {
  if (!buffer || buffer.length < 4) {
    return { valid: false, reason: 'File is empty or too small to be valid.' };
  }

  if (ext === '.xlsx') {
    // ZIP/OOXML magic bytes: PK\x03\x04 or PK\x05\x06 (empty zip)
    const isZip =
      buffer[0] === 0x50 &&
      buffer[1] === 0x4b &&
      (buffer[2] === 0x03 || buffer[2] === 0x05) &&
      (buffer[3] === 0x04 || buffer[3] === 0x06);
    if (!isZip) {
      return { valid: false, reason: 'Invalid XLSX file signature.' };
    }
    return { valid: true };
  }

  if (ext === '.xls') {
    // OLE2 Compound Document magic bytes: D0 CF 11 E0 A1 B1 1A E1
    const ole2 = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
    const matchesOle2 =
      buffer.length >= 8 && ole2.every((byte, idx) => buffer[idx] === byte);
    if (!matchesOle2) {
      return { valid: false, reason: 'Invalid XLS file signature.' };
    }
    return { valid: true };
  }

  if (ext === '.csv') {
    // Reject binary files disguised as .csv (check for null bytes in first 4KB)
    const sample = buffer.subarray(0, Math.min(buffer.length, 4096));
    if (sample.includes(0x00)) {
      return { valid: false, reason: 'Binary content detected in CSV file.' };
    }
    return { valid: true };
  }

  return { valid: false, reason: 'Unsupported file extension.' };
}
