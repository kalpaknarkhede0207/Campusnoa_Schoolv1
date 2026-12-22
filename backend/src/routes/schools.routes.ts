import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '../config/database';
import {
  COLOR_PRESETS,
  MODULE_CATALOG,
  PORTAL_MODULES,
  TEMPLATE_PRESETS,
  defaultRoleModuleAccess,
  getPresetById,
} from '../config/templatePresets';
import { authenticate, authorize, AuthenticatedRequest } from '../middleware/auth';
import { HttpError } from '../middleware/errorHandler';

const router = Router();
router.use(authenticate);

// Return starter presets, color themes & module catalog for Template Studio
router.get('/presets', (_req, res) => {
  res.json({
    presets: TEMPLATE_PRESETS,
    colorPresets: COLOR_PRESETS,
    moduleCatalog: MODULE_CATALOG,
    portalModules: PORTAL_MODULES,
    defaultRoleModuleAccess: defaultRoleModuleAccess(),
  });
});

router.get('/', async (req: AuthenticatedRequest, res) => {
  if (req.user!.role === 'SUPER_ADMIN') {
    const schools = await prisma.school.findMany({
      orderBy: { createdAt: 'asc' },
      include: {
        _count: { select: { students: true, staff: true, busRoutes: true } },
      },
    });
    res.json({ schools });
    return;
  }

  if (!req.user!.schoolId) {
    res.json({ schools: [] });
    return;
  }

  const school = await prisma.school.findUnique({
    where: { id: req.user!.schoolId },
    include: {
      _count: { select: { students: true, staff: true, busRoutes: true } },
    },
  });
  res.json({ schools: school ? [school] : [] });
});

const hexColorSchema = z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Color must be a 6-digit hex code');
const imageOrUrlSchema = z
  .string()
  .refine(
    (v) => v === '' || v.startsWith('data:image/') || v.startsWith('http://') || v.startsWith('https://') || v.startsWith('/'),
    'Must be a valid image upload or URL'
  )
  .nullable()
  .optional();

const createSchoolSchema = z.object({
  name: z.string().min(2),
  code: z.string().min(2).max(20),
  tagline: z.string().optional(),
  address: z.string().min(3),
  city: z.string().min(2),
  state: z.string().min(2),
  pincode: z.string().min(4),
  contactNumber: z.string().min(6),
  whatsappNumber: z.string().optional(),
  email: z.string().email(),
  website: z.string().optional(),
  logoUrl: imageOrUrlSchema,
  primaryColor: hexColorSchema.optional(),
  secondaryColor: hexColorSchema.optional(),
  accentColor: hexColorSchema.optional(),
  sidebarColor: hexColorSchema.optional(),
  stampUrl: imageOrUrlSchema,
  principalSignatureUrl: imageOrUrlSchema,
  templatePreset: z.string().optional(),
  enabledModules: z.record(z.string(), z.boolean()).optional(),
  templateConfig: z.record(z.string(), z.unknown()).optional(),
  session: z.string().default('2026-2027'),
  board: z.string().default('CBSE'),
  affiliationNo: z.string().optional(),
  geoFenceLat: z.number().optional(),
  geoFenceLng: z.number().optional(),
  geoFenceRadiusMeters: z.number().int().min(10).max(5000).optional(),
  subscriptionTier: z.string().optional(),
  adminName: z.string().optional(),
  adminEmail: z.string().email().optional(),
  adminPassword: z.string().min(6).optional(),
});

router.post('/', authorize('SUPER_ADMIN'), async (req, res) => {
  const data = createSchoolSchema.parse(req.body);
  const { adminName, adminEmail, adminPassword, enabledModules, templateConfig, ...schoolData } = data;

  const preset = getPresetById(schoolData.templatePreset);

  const school = await prisma.$transaction(async (tx) => {
    const created = await tx.school.create({
      data: {
        ...schoolData,
        code: schoolData.code.toUpperCase(),
        templatePreset: preset.id,
        enabledModules: (enabledModules || preset.enabledModules) as Prisma.InputJsonValue,
        templateConfig: (templateConfig || preset.templateConfig) as Prisma.InputJsonValue,
      },
    });

    if (adminEmail && adminPassword) {
      const passwordHash = await bcrypt.hash(adminPassword, 10);
      await tx.user.create({
        data: {
          schoolId: created.id,
          email: adminEmail.toLowerCase(),
          fullName: adminName || `${created.name} Admin`,
          role: 'SCHOOL_ADMIN',
          passwordHash,
        },
      });
    }

    return created;
  });

  res.status(201).json({ school });
});

const updateSchoolSchema = createSchoolSchema
  .omit({ code: true, adminName: true, adminEmail: true, adminPassword: true })
  .partial()
  .extend({ isActive: z.boolean().optional() });

router.patch('/:id', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), async (req: AuthenticatedRequest, res) => {
  const id = String(req.params.id);
  if (req.user!.role === 'SCHOOL_ADMIN' && req.user!.schoolId !== id) {
    throw new HttpError(403, 'Cannot update another school');
  }

  const { enabledModules, templateConfig, logoUrl, stampUrl, principalSignatureUrl, ...rest } =
    updateSchoolSchema.parse(req.body);

  const updateData: Prisma.SchoolUpdateInput = { ...rest };
  if (logoUrl !== undefined) updateData.logoUrl = logoUrl === '' ? null : logoUrl;
  if (stampUrl !== undefined) updateData.stampUrl = stampUrl === '' ? null : stampUrl;
  if (principalSignatureUrl !== undefined) {
    updateData.principalSignatureUrl = principalSignatureUrl === '' ? null : principalSignatureUrl;
  }
  if (enabledModules !== undefined) {
    updateData.enabledModules = enabledModules as Prisma.InputJsonValue;
  }
  if (templateConfig !== undefined) {
    updateData.templateConfig = templateConfig as Prisma.InputJsonValue;
  }

  const school = await prisma.school.update({
    where: { id },
    data: updateData,
  });

  res.json({ school });
});

export default router;
