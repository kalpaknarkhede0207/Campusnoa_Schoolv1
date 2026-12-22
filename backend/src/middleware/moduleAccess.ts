import { NextFunction, Response } from 'express';
import { prisma } from '../config/database';
import { AuthenticatedRequest } from './auth';

/**
 * Enforces both:
 * 1. School-level master toggle (`School.enabledModules[moduleKey]`)
 * 2. Role-level portal toggle (`School.templateConfig.roleModuleAccess[role][moduleKey]`)
 *
 * Defaults to allowed (`true`) when a flag is not explicitly set to `false`
 * so existing schools continue working seamlessly.
 */
export function requirePortalModule(moduleKey: string) {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const schoolId = req.tenantSchoolId || req.user?.schoolId;
      const role = req.user?.role;
      if (!schoolId || !role) {
        next();
        return;
      }

      const school = await prisma.school.findUnique({
        where: { id: schoolId },
        select: { enabledModules: true, templateConfig: true },
      });

      if (!school) {
        next();
        return;
      }

      const enabledModules = school.enabledModules as Record<string, unknown> | null;
      if (enabledModules && typeof enabledModules === 'object' && enabledModules[moduleKey] === false) {
        res.status(403).json({ error: `The "${moduleKey}" module is disabled for this school.` });
        return;
      }

      const cfg = school.templateConfig as Record<string, unknown> | null;
      const roleAccess = cfg?.roleModuleAccess as Record<string, Record<string, unknown>> | undefined;
      if (roleAccess && roleAccess[role] && roleAccess[role][moduleKey] === false) {
        res.status(403).json({ error: `The "${moduleKey}" module is disabled for the ${role} portal.` });
        return;
      }

      next();
    } catch (err) {
      next(err);
    }
  };
}
