import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database';
import { authenticate, authorize, AuthenticatedRequest, resolveTeacherScope, resolveTenant } from '../middleware/auth';
import { HttpError } from '../middleware/errorHandler';

const router = Router();
router.use(authenticate, resolveTenant);

async function ensureTeacherClassAccess(req: AuthenticatedRequest, className: string, section: string) {
  if (req.user?.role !== 'TEACHER') return;
  await new Promise<void>((resolve, reject) => {
    resolveTeacherScope(req, {} as never, (err?: unknown) => {
      if (err) reject(err);
      else resolve();
    });
  });
  const assigned = req.assignedClasses || [];
  if (assigned.length > 0 && !assigned.some((c) => c.className === className && c.section === section)) {
    throw new HttpError(403, `You can only edit timetables for your assigned classes.`);
  }
}

const timetableSlotSchema = z.object({
  className: z.string().min(1),
  section: z.string().min(1),
  day: z.enum(['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY']),
  periodNumber: z.number().int().min(1).max(12),
  startTime: z.string().min(2),
  endTime: z.string().min(2),
  subject: z.string().min(1),
  teacherName: z.string().min(1),
  room: z.string().optional(),
});

// TIMETABLE
router.get('/timetable', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const { className, section } = req.query;
  const where: Record<string, unknown> = { schoolId };
  if (className && className !== 'All') where.className = String(className);
  if (section && section !== 'All') where.section = String(section);

  const slots = await prisma.timetableSlot.findMany({
    where,
    orderBy: [{ periodNumber: 'asc' }, { day: 'asc' }],
  });
  res.json({ slots });
});

router.post('/timetable', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const data = timetableSlotSchema.parse(req.body);
  await ensureTeacherClassAccess(req, data.className, data.section);

  const existingClassSlot = await prisma.timetableSlot.findFirst({
    where: {
      schoolId,
      className: data.className,
      section: data.section,
      day: data.day,
      periodNumber: data.periodNumber,
    },
  });
  if (existingClassSlot) {
    throw new HttpError(
      409,
      `${data.className}-${data.section} already has ${existingClassSlot.subject} on ${data.day} Period ${data.periodNumber}. Edit or delete it first.`
    );
  }

  const slot = await prisma.timetableSlot.create({ data: { ...data, schoolId } });
  res.status(201).json({ slot });
});

router.put('/timetable/:id', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const id = String(req.params.id);
  const existing = await prisma.timetableSlot.findFirst({ where: { id, schoolId } });
  if (!existing) throw new HttpError(404, 'Timetable slot not found');
  await ensureTeacherClassAccess(req, existing.className, existing.section);

  const data = timetableSlotSchema.partial().parse(req.body);
  if (data.className && data.section) {
    await ensureTeacherClassAccess(req, data.className, data.section);
  }

  const slot = await prisma.timetableSlot.update({
    where: { id },
    data,
  });
  res.json({ slot });
});

router.delete('/timetable/:id', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const id = String(req.params.id);
  const existing = await prisma.timetableSlot.findFirst({ where: { id, schoolId } });
  if (!existing) throw new HttpError(404, 'Timetable slot not found');
  await ensureTeacherClassAccess(req, existing.className, existing.section);

  await prisma.timetableSlot.delete({ where: { id } });
  res.json({ message: 'Deleted' });
});

// EXAM SCHEDULES
router.get('/schedules', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const schedules = await prisma.examSchedule.findMany({
    where: { schoolId },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ schedules });
});

router.post('/schedules', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const schema = z.object({
    examTitle: z.string().min(2),
    className: z.string().min(1),
    papers: z.array(
      z.object({
        subject: z.string(),
        date: z.string(),
        day: z.string(),
        startTime: z.string(),
        endTime: z.string(),
        maxMarks: z.number(),
      })
    ),
  });
  const data = schema.parse(req.body);
  const schedule = await prisma.examSchedule.create({ data: { ...data, schoolId } });
  res.status(201).json({ schedule });
});

