import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database';
import { primaryClassSchema } from '../config/constants';
import { authenticate, authorize, AuthenticatedRequest, resolveTenant } from '../middleware/auth';
import { HttpError } from '../middleware/errorHandler';
import { isValidSchoolKey, resolveHomeworkAttachment } from '../services/storage.service';

const router = Router();
router.use(authenticate, resolveTenant);

// HOMEWORK
router.get('/homework', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const { className, section, subject } = req.query;

  const where: Record<string, unknown> = { schoolId };
  if (className && className !== 'All') where.className = String(className);
  if (section && section !== 'All') where.section = String(section);
  if (subject && subject !== 'All') where.subject = String(subject);

  const homework = await prisma.homework.findMany({
    where,
    include: { createdBy: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
  });
  const resolvedHomework = await Promise.all(
    homework.map(async (item) => {
      const urls = Array.isArray(item.attachmentUrls)
        ? item.attachmentUrls.filter((u): u is string => typeof u === 'string')
        : [];
      return {
        ...item,
        attachmentUrls: await Promise.all(urls.map(resolveHomeworkAttachment)),
      };
    })
  );
  res.json({ homework: resolvedHomework });
});

const homeworkSchema = z.object({
  className: primaryClassSchema,
  section: z.string().min(1),
  subject: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  assignDate: z.string().min(4),
  dueDate: z.string().min(4),
  attachmentUrls: z.array(z.string()).max(5, 'Maximum 5 attachments allowed').optional(),
  videoUrl: z.string().optional(),
  pushNotification: z.boolean().default(true),
  smsNotification: z.boolean().default(false),
  createdById: z.string().optional(),
});

router.post('/homework', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const data = homeworkSchema.parse(req.body);
  if (data.attachmentUrls) {
    for (const url of data.attachmentUrls) {
      if (url.startsWith('r2://')) {
        const key = url.slice('r2://'.length);
        if (!isValidSchoolKey(key, schoolId, 'homework')) {
          throw new HttpError(400, 'Invalid homework attachment key.');
        }
      }
    }
  }
  const item = await prisma.homework.create({
    data: { ...data, schoolId },
  });
  const rawUrls = Array.isArray(item.attachmentUrls)
    ? item.attachmentUrls.filter((u): u is string => typeof u === 'string')
    : [];
  const resolvedUrls = await Promise.all(rawUrls.map(resolveHomeworkAttachment));
  res.status(201).json({ homework: { ...item, attachmentUrls: resolvedUrls } });
});

router.delete('/homework/:id', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const id = String(req.params.id);
  const existing = await prisma.homework.findFirst({ where: { id, schoolId } });
  if (!existing) throw new HttpError(404, 'Homework not found');
  await prisma.homework.delete({ where: { id } });
  res.json({ message: 'Deleted' });
});

// ACADEMIC NOTES
router.get('/notes', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const notes = await prisma.academicNote.findMany({
    where: { schoolId },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ notes });
});

router.post('/notes', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const schema = z.object({
    className: z.string().min(1),
    section: z.string().optional(),
    subject: z.string().min(1),
    chapter: z.string().min(1),
    topic: z.string().min(1),
    description: z.string().optional(),
    attachmentUrls: z.array(z.string()).optional(),
  });
  const data = schema.parse(req.body);
  const note = await prisma.academicNote.create({ data: { ...data, schoolId } });
  res.status(201).json({ note });
});

// ACADEMIC VIDEOS
router.get('/videos', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const videos = await prisma.academicVideo.findMany({
    where: { schoolId },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ videos });
});

router.post('/videos', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const schema = z.object({
    className: z.string().min(1),
    subject: z.string().min(1),
    chapter: z.string().min(1),
    topic: z.string().min(1),
    youtubeUrl: z.string().min(4),
    description: z.string().optional(),
  });
  const data = schema.parse(req.body);
  const video = await prisma.academicVideo.create({ data: { ...data, schoolId } });
  res.status(201).json({ video });
});

// SYLLABUS
router.get('/syllabus', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const syllabus = await prisma.syllabusItem.findMany({
    where: { schoolId },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ syllabus });
});

router.post('/syllabus', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const schema = z.object({
    className: z.string().min(1),
    subject: z.string().min(1),
    type: z.string().default('Annual Syllabus'),
    title: z.string().min(1),
    totalLessons: z.number().int().min(0).default(10),
    attachmentUrl: z.string().optional(),
    publishedDate: z.string().default(() => new Date().toISOString().slice(0, 10)),
  });
  const data = schema.parse(req.body);
  const item = await prisma.syllabusItem.create({ data: { ...data, schoolId } });
  res.status(201).json({ syllabus: item });
});

// LESSON PLANS & TEACHER DIARY
router.get('/lesson-plans', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const lessonPlans = await prisma.lessonPlan.findMany({
    where: { schoolId },
    include: { staff: { select: { name: true, employeeCode: true } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ lessonPlans });
});

router.post('/lesson-plans', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const schema = z.object({
    staffId: z.string().min(1),
    className: z.string().min(1),
    section: z.string().min(1),
    subject: z.string().min(1),
    startDate: z.string().min(4),
    endDate: z.string().min(4),
    noOfPeriods: z.number().int().min(1).default(1),
    topic: z.string().min(1),
    description: z.string().min(1),
    attachmentUrl: z.string().optional(),
  });
  const data = schema.parse(req.body);
  const plan = await prisma.lessonPlan.create({
    data: { ...data, schoolId },
    include: { staff: { select: { name: true, employeeCode: true } } },
  });
  res.status(201).json({ lessonPlan: plan });
});

router.get('/diaries', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const diaries = await prisma.teacherDiary.findMany({
    where: { schoolId },
    include: { staff: { select: { name: true, employeeCode: true } } },
    orderBy: { date: 'desc' },
  });
  res.json({ diaries });
});

router.patch('/diaries/:id/verify', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const id = String(req.params.id);
  const existing = await prisma.teacherDiary.findFirst({ where: { id, schoolId } });
  if (!existing) throw new HttpError(404, 'Diary entry not found');

  const updated = await prisma.teacherDiary.update({
    where: { id },
    data: { status: 'VERIFIED', verifiedBy: req.user!.fullName },
  });
  res.json({ diary: updated });
});

// CLASS WORK LOGS
router.get('/classwork', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const classwork = await prisma.classWorkLog.findMany({
    where: { schoolId },
    orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
  });
  res.json({ classwork });
});

router.post('/classwork', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const schema = z.object({
    className: primaryClassSchema,
    section: z.string().min(1),
    subject: z.string().min(1),
    date: z.string().default(() => new Date().toISOString().slice(0, 10)),
    topicTaught: z.string().min(2),
    activity: z.string().min(2),
    remark: z.string().optional(),
  });
  const data = schema.parse(req.body);
  const item = await prisma.classWorkLog.create({
    data: { ...data, schoolId, teacherName: req.user!.fullName },
  });
  res.status(201).json({ classwork: item });
});

// PREVIOUS YEAR / SAMPLE PAPERS
router.get('/papers', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const papers = await prisma.previousYearPaper.findMany({
    where: { schoolId },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ papers });
});

router.post('/papers', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const schema = z.object({
    className: primaryClassSchema,
    subject: z.string().min(1),
    year: z.string().min(4),
    examType: z.string().min(2),
    fileUrl: z.string().min(2),
  });
  const data = schema.parse(req.body);
  const paper = await prisma.previousYearPaper.create({ data: { ...data, schoolId } });
  res.status(201).json({ paper });
});

export default router;
