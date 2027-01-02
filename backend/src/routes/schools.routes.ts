import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '../config/database';
import {
  COLOR_PRESETS,
  MODULE_CATALOG,
  PORTAL_MODULES,
  ROLE_SUB_FEATURE_CATALOG,
  SUB_FEATURE_CATALOG,
  TEACHER_DELEGATABLE_MODULES,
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
    subFeatureCatalog: SUB_FEATURE_CATALOG,
    roleSubFeatureCatalog: ROLE_SUB_FEATURE_CATALOG,
    teacherDelegatableModules: TEACHER_DELEGATABLE_MODULES,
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

  const existing = await prisma.school.findUnique({
    where: { id },
    select: { enabledModules: true, templateConfig: true },
  });
  if (!existing) {
    throw new HttpError(404, 'School not found');
  }

  const { enabledModules, templateConfig, logoUrl, stampUrl, principalSignatureUrl, ...rest } =
    updateSchoolSchema.parse(req.body);

  const existingCfg =
    existing.templateConfig && typeof existing.templateConfig === 'object'
      ? (existing.templateConfig as Record<string, unknown>)
      : {};
  const existingEnabled =
    existing.enabledModules && typeof existing.enabledModules === 'object'
      ? (existing.enabledModules as Record<string, boolean>)
      : {};

  const updateData: Prisma.SchoolUpdateInput = { ...rest };
  if (logoUrl !== undefined) updateData.logoUrl = logoUrl === '' ? null : logoUrl;
  if (stampUrl !== undefined) updateData.stampUrl = stampUrl === '' ? null : stampUrl;
  if (principalSignatureUrl !== undefined) {
    updateData.principalSignatureUrl = principalSignatureUrl === '' ? null : principalSignatureUrl;
  }

  let nextCfg: Record<string, unknown> | undefined = templateConfig
    ? { ...existingCfg, ...templateConfig }
    : undefined;
  let nextEnabled: Record<string, boolean> | undefined = enabledModules
    ? { ...existingEnabled, ...enabledModules }
    : undefined;

  if (req.user!.role === 'SCHOOL_ADMIN') {
    // SCHOOL_ADMIN can never overwrite vendor-controlled licensing or app role fields
    const lockedLicensed = existingCfg.licensedModules as Record<string, boolean> | undefined;
    const lockedPlanName = existingCfg.planName;
    const lockedAppRoles = existingCfg.enabledAppRoles as Record<string, boolean> | undefined;

    if (nextCfg) {
      if (lockedLicensed !== undefined) {
        nextCfg.licensedModules = lockedLicensed;
      } else {
        delete nextCfg.licensedModules;
      }
      if (lockedPlanName !== undefined) {
        nextCfg.planName = lockedPlanName;
      } else {
        delete nextCfg.planName;
      }
      if (lockedAppRoles !== undefined) {
        nextCfg.enabledAppRoles = lockedAppRoles;
      } else {
        delete nextCfg.enabledAppRoles;
      }
    }

    // Clamp enabledModules and roleModuleAccess to licensedModules
    if (lockedLicensed && typeof lockedLicensed === 'object') {
      if (nextEnabled) {
        for (const [k, allowed] of Object.entries(lockedLicensed)) {
          if (allowed === false) nextEnabled[k] = false;
        }
      }
      if (nextCfg?.roleModuleAccess && typeof nextCfg.roleModuleAccess === 'object') {
        const rma = nextCfg.roleModuleAccess as Record<string, Record<string, boolean>>;
        for (const roleKey of Object.keys(rma)) {
          if (rma[roleKey] && typeof rma[roleKey] === 'object') {
            for (const [k, allowed] of Object.entries(lockedLicensed)) {
              if (allowed === false) rma[roleKey][k] = false;
            }
          }
        }
      }
    }
  } else if (req.user!.role === 'SUPER_ADMIN') {
    // When SUPER_ADMIN locks a module, immediately disable it in enabledModules too
    const finalLicensed = (nextCfg?.licensedModules ?? existingCfg.licensedModules) as
      | Record<string, boolean>
      | undefined;
    if (finalLicensed && typeof finalLicensed === 'object') {
      const mergedEnabled = { ...(nextEnabled || existingEnabled) };
      let changed = false;
      for (const [k, allowed] of Object.entries(finalLicensed)) {
        if (allowed === false && mergedEnabled[k] !== false) {
          mergedEnabled[k] = false;
          changed = true;
        }
      }
      if (changed || nextEnabled !== undefined) {
        nextEnabled = mergedEnabled;
      }
    }
  }

  if (nextEnabled !== undefined) {
    updateData.enabledModules = nextEnabled as Prisma.InputJsonValue;
  }
  if (nextCfg !== undefined) {
    updateData.templateConfig = nextCfg as Prisma.InputJsonValue;
  }

  const school = await prisma.school.update({
    where: { id },
    data: updateData,
  });

  res.json({ school });
});

export default router;
