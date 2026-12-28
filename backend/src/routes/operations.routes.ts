import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../config/database';
import { nextCounter } from '../utils/counters';
import { authenticate, authorize, AuthenticatedRequest, resolveTenant } from '../middleware/auth';
import { HttpError } from '../middleware/errorHandler';

const router = Router();
router.use(authenticate, resolveTenant);

// LEAVE REQUESTS
router.get('/leaves', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const leaves = await prisma.leaveRequest.findMany({
    where: { schoolId },
    include: {
      student: { select: { firstName: true, lastName: true, className: true, section: true, scholarNo: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ leaves });
});

router.patch('/leaves/:id', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const id = String(req.params.id);
  const existing = await prisma.leaveRequest.findFirst({ where: { id, schoolId } });
  if (!existing) throw new HttpError(404, 'Leave request not found');

  const { status, rejectionReason } = z
    .object({
      status: z.enum(['APPROVED', 'REJECTED']),
      rejectionReason: z.string().optional(),
    })
    .parse(req.body);

  const leave = await prisma.leaveRequest.update({
    where: { id },
    data: { status, rejectionReason, reviewedBy: req.user!.fullName },
  });
  res.json({ leave });
});

// GATE PASS REQUESTS
router.get('/gate-passes', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const gatePasses = await prisma.gatePass.findMany({
    where: { schoolId },
    include: {
      student: { select: { firstName: true, lastName: true, className: true, section: true, scholarNo: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ gatePasses });
});

router.patch('/gate-passes/:id', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const id = String(req.params.id);
  const existing = await prisma.gatePass.findFirst({ where: { id, schoolId } });
  if (!existing) throw new HttpError(404, 'Gate pass not found');

  const { status } = z.object({ status: z.enum(['APPROVED', 'REJECTED']) }).parse(req.body);
  const gatePass = await prisma.gatePass.update({ where: { id }, data: { status } });
  res.json({ gatePass });
});

// CERTIFICATES
router.get('/certificates', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const certificates = await prisma.certificateRequest.findMany({
    where: { schoolId },
    include: {
      student: {
        select: {
          firstName: true,
          lastName: true,
          className: true,
          section: true,
          scholarNo: true,
          admissionNo: true,
          fatherName: true,
          dateOfBirth: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ certificates });
});

router.get('/certificates/:id', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const id = String(req.params.id);
  const certificate = await prisma.certificateRequest.findFirst({
    where: { id, schoolId },
    include: {
      student: {
        select: {
          firstName: true,
          lastName: true,
          className: true,
          section: true,
          scholarNo: true,
          admissionNo: true,
          fatherName: true,
          motherName: true,
          dateOfBirth: true,
        },
      },
    },
  });
  if (!certificate) throw new HttpError(404, 'Certificate not found');
  res.json({ certificate });
});

router.post('/certificates', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const schema = z.object({
    studentId: z.string().min(1),
    certificateType: z.string().min(2),
    occasion: z.string().optional(),
    remark: z.string().optional(),
  });
  const data = schema.parse(req.body);
  const certificate = await prisma.$transaction(async (tx) => {
    const certificateNo = await nextCounter(schoolId, 'CERTIFICATE', 'CERT', tx);
    return tx.certificateRequest.create({
      data: {
        ...data,
        schoolId,
        status: 'GENERATED',
        certificateNo,
        appliedDate: new Date().toISOString().slice(0, 10),
      },
      include: { student: true },
    });
  });
  res.status(201).json({ certificate });
});

router.patch('/certificates/:id', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const id = String(req.params.id);
  const existing = await prisma.certificateRequest.findFirst({ where: { id, schoolId } });
  if (!existing) throw new HttpError(404, 'Certificate request not found');

  const { status } = z
    .object({ status: z.enum(['GENERATED', 'DELIVERED', 'REJECTED']) })
    .parse(req.body);

  const certificateNo =
    status === 'GENERATED' && !existing.certificateNo
      ? await nextCounter(schoolId, 'CERTIFICATE', 'CERT')
      : existing.certificateNo;

  const certificate = await prisma.certificateRequest.update({
    where: { id },
    data: {
      status,
      certificateNo,
    },
  });
  res.json({ certificate });
});

// TRANSPORT BUS ROUTES & GPS TRACKING
router.get('/transport', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const routes = await prisma.busRoute.findMany({
    where: { schoolId },
    include: { _count: { select: { students: true } } },
    orderBy: { routeNumber: 'asc' },
  });
  res.json({ routes });
});

router.post('/transport', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const schema = z.object({
    busNumber: z.string().min(2),
    routeNumber: z.string().min(1),
    routeName: z.string().min(2),
    driverName: z.string().min(2),
    driverPhone: z.string().min(6),
    currentLat: z.number().default(23.2599),
    currentLng: z.number().default(77.4126),
    stops: z.array(
      z.object({
        stopName: z.string(),
        pickupTime: z.string(),
        dropTime: z.string(),
        lat: z.number().optional(),
        lng: z.number().optional(),
      })
    ),
  });
  const data = schema.parse(req.body);
  const route = await prisma.busRoute.create({ data: { ...data, schoolId } });
  res.status(201).json({ route });
});

router.patch('/transport/:id/location', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const id = String(req.params.id);
  const existing = await prisma.busRoute.findFirst({ where: { id, schoolId } });
  if (!existing) throw new HttpError(404, 'Bus route not found');

  const { currentLat, currentLng, speedKmH } = z
    .object({
      currentLat: z.number(),
      currentLng: z.number(),
      speedKmH: z.number().default(30),
    })
    .parse(req.body);

  const route = await prisma.busRoute.update({
    where: { id },
    data: { currentLat, currentLng, speedKmH, lastUpdated: new Date() },
  });
  res.json({ route });
});

