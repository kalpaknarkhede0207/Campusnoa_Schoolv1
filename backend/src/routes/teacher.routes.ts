import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database';
import { schoolClassSchema } from '../config/constants';
import {
  authenticate,
  authorize,
  AuthenticatedRequest,
  resolveTeacherScope,
  resolveTenant,
} from '../middleware/auth';
import { HttpError } from '../middleware/errorHandler';
import { requirePortalModule } from '../middleware/moduleAccess';
import {
  deleteObject,
  isValidSchoolKey,
  MAX_UPLOAD_BYTES,
  resolveReadUrl,
} from '../services/storage.service';

const router = Router();
router.use(authenticate, resolveTenant, authorize('TEACHER'), resolveTeacherScope);

function isClassAssigned(assigned: { className: string; section: string }[], className: string, section: string) {
  return assigned.some((a) => a.className === className && a.section === section);
}

router.get('/overview', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const staffId = req.teacherStaffId!;
  const assigned = req.assignedClasses || [];
  const today = new Date().toISOString().slice(0, 10);

  const [staff, selfAtt, todayTimetable, substitutions, pendingStudentLeaves, pendingDiaries, audits] =
    await Promise.all([
      prisma.staff.findUnique({ where: { id: staffId } }),
      prisma.staffAttendance.findUnique({ where: { staffId_date: { staffId, date: today } } }),
      prisma.timetableSlot.findMany({ where: { schoolId }, orderBy: { periodNumber: 'asc' } }),
      prisma.teacherSubstitution.findMany({ where: { schoolId, substituteStaffId: staffId, date: today } }),
      prisma.leaveRequest.findMany({
        where: { schoolId, status: 'PENDING', applicantRole: 'STUDENT' },
        include: { student: true },
      }),
      prisma.teacherDiary.count({ where: { schoolId, staffId, status: 'PENDING' } }),
      prisma.staffAudit.findMany({ where: { schoolId, staffId }, orderBy: { inspectionDate: 'desc' }, take: 5 }),
    ]);

  const myClassLeaves = pendingStudentLeaves.filter(
    (l) => l.student && isClassAssigned(assigned, l.student.className, l.student.section)
  );
  const myPeriods = todayTimetable.filter((t) => t.teacherName === staff?.name);

  res.json({
    staff,
    assignedClasses: assigned,
    selfAttendance: selfAtt,
    myPeriods,
    substitutions,
    pendingStudentLeavesCount: myClassLeaves.length,
    pendingDiariesCount: pendingDiaries,
    audits,
  });
});

router.get('/students', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const assigned = req.assignedClasses || [];
  const scope = String(req.query.scope || 'assigned');

  if (scope !== 'all' && assigned.length === 0) {
    res.json({ students: [] });
    return;
  }

  const where: Record<string, unknown> = { schoolId, isActive: true };
  if (scope !== 'all') {
    where.OR = assigned.map((a) => ({ className: a.className, section: a.section }));
  }

  const rows = await prisma.student.findMany({
    where,
    orderBy: [{ className: 'asc' }, { section: 'asc' }, { firstName: 'asc' }],
  });

  const students = rows.map((st) => ({
    ...st,
    canEdit: isClassAssigned(assigned, st.className, st.section),
  }));

  res.json({ students });
});

// Bulk 10-second Daily Care & Hygiene Logger
router.post('/daily-care/bulk', requirePortalModule('attendance'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const assigned = req.assignedClasses || [];
  const input = z
    .object({
      className: schoolClassSchema,
      section: z.string().min(1),
      date: z.string().default(() => new Date().toISOString().slice(0, 10)),
      activityType: z.string().min(2),
      entries: z.array(
        z.object({
          studentId: z.string(),
          activityPoint: z.string(),
          remark: z.string().optional(),
        })
      ),
    })
    .parse(req.body);

  if (!isClassAssigned(assigned, input.className, input.section)) {
    throw new HttpError(403, `You are not assigned to Class ${input.className}-${input.section}`);
  }

  const created = await prisma.$transaction(
    input.entries.map((e) =>
      prisma.dailyActivityLog.create({
        data: {
          schoolId,
          studentId: e.studentId,
          date: input.date,
          activityType: input.activityType,
          activityPoint: e.activityPoint,
          remark: e.remark,
          recordedBy: req.user!.fullName,
        },
      })
    )
  );

  res.status(201).json({ count: created.length });
});

