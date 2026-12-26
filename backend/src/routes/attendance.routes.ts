import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database';
import { SCHOOL_CLASSES } from '../config/constants';
import { authenticate, authorize, AuthenticatedRequest, resolveTenant } from '../middleware/auth';
import { HttpError } from '../middleware/errorHandler';

const CLASS_ORDER = new Map<string, number>(SCHOOL_CLASSES.map((c, i) => [c, i]));
const classRank = (name: string) => CLASS_ORDER.get(name) ?? 999;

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

  const [students, records, schoolRow] = await Promise.all([
    prisma.student.findMany({
      where: studentWhere,
      orderBy: [{ className: 'asc' }, { section: 'asc' }, { rollNo: 'asc' }, { firstName: 'asc' }],
    }),
    prisma.studentAttendance.findMany({
      where: { schoolId, date },
    }),
    prisma.school.findUnique({
      where: { id: schoolId },
      select: { templateConfig: true },
    }),
  ]);
  const schoolCfg = (schoolRow?.templateConfig && typeof schoolRow.templateConfig === 'object'
    ? schoolRow.templateConfig
    : {}) as Record<string, unknown>;
  const allowPrincipalAttendanceMarking = schoolCfg.allowPrincipalAttendanceMarking === true;

  const recordMap = new Map(records.map((r) => [r.studentId, r]));
  const roster = students.map((s) => {
    const rec = recordMap.get(s.id);
    return {
      studentId: s.id,
      scholarNo: s.scholarNo,
      rollNo: s.rollNo,
      name: `${s.firstName} ${s.lastName}`.trim(),
      fatherName: s.fatherName,
      fatherMobile: s.fatherMobile,
      className: s.className,
      section: s.section,
      status: rec?.status || null,
      markedVia: rec?.markedVia || null,
      markedByName: rec?.markedByName || null,
      markedAt: rec?.createdAt ? rec.createdAt.toISOString() : null,
      smsSent: rec?.smsSent || false,
      remark: rec?.remark || '',
    };
  });

  // Compute class-wise teacher submission summary (across all active students on this date)
  const allStudentsForSummary =
    className && className !== 'All' || section && section !== 'All'
      ? await prisma.student.findMany({
          where: { schoolId, isActive: true },
          select: { id: true, className: true, section: true },
        })
      : students.map((s) => ({ id: s.id, className: s.className, section: s.section }));

  const classMap = new Map<
    string,
    {
      className: string;
      section: string;
      totalStudents: number;
      markedCount: number;
      presentCount: number;
      absentCount: number;
      leaveCount: number;
      markedByName: string | null;
      markedVia: string | null;
      lastMarkedAt: string | null;
    }
  >();

  for (const s of allStudentsForSummary) {
    const key = `${s.className}|||${s.section}`;
    if (!classMap.has(key)) {
      classMap.set(key, {
        className: s.className,
        section: s.section,
        totalStudents: 0,
        markedCount: 0,
        presentCount: 0,
        absentCount: 0,
        leaveCount: 0,
        markedByName: null,
        markedVia: null,
        lastMarkedAt: null,
      });
    }
    const bucket = classMap.get(key)!;
    bucket.totalStudents += 1;
    const rec = recordMap.get(s.id);
    if (rec) {
      bucket.markedCount += 1;
      if (rec.status === 'PRESENT') bucket.presentCount += 1;
      else if (rec.status === 'ABSENT') bucket.absentCount += 1;
      else bucket.leaveCount += 1;
      if (rec.markedByName) bucket.markedByName = rec.markedByName;
      if (rec.markedVia) bucket.markedVia = rec.markedVia;
      const iso = rec.createdAt.toISOString();
      if (!bucket.lastMarkedAt || iso > bucket.lastMarkedAt) bucket.lastMarkedAt = iso;
    }
  }

  const classSubmissions = Array.from(classMap.values())
    .sort((a, b) => classRank(a.className) - classRank(b.className) || a.section.localeCompare(b.section))
    .map((b) => ({
      ...b,
      status:
        b.markedCount === 0
          ? ('PENDING' as const)
          : b.markedCount >= b.totalStudents
            ? ('MARKED' as const)
            : ('PARTIAL' as const),
    }));

  roster.sort((a, b) => classRank(a.className) - classRank(b.className) || a.section.localeCompare(b.section));

  res.json({ date, roster, classSubmissions, allowPrincipalAttendanceMarking });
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
    if (req.user!.role === 'SCHOOL_ADMIN') {
      const schoolRow = await prisma.school.findUnique({
        where: { id: schoolId },
        select: { templateConfig: true },
      });
      const cfg = (schoolRow?.templateConfig && typeof schoolRow.templateConfig === 'object'
        ? schoolRow.templateConfig
        : {}) as Record<string, unknown>;
      if (cfg.allowPrincipalAttendanceMarking !== true) {
        throw new HttpError(
          403,
          'Principal attendance marking is disabled for this school. Teachers mark attendance, and Principals have view-only access. Enable "Allow Principal to Mark Attendance" in Template Studio if the Principal is the school owner.'
        );
      }
    }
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