// ONLINE MCQ EXAMS
router.get('/online', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const exams = await prisma.onlineExam.findMany({
    where: { schoolId },
    include: { _count: { select: { submissions: true } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ exams });
});

router.post('/online', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const schema = z.object({
    title: z.string().min(2),
    className: z.string().min(1),
    subject: z.string().min(1),
    chapter: z.string().optional(),
    date: z.string().min(4),
    startTime: z.string().min(2),
    endTime: z.string().min(2),
    durationMinutes: z.number().int().min(5).default(30),
    totalMarks: z.number().int().min(1),
    questions: z.array(
      z.object({
        id: z.string(),
        question: z.string(),
        options: z.array(z.string()).min(2),
        correctOptionIndex: z.number().int().min(0),
        marks: z.number().int().min(1),
      })
    ),
    isPublished: z.boolean().default(true),
  });
  const data = schema.parse(req.body);
  const exam = await prisma.onlineExam.create({ data: { ...data, schoolId } });
  res.status(201).json({ exam });
});

// PROGRESS CARDS / REPORT CARDS
router.get('/progress-cards', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const { studentId, examName } = req.query;
  const where: Record<string, unknown> = { schoolId };
  if (studentId && studentId !== 'All') where.studentId = String(studentId);
  if (examName && examName !== 'All') where.examName = String(examName);

  const progressCards = await prisma.progressCard.findMany({
    where,
    include: {
      student: {
        select: {
          firstName: true,
          lastName: true,
          scholarNo: true,
          admissionNo: true,
          rollNo: true,
          className: true,
          section: true,
          fatherName: true,
          motherName: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ progressCards });
});

router.get('/progress-cards/:id', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const id = String(req.params.id);
  const progressCard = await prisma.progressCard.findFirst({
    where: { id, schoolId },
    include: {
      student: {
        select: {
          firstName: true,
          lastName: true,
          scholarNo: true,
          admissionNo: true,
          rollNo: true,
          className: true,
          section: true,
          fatherName: true,
          motherName: true,
          dateOfBirth: true,
        },
      },
    },
  });
  if (!progressCard) throw new HttpError(404, 'Progress card not found');
  res.json({ progressCard });
});

router.post('/progress-cards', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const schema = z.object({
    studentId: z.string().min(1),
    examName: z.string().min(2),
    session: z.string().default('2026-2027'),
    subjects: z.array(
      z.object({
        subject: z.string(),
        maxMarks: z.number().positive(),
        marksObtained: z.number().min(0),
        grade: z.string(),
      })
    ),
    coScholastic: z
      .array(z.object({ trait: z.string(), grade: z.string() }))
      .optional(),
    attendanceDays: z.number().int().min(0).default(0),
    totalWorkingDays: z.number().int().min(0).default(0),
    teacherRemarks: z.string().optional(),
    publishedDate: z.string().default(() => new Date().toISOString().slice(0, 10)),
  });
  const data = schema.parse(req.body);
  const student = await prisma.student.findFirst({ where: { id: data.studentId, schoolId } });
  if (!student) throw new HttpError(404, 'Student not found');

  const totalMarks = data.subjects.reduce((s, item) => s + item.maxMarks, 0);
  const obtainedMarks = data.subjects.reduce((s, item) => s + item.marksObtained, 0);
  const percentage = totalMarks > 0 ? Number(((obtainedMarks / totalMarks) * 100).toFixed(2)) : 0;
  const overallGrade =
    percentage >= 90
      ? 'A+'
      : percentage >= 80
        ? 'A'
        : percentage >= 70
          ? 'B+'
          : percentage >= 60
            ? 'B'
            : percentage >= 50
              ? 'C'
              : percentage >= 35
                ? 'D'
                : 'E';

  const card = await prisma.progressCard.create({
    data: {
      ...data,
      schoolId,
      totalMarks,
      obtainedMarks,
      percentage,
      overallGrade,
    },
    include: { student: true },
  });
  res.status(201).json({ progressCard: card });
});

// CBSE 8-POINT GRADE MASTER
const CBSE_GRADE_SCALE = [
  { grade: 'A1', minPct: 91, maxPct: 100, gradePoint: 10, remark: 'Outstanding' },
  { grade: 'A2', minPct: 81, maxPct: 90.99, gradePoint: 9, remark: 'Excellent' },
  { grade: 'B1', minPct: 71, maxPct: 80.99, gradePoint: 8, remark: 'Very Good' },
  { grade: 'B2', minPct: 61, maxPct: 70.99, gradePoint: 7, remark: 'Good' },
  { grade: 'C1', minPct: 51, maxPct: 60.99, gradePoint: 6, remark: 'Above Average' },
  { grade: 'C2', minPct: 41, maxPct: 50.99, gradePoint: 5, remark: 'Average' },
  { grade: 'D', minPct: 33, maxPct: 40.99, gradePoint: 4, remark: 'Needs Improvement' },
  { grade: 'E1', minPct: 21, maxPct: 32.99, gradePoint: 0, remark: 'Essential Repeat' },
  { grade: 'E2', minPct: 0, maxPct: 20.99, gradePoint: 0, remark: 'Essential Repeat' },
];

