import { Router } from 'express';
import { z } from 'zod';
import { authenticate, authorize, AuthenticatedRequest, resolveTenant } from '../middleware/auth';
import { HttpError } from '../middleware/errorHandler';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  createUploadUrl,
  isObjectStorageConfigured,
  MAX_UPLOAD_BYTES,
  StorageFolder,
} from '../services/storage.service';

const router = Router();
router.use(authenticate, resolveTenant);

const presignSchema = z.object({
  folder: z.enum(['events', 'students', 'gallery', 'branding']),
  contentType: z.string().min(1),
  sizeBytes: z.number().int().positive().max(MAX_UPLOAD_BYTES, 'Compressed image must be under 2 MB').optional(),
});

router.post(
  '/presign-upload',
  authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER'),
  async (req: AuthenticatedRequest, res) => {
    const schoolId = req.tenantSchoolId!;
    const input = presignSchema.parse(req.body);

    if (!ALLOWED_IMAGE_MIME_TYPES.has(input.contentType)) {
      throw new HttpError(400, 'Only JPEG, PNG, and WebP images are allowed.');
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
