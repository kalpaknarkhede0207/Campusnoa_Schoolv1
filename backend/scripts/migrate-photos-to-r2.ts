/**
 * One-time migration script: moves legacy base64 EventPhoto.imageData rows
 * from PostgreSQL into Cloudflare R2 and clears imageData to reclaim DB space.
 *
 * Usage:
 *   cd backend
 *   npx tsx scripts/migrate-photos-to-r2.ts
 */
import 'dotenv/config';
import { prisma } from '../src/config/database';
import { isObjectStorageConfigured, uploadBuffer } from '../src/services/storage.service';

async function main() {
  if (!isObjectStorageConfigured()) {
    throw new Error('R2 environment variables are not configured. Set R2_ACCOUNT_ID/R2_ENDPOINT, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, and R2_BUCKET_NAME.');
  }

  const legacyPhotos = await prisma.eventPhoto.findMany({
    where: {
      storageKey: null,
      imageData: { startsWith: 'data:image/' },
    },
    select: {
      id: true,
      schoolId: true,
      imageData: true,
    },
  });

  console.log(`Found ${legacyPhotos.length} legacy base64 EventPhoto row(s) to migrate.`);

  let migrated = 0;
  let failed = 0;

  for (const photo of legacyPhotos) {
    try {
      const match = photo.imageData?.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
      if (!match) {
        console.warn(`[SKIP] ${photo.id}: unrecognized data URL format`);
        continue;
      }

      const [, contentType, base64Body] = match;
      const body = Buffer.from(base64Body, 'base64');

      const { storageKey, sizeBytes } = await uploadBuffer({
        schoolId: photo.schoolId,
        folder: 'events',
        contentType,
        body,
      });

      await prisma.eventPhoto.update({
        where: { id: photo.id },
        data: {
          storageKey,
          sizeBytes,
          imageData: null,
        },
      });

      migrated++;
      console.log(`[OK] ${photo.id} -> ${storageKey} (${Math.round(sizeBytes / 1024)} KB)`);
    } catch (err) {
      failed++;
      console.error(`[FAIL] ${photo.id}:`, err);
    }
  }

  console.log(`Migration finished. Migrated: ${migrated} | Failed: ${failed}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