// DOWNLOAD RESOURCES
router.get('/downloads', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const downloads = await prisma.downloadResource.findMany({
    where: { schoolId },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ downloads });
});

router.post('/downloads', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const schema = z.object({
    title: z.string().min(2),
    downloadType: z.string().default('Resource'),
    className: z.string().optional(),
    section: z.string().optional(),
    fileUrl: z.string().min(2),
    date: z.string().default(() => new Date().toISOString().slice(0, 10)),
  });
  const data = schema.parse(req.body);
  const resource = await prisma.downloadResource.create({ data: { ...data, schoolId } });
  res.status(201).json({ resource });
});

// FORMAL TRANSFER CERTIFICATE (TC) REGISTER
router.get('/tc-register', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit || '25'), 10) || 25));
  const skip = (page - 1) * limit;

  const [tcs, total] = await Promise.all([
    prisma.transferCertificate.findMany({
      where: { schoolId },
      include: {
        student: {
          select: {
            id: true,
            scholarNo: true,
            admissionNo: true,
            firstName: true,
            lastName: true,
            fatherName: true,
            className: true,
            section: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.transferCertificate.count({ where: { schoolId } }),
  ]);

  res.json({
    transferCertificates: tcs,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
});

router.post('/tc-register', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const data = z
    .object({
      studentId: z.string().min(1),
      issueDate: z.string().default(() => new Date().toISOString().slice(0, 10)),
      reason: z.string().min(2),
      conduct: z.string().default('Good'),
      promotedToClass: z.string().optional(),
      remarks: z.string().optional(),
      currentInstitution: z.string().optional(),
      alumniPhone: z.string().optional(),
      alumniEmail: z.string().optional(),
    })
    .parse(req.body);

  const student = await prisma.student.findFirst({ where: { id: data.studentId, schoolId } });
  if (!student) throw new HttpError(404, 'Student not found');

  const tc = await prisma.$transaction(async (tx) => {
    const tcNumber = await nextCounter(schoolId, 'TC', 'TC', tx);
    const created = await tx.transferCertificate.create({
      data: {
        schoolId,
        studentId: student.id,
        tcNumber,
        issueDate: data.issueDate,
        reason: data.reason,
        conduct: data.conduct,
        lastClassAttended: `${student.className}-${student.section}`,
        promotedToClass: data.promotedToClass,
        udisePen: student.penNo,
        apaarId: student.apaarId,
        remarks: data.remarks,
        currentInstitution: data.currentInstitution,
        alumniPhone: data.alumniPhone,
        alumniEmail: data.alumniEmail,
      },
      include: {
        student: {
          select: {
            id: true,
            scholarNo: true,
            firstName: true,
            lastName: true,
            fatherName: true,
            className: true,
            section: true,
          },
        },
      },
    });
    await tx.student.update({
      where: { id: student.id },
      data: {
        isActive: false,
        isAlumni: true,
        tcNumber,
        tcIssuedDate: data.issueDate,
      },
    });
    return created;
  });

  res.status(201).json({ transferCertificate: tc });
});

router.patch('/tc-register/:id/alumni', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const id = String(req.params.id);
  const data = z
    .object({
      currentInstitution: z.string().nullable().optional(),
      alumniPhone: z.string().nullable().optional(),
      alumniEmail: z.string().nullable().optional(),
    })
    .parse(req.body);

  const existing = await prisma.transferCertificate.findFirst({ where: { id, schoolId } });
  if (!existing) throw new HttpError(404, 'TC record not found');

  const transferCertificate = await prisma.transferCertificate.update({
    where: { id },
    data: {
      currentInstitution: data.currentInstitution || null,
      alumniPhone: data.alumniPhone || null,
      alumniEmail: data.alumniEmail || null,
    },
  });
  res.json({ transferCertificate });
});

router.post('/transport/:id/driver', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const routeId = String(req.params.id);
  const data = z
    .object({
      fullName: z.string().min(2),
      phone: z.string().min(6),
      password: z.string().min(6),
    })
    .parse(req.body);

  const route = await prisma.busRoute.findFirst({ where: { id: routeId, schoolId } });
  if (!route) throw new HttpError(404, 'Bus route not found');

  const cleanPhone = data.phone.trim();
  const email = `driver.${cleanPhone.replace(/[^0-9]/g, '')}@${schoolId.slice(0, 6)}.campusnoa.local`;
  const passwordHash = await bcrypt.hash(data.password, 10);

  const existing = await prisma.user.findFirst({
    where: { OR: [{ phone: cleanPhone }, { email }] },
  });

  const driver = existing
    ? await prisma.user.update({
        where: { id: existing.id },
        data: {
          fullName: data.fullName,
          phone: cleanPhone,
          passwordHash,
          role: 'DRIVER',
          schoolId,
          assignedBusRouteId: routeId,
          isActive: true,
        },
        select: { id: true, fullName: true, phone: true, role: true, assignedBusRouteId: true },
      })
    : await prisma.user.create({
        data: {
          fullName: data.fullName,
          email,
          phone: cleanPhone,
          passwordHash,
          role: 'DRIVER',
          schoolId,
          assignedBusRouteId: routeId,
          isActive: true,
        },
        select: { id: true, fullName: true, phone: true, role: true, assignedBusRouteId: true },
      });

  res.status(201).json({ driver });
});

export default router;
