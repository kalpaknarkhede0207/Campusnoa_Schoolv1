import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database';
import { schoolClassSchema } from '../config/constants';
import { authenticate, authorize, AuthenticatedRequest, resolveStudentScope, resolveTenant } from '../middleware/auth';
import { workerPool } from '../concurrency/workerPool';
import {
  answerGroundedParentQuery,
  draftBilingualCircular,
  draftNepRemarks,
  generateQuizOrWorksheet,
  parseQuickCommand,
  scanAdmissionPreview,
  scanMarksheetPreview,
} from '../services/ai.service';

const router = Router();
router.use(authenticate, resolveTenant);

router.post('/quick-command', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER'), async (req: AuthenticatedRequest, res) => {
  const { text } = z.object({ text: z.string().min(3) }).parse(req.body);
  const result = await parseQuickCommand(req.tenantSchoolId!, req.user!.userId, text);
  res.json({ preview: result.data, modelUsed: result.modelUsed });
});

router.post('/generate-quiz', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER'), async (req: AuthenticatedRequest, res) => {
  const input = z
    .object({
      className: schoolClassSchema,
      subject: z.string().min(1),
      topic: z.string().min(2),
      count: z.number().int().min(1).max(20).default(5),
      mode: z.enum(['QUIZ', 'WORKSHEET']).default('QUIZ'),
    })
    .parse(req.body);
  const result = await generateQuizOrWorksheet(req.tenantSchoolId!, req.user!.userId, input);
  res.json({ preview: result.data, modelUsed: result.modelUsed });
});

router.post('/draft-circular', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER'), async (req: AuthenticatedRequest, res) => {
  const input = z
    .object({
      bullets: z.string().min(3),
      targetClass: z.string().default('All'),
    })
    .parse(req.body);
  const result = await draftBilingualCircular(req.tenantSchoolId!, req.user!.userId, input);
  res.json({ preview: result.data, modelUsed: result.modelUsed });
});

router.post('/draft-remarks', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER'), async (req: AuthenticatedRequest, res) => {
  const input = z
    .object({
      studentName: z.string().min(1),
      className: schoolClassSchema,
      percentage: z.number().min(0).max(100),
      attendancePct: z.number().min(0).max(100),
    })
    .parse(req.body);
  const result = await draftNepRemarks(req.tenantSchoolId!, req.user!.userId, input);
  res.json({ preview: result.data, modelUsed: result.modelUsed });
});

router.post('/scan-marksheet', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER'), async (req: AuthenticatedRequest, res) => {
  const input = z
    .object({
      className: schoolClassSchema,
      section: z.string().default('A'),
      maxMarks: z.number().positive().default(100),
      imageBase64: z.string().optional(),
      rawText: z.string().optional(),
    })
    .parse(req.body);

  const students = await prisma.student.findMany({
    where: { schoolId: req.tenantSchoolId!, className: input.className, section: input.section, isActive: true },
    select: { scholarNo: true, firstName: true, lastName: true },
  });
  const roster = students.map((s) => ({ scholarNo: s.scholarNo, name: `${s.firstName} ${s.lastName}`.trim() }));

  const result = await scanMarksheetPreview(req.tenantSchoolId!, req.user!.userId, {
    imageBase64: input.imageBase64,
    rawText: input.rawText,
    roster,
    maxMarks: input.maxMarks,
  });
  res.json({ preview: result.data, modelUsed: result.modelUsed });
});

router.post('/scan-admission', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), async (req: AuthenticatedRequest, res) => {
  const input = z
    .object({
      imageBase64: z.string().optional(),
      rawText: z.string().optional(),
    })
    .parse(req.body);
  const result = await scanAdmissionPreview(req.tenantSchoolId!, req.user!.userId, input);
  res.json({ preview: result.data, modelUsed: result.modelUsed });
});

router.post('/suggest-proxies', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const input = z
    .object({
      day: z.enum(['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY']).default('MONDAY'),
      periodNumber: z.number().int().min(1).max(8).default(1),
      className: schoolClassSchema,
      absentStaffId: z.string().min(1),
    })
    .parse(req.body);

  const [staff, busySlots, subs] = await Promise.all([
    prisma.staff.findMany({ where: { schoolId, isActive: true } }),
    prisma.timetableSlot.findMany({ where: { schoolId, day: input.day, periodNumber: input.periodNumber } }),
    prisma.teacherSubstitution.findMany({ where: { schoolId } }),
  ]);

  const weeklySubCounts: Record<string, number> = {};
  for (const s of subs) {
    weeklySubCounts[s.substituteStaffId] = (weeklySubCounts[s.substituteStaffId] || 0) + 1;
  }

  const workerResult = await workerPool.run<{ candidates: unknown[] }>('PROXY_RANK', {
    day: input.day,
    periodNumber: input.periodNumber,
    className: input.className,
    absentStaffId: input.absentStaffId,
    staff,
    busyTeacherNames: busySlots.map((b) => b.teacherName),
    weeklySubCounts,
  });

  res.json({ candidates: workerResult.result.candidates, workerThreadId: workerResult.threadId });
});

router.get('/daily-risks', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const today = new Date().toISOString().slice(0, 10);

  const [students, todayAtt, pendingStaffLeaves, overduePayments, feeStructures] = await Promise.all([
    prisma.student.findMany({ where: { schoolId, isActive: true } }),
    prisma.studentAttendance.findMany({ where: { schoolId, date: today } }),
    prisma.staffLeaveRequest.findMany({ where: { schoolId, status: 'PENDING' } }),
    prisma.feePayment.findMany({ where: { schoolId, status: 'SUCCESS' } }),
    prisma.feeStructure.findMany({ where: { schoolId } }),
  ]);

  const markedStudentIds = new Set(todayAtt.map((a) => a.studentId));
  const activeClassSections = Array.from(new Set(students.map((s) => `${s.className}-${s.section}`)));
  const unmarkedClasses = activeClassSections.filter((cs) => {
    const [cls, sec] = cs.split('-');
    return !students.some((s) => s.className === cls && s.section === sec && markedStudentIds.has(s.id));
  });

  const feeDefaulters = students
    .map((s) => {
      const total = feeStructures.filter((f) => f.className === s.className).reduce((sum, f) => sum + f.totalFee, 0) || 16500;
      const paid = overduePayments.filter((p) => p.studentId === s.id).reduce((sum, p) => sum + p.amount, 0);
      return { studentId: s.id, name: `${s.firstName} ${s.lastName}`, className: s.className, section: s.section, fatherMobile: s.fatherMobile, balance: Math.max(0, total - paid) };
    })
    .filter((d) => d.balance > 0)
    .slice(0, 10);

  res.json({
    unmarkedClasses,
    absentStudentsToday: todayAtt.filter((a) => a.status === 'ABSENT').length,
    pendingStaffLeaves: pendingStaffLeaves.length,
    feeDefaulters,
  });
});

router.post('/parent-assistant', authorize('PARENT', 'STUDENT'), resolveStudentScope, async (req: AuthenticatedRequest, res) => {
  const { question } = z.object({ question: z.string().min(2) }).parse(req.body);
  const result = await answerGroundedParentQuery(
    req.tenantSchoolId!,
    req.user!.userId,
    req.targetStudentId!,
    question
  );
  res.json(result);
});

export default router;
