import { Router } from 'express';
import { z } from 'zod';
import { authenticate, authorize, AuthenticatedRequest, resolveTenant } from '../middleware/auth';
import { HttpError } from '../middleware/errorHandler';
import {
  ALLOWED_HOMEWORK_MIME_TYPES,
  ALLOWED_IMAGE_MIME_TYPES,
  createUploadUrl,
  isObjectStorageConfigured,
  MAX_HOMEWORK_UPLOAD_BYTES,
  MAX_UPLOAD_BYTES,
  StorageFolder,
} from '../services/storage.service';

const router = Router();
router.use(authenticate, resolveTenant);

const presignSchema = z.object({
  folder: z.enum(['events', 'students', 'gallery', 'branding', 'homework']),
  contentType: z.string().min(1),
  sizeBytes: z.number().int().positive().max(MAX_HOMEWORK_UPLOAD_BYTES, 'File must be under 5 MB').optional(),
});

router.post(
  '/presign-upload',
  authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER'),
  async (req: AuthenticatedRequest, res) => {
    const schoolId = req.tenantSchoolId!;
    const input = presignSchema.parse(req.body);

    const isHomework = input.folder === 'homework';
    const allowedMap = isHomework ? ALLOWED_HOMEWORK_MIME_TYPES : ALLOWED_IMAGE_MIME_TYPES;
    const maxBytes = isHomework ? MAX_HOMEWORK_UPLOAD_BYTES : MAX_UPLOAD_BYTES;

    if (!allowedMap.has(input.contentType)) {
      throw new HttpError(
        400,
        isHomework
          ? 'Only PDF, JPEG, PNG, and WebP files are allowed for homework.'
          : 'Only JPEG, PNG, and WebP images are allowed.'
      );
    }

    if (input.sizeBytes && input.sizeBytes > maxBytes) {
      throw new HttpError(
        400,
        isHomework ? 'Homework attachment must be under 5 MB.' : 'Compressed image must be under 2 MB.'
      );
    }

    if (!isObjectStorageConfigured()) {
      res.json({ mode: 'inline' as const });
      return;
    }

    const result = await createUploadUrl({
      schoolId,
      folder: input.folder as StorageFolder,
      contentType: input.contentType,
    });

    res.json({
      mode: 'r2' as const,
      ...result,
    });
  }
);

export default router;