function getCbseGrade(pct: number): string {
  const found = CBSE_GRADE_SCALE.find((g) => pct >= g.minPct);
  return found ? found.grade : 'E2';
}

router.get('/grade-scale', async (_req, res) => {
  res.json({ grades: CBSE_GRADE_SCALE });
});

// ADMIT CARDS & EXAM ROLL NO. ALLOCATION
router.get('/admit-cards', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const { examTitle, className, section } = req.query;
  const studentFilter: Record<string, unknown> = { schoolId, isActive: true };
  if (className && className !== 'All') studentFilter.className = String(className);
  if (section && section !== 'All') studentFilter.section = String(section);

  const cards = await prisma.admitCard.findMany({
    where: {
      schoolId,
      ...(examTitle ? { examTitle: String(examTitle) } : {}),
      student: studentFilter,
    },
    include: {
      student: {
        select: {
          id: true,
          scholarNo: true,
          admissionNo: true,
          firstName: true,
          lastName: true,
          className: true,
          section: true,
          fatherName: true,
          fatherMobile: true,
          photoUrl: true,
          examRollNo: true,
        },
      },
    },
    orderBy: [{ examRollNo: 'asc' }],
  });

  res.json({ admitCards: cards });
});

router.post('/admit-cards/generate', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const data = z
    .object({
      examTitle: z.string().min(2),
      className: z.string().min(1),
      section: z.string().default('A'),
      allowWithDues: z.boolean().default(false),
    })
    .parse(req.body);

  const [students, structures, payments] = await Promise.all([
    prisma.student.findMany({
      where: { schoolId, isActive: true, className: data.className, section: data.section },
      orderBy: [{ firstName: 'asc' }, { scholarNo: 'asc' }],
    }),
    prisma.feeStructure.findMany({ where: { schoolId } }),
    prisma.feePayment.findMany({ where: { schoolId, status: 'SUCCESS' } }),
  ]);

  const classStructures = structures.filter((s) => s.className === data.className || s.className === 'ALL');
  const totalDue = classStructures.length > 0 ? classStructures.reduce((sum, s) => sum + s.totalFee, 0) : 14000;
  const prefix = `${data.className.replace(/[^A-Za-z0-9]/g, '').toUpperCase()}${data.section.toUpperCase()}`;

  const generated = [];
  const blockedWithDues = [];

  for (let i = 0; i < students.length; i++) {
    const st = students[i];
    const paid = payments.filter((p) => p.studentId === st.id).reduce((sum, p) => sum + p.amount, 0);
    const balance = Math.max(0, totalDue - paid);
    const noDuesVerified = balance === 0;

    if (!noDuesVerified && !data.allowWithDues) {
      blockedWithDues.push({
        studentId: st.id,
        name: `${st.firstName} ${st.lastName}`.trim(),
        scholarNo: st.scholarNo,
        balance,
      });
      continue;
    }

    const examRollNo = st.examRollNo || `${prefix}-${String(i + 1).padStart(3, '0')}`;
    const card = await prisma.$transaction(async (tx) => {
      await tx.student.update({ where: { id: st.id }, data: { examRollNo } });
      return tx.admitCard.upsert({
        where: {
          schoolId_examTitle_studentId: { schoolId, examTitle: data.examTitle, studentId: st.id },
        },
        update: { examRollNo, noDuesVerified, feeBalanceAtIssue: balance },
        create: {
          schoolId,
          examTitle: data.examTitle,
          studentId: st.id,
          examRollNo,
          noDuesVerified,
          feeBalanceAtIssue: balance,
        },
      });
    });
    generated.push(card);
  }

  res.status(201).json({
    generatedCount: generated.length,
    blockedCount: blockedWithDues.length,
    blockedWithDues,
  });
});

// EXAM ROOM MASTER & AUTO SEATING
router.get('/rooms', async (req: AuthenticatedRequest, res) => {
  const rooms = await prisma.examRoom.findMany({
    where: { schoolId: req.tenantSchoolId! },
    orderBy: { roomNo: 'asc' },
  });
  res.json({ rooms });
});