// Class-scoped Student Attendance Read (hydrate saved records)
router.get('/attendance', requirePortalModule('attendance'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const assigned = req.assignedClasses || [];
  const className = String(req.query.className || '');
  const section = String(req.query.section || '');
  const date = String(req.query.date || new Date().toISOString().slice(0, 10));

  if (!className || !section) {
    res.json({ date, statuses: {}, savedCount: 0 });
    return;
  }

  if (!isClassAssigned(assigned, className, section)) {
    throw new HttpError(403, `You are not assigned to Class ${className}-${section}`);
  }

  const students = await prisma.student.findMany({
    where: { schoolId, isActive: true, className, section },
    select: { id: true },
  });
  const studentIds = students.map((s) => s.id);
  const records = studentIds.length
    ? await prisma.studentAttendance.findMany({
        where: { schoolId, date, studentId: { in: studentIds } },
      })
    : [];

  const statuses: Record<string, string> = {};
  for (const r of records) {
    statuses[r.studentId] = r.status;
  }
  res.json({ date, statuses, savedCount: records.length });
});

// Class-scoped Student Attendance Marking
router.post('/attendance', requirePortalModule('attendance'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const assigned = req.assignedClasses || [];
  const input = z
    .object({
      className: schoolClassSchema,
      section: z.string().min(1),
      date: z.string(),
      markedVia: z.enum(['MANUAL', 'QR', 'AI_FACE']).default('MANUAL'),
      sendSms: z.boolean().default(true),
      entries: z.array(
        z.object({
          studentId: z.string(),
          status: z.enum(['PRESENT', 'ABSENT', 'LEAVE', 'HALF_DAY']),
          remark: z.string().optional(),
        })
      ),
    })
    .parse(req.body);

  if (!isClassAssigned(assigned, input.className, input.section)) {
    throw new HttpError(403, `You are not assigned to Class ${input.className}-${input.section}`);
  }

  const results = await prisma.$transaction(
    input.entries.map((entry) =>
      prisma.studentAttendance.upsert({
        where: { studentId_date: { studentId: entry.studentId, date: input.date } },
        update: {
          status: entry.status,
          markedVia: input.markedVia,
          markedByName: req.user!.fullName,
          smsSent: input.sendSms,
          remark: entry.remark,
        },
        create: {
          schoolId,
          studentId: entry.studentId,
          date: input.date,
          status: entry.status,
          markedVia: input.markedVia,
          markedByName: req.user!.fullName,
          smsSent: input.sendSms,
          remark: entry.remark,
        },
      })
    )
  );

  res.json({ updatedCount: results.length });
});

