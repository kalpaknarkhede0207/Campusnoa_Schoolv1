import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database';
import { authenticate, authorize, AuthenticatedRequest, resolveTenant } from '../middleware/auth';
import { HttpError } from '../middleware/errorHandler';

const router = Router();
router.use(authenticate, resolveTenant);

// CIRCULARS
router.get('/circulars', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const circulars = await prisma.circular.findMany({
    where: { schoolId },
    orderBy: { date: 'desc' },
  });
  res.json({ circulars });
});

router.post('/circulars', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const schema = z.object({
    title: z.string().min(2),
    date: z.string().min(4),
    targetClass: z.string().optional(),
    targetSection: z.string().optional(),
    content: z.string().min(2),
    attachmentUrl: z.string().optional(),
    smsNotification: z.boolean().default(false),
  });
  const data = schema.parse(req.body);
  const circular = await prisma.circular.create({ data: { ...data, schoolId } });
  res.status(201).json({ circular });
});

router.delete('/circulars/:id', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const id = String(req.params.id);
  const existing = await prisma.circular.findFirst({ where: { id, schoolId } });
  if (!existing) throw new HttpError(404, 'Circular not found');
  await prisma.circular.delete({ where: { id } });
  res.json({ message: 'Deleted' });
});

// NEWSLETTERS
router.get('/newsletters', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const newsletters = await prisma.newsletter.findMany({
    where: { schoolId },
    orderBy: { date: 'desc' },
  });
  res.json({ newsletters });
});

router.post('/newsletters', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const schema = z.object({
    title: z.string().min(2),
    month: z.string().min(2),
    date: z.string().min(4),
    className: z.string().optional(),
    attachmentUrl: z.string().optional(),
  });
  const data = schema.parse(req.body);
  const newsletter = await prisma.newsletter.create({ data: { ...data, schoolId } });
  res.status(201).json({ newsletter });
});

// FEEDBACK & SUGGESTIONS
router.get('/feedback', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const feedback = await prisma.feedback.findMany({
    where: { schoolId },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ feedback });
});

router.patch('/feedback/:id/reply', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const id = String(req.params.id);
  const existing = await prisma.feedback.findFirst({ where: { id, schoolId } });
  if (!existing) throw new HttpError(404, 'Feedback not found');

  const { reply } = z.object({ reply: z.string().min(1) }).parse(req.body);
  const updated = await prisma.feedback.update({
    where: { id },
    data: { reply, status: 'RESOLVED' },
  });
  res.json({ feedback: updated });
});

// CHAT MESSAGES
router.get('/chat', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const messages = await prisma.chatMessage.findMany({
    where: { schoolId },
    orderBy: { createdAt: 'asc' },
    take: 100,
  });
  res.json({ messages });
});

router.post('/chat', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const schema = z.object({
    recipientId: z.string().min(1),
    message: z.string().min(1),
  });
  const data = schema.parse(req.body);
  const chatMessage = await prisma.chatMessage.create({
    data: {
      schoolId,
      senderId: req.user!.userId,
      senderName: req.user!.fullName,
      senderRole: req.user!.role,
      recipientId: data.recipientId,
      message: data.message,
    },
  });
  res.status(201).json({ chatMessage });
});

export default router;
