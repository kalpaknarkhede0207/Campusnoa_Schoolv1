import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { prisma } from '../config/database';
import { authenticate, AuthenticatedRequest, signToken } from '../middleware/auth';
import { HttpError } from '../middleware/errorHandler';

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test' || process.env.npm_lifecycle_event === 'test',
  message: { error: 'Too many login attempts. Please try again in 15 minutes.' },
});

const loginSchema = z.object({
  email: z.string().min(2).optional(),
  identifier: z.string().min(2).optional(),
  password: z.string().min(4),
});

router.post('/login', loginLimiter, async (req, res) => {
  const parsed = loginSchema.parse(req.body);
  const rawIdentifier = (parsed.identifier || parsed.email || '').trim();
  if (!rawIdentifier) {
    throw new HttpError(400, 'Email or ID is required');
  }

  let user = await prisma.user.findUnique({
    where: { email: rawIdentifier.toLowerCase() },
    include: { school: true, studentProfile: true, staffProfile: true },
  });

  if (!user) {
    // Fallback: match Phone (drivers/staff), Scholar No, or Employee Code
    const byPhone = await prisma.user.findFirst({
      where: { phone: rawIdentifier },
      include: { school: true, studentProfile: true, staffProfile: true },
    });
    if (byPhone) {
      user = byPhone;
    } else {
      const student = await prisma.student.findFirst({
        where: { OR: [{ scholarNo: rawIdentifier }, { admissionNo: rawIdentifier }] },
        include: { user: { include: { school: true, studentProfile: true, staffProfile: true } } },
      });
      if (student?.user) {
        user = student.user;
      } else {
        const staff = await prisma.staff.findFirst({
          where: { employeeCode: rawIdentifier },
          include: { user: { include: { school: true, studentProfile: true, staffProfile: true } } },
        });
        if (staff?.user) user = staff.user;
      }
    }
  }

  if (!user || !user.isActive) {
    throw new HttpError(401, 'Invalid credentials');
  }

  if (user.role === 'STUDENT') {
    throw new HttpError(403, 'Student login is disabled. Please sign in using the Parent Portal.');
  }

  const valid = await bcrypt.compare(parsed.password, user.passwordHash);
  if (!valid) {
    throw new HttpError(401, 'Invalid credentials');
  }

  // Enforce vendor-controlled allowed app roles (templateConfig.enabledAppRoles)
  if (user.role !== 'SUPER_ADMIN' && user.school?.templateConfig && typeof user.school.templateConfig === 'object') {
    const cfg = user.school.templateConfig as Record<string, unknown>;
    const appRoles = cfg.enabledAppRoles as Record<string, boolean> | undefined;
    if (appRoles && typeof appRoles === 'object') {
      const roleKey =
        user.role === 'ACCOUNTANT' || user.role === 'STAFF'
          ? 'SCHOOL_ADMIN'
          : user.role;
      if (appRoles[roleKey] === false) {
        throw new HttpError(
          403,
          'This role portal is not enabled for your school plan. Contact Kalvion Technologies to unlock.'
        );
      }
    }
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  let defaultSchool = user.school;
  if (!defaultSchool && user.role === 'SUPER_ADMIN') {
    defaultSchool = await prisma.school.findFirst({ orderBy: { createdAt: 'asc' } });
  }

  const token = signToken({
    userId: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    schoolId: user.schoolId ?? defaultSchool?.id ?? null,
    staffId: user.staffId,
    studentId: user.studentId,
    siblingGroupCode: user.studentProfile?.siblingGroupCode ?? null,
    assignedBusRouteId: user.assignedBusRouteId ?? null,
  });

  res.json({
    token,
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      schoolId: user.schoolId,
      staffId: user.staffId,
      studentId: user.studentId,
      siblingGroupCode: user.studentProfile?.siblingGroupCode ?? null,
      assignedBusRouteId: user.assignedBusRouteId ?? null,
      school: defaultSchool,
    },
  });
});

router.post('/change-password', authenticate, async (req: AuthenticatedRequest, res) => {
  const { currentPassword, newPassword } = z
    .object({
      currentPassword: z.string().min(4),
      newPassword: z.string().min(6),
    })
    .parse(req.body);

  const user = await prisma.user.findUnique({ where: { id: req.user!.userId } });
  if (!user) throw new HttpError(404, 'User not found');

  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) throw new HttpError(401, 'Current password is incorrect');

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });
  res.json({ message: 'Password updated successfully' });
});

router.get('/me', authenticate, async (req: AuthenticatedRequest, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.userId },
    select: {
      id: true,
      email: true,
      phone: true,
      fullName: true,
      role: true,
      schoolId: true,
      staffId: true,
      studentId: true,
      avatarUrl: true,
      school: true,
      studentProfile: { select: { id: true, firstName: true, lastName: true, className: true, section: true, siblingGroupCode: true } },
    },
  });

  if (!user) throw new HttpError(404, 'User not found');
  res.json({ user });
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(4),
  newPassword: z.string().min(6),
});

router.post('/change-password', authenticate, async (req: AuthenticatedRequest, res) => {
  const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);
  const user = await prisma.user.findUnique({ where: { id: req.user!.userId } });
  if (!user) throw new HttpError(404, 'User not found');

  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) throw new HttpError(400, 'Current password is incorrect');

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });
  res.json({ message: 'Password updated successfully' });
});

export default router;