// Marks + NEP 2020 Co-Scholastic Entry (class-scoped)
router.post('/marks', requirePortalModule('exams'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const assigned = req.assignedClasses || [];
  const input = z
    .object({
      studentId: z.string().min(1),
      examName: z.string().min(2),
      session: z.string().default('2026-2027'),
      subjects: z.array(
        z.object({
          subject: z.string(),
          maxMarks: z.number().positive(),
          theoryMarks: z.number().min(0).optional(),
          internalMarks: z.number().min(0).optional(),
          marksObtained: z.number().min(0),
          grade: z.string(),
        })
      ),
      coScholastic: z.array(z.object({ trait: z.string(), grade: z.string() })).optional(),
      attendanceDays: z.number().int().min(0).default(0),
      totalWorkingDays: z.number().int().min(0).default(0),
      teacherRemarks: z.string().optional(),
    })
    .parse(req.body);

  const student = await prisma.student.findFirst({ where: { id: input.studentId, schoolId } });
  if (!student) throw new HttpError(404, 'Student not found');
  if (!isClassAssigned(assigned, student.className, student.section)) {
    throw new HttpError(403, `You are not assigned to Class ${student.className}-${student.section}`);
  }

  const totalMarks = input.subjects.reduce((s, item) => s + item.maxMarks, 0);
  const obtainedMarks = input.subjects.reduce((s, item) => s + item.marksObtained, 0);
  const percentage = totalMarks > 0 ? Number(((obtainedMarks / totalMarks) * 100).toFixed(2)) : 0;
  const overallGrade =
    percentage >= 90 ? 'A+' : percentage >= 80 ? 'A' : percentage >= 70 ? 'B+' : percentage >= 60 ? 'B' : percentage >= 50 ? 'C' : percentage >= 35 ? 'D' : 'E';

  const card = await prisma.progressCard.create({
    data: {
      ...input,
      schoolId,
      totalMarks,
      obtainedMarks,
      percentage,
      overallGrade,
      publishedDate: new Date().toISOString().slice(0, 10),
    },
  });

  res.status(201).json({ progressCard: card });
});

