import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database';
import { schoolClassSchema } from '../config/constants';
import { authenticate, authorize, AuthenticatedRequest, resolveTenant } from '../middleware/auth';
import { jobQueue } from '../concurrency/jobQueue';
import { workerPool } from '../concurrency/workerPool';
import { HttpError } from '../middleware/errorHandler';

const router = Router();
router.use(authenticate, resolveTenant);

router.get('/', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const jobs = await prisma.backgroundJob.findMany({
    where: { schoolId },
    orderBy: { createdAt: 'desc' },
    take: 25,
  });
  res.json({ jobs });
});

router.get('/:id', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const id = String(req.params.id);
  const job = await prisma.backgroundJob.findFirst({ where: { id, schoolId } });
  if (!job) throw new HttpError(404, 'Background job not found');
  res.json({ job });
});

router.post('/timetable-solve', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const input = z
    .object({
      className: schoolClassSchema,
      section: z.string().default('A'),
      subjects: z.array(
        z.object({
          subject: z.string(),
          teacherName: z.string(),
          periodsPerWeek: z.number().int().min(1).max(10),
        })
      ),
    })
    .parse(req.body);

  const existingBusySlots = await prisma.timetableSlot.findMany({
    where: { schoolId },
    select: { day: true, periodNumber: true, teacherName: true },
  });

  const job = await jobQueue.enqueue({
    schoolId,
    type: 'TIMETABLE_SOLVE',
    payload: { ...input, existingBusySlots },
    priority: 2,
    createdBy: req.user!.fullName,
  });
  res.status(202).json({ job });
});

router.post('/payroll-batch', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'ACCOUNTANT'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const { month } = z.object({ month: z.string().min(6) }).parse(req.body);

  const [staff, logs] = await Promise.all([
    prisma.staff.findMany({ where: { schoolId, isActive: true } }),
    prisma.staffAttendance.findMany({ where: { schoolId, date: { startsWith: month } } }),
  ]);

  const attendanceCounts: Record<string, number> = {};
  for (const l of logs) {
    attendanceCounts[l.staffId] = (attendanceCounts[l.staffId] || 0) + 1;
  }

  const job = await jobQueue.enqueue({
    schoolId,
    type: 'PAYROLL_COMPUTE',
    payload: { month, staff, attendanceCounts },
    priority: 2,
    createdBy: req.user!.fullName,
  });
  res.status(202).json({ job });
});

router.post('/export-students-csv', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const students = await prisma.student.findMany({
    where: { schoolId, isActive: true },
    orderBy: [{ className: 'asc' }, { section: 'asc' }, { firstName: 'asc' }],
  });

  const workerRes = await workerPool.run<{ csv: string; rowCount: number }>('CSV_SERIALIZE', {
    headers: ['Scholar No', 'Admission No', 'Name', 'Class', 'Section', 'Father Name', 'Mobile', 'RFID'],
    rows: students.map((s) => [
      s.scholarNo,
      s.admissionNo,
      `${s.firstName} ${s.lastName}`.trim(),
      s.className,
      s.section,
      s.fatherName,
      s.fatherMobile,
      s.rfidCardNo || '',
    ]),
  });

  res.json({
    csv: workerRes.result.csv,
    rowCount: workerRes.result.rowCount,
    workerThreadId: workerRes.threadId,
  });
});

export default router;
