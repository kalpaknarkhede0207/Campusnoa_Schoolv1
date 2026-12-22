import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database';
import { primaryClassSchema } from '../config/constants';
import { authenticate, authorize, AuthenticatedRequest, resolveTenant } from '../middleware/auth';
import { HttpError } from '../middleware/errorHandler';

const router = Router();
router.use(authenticate, resolveTenant);

router.get('/', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const { className, section, medium, search } = req.query;
  const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit || '25'), 10) || 25));
  const skip = (page - 1) * limit;

  const where: Record<string, unknown> = { schoolId, isActive: true };
  if (className && className !== 'All') where.className = String(className);
  if (section && section !== 'All') where.section = String(section);
  if (medium && medium !== 'All') where.medium = String(medium);
  if (search) {
    const q = String(search).trim();
    where.OR = [
      { firstName: { contains: q, mode: 'insensitive' } },
      { lastName: { contains: q, mode: 'insensitive' } },
      { scholarNo: { contains: q, mode: 'insensitive' } },
      { admissionNo: { contains: q, mode: 'insensitive' } },
      { fatherName: { contains: q, mode: 'insensitive' } },
      { fatherMobile: { contains: q, mode: 'insensitive' } },
    ];
  }

  const [students, total] = await Promise.all([
    prisma.student.findMany({
      where,
      include: { busRoute: { select: { routeNumber: true, routeName: true, busNumber: true } } },
      orderBy: [{ className: 'asc' }, { section: 'asc' }, { firstName: 'asc' }],
      skip,
      take: limit,
    }),
    prisma.student.count({ where }),
  ]);

  res.json({
    students,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

router.get('/lookup', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const { q, className, section } = req.query;
  const limit = Math.min(50, Math.max(1, parseInt(String(req.query.limit || '20'), 10) || 20));

  const where: Record<string, unknown> = { schoolId, isActive: true };
  if (className && className !== 'All') where.className = String(className);
  if (section && section !== 'All') where.section = String(section);
  if (q && String(q).trim()) {
    const query = String(q).trim();
    where.OR = [
      { firstName: { contains: query, mode: 'insensitive' } },
      { lastName: { contains: query, mode: 'insensitive' } },
      { scholarNo: { contains: query, mode: 'insensitive' } },
      { admissionNo: { contains: query, mode: 'insensitive' } },
      { fatherName: { contains: query, mode: 'insensitive' } },
      { fatherMobile: { contains: query, mode: 'insensitive' } },
    ];
  }

  const students = await prisma.student.findMany({
    where,
    select: {
      id: true,
      scholarNo: true,
      firstName: true,
      lastName: true,
      className: true,
      section: true,
      fatherName: true,
      fatherMobile: true,
    },
    orderBy: [{ className: 'asc' }, { section: 'asc' }, { firstName: 'asc' }],
    take: limit,
  });

  res.json({ students });
});

router.get('/deleted', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit || '25'), 10) || 25));
  const skip = (page - 1) * limit;

  const where = { schoolId, isActive: false, isAlumni: false };
  const [students, total] = await Promise.all([
    prisma.student.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.student.count({ where }),
  ]);

  res.json({
    students,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
});

router.get('/alumni', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit || '25'), 10) || 25));
  const skip = (page - 1) * limit;
  const search = req.query.search ? String(req.query.search).trim() : '';

  const where: Record<string, unknown> = { schoolId, isAlumni: true };
  if (search) {
    where.OR = [
      { firstName: { contains: search, mode: 'insensitive' } },
      { lastName: { contains: search, mode: 'insensitive' } },
      { scholarNo: { contains: search, mode: 'insensitive' } },
      { tcNumber: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [alumni, total] = await Promise.all([
    prisma.student.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.student.count({ where }),
  ]);

  res.json({
    alumni,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
});

router.post('/promote', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const data = z
    .object({
      studentIds: z.array(z.string().min(1)).min(1),
      targetClass: z.string().min(1),
      targetSection: z.string().default('A'),
      markAsAlumni: z.boolean().default(false),
      session: z.string().default('2026-2027'),
    })
    .parse(req.body);

  if (data.markAsAlumni) {
    const result = await prisma.student.updateMany({
      where: { schoolId, id: { in: data.studentIds } },
      data: { isActive: false, isAlumni: true, passedOutSession: data.session },
    });
    return res.json({ promotedCount: result.count, alumniCount: result.count });
  }

  primaryClassSchema.parse(data.targetClass);
  const result = await prisma.student.updateMany({
    where: { schoolId, id: { in: data.studentIds } },
    data: { className: data.targetClass, section: data.targetSection, examRollNo: null },
  });
  res.json({ promotedCount: result.count, alumniCount: 0 });
});

router.patch('/:id/restore', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const id = String(req.params.id);
  const existing = await prisma.student.findFirst({ where: { id, schoolId } });
  if (!existing) throw new HttpError(404, 'Student not found');

  const student = await prisma.student.update({
    where: { id },
    data: { isActive: true, isAlumni: false },
  });
  res.json({ student });
});

router.get('/:id/documents', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const studentId = String(req.params.id);
  const existing = await prisma.student.findFirst({ where: { id: studentId, schoolId } });
  if (!existing) throw new HttpError(404, 'Student not found');

  const docs = await prisma.studentDocument.findMany({
    where: { schoolId, studentId },
    orderBy: { docType: 'asc' },
  });
  res.json({ documents: docs });
});