// Leaves (Student Leave Review + Own Staff Leave Apply)
router.get('/leaves', requirePortalModule('staff'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const staffId = req.teacherStaffId!;
  const assigned = req.assignedClasses || [];

  const [studentLeaves, myStaffLeaves] = await Promise.all([
    prisma.leaveRequest.findMany({
      where: { schoolId, applicantRole: 'STUDENT' },
      include: { student: { select: { firstName: true, lastName: true, className: true, section: true, scholarNo: true } } },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.staffLeaveRequest.findMany({
      where: { schoolId, staffId },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  const filteredStudentLeaves = studentLeaves.filter(
    (l) => l.student && isClassAssigned(assigned, l.student.className, l.student.section)
  );

  res.json({ studentLeaves: filteredStudentLeaves, myStaffLeaves });
});

router.post('/staff-leave', requirePortalModule('staff'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const staffId = req.teacherStaffId!;
  const input = z
    .object({
      leaveType: z.enum(['CASUAL', 'MEDICAL', 'EARNED']).default('CASUAL'),
      startDate: z.string().min(4),
      endDate: z.string().min(4),
      reason: z.string().min(3),
    })
    .parse(req.body);

  const leave = await prisma.staffLeaveRequest.create({
    data: {
      ...input,
      schoolId,
      staffId,
      staffName: req.user!.fullName,
    },
  });
  res.status(201).json({ leave });
});

// Teacher PTM Slots
router.get('/ptm-slots', async (req: AuthenticatedRequest, res) => {
  const slots = await prisma.ptmSlot.findMany({
    where: { schoolId: req.tenantSchoolId!, teacherId: req.teacherStaffId! },
    orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
  });
  res.json({ slots });
});

router.post('/ptm-slots', async (req: AuthenticatedRequest, res) => {
  const input = z
    .object({
      date: z.string().min(4),
      startTime: z.string().min(2),
      endTime: z.string().min(2),
    })
    .parse(req.body);

  const slot = await prisma.ptmSlot.create({
    data: {
      schoolId: req.tenantSchoolId!,
      teacherId: req.teacherStaffId!,
      teacherName: req.user!.fullName,
      ...input,
    },
  });
  res.status(201).json({ slot });
});

router.patch('/ptm-slots/:id/remarks', async (req: AuthenticatedRequest, res) => {
  const id = String(req.params.id);
  const { postMeetingRemarks } = z
    .object({ postMeetingRemarks: z.string().min(1) })
    .parse(req.body);

  const existing = await prisma.ptmSlot.findFirst({
    where: { id, schoolId: req.tenantSchoolId!, teacherId: req.teacherStaffId! },
  });
  if (!existing) throw new HttpError(404, 'PTM slot not found');

  const slot = await prisma.ptmSlot.update({
    where: { id },
    data: { postMeetingRemarks, completedAt: new Date() },
  });
  res.json({ slot });
});

router.post('/discipline', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const assigned = req.assignedClasses || [];
  const data = z
    .object({
      studentId: z.string().min(1),
      entryType: z.enum(['MERIT', 'INCIDENT']).default('MERIT'),
      points: z.number().int().optional(),
      category: z.string().min(2),
      severity: z.enum(['LOW', 'MEDIUM', 'HIGH']).default('LOW'),
      description: z.string().min(2),
      actionTaken: z.string().optional(),
    })
    .parse(req.body);

  const student = await prisma.student.findFirst({ where: { id: data.studentId, schoolId } });
  if (!student) throw new HttpError(404, 'Student not found');
  if (!isClassAssigned(assigned, student.className, student.section)) {
    throw new HttpError(403, `You are not assigned to Class ${student.className}-${student.section}`);
  }

  const normalizedPoints =
    data.points !== undefined
      ? data.points
      : data.entryType === 'MERIT'
      ? 5
      : data.severity === 'HIGH'
      ? -10
      : data.severity === 'MEDIUM'
      ? -5
      : -2;

  const priorIncidents =
    data.entryType === 'INCIDENT'
      ? await prisma.disciplineRecord.count({
          where: { schoolId, studentId: student.id, entryType: 'INCIDENT' },
        })
      : 0;

  const record = await prisma.disciplineRecord.create({
    data: {
      schoolId,
      studentId: student.id,
      entryType: data.entryType,
      points: normalizedPoints,
      category: data.category,
      severity: data.severity,
      description: data.description,
      actionTaken: data.actionTaken,
      escalated: data.entryType === 'INCIDENT' && priorIncidents + 1 >= 3,
      date: new Date().toISOString().slice(0, 10),
      recordedBy: req.user!.fullName,
    },
  });

  res.status(201).json({ record, escalated: record.escalated });
});

// Teacher My Performance Audits & Leave Balances
router.get('/my-audits', async (req: AuthenticatedRequest, res) => {
  const audits = await prisma.staffAudit.findMany({
    where: { schoolId: req.tenantSchoolId!, staffId: req.teacherStaffId! },
    orderBy: { inspectionDate: 'desc' },
  });
  res.json({ audits });
});

router.get('/my-leave-balances', async (req: AuthenticatedRequest, res) => {
  const balances = await prisma.staffLeaveBalance.findMany({
    where: { schoolId: req.tenantSchoolId!, staffId: req.teacherStaffId! },
    orderBy: { leaveType: 'asc' },
  });
  res.json({ balances });
});

// Privacy-First Event & Function Student Photos
router.get('/event-photos', requirePortalModule('eventPhotos'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const staffId = req.teacherStaffId!;
  const photos = await prisma.eventPhoto.findMany({
    where: { schoolId, uploadedByStaffId: staffId },
    include: {
      tags: {
        include: {
          student: {
            select: { id: true, scholarNo: true, firstName: true, lastName: true, className: true, section: true },
          },
        },
      },
    },
    orderBy: [{ eventDate: 'desc' }, { createdAt: 'desc' }],
    take: 50,
  });

  const resolvedPhotos = await Promise.all(
    photos.map(async (p) => ({
      ...p,
      imageData: await resolveReadUrl(p.storageKey, p.imageData),
    }))
  );
  res.json({ photos: resolvedPhotos });
});

router.post('/event-photos', requirePortalModule('eventPhotos'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const staffId = req.teacherStaffId!;
  const assigned = req.assignedClasses || [];

  const input = z
    .object({
      eventTitle: z.string().min(2),
      eventDate: z.string().default(() => new Date().toISOString().slice(0, 10)),
      caption: z.string().optional(),
      imageData: z.string().min(20).optional(),
      storageKey: z.string().min(5).optional(),
      sizeBytes: z.number().int().positive().max(MAX_UPLOAD_BYTES).optional(),
      studentIds: z.array(z.string().min(1)).min(1),
    })
    .parse(req.body);

  if (input.storageKey) {
    if (!isValidSchoolKey(input.storageKey, schoolId, 'events')) {
      throw new HttpError(403, 'Invalid storage key for this school');
    }
  } else if (!input.imageData || !input.imageData.startsWith('data:image/')) {
    throw new HttpError(400, 'Valid image upload (JPEG/PNG/WebP) is required');
  }

  const targetStudents = await prisma.student.findMany({
    where: { schoolId, isActive: true, id: { in: input.studentIds } },
    select: { id: true, className: true, section: true },
  });
  if (targetStudents.length !== input.studentIds.length) {
    throw new HttpError(404, 'One or more selected students were not found');
  }

  for (const st of targetStudents) {
    if (!isClassAssigned(assigned, st.className, st.section)) {
      throw new HttpError(403, `You are not assigned to Class ${st.className}-${st.section}`);
    }
  }

  const photo = await prisma.eventPhoto.create({
    data: {
      schoolId,
      eventTitle: input.eventTitle,
      eventDate: input.eventDate,
      caption: input.caption,
      imageData: input.storageKey ? null : input.imageData,
      storageKey: input.storageKey || null,
      sizeBytes: input.sizeBytes ?? null,
      uploadedByStaffId: staffId,
      uploadedByName: req.user!.fullName,
      tags: {
        create: targetStudents.map((st) => ({
          schoolId,
          studentId: st.id,
        })),
      },
    },
    include: {
      tags: {
        include: {
          student: {
            select: { id: true, scholarNo: true, firstName: true, lastName: true, className: true, section: true },
          },
        },
      },
    },
  });

  res.status(201).json({
    photo: {
      ...photo,
      imageData: await resolveReadUrl(photo.storageKey, photo.imageData),
    },
  });
});

router.delete('/event-photos/:id', requirePortalModule('eventPhotos'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const staffId = req.teacherStaffId!;
  const id = String(req.params.id);

  const existing = await prisma.eventPhoto.findFirst({
    where: { id, schoolId, uploadedByStaffId: staffId },
  });
  if (!existing) throw new HttpError(404, 'Event photo not found');

  await deleteObject(existing.storageKey);
  await prisma.eventPhoto.delete({ where: { id } });
  res.json({ ok: true });
});

// Teacher-Owned Student Management (Scoped to Assigned Classes)
const teacherStudentCreateSchema = z.object({
  scholarNo: z.string().min(1),
  admissionNo: z.string().min(1).optional(),
  rollNo: z.string().optional(),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  className: schoolClassSchema,
  section: z.string().min(1),
  dateOfBirth: z.string().min(4),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).default('MALE'),
  bloodGroup: z.string().optional(),
  fatherName: z.string().min(1),
  fatherMobile: z.string().min(6),
  fatherOccupation: z.string().optional(),
  motherName: z.string().min(1),
  motherMobile: z.string().optional(),
  motherOccupation: z.string().optional(),
  address: z.string().min(2),
  medicalAlert: z.string().optional(),
  aadhaarNo: z.string().optional(),
  apaarId: z.string().optional(),
  photoUrl: z.string().nullable().optional(),
});

router.post('/students', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const assigned = req.assignedClasses || [];
  const data = teacherStudentCreateSchema.parse(req.body);

  if (!isClassAssigned(assigned, data.className, data.section)) {
    throw new HttpError(403, `You are not assigned to Class ${data.className}-${data.section}`);
  }
  if (data.photoUrl && !data.photoUrl.startsWith('data:image/') && !data.photoUrl.startsWith('http')) {
    throw new HttpError(400, 'Valid student photo image is required');
  }

  const student = await prisma.student.create({
    data: {
      ...data,
      schoolId,
      admissionNo: data.admissionNo || `ADM-${data.scholarNo}`,
      photoUrl: data.photoUrl === '' ? null : data.photoUrl,
    },
  });

  res.status(201).json({ student });
});

router.patch('/students/:id', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const assigned = req.assignedClasses || [];
  const id = String(req.params.id);

  const existing = await prisma.student.findFirst({ where: { id, schoolId, isActive: true } });
  if (!existing) throw new HttpError(404, 'Student not found');
  if (!isClassAssigned(assigned, existing.className, existing.section)) {
    throw new HttpError(403, `You are not assigned to Class ${existing.className}-${existing.section}`);
  }

  const data = teacherStudentCreateSchema.partial().parse(req.body);
  if (data.className && data.section && !isClassAssigned(assigned, data.className, data.section)) {
    throw new HttpError(403, `You are not assigned to Class ${data.className}-${data.section}`);
  }
  if (data.photoUrl && !data.photoUrl.startsWith('data:image/') && !data.photoUrl.startsWith('http')) {
    throw new HttpError(400, 'Valid student photo image is required');
  }

  const student = await prisma.student.update({
    where: { id },
    data: {
      ...data,
      photoUrl: data.photoUrl === '' ? null : data.photoUrl,
    },
  });

  res.json({ student });
});

// Teacher Own Profile (Synced to Parent Class Teacher Contact Card)
router.get('/profile', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const staffId = req.teacherStaffId!;
  const profile = await prisma.staff.findFirst({ where: { id: staffId, schoolId } });
  if (!profile) throw new HttpError(404, 'Teacher profile not found');
  res.json({ profile });
});

router.patch('/profile', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const staffId = req.teacherStaffId!;
  const data = z
    .object({
      name: z.string().min(2).optional(),
      fatherName: z.string().optional(),
      qualification: z.string().min(1).optional(),
      phone: z.string().min(6).optional(),
      email: z.string().email().optional(),
      dateOfBirth: z.string().optional(),
      address: z.string().optional(),
      photoUrl: z.string().nullable().optional(),
    })
    .parse(req.body);

  if (data.photoUrl && !data.photoUrl.startsWith('data:image/') && !data.photoUrl.startsWith('http')) {
    throw new HttpError(400, 'Valid profile photo image is required');
  }

  const profile = await prisma.staff.update({
    where: { id: staffId },
    data: {
      ...data,
      photoUrl: data.photoUrl === '' ? null : data.photoUrl,
    },
  });
  res.json({ profile });
});

