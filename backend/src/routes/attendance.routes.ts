import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database';
import { authenticate, authorize, AuthenticatedRequest, resolveTenant } from '../middleware/auth';

const router = Router();
router.use(authenticate, resolveTenant);

router.get('/', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const date = String(req.query.date || new Date().toISOString().slice(0, 10));
  const className = req.query.className ? String(req.query.className) : undefined;
  const section = req.query.section ? String(req.query.section) : undefined;

  const studentWhere: Record<string, unknown> = { schoolId, isActive: true };
  if (className && className !== 'All') studentWhere.className = className;
  if (section && section !== 'All') studentWhere.section = section;

  const [students, records] = await Promise.all([
    prisma.student.findMany({
      where: studentWhere,
      orderBy: [{ className: 'asc' }, { section: 'asc' }, { rollNo: 'asc' }, { firstName: 'asc' }],
    }),
    prisma.studentAttendance.findMany({
      where: { schoolId, date },
    }),
  ]);

  const recordMap = new Map(records.map((r) => [r.studentId, r]));
  const roster = students.map((s) => ({
    studentId: s.id,
    scholarNo: s.scholarNo,
    rollNo: s.rollNo,
    name: `${s.firstName} ${s.lastName}`.trim(),
    fatherName: s.fatherName,
    fatherMobile: s.fatherMobile,
    className: s.className,
    section: s.section,
    status: recordMap.get(s.id)?.status || null,
    markedVia: recordMap.get(s.id)?.markedVia || null,
    smsSent: recordMap.get(s.id)?.smsSent || false,
    remark: recordMap.get(s.id)?.remark || '',
  }));

  res.json({ date, roster });
});

const bulkMarkSchema = z.object({
  date: z.string().min(4),
  markedVia: z.enum(['MANUAL', 'QR', 'AI_FACE', 'RFID']).default('MANUAL'),
  sendSms: z.boolean().default(false),
  entries: z.array(
    z.object({
      studentId: z.string(),
      status: z.enum(['PRESENT', 'ABSENT', 'LEAVE', 'HOLIDAY', 'HALF_DAY']),
      remark: z.string().optional(),
    })
  ),
});

router.post(
  '/bulk',
  authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER'),
  async (req: AuthenticatedRequest, res) => {
    const schoolId = req.tenantSchoolId!;
    const data = bulkMarkSchema.parse(req.body);

    const results = await prisma.$transaction(
      data.entries.map((entry) =>
        prisma.studentAttendance.upsert({
          where: { studentId_date: { studentId: entry.studentId, date: data.date } },
          update: {
            status: entry.status,
            markedVia: data.markedVia,
            markedByName: req.user!.fullName,
            smsSent: data.sendSms,
            remark: entry.remark,
          },
          create: {
            schoolId,
            studentId: entry.studentId,
            date: data.date,
            status: entry.status,
            markedVia: data.markedVia,
            markedByName: req.user!.fullName,
            smsSent: data.sendSms,
            remark: entry.remark,
          },
        })
      )
    );

    res.json({ updatedCount: results.length, date: data.date });
  }
);

// RFID Logs
router.get('/rfid', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const logs = await prisma.rfidAttendanceLog.findMany({
    where: { schoolId },
    include: {
      student: { select: { firstName: true, lastName: true, scholarNo: true, className: true, section: true } },
    },
    orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    take: 100,
  });

  res.json({ logs });
});

// Pre-Primary & Primary Daily Activity / Hygiene Logs
router.get('/daily-activity', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const date = req.query.date ? String(req.query.date) : undefined;
  const className = req.query.className ? String(req.query.className) : undefined;

  const where: Record<string, unknown> = { schoolId };
  if (date) where.date = date;
  if (className && className !== 'All') {
    where.student = { className };
  }

  const activities = await prisma.dailyActivityLog.findMany({
    where,
    include: {
      student: { select: { firstName: true, lastName: true, scholarNo: true, className: true, section: true } },
    },
    orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    take: 100,
  });

  res.json({ activities });
});

router.post('/daily-activity', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const schema = z.object({
    studentId: z.string().min(1),
    date: z.string().default(() => new Date().toISOString().slice(0, 10)),
    activityType: z.string().min(2),
    activityPoint: z.string().min(1),
    remark: z.string().optional(),
  });
  const data = schema.parse(req.body);
  const activity = await prisma.dailyActivityLog.create({
    data: {
      ...data,
      schoolId,
      recordedBy: req.user!.fullName,
    },
    include: {
      student: { select: { firstName: true, lastName: true, scholarNo: true, className: true, section: true } },
    },
  });
  res.status(201).json({ activity });
});

export default router;
