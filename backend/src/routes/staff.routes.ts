import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database';
import { authenticate, authorize, AuthenticatedRequest, resolveTenant } from '../middleware/auth';
import { HttpError } from '../middleware/errorHandler';

const router = Router();
router.use(authenticate, resolveTenant);

async function syncUnlinkedRoleUsers(schoolId: string) {
  const unlinked = await prisma.user.findMany({
    where: {
      schoolId,
      staffId: null,
      role: { in: ['TEACHER', 'ACCOUNTANT', 'STAFF', 'SCHOOL_ADMIN'] },
      isActive: true,
    },
    select: { id: true, email: true, phone: true, fullName: true, role: true },
  });
  if (unlinked.length === 0) return;

  for (const u of unlinked) {
    const email = u.email.toLowerCase();
    let staff = await prisma.staff.findFirst({
      where: { schoolId, email: { equals: email, mode: 'insensitive' } },
    });
    if (!staff) {
      const prefix =
        u.role === 'TEACHER'
          ? 'TCH'
          : u.role === 'ACCOUNTANT'
            ? 'ACC'
            : u.role === 'SCHOOL_ADMIN'
              ? 'ADM'
              : 'STF';
      const dept =
        u.role === 'TEACHER'
          ? 'ACADEMIC'
          : u.role === 'ACCOUNTANT'
            ? 'FINANCE'
            : 'ADMIN';
      const desig =
        u.role === 'TEACHER'
          ? 'Teacher'
          : u.role === 'ACCOUNTANT'
            ? 'Accountant'
            : u.role === 'SCHOOL_ADMIN'
              ? 'School Admin'
              : 'Staff';
      staff = await prisma.staff.create({
        data: {
          schoolId,
          employeeCode: `${prefix}-${Math.floor(100 + Math.random() * 900)}${u.id.slice(-3).toUpperCase()}`,
          name: u.fullName,
          qualification: 'Pending update',
          designation: desig,
          department: dept,
          category: u.role,
          phone: u.phone?.trim() || 'Not provided',
          email,
          dateOfBirth: '1990-01-01',
          dateOfJoining: new Date().toISOString().slice(0, 10),
          address: 'Pending update',
        },
      });
    }
    await prisma.user.update({
      where: { id: u.id },
      data: { staffId: staff.id },
    });
  }
}

router.get('/', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  await syncUnlinkedRoleUsers(schoolId);
  const { department, category, search } = req.query;

  const where: Record<string, unknown> = { schoolId, isActive: true };
  if (department && department !== 'All') where.department = String(department);
  if (category && category !== 'All') where.category = String(category);
  if (search) {
    const q = String(search).trim();
    where.OR = [
      { name: { contains: q, mode: 'insensitive' } },
      { employeeCode: { contains: q, mode: 'insensitive' } },
      { phone: { contains: q, mode: 'insensitive' } },
    ];
  }

  const staff = await prisma.staff.findMany({
    where,
    orderBy: { name: 'asc' },
  });

  res.json({ staff });
});

const staffSchema = z.object({
  employeeCode: z.string().min(1),
  name: z.string().min(2),
  fatherName: z.string().optional(),
  qualification: z.string().min(1),
  designation: z.string().min(1),
  department: z.string().min(1),
  category: z.string().default('TEACHER'),
  phone: z.string().min(6),
  email: z.string().email(),
  dateOfBirth: z.string().min(4),
  dateOfJoining: z.string().min(4),
  aadhaarNo: z.string().optional(),
  address: z.string().min(2),
  bankAccountNo: z.string().optional(),
  bankName: z.string().optional(),
  ifscCode: z.string().optional(),
  assignedClasses: z.array(z.any()).optional(),
});

router.post('/', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const data = staffSchema.parse(req.body);
  const member = await prisma.staff.create({
    data: { ...data, schoolId },
  });
  res.status(201).json({ staff: member });
});

router.patch('/:id', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const id = String(req.params.id);
  const existing = await prisma.staff.findFirst({ where: { id, schoolId } });
  if (!existing) throw new HttpError(404, 'Staff member not found');

  const data = staffSchema.partial().parse(req.body);
  const member = await prisma.staff.update({ where: { id }, data });
  res.json({ staff: member });
});

// Staff Selfie + Geofence Attendance Logs
router.get('/attendance/logs', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const { date, staffId } = req.query;

  const where: Record<string, unknown> = { schoolId };
  if (date) where.date = String(date);
  if (staffId && staffId !== 'All') where.staffId = String(staffId);

  const logs = await prisma.staffAttendance.findMany({
    where,
    include: { staff: { select: { name: true, employeeCode: true, department: true, designation: true } } },
    orderBy: [{ date: 'desc' }, { inTime: 'asc' }],
  });

  res.json({ logs });
});

const staffCheckInSchema = z.object({
  staffId: z.string(),
  date: z.string().optional(),
  inTime: z.string().optional(),
  checkInLat: z.number(),
  checkInLng: z.number(),
  selfieUrl: z.string().optional(),
});

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