// Teacher Published Report Cards (for direct printing after publish)
router.get('/report-cards', requirePortalModule('exams'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const assigned = req.assignedClasses || [];
  const studentId = req.query.studentId ? String(req.query.studentId) : undefined;
  if (assigned.length === 0) {
    res.json({ reportCards: [] });
    return;
  }

  const where: Record<string, unknown> = {
    schoolId,
    student: {
      isActive: true,
      OR: assigned.map((a) => ({ className: a.className, section: a.section })),
    },
  };
  if (studentId) where.studentId = studentId;

  const reportCards = await prisma.progressCard.findMany({
    where,
    include: {
      student: {
        select: {
          id: true,
          scholarNo: true,
          firstName: true,
          lastName: true,
          className: true,
          section: true,
          photoUrl: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  res.json({ reportCards });
});

router.get('/report-cards/:id', requirePortalModule('exams'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const assigned = req.assignedClasses || [];
  const id = String(req.params.id);

  const reportCard = await prisma.progressCard.findFirst({
    where: { id, schoolId },
    include: {
      student: { include: { school: true } },
    },
  });
  if (!reportCard) throw new HttpError(404, 'Report card not found');
  if (!isClassAssigned(assigned, reportCard.student.className, reportCard.student.section)) {
    throw new HttpError(403, `You are not assigned to Class ${reportCard.student.className}-${reportCard.student.section}`);
  }

  res.json({ reportCard });
});

export default router;