router.put('/:id/documents', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const studentId = String(req.params.id);
  const existing = await prisma.student.findFirst({ where: { id: studentId, schoolId } });
  if (!existing) throw new HttpError(404, 'Student not found');

  const data = z
    .object({
      docType: z.enum(['BIRTH_CERT', 'AADHAAR', 'APAAR_CARD', 'PREV_TC', 'PHOTO', 'CASTE_CERT']),
      status: z.enum(['VERIFIED', 'PENDING', 'MISSING']),
      docNumber: z.string().optional(),
    })
    .parse(req.body);

  const doc = await prisma.studentDocument.upsert({
    where: {
      schoolId_studentId_docType: { schoolId, studentId, docType: data.docType },
    },
    update: {
      status: data.status,
      docNumber: data.docNumber,
      verifiedBy: req.user?.fullName || 'Admin',
      verifiedAt: data.status === 'VERIFIED' ? new Date().toISOString().slice(0, 10) : null,
    },
    create: {
      schoolId,
      studentId,
      docType: data.docType,
      status: data.status,
      docNumber: data.docNumber,
      verifiedBy: req.user?.fullName || 'Admin',
      verifiedAt: data.status === 'VERIFIED' ? new Date().toISOString().slice(0, 10) : null,
    },
  });
  res.json({ document: doc });
});

router.get('/:id', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const id = String(req.params.id);

  const student = await prisma.student.findFirst({
    where: { id, schoolId },
    include: {
      busRoute: true,
      attendances: { orderBy: { date: 'desc' }, take: 30 },
      rfidLogs: { orderBy: { date: 'desc' }, take: 20 },
      feePayments: { orderBy: { paymentDate: 'desc' } },
      progressCards: { orderBy: { createdAt: 'desc' } },
      leaveRequests: { orderBy: { createdAt: 'desc' } },
      certificateRequests: { orderBy: { createdAt: 'desc' } },
      gatePasses: { orderBy: { createdAt: 'desc' } },
    },
  });

  if (!student) throw new HttpError(404, 'Student not found');
  res.json({ student });
});

const studentSchema = z.object({
  scholarNo: z.string().min(1),
  admissionNo: z.string().min(1),
  rollNo: z.string().optional(),
  firstName: z.string().min(1),
  lastName: z.string().default(''),
  dateOfBirth: z.string().min(4),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).default('MALE'),
  bloodGroup: z.string().optional(),
  aadhaarNo: z.string().optional(),
  apaarId: z.string().optional(),
  penNo: z.string().optional(),
  quotaType: z.enum(['GENERAL', 'RTE', 'SIBLING', 'STAFF_WARD']).optional(),
  category: z.string().optional(),
  religion: z.string().optional(),
  dpdpConsentStatus: z.enum(['GRANTED', 'PENDING', 'WITHDRAWN']).optional(),
  medicalAlert: z.string().optional(),
  house: z.string().optional(),
  admissionType: z.string().optional(),
  studentType: z.string().optional(),
  className: primaryClassSchema,
  section: z.string().min(1),
  medium: z.string().optional(),
  fatherName: z.string().min(1),
  fatherMobile: z.string().min(6),
  fatherOccupation: z.string().optional(),
  motherName: z.string().min(1),
  motherMobile: z.string().optional(),
  motherOccupation: z.string().optional(),
  address: z.string().min(2),
  rfidCardNo: z.string().optional(),
  siblingGroupCode: z.string().optional(),
  transportOpted: z.boolean().optional(),
  busRouteId: z.string().nullable().optional(),
  busStopName: z.string().optional(),
});

router.post('/', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const data = studentSchema.parse(req.body);

  const student = await prisma.student.create({
    data: {
      ...data,
      schoolId,
      busRouteId: data.busRouteId || null,
    },
  });

  res.status(201).json({ student });
});

router.patch('/:id', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const id = String(req.params.id);
  const existing = await prisma.student.findFirst({ where: { id, schoolId } });
  if (!existing) throw new HttpError(404, 'Student not found');

  const data = studentSchema.partial().parse(req.body);
  const student = await prisma.student.update({
    where: { id },
    data,
  });

  res.json({ student });
});

router.delete('/:id', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const id = String(req.params.id);
  const existing = await prisma.student.findFirst({ where: { id, schoolId } });
  if (!existing) throw new HttpError(404, 'Student not found');

  await prisma.student.update({ where: { id }, data: { isActive: false } });
  res.json({ message: 'Student archived successfully' });
});

export default router;