router.post('/rooms', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const data = z
    .object({
      roomNo: z.string().min(1),
      roomName: z.string().min(1),
      rows: z.number().int().min(1).max(30).default(5),
      benchesPerRow: z.number().int().min(1).max(20).default(4),
      seatsPerBench: z.number().int().min(1).max(3).default(2),
    })
    .parse(req.body);
  const capacity = data.rows * data.benchesPerRow * data.seatsPerBench;

  const room = await prisma.examRoom.upsert({
    where: { schoolId_roomNo: { schoolId, roomNo: data.roomNo } },
    update: { ...data, capacity },
    create: { ...data, capacity, schoolId },
  });
  res.status(201).json({ room });
});

router.delete('/rooms/:id', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const id = String(req.params.id);
  const existing = await prisma.examRoom.findFirst({ where: { id, schoolId } });
  if (!existing) throw new HttpError(404, 'Exam room not found');
  await prisma.examRoom.delete({ where: { id } });
  res.json({ ok: true });
});

router.get('/seating', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const { examTitle, roomId } = req.query;
  const allocations = await prisma.examSeatingAllocation.findMany({
    where: {
      schoolId,
      ...(examTitle ? { examTitle: String(examTitle) } : {}),
      ...(roomId && roomId !== 'All' ? { roomId: String(roomId) } : {}),
    },
    include: {
      room: true,
      student: {
        select: {
          scholarNo: true,
          examRollNo: true,
          firstName: true,
          lastName: true,
          className: true,
          section: true,
        },
      },
    },
    orderBy: [{ room: { roomNo: 'asc' } }, { seatLabel: 'asc' }],
  });
  res.json({ allocations });
});

router.post('/seating/auto-allocate', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const data = z
    .object({
      examTitle: z.string().min(2),
      examDate: z.string().min(4),
      className: z.string().min(1),
      section: z.string().default('A'),
      invigilatorName: z.string().optional(),
    })
    .parse(req.body);

  const [rooms, students] = await Promise.all([
    prisma.examRoom.findMany({ where: { schoolId }, orderBy: { roomNo: 'asc' } }),
    prisma.student.findMany({
      where: { schoolId, isActive: true, className: data.className, section: data.section },
      orderBy: [{ examRollNo: 'asc' }, { firstName: 'asc' }],
    }),
  ]);
  if (rooms.length === 0) throw new HttpError(400, 'Create at least one Exam Room first');

  const slots: { roomId: string; seatLabel: string }[] = [];
  for (const room of rooms) {
    for (let r = 1; r <= room.rows; r++) {
      for (let b = 1; b <= room.benchesPerRow; b++) {
        for (let s = 1; s <= room.seatsPerBench; s++) {
          slots.push({ roomId: room.id, seatLabel: `R${r}-B${b}-S${s}` });
        }
      }
    }
  }
  if (slots.length < students.length) {
    throw new HttpError(400, `Insufficient capacity (${slots.length}) for ${students.length} students`);
  }

  let allocated = 0;
  for (let i = 0; i < students.length; i++) {
    const slot = slots[i];
    await prisma.examSeatingAllocation.upsert({
      where: {
        schoolId_examTitle_studentId: { schoolId, examTitle: data.examTitle, studentId: students[i].id },
      },
      update: {
        examDate: data.examDate,
        roomId: slot.roomId,
        seatLabel: slot.seatLabel,
        invigilatorName: data.invigilatorName,
      },
      create: {
        schoolId,
        examTitle: data.examTitle,
        examDate: data.examDate,
        roomId: slot.roomId,
        studentId: students[i].id,
        seatLabel: slot.seatLabel,
        invigilatorName: data.invigilatorName,
      },
    });
    allocated++;
  }

  res.status(201).json({ allocatedCount: allocated });
});

// OPTIONAL SUBJECT ALLOCATION & BROADSHEET
router.patch('/subject-allocation/:studentId', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const studentId = String(req.params.studentId);
  const existing = await prisma.student.findFirst({ where: { id: studentId, schoolId } });
  if (!existing) throw new HttpError(404, 'Student not found');

  const data = z.object({ optionalSubjects: z.array(z.string().min(1)) }).parse(req.body);
  const updated = await prisma.student.update({
    where: { id: studentId },
    data: { optionalSubjects: data.optionalSubjects },
  });
  res.json({ student: updated });
});

