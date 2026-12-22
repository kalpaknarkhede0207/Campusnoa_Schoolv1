import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database';
import { authenticate, authorize, AuthenticatedRequest, resolveTenant } from '../middleware/auth';

const router = Router();
router.use(authenticate, resolveTenant);

// EVENTS & PTM
router.get('/events', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const events = await prisma.schoolEvent.findMany({
    where: { schoolId },
    orderBy: { date: 'desc' },
  });
  res.json({ events });
});

router.post('/events', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const schema = z.object({
    title: z.string().min(2),
    eventType: z.string().default('FUNCTION'),
    date: z.string().min(4),
    startTime: z.string().optional(),
    endTime: z.string().optional(),
    location: z.string().optional(),
    description: z.string().min(2),
  });
  const data = schema.parse(req.body);
  const event = await prisma.schoolEvent.create({ data: { ...data, schoolId } });
  res.status(201).json({ event });
});

// LIVE CLASSES
router.get('/live-classes', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const liveClasses = await prisma.liveClass.findMany({
    where: { schoolId },
    include: { instructor: { select: { name: true } } },
    orderBy: { startDate: 'desc' },
  });
  res.json({ liveClasses });
});

router.post('/live-classes', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const schema = z.object({
    className: z.string().min(1),
    section: z.string().min(1),
    subject: z.string().min(1),
    instructorId: z.string().optional(),
    title: z.string().min(2),
    startDate: z.string().min(4),
    startTime: z.string().min(2),
    endDate: z.string().min(4),
    endTime: z.string().min(2),
    meetingLink: z.string().min(4),
    platform: z.enum(['GOOGLE_MEET', 'ZOOM', 'BUILTIN']).default('GOOGLE_MEET'),
    status: z.enum(['UPCOMING', 'LIVE', 'COMPLETED']).default('UPCOMING'),
  });
  const data = schema.parse(req.body);
  const liveClass = await prisma.liveClass.create({
    data: { ...data, schoolId },
    include: { instructor: { select: { name: true } } },
  });
  res.status(201).json({ liveClass });
});

// FOOD MENU
router.get('/food-menu', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const menu = await prisma.foodMenuItem.findMany({
    where: { schoolId },
    orderBy: { createdAt: 'asc' },
  });
  res.json({ menu });
});

router.post('/food-menu', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const schema = z.object({
    day: z.string().min(3),
    breakfast: z.string().min(2),
    lunch: z.string().min(2),
    snack: z.string().min(2),
    classCategory: z.string().optional(),
  });
  const data = schema.parse(req.body);
  const item = await prisma.foodMenuItem.create({ data: { ...data, schoolId } });
  res.status(201).json({ item });
});

// GALLERY
router.get('/gallery', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const gallery = await prisma.galleryItem.findMany({
    where: { schoolId },
    orderBy: [{ sortOrder: 'asc' }, { date: 'desc' }],
  });
  res.json({ gallery });
});

router.post('/gallery', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const schema = z.object({
    title: z.string().min(2),
    category: z.string().min(2),
    className: z.string().optional(),
    displayType: z.string().default('Photo'),
    mediaUrls: z.array(z.string()).min(1),
    sortOrder: z.number().int().default(0),
    date: z.string().default(() => new Date().toISOString().slice(0, 10)),
  });
  const data = schema.parse(req.body);
  const item = await prisma.galleryItem.create({ data: { ...data, schoolId } });
  res.status(201).json({ item });
});

// ACADEMIC CALENDAR
router.get('/calendar', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const calendar = await prisma.academicCalendarEvent.findMany({
    where: { schoolId },
    orderBy: { startDate: 'asc' },
  });
  res.json({ calendar });
});

router.post('/calendar', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const schema = z.object({
    title: z.string().min(2),
    startDate: z.string().min(4),
    endDate: z.string().min(4),
    type: z.enum(['HOLIDAY', 'EXAM', 'EVENT', 'VACATION']).default('EVENT'),
    description: z.string().optional(),
  });
  const data = schema.parse(req.body);
  const event = await prisma.academicCalendarEvent.create({ data: { ...data, schoolId } });
  res.status(201).json({ event });
});

export default router;
