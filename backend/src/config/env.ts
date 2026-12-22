import dotenv from 'dotenv';

dotenv.config();

const DEFAULT_DEV_SECRET = 'campusnoa-dev-secret-change-in-production-2026';

export const env = {
  PORT: Number(process.env.PORT || 5001),
  NODE_ENV: process.env.NODE_ENV || 'development',
  DATABASE_URL: process.env.DATABASE_URL || '',
  JWT_SECRET: process.env.JWT_SECRET || DEFAULT_DEV_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:3000',
};

if (env.NODE_ENV === 'production') {
  if (!env.DATABASE_URL) {
    throw new Error('FATAL: DATABASE_URL must be configured in production');
  }
  if (!process.env.JWT_SECRET || env.JWT_SECRET === DEFAULT_DEV_SECRET) {
    throw new Error('FATAL: A strong JWT_SECRET must be set in production');
  }
}
