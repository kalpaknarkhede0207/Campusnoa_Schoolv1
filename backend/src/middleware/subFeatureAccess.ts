import { NextFunction, Response } from 'express';
import { prisma } from '../config/database';
import { AuthenticatedRequest } from './auth';

/**
 * Single source of truth for inner-feature toggles set in Template Studio
 * (`School.templateConfig.enabledSubFeatures[moduleKey][featureKey]`).
 * Returns `defaultValue` (true by default) when no explicit override exists.
 */
export function isSubFeatureEnabledFromConfig(
  templateConfig: unknown,
  moduleKey: string,
  featureKey: string,
  defaultValue = true
): boolean {
  if (!templateConfig || typeof templateConfig !== 'object') return defaultValue;
  const cfg = templateConfig as Record<string, unknown>;
  const subMap = cfg.enabledSubFeatures as Record<string, Record<string, boolean>> | undefined;
  const val = subMap?.[moduleKey]?.[featureKey];
  if (typeof val === 'boolean') return val;
  return defaultValue;
}

export async function isSubFeatureEnabled(
  schoolId: string,
  moduleKey: string,
  featureKey: string,
  defaultValue = true
): Promise<boolean> {
  const school = await prisma.school.findUnique({
    where: { id: schoolId },
    select: { templateConfig: true },
  });
  return isSubFeatureEnabledFromConfig(school?.templateConfig, moduleKey, featureKey, defaultValue);
}

export function requireSubFeature(moduleKey: string, featureKey: string, defaultValue = true) {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const schoolId = req.tenantSchoolId;
      if (!schoolId) {
        next();
        return;
      }
      const allowed = await isSubFeatureEnabled(schoolId, moduleKey, featureKey, defaultValue);
      if (!allowed) {
        res.status(403).json({
          error: `This feature (${featureKey}) is disabled for your school in Template Studio.`,
        });
        return;
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}