router.post('/attendance/check-in', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const data = staffCheckInSchema.parse(req.body);

  const school = await prisma.school.findUnique({ where: { id: schoolId } });
  if (!school) throw new HttpError(404, 'School not found');

  // Enforce Template Studio Staff Self GPS Check-In Time Window (IST)
  const cfg =
    school.templateConfig && typeof school.templateConfig === 'object'
      ? (school.templateConfig as Record<string, unknown>)
      : {};
  const win = cfg.staffCheckInWindow as
    | { enabled?: boolean; startTime?: string; endTime?: string }
    | undefined;
  if (win?.enabled && win.startTime && win.endTime) {
    const istHHMM = new Date().toLocaleTimeString('en-GB', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    if (istHHMM < win.startTime || istHHMM > win.endTime) {
      throw new HttpError(
        403,
        `Self GPS check-in is only open between ${win.startTime} and ${win.endTime} IST (current time: ${istHHMM} IST).`
      );
    }
  }

  const today = data.date || new Date().toISOString().slice(0, 10);
  const nowTime = data.inTime || new Date().toTimeString().slice(0, 8);

  let distance = 0;
  let isWithinGeofence = true;
  if (school.geoFenceLat != null && school.geoFenceLng != null) {
    distance = haversineMeters(school.geoFenceLat, school.geoFenceLng, data.checkInLat, data.checkInLng);
    isWithinGeofence = distance <= school.geoFenceRadiusMeters;
  }

  const record = await prisma.staffAttendance.upsert({
    where: { staffId_date: { staffId: data.staffId, date: today } },
    update: {
      inTime: nowTime,
      checkInLat: data.checkInLat,
      checkInLng: data.checkInLng,
      checkInDistanceMeters: distance,
      isWithinGeofence,
      selfieUrl: data.selfieUrl,
      verificationStatus: isWithinGeofence ? 'VERIFIED' : 'FLAGGED',
    },
    create: {
      schoolId,
      staffId: data.staffId,
      date: today,
      inTime: nowTime,
      checkInLat: data.checkInLat,
      checkInLng: data.checkInLng,
      checkInDistanceMeters: distance,
      isWithinGeofence,
      selfieUrl: data.selfieUrl,
      verificationStatus: isWithinGeofence ? 'VERIFIED' : 'FLAGGED',
    },
  });

  res.status(201).json({ record });
});

// Staff Performance Audits & Surprise Inspections
router.get('/audits', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const { staffId, department } = req.query;

  const where: Record<string, unknown> = { schoolId };
  if (staffId && staffId !== 'All') where.staffId = String(staffId);
  if (department && department !== 'All') where.department = String(department);

  const audits = await prisma.staffAudit.findMany({
    where,
    include: { staff: { select: { name: true, employeeCode: true, department: true } } },
    orderBy: { inspectionDate: 'desc' },
  });

  res.json({ audits });
});

const auditSchema = z.object({
  staffId: z.string(),
  department: z.string(),
  className: z.string().optional(),
  subjectOrTaskName: z.string().min(2),
  inspectionDate: z.string().min(4),
  auditorName: z.string().min(2),
  ratingPercentage: z.number().int().min(0).max(100),
  observationFeedback: z.string().min(2),
  photos: z.array(z.string()).optional(),
});

router.post('/audits', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const data = auditSchema.parse(req.body);
  const audit = await prisma.staffAudit.create({
    data: { ...data, schoolId },
    include: { staff: { select: { name: true, employeeCode: true, department: true } } },
  });
  res.status(201).json({ audit });
});

// ANNUAL LEAVE QUOTAS (CL / EL / SL)
router.get('/leave-balances', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const session = String(req.query.session || '2026-2027');
  const [balances, staff] = await Promise.all([
    prisma.staffLeaveBalance.findMany({ where: { schoolId, session } }),
    prisma.staff.findMany({
      where: { schoolId, isActive: true },
      select: { id: true, name: true, employeeCode: true, department: true, designation: true },
      orderBy: { name: 'asc' },
    }),
  ]);
  res.json({ balances, staff });
});

router.post('/leave-balances', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const data = z
    .object({
      staffId: z.string().min(1),
      session: z.string().default('2026-2027'),
      leaveType: z.enum(['CL', 'EL', 'SL']),
      allocatedDays: z.number().int().min(0).max(60),
    })
    .parse(req.body);

  const balance = await prisma.staffLeaveBalance.upsert({
    where: {
      schoolId_staffId_session_leaveType: {
        schoolId,
        staffId: data.staffId,
        session: data.session,
        leaveType: data.leaveType,
      },
    },
    update: { allocatedDays: data.allocatedDays },
    create: { ...data, schoolId, usedDays: 0 },
  });
  res.status(201).json({ balance });
});

// EMPLOYEE GATE PASS
router.get('/gate-passes', async (req: AuthenticatedRequest, res) => {
  const gatePasses = await prisma.employeeGatePass.findMany({
    where: { schoolId: req.tenantSchoolId! },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  res.json({ gatePasses });
});

router.post('/gate-passes', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const data = z
    .object({
      staffId: z.string().min(1),
      date: z.string().default(() => new Date().toISOString().slice(0, 10)),
      outTime: z.string().min(2),
      expectedReturnTime: z.string().min(2),
      purpose: z.string().min(2),
    })
    .parse(req.body);

  const staff = await prisma.staff.findFirst({ where: { id: data.staffId, schoolId } });
  if (!staff) throw new HttpError(404, 'Staff member not found');

  const pass = await prisma.employeeGatePass.create({
    data: {
      ...data,
      schoolId,
      staffName: staff.name,
      employeeCode: staff.employeeCode,
    },
  });
  res.status(201).json({ gatePass: pass });
});

router.patch('/gate-passes/:id/return', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const id = String(req.params.id);
  const existing = await prisma.employeeGatePass.findFirst({ where: { id, schoolId } });
  if (!existing) throw new HttpError(404, 'Employee gate pass not found');

  const pass = await prisma.employeeGatePass.update({
    where: { id },
    data: { status: 'RETURNED', actualReturnTime: new Date().toTimeString().slice(0, 5) },
  });
  res.json({ gatePass: pass });
});

export default router;
