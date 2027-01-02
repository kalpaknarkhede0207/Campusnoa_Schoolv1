import { NextFunction, Response } from 'express';
import { prisma } from '../config/database';
import { AuthenticatedRequest } from './auth';
import { HttpError } from './errorHandler';

/**
 * Allows standard roles immediately. For TEACHER, checks whether the active school
 * has delegated `delegationKey` inside `School.templateConfig.teacherDelegatedModules`.
 */
export function authorizeOrDelegated(delegationKey: string, ...allowedRoles: string[]) {
  return async (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
    try {
      const role = req.user?.role;
      if (!role) {
        next(new HttpError(401, 'Authentication required'));
        return;
      }

      if (allowedRoles.includes(role)) {
        next();
        return;
      }

      if (role === 'TEACHER' && req.tenantSchoolId) {
        const school = await prisma.school.findUnique({
          where: { id: req.tenantSchoolId },
          select: { templateConfig: true },
        });
        const cfg =
          school?.templateConfig && typeof school.templateConfig === 'object'
            ? (school.templateConfig as Record<string, unknown>)
            : null;
        const delegated =
          cfg?.teacherDelegatedModules && typeof cfg.teacherDelegatedModules === 'object'
            ? (cfg.teacherDelegatedModules as Record<string, boolean>)
            : null;

        if (delegated && delegated[delegationKey] === true) {
          next();
          return;
        }
      }

      next(new HttpError(403, 'This module is not delegated to teachers for your school.'));
    } catch (err) {
      next(err);
    }
  };
}
