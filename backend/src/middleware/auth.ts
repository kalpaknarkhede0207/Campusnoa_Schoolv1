import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { UserRole } from '@prisma/client';
import { env } from '../config/env';
import { prisma } from '../config/database';

export interface AuthPayload {
  userId: string;
  email: string;
  fullName: string;
  role: UserRole;
  schoolId: string | null;
  staffId?: string | null;
  studentId?: string | null;
  siblingGroupCode?: string | null;
  assignedBusRouteId?: string | null;
}

export interface AssignedClass {
  className: string;
  section: string;
  subject: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthPayload;
  tenantSchoolId?: string;
  teacherStaffId?: string;
  assignedClasses?: AssignedClass[];
  targetStudentId?: string;
}

export function signToken(payload: AuthPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

export function authenticate(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const token = authHeader.slice(7);
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as AuthPayload;
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export function authorize(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({ error: 'Insufficient permissions for this action' });
      return;
    }
    next();
  };
}

export function resolveTenant(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const requestedSchoolId =
    (req.headers['x-school-id'] as string | undefined) ||
    (req.query.schoolId as string | undefined);

  if (req.user.role === 'SUPER_ADMIN') {
    const effectiveId = requestedSchoolId || req.user.schoolId;
    if (!effectiveId) {
      res.status(400).json({ error: 'x-school-id header is required for super admin tenant queries' });
      return;
    }
    req.tenantSchoolId = effectiveId;
    next();
    return;
  }

  if (!req.user.schoolId) {
    res.status(403).json({ error: 'User is not bound to any school tenant' });
    return;
  }

  if (requestedSchoolId && requestedSchoolId !== req.user.schoolId) {
    res.status(403).json({ error: 'Cross-tenant access is forbidden' });
    return;
  }

  req.tenantSchoolId = req.user.schoolId;
  next();
}

export async function resolveTeacherScope(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!req.user || !req.tenantSchoolId) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  if (!req.user.staffId) {
    res.status(403).json({ error: 'Teacher staff profile is not linked' });
    return;
  }

  const staff = await prisma.staff.findFirst({
    where: { id: req.user.staffId, schoolId: req.tenantSchoolId, isActive: true },
  });
  if (!staff) {
    res.status(403).json({ error: 'Teacher staff record not found in active school' });
    return;
  }

  req.teacherStaffId = staff.id;
  req.assignedClasses = Array.isArray(staff.assignedClasses)
    ? (staff.assignedClasses as unknown as AssignedClass[])
    : [];
  next();
}

export async function resolveStudentScope(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!req.user || !req.tenantSchoolId) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const requestedStudentId =
    (req.headers['x-student-id'] as string | undefined) ||
    (req.query.studentId as string | undefined);

  if (req.user.role === 'STUDENT') {
    if (!req.user.studentId) {
      res.status(403).json({ error: 'Student profile is not linked' });
      return;
    }
    if (requestedStudentId && requestedStudentId !== req.user.studentId) {
      res.status(403).json({ error: 'Students can only access their own record' });
      return;
    }
    req.targetStudentId = req.user.studentId;
    next();
    return;
  }

  if (req.user.role === 'PARENT') {
    const primaryStudent = req.user.studentId
      ? await prisma.student.findFirst({
          where: { id: req.user.studentId, schoolId: req.tenantSchoolId },
        })
      : null;

    if (!primaryStudent) {
      res.status(403).json({ error: 'Parent account is not linked to any student' });
      return;
    }

    const targetId = requestedStudentId || primaryStudent.id;
    if (targetId === primaryStudent.id) {
      req.targetStudentId = primaryStudent.id;
      next();
      return;
    }

    const target = await prisma.student.findFirst({
      where: { id: targetId, schoolId: req.tenantSchoolId, isActive: true },
    });

    const sameGroup =
      Boolean(primaryStudent.siblingGroupCode) &&
      target?.siblingGroupCode === primaryStudent.siblingGroupCode;
    const sameParentPhone = target?.fatherMobile === primaryStudent.fatherMobile;

    if (!target || (!sameGroup && !sameParentPhone)) {
      res.status(403).json({ error: 'Cross-family student access is forbidden' });
      return;
    }

    req.targetStudentId = target.id;
    next();
    return;
  }

  res.status(403).json({ error: 'Student or Parent role required' });
}
