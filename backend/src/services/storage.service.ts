import crypto from 'crypto';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

export const ALLOWED_IMAGE_MIME_TYPES = new Map<string, string>([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
]);

export const ALLOWED_HOMEWORK_MIME_TYPES = new Map<string, string>([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
  ['application/pdf', 'pdf'],
]);

export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB after client-side compression
export const MAX_HOMEWORK_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB per homework PDF/image

let cachedClient: S3Client | null = null;

function getR2Config() {
  const accountId = (process.env.R2_ACCOUNT_ID || '').trim();
  const accessKeyId = (process.env.R2_ACCESS_KEY_ID || '').trim();
  const secretAccessKey = (process.env.R2_SECRET_ACCESS_KEY || '').trim();
  const bucket = (process.env.R2_BUCKET_NAME || '').trim();
  const endpoint = (
    process.env.R2_ENDPOINT ||
    (accountId ? `https://${accountId}.r2.cloudflarestorage.com` : '')
  ).trim();

  return { accountId, accessKeyId, secretAccessKey, bucket, endpoint };
}

export function isObjectStorageConfigured(): boolean {
  const cfg = getR2Config();
  return Boolean(cfg.accessKeyId && cfg.secretAccessKey && cfg.bucket && cfg.endpoint);
}

function getClient(): { client: S3Client; bucket: string } {
  const cfg = getR2Config();
  if (!cfg.accessKeyId || !cfg.secretAccessKey || !cfg.bucket || !cfg.endpoint) {
    throw new Error('Object storage (Cloudflare R2) is not configured.');
  }

  if (!cachedClient) {
    cachedClient = new S3Client({
      region: 'auto',
      endpoint: cfg.endpoint,
      credentials: {
        accessKeyId: cfg.accessKeyId,
        secretAccessKey: cfg.secretAccessKey,
      },
    });
  }

  return { client: cachedClient, bucket: cfg.bucket };
}

export type StorageFolder = 'events' | 'students' | 'gallery' | 'branding' | 'homework';

export async function createUploadUrl(params: {
  schoolId: string;
  folder: StorageFolder;
  contentType: string;
  expiresIn?: number;
}): Promise<{ uploadUrl: string; storageKey: string; expiresIn: number }> {
  const allowedMap = params.folder === 'homework' ? ALLOWED_HOMEWORK_MIME_TYPES : ALLOWED_IMAGE_MIME_TYPES;
  const ext = allowedMap.get(params.contentType);
  if (!ext) {
    throw new Error(
      params.folder === 'homework'
        ? 'Unsupported file format. Use PDF, JPEG, PNG, or WebP.'
        : 'Unsupported image format. Use JPEG, PNG, or WebP.'
    );
  }

  const now = new Date();
  const yyyy = now.getUTCFullYear();
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
  const uniqueId = crypto.randomUUID();
  const storageKey = `schools/${params.schoolId}/${params.folder}/${yyyy}/${mm}/${uniqueId}.${ext}`;
  const expiresIn = params.expiresIn ?? 300; // 5 minutes

  const { client, bucket } = getClient();
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: storageKey,
    ContentType: params.contentType,
  });

  const uploadUrl = await getSignedUrl(client, command, { expiresIn });
  return { uploadUrl, storageKey, expiresIn };
}

/**
 * Resolves a stored object key or legacy base64/URL string into a browser-readable URL.
 * Existing data:image/* and http(s):// values pass through untouched for zero-downtime compatibility.
 */
export async function resolveReadUrl(
  storageKey?: string | null,
  legacyData?: string | null,
  expiresIn = 1800 // 30 minutes
): Promise<string> {
  if (storageKey) {
    if (!isObjectStorageConfigured()) {
      return legacyData || '';
    }
    const { client, bucket } = getClient();
    const command = new GetObjectCommand({
      Bucket: bucket,
      Key: storageKey,
    });
    return getSignedUrl(client, command, { expiresIn });
  }
  return legacyData || '';
}

export async function uploadBuffer(params: {
  schoolId: string;
  folder: StorageFolder;
  contentType: string;
  body: Buffer;
}): Promise<{ storageKey: string; sizeBytes: number }> {
  const ext = ALLOWED_IMAGE_MIME_TYPES.get(params.contentType);
  if (!ext) {
    throw new Error('Unsupported image format. Use JPEG, PNG, or WebP.');
  }

  const now = new Date();
  const yyyy = now.getUTCFullYear();
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
  const storageKey = `schools/${params.schoolId}/${params.folder}/${yyyy}/${mm}/${crypto.randomUUID()}.${ext}`;

  const { client, bucket } = getClient();
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: storageKey,
      Body: params.body,
      ContentType: params.contentType,
    })
  );

  return { storageKey, sizeBytes: params.body.byteLength };
}

export async function deleteObject(storageKey?: string | null): Promise<void> {
  if (!storageKey || !isObjectStorageConfigured()) return;
  try {
    const { client, bucket } = getClient();
    await client.send(
      new DeleteObjectCommand({
        Bucket: bucket,
        Key: storageKey,
      })
    );
  } catch (err) {
    console.warn(`Failed to delete R2 object ${storageKey}:`, err);
  }
}

export async function resolveHomeworkAttachment(raw: string): Promise<string> {
  if (raw.startsWith('r2://')) {
    const storageKey = raw.slice('r2://'.length);
    return resolveReadUrl(storageKey, '', 1800);
  }
  return raw;
}

export function isValidSchoolKey(storageKey: string, schoolId: string, folder?: StorageFolder): boolean {
  const prefix = folder ? `schools/${schoolId}/${folder}/` : `schools/${schoolId}/`;
  return storageKey.startsWith(prefix) && !storageKey.includes('..');
}
