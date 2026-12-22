import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database';
import {
  authenticate,
  authorize,
  AuthenticatedRequest,
  resolveStudentScope,
  resolveTenant,
} from '../middleware/auth';
import { HttpError } from '../middleware/errorHandler';
import { requirePortalModule } from '../middleware/moduleAccess';

const router = Router();
router.use(authenticate, resolveTenant, authorize('STUDENT', 'PARENT'), resolveStudentScope);

router.get('/overview', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const studentId = req.targetStudentId!;

  const student = await prisma.student.findFirst({
    where: { id: studentId, schoolId },
    include: { school: true, busRoute: true },
  });
  if (!student) throw new HttpError(404, 'Student not found');

  const [attendances, rfidLogs, dailyActivities, homework, circulars, onlineExams, progressCards, timetable] =
    await Promise.all([
      prisma.studentAttendance.findMany({ where: { studentId, schoolId }, orderBy: { date: 'desc' }, take: 30 }),
      prisma.rfidAttendanceLog.findMany({ where: { studentId, schoolId }, orderBy: { date: 'desc' }, take: 15 }),
      prisma.dailyActivityLog.findMany({ where: { studentId, schoolId }, orderBy: { date: 'desc' }, take: 15 }),
      prisma.homework.findMany({
        where: { schoolId, className: student.className, section: student.section },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
      prisma.circular.findMany({
        where: { schoolId, OR: [{ targetClass: null }, { targetClass: 'All' }, { targetClass: student.className }] },
        orderBy: { date: 'desc' },
        take: 10,
      }),
      prisma.onlineExam.findMany({
        where: { schoolId, className: student.className, isPublished: true },
        include: { submissions: { where: { studentId } } },
        orderBy: { date: 'desc' },
      }),
      prisma.progressCard.findMany({
        where: { schoolId, studentId },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.timetableSlot.findMany({
        where: { schoolId, className: student.className, section: student.section },
        orderBy: { periodNumber: 'asc' },
      }),
    ]);

  const presentDays = attendances.filter((a) => a.status === 'PRESENT').length;
  const attendancePct = attendances.length > 0 ? Math.round((presentDays / attendances.length) * 100) : 100;

  res.json({
    student,
    summary: {
      attendancePct,
      presentDays,
      totalMarkedDays: attendances.length,
      homeworkCount: homework.length,
      upcomingExamsCount: onlineExams.filter((e) => e.submissions.length === 0).length,
    },
    attendances,
    rfidLogs,
    dailyActivities,
    homework,
    circulars,
    onlineExams,
    progressCards,
    timetable,
  });
});

router.get('/academics', requirePortalModule('academics'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const student = await prisma.student.findFirst({ where: { id: req.targetStudentId!, schoolId } });
  if (!student) throw new HttpError(404, 'Student not found');

  const [homework, classwork, notes, videos, syllabus, papers, timetable, examSchedules, liveClasses, downloads, events, gallery, calendar, foodMenu] =
    await Promise.all([
      prisma.homework.findMany({ where: { schoolId, className: student.className, section: student.section }, orderBy: { createdAt: 'desc' } }),
      prisma.classWorkLog.findMany({ where: { schoolId, className: student.className, section: student.section }, orderBy: { date: 'desc' } }),
      prisma.academicNote.findMany({ where: { schoolId, className: student.className }, orderBy: { createdAt: 'desc' } }),
      prisma.academicVideo.findMany({ where: { schoolId, className: student.className }, orderBy: { createdAt: 'desc' } }),
      prisma.syllabusItem.findMany({ where: { schoolId, className: student.className }, orderBy: { createdAt: 'desc' } }),
      prisma.previousYearPaper.findMany({ where: { schoolId, className: student.className }, orderBy: { createdAt: 'desc' } }),
      prisma.timetableSlot.findMany({ where: { schoolId, className: student.className, section: student.section }, orderBy: { periodNumber: 'asc' } }),
      prisma.examSchedule.findMany({ where: { schoolId, className: student.className }, orderBy: { createdAt: 'desc' } }),
      prisma.liveClass.findMany({ where: { schoolId, className: student.className, section: student.section }, orderBy: { startDate: 'desc' } }),
      prisma.downloadResource.findMany({ where: { schoolId, OR: [{ className: null }, { className: student.className }] }, orderBy: { createdAt: 'desc' } }),
      prisma.schoolEvent.findMany({ where: { schoolId }, orderBy: { date: 'desc' }, take: 10 }),
      prisma.galleryItem.findMany({ where: { schoolId }, orderBy: { date: 'desc' }, take: 10 }),
      prisma.academicCalendarEvent.findMany({ where: { schoolId }, orderBy: { startDate: 'asc' } }),
      prisma.foodMenuItem.findMany({ where: { schoolId } }),
    ]);

  res.json({
    student,
    homework,
    classwork,
    notes,
    videos,
    syllabus,
    papers,
    timetable,
    examSchedules,
    liveClasses,
    downloads,
    events,
    gallery,
    calendar,
    foodMenu,
  });
});

router.post('/exams/:examId/submit', requirePortalModule('exams'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const studentId = req.targetStudentId!;
  const examId = String(req.params.examId);

  const exam = await prisma.onlineExam.findFirst({ where: { id: examId, schoolId } });
  if (!exam) throw new HttpError(404, 'Exam not found');

  const existing = await prisma.onlineExamSubmission.findFirst({ where: { examId, studentId } });
  if (existing) throw new HttpError(409, 'You have already submitted this exam');

  const { answers } = z
    .object({
      answers: z.array(z.object({ questionId: z.string(), selectedOption: z.number().int() })),
    })
    .parse(req.body);

  const questions = (exam.questions as unknown as Array<{
    id: string;
    correctOptionIndex: number;
    marks: number;
  }>) || [];

  let score = 0;
  for (const q of questions) {
    const ans = answers.find((a) => a.questionId === q.id);
    if (ans && ans.selectedOption === q.correctOptionIndex) {
      score += q.marks;
    }
  }

  const submission = await prisma.onlineExamSubmission.create({
    data: {
      examId,
      studentId,
      answers,
      score,
      totalMarks: exam.totalMarks,
    },
  });

  res.status(201).json({ submission });
});

export default router;