router.get('/broadsheet', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const { className, section, examName } = req.query;
  if (!className || className === 'All') {
    return res.json({ rows: [], subjects: [] });
  }

  const students = await prisma.student.findMany({
    where: {
      schoolId,
      isActive: true,
      className: String(className),
      ...(section && section !== 'All' ? { section: String(section) } : {}),
    },
    include: {
      progressCards: {
        where: examName && examName !== 'All' ? { examName: String(examName) } : undefined,
        orderBy: { createdAt: 'desc' },
      },
    },
    orderBy: [{ section: 'asc' }, { firstName: 'asc' }],
  });

  const subjectSet = new Set<string>();
  const rawRows = students.map((st) => {
    const card = st.progressCards[0];
    const marksBySubject: Record<string, { obtained: number; max: number; grade: string }> = {};
    let totalMax = 0;
    let totalObtained = 0;
    if (card && Array.isArray(card.subjects)) {
      for (const item of card.subjects as Array<{ subject: string; maxMarks: number; marksObtained: number; grade: string }>) {
        subjectSet.add(item.subject);
        marksBySubject[item.subject] = {
          obtained: item.marksObtained,
          max: item.maxMarks,
          grade: item.grade,
        };
        totalMax += item.maxMarks;
        totalObtained += item.marksObtained;
      }
    }
    const percentage = totalMax > 0 ? Number(((totalObtained / totalMax) * 100).toFixed(2)) : 0;
    return {
      studentId: st.id,
      scholarNo: st.scholarNo,
      name: `${st.firstName} ${st.lastName}`.trim(),
      className: st.className,
      section: st.section,
      examName: card?.examName || 'Not Entered',
      marksBySubject,
      totalMax,
      totalObtained,
      percentage,
      cbseGrade: totalMax > 0 ? getCbseGrade(percentage) : '-',
    };
  });

  const sorted = [...rawRows].sort((a, b) => b.percentage - a.percentage);
  const rankMap = new Map<string, number>();
  sorted.forEach((r, idx) => {
    if (r.totalMax > 0) rankMap.set(r.studentId, idx + 1);
  });

  const rows = rawRows.map((r) => ({ ...r, rank: rankMap.get(r.studentId) || null }));
  res.json({ rows, subjects: Array.from(subjectSet) });
});

// NEP 2020 HOLISTIC PROGRESS CARD (HPC)
router.get('/hpc', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const { className, section, term } = req.query;
  const studentFilter: Record<string, unknown> = { schoolId, isActive: true };
  if (className && className !== 'All') studentFilter.className = String(className);
  if (section && section !== 'All') studentFilter.section = String(section);

  const cards = await prisma.holisticProgressCard.findMany({
    where: {
      schoolId,
      ...(term ? { term: String(term) } : {}),
      student: studentFilter,
    },
    include: {
      student: {
        select: { id: true, scholarNo: true, firstName: true, lastName: true, className: true, section: true },
      },
    },
    orderBy: { updatedAt: 'desc' },
  });
  res.json({ hpcCards: cards });
});

router.post('/hpc', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const data = z
    .object({
      studentId: z.string().min(1),
      term: z.string().min(2),
      stage: z.enum(['FOUNDATIONAL', 'PREPARATORY', 'MIDDLE']),
      domains: z.array(
        z.object({
          domain: z.string().min(1),
          level: z.enum(['STREAM', 'MOUNTAIN', 'SKY', 'EMERGING', 'PROFICIENT', 'ADVANCED']),
          observation: z.string().optional(),
        })
      ),
      teacherReflection: z.string().optional(),
      parentReflection: z.string().optional(),
      peerFeedback: z.string().optional(),
    })
    .parse(req.body);

  const student = await prisma.student.findFirst({ where: { id: data.studentId, schoolId } });
  if (!student) throw new HttpError(404, 'Student not found');

  const hpc = await prisma.holisticProgressCard.upsert({
    where: {
      schoolId_studentId_term: { schoolId, studentId: data.studentId, term: data.term },
    },
    update: data,
    create: { ...data, schoolId },
    include: {
      student: { select: { id: true, scholarNo: true, firstName: true, lastName: true, className: true, section: true } },
    },
  });
  res.status(201).json({ hpcCard: hpc });
});

export default router;
