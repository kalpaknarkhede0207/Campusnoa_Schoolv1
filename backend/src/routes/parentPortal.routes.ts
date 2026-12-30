import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database';
import { nextCounter } from '../utils/counters';
import {
  authenticate,
  authorize,
  AuthenticatedRequest,
  resolveStudentScope,
  resolveTenant,
} from '../middleware/auth';
import { HttpError } from '../middleware/errorHandler';
import { requirePortalModule } from '../middleware/moduleAccess';
import { isSubFeatureEnabledFromConfig, requireSubFeature } from '../middleware/subFeatureAccess';
import { resolveHomeworkAttachment, resolveReadUrl } from '../services/storage.service';

const router = Router();
router.use(authenticate, resolveTenant, authorize('PARENT'));

router.get('/siblings', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const primary = req.user!.studentId
    ? await prisma.student.findFirst({ where: { id: req.user!.studentId, schoolId } })
    : null;

  if (!primary) {
    res.json({ siblings: [] });
    return;
  }

  const siblings = await prisma.student.findMany({
    where: {
      schoolId,
      isActive: true,
      OR: [
        ...(primary.siblingGroupCode ? [{ siblingGroupCode: primary.siblingGroupCode }] : []),
        { fatherMobile: primary.fatherMobile },
      ],
    },
    orderBy: { className: 'asc' },
  });

  res.json({ siblings });
});

router.get('/overview', resolveStudentScope, async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const studentId = req.targetStudentId!;

  const student = await prisma.student.findFirst({
    where: { id: studentId, schoolId },
    include: { school: true, busRoute: true },
  });
  if (!student) throw new HttpError(404, 'Student not found');

  const schoolRow = await prisma.school.findUnique({
    where: { id: schoolId },
    select: { templateConfig: true },
  });
  const rfidEnabled = isSubFeatureEnabledFromConfig(schoolRow?.templateConfig, 'attendance', 'tab_att_rfid', true);
  const dailyActivityEnabled = isSubFeatureEnabledFromConfig(
    schoolRow?.templateConfig,
    'attendance',
    'tab_att_daily_activity',
    true
  );

  const [
    attendances,
    dailyActivities,
    rfidLogs,
    feeStructures,
    feePayments,
    homework,
    circulars,
    acknowledgements,
    leaves,
    gatePasses,
    certificates,
    ptmSlots,
    busBoardings,
    lostFound,
    foodMenu,
    feedback,
    progressCards,
    calendar,
  ] = await Promise.all([
    prisma.studentAttendance.findMany({ where: { schoolId, studentId }, orderBy: { date: 'desc' }, take: 30 }),
    dailyActivityEnabled
      ? prisma.dailyActivityLog.findMany({ where: { schoolId, studentId }, orderBy: { date: 'desc' }, take: 15 })
      : Promise.resolve([]),
    rfidEnabled
      ? prisma.rfidAttendanceLog.findMany({ where: { schoolId, studentId }, orderBy: { date: 'desc' }, take: 15 })
      : Promise.resolve([]),
    prisma.feeStructure.findMany({ where: { schoolId, className: student.className } }),
    prisma.feePayment.findMany({ where: { schoolId, studentId }, orderBy: { createdAt: 'desc' } }),
    prisma.homework.findMany({ where: { schoolId, className: student.className, section: student.section }, orderBy: { createdAt: 'desc' }, take: 10 }),
    prisma.circular.findMany({
      where: { schoolId, OR: [{ targetClass: null }, { targetClass: 'All' }, { targetClass: student.className }] },
      orderBy: { date: 'desc' },
    }),
    prisma.circularAcknowledgement.findMany({ where: { studentId } }),
    prisma.leaveRequest.findMany({ where: { schoolId, studentId }, orderBy: { createdAt: 'desc' } }),
    prisma.gatePass.findMany({ where: { schoolId, studentId }, orderBy: { createdAt: 'desc' } }),
    prisma.certificateRequest.findMany({ where: { schoolId, studentId }, orderBy: { createdAt: 'desc' } }),
    prisma.ptmSlot.findMany({ where: { schoolId }, orderBy: [{ date: 'asc' }, { startTime: 'asc' }] }),
    prisma.busBoardingLog.findMany({ where: { schoolId, studentId }, orderBy: { loggedAt: 'desc' }, take: 10 }),
    prisma.lostAndFoundItem.findMany({ where: { schoolId, status: 'UNCLAIMED' }, orderBy: { createdAt: 'desc' } }),
    prisma.foodMenuItem.findMany({ where: { schoolId } }),
    prisma.feedback.findMany({ where: { schoolId }, orderBy: { createdAt: 'desc' }, take: 10 }),
    prisma.progressCard.findMany({ where: { schoolId, studentId }, orderBy: { createdAt: 'desc' } }),
    prisma.academicCalendarEvent.findMany({ where: { schoolId }, orderBy: { startDate: 'asc' } }),
  ]);

  const totalFee = feeStructures.reduce((sum, f) => sum + f.totalFee, 0) || 16500;
  const paidAmount = feePayments
    .filter((p) => p.status === 'SUCCESS')
    .reduce((sum, p) => sum + p.amount, 0);
  const balance = Math.max(0, totalFee - paidAmount);
  const presentDays = attendances.filter((a) => a.status === 'PRESENT').length;
  const attendancePct = attendances.length > 0 ? Math.round((presentDays / attendances.length) * 100) : 100;

  const ackSet = new Set(acknowledgements.map((a) => a.circularId));

  // Resolve assigned Class Teacher for emergency contact card
  const allTeachers = await prisma.staff.findMany({
    where: { schoolId, isActive: true, category: 'TEACHER' },
    select: {
      id: true,
      name: true,
      designation: true,
      qualification: true,
      phone: true,
      email: true,
      photoUrl: true,
      assignedClasses: true,
    },
  });
  const matchedTeacher = allTeachers.find((t) => {
    const list = Array.isArray(t.assignedClasses)
      ? (t.assignedClasses as Array<{ className?: string; section?: string }>)
      : [];
    return list.some(
      (a) => a.className === student.className && a.section === student.section
    );
  });
  const classTeacher = matchedTeacher
    ? {
        id: matchedTeacher.id,
        name: matchedTeacher.name,
        designation: matchedTeacher.designation,
        qualification: matchedTeacher.qualification,
        phone: matchedTeacher.phone,
        email: matchedTeacher.email,
        photoUrl: matchedTeacher.photoUrl,
      }
    : null;

  res.json({
    student,
    classTeacher,
    kpis: {
      attendancePct,
      presentDays,
      totalMarkedDays: attendances.length,
      totalFee,
      paidAmount,
      balance,
    },
    attendances,
    dailyActivities,
    rfidLogs,
    feeStructures,
    feePayments,
    homework: await Promise.all(
      homework.map(async (item) => {
        const urls = Array.isArray(item.attachmentUrls)
          ? item.attachmentUrls.filter((u): u is string => typeof u === 'string')
          : [];
        return {
          ...item,
          attachmentUrls: await Promise.all(urls.map(resolveHomeworkAttachment)),
        };
      })
    ),
    circulars: circulars.map((c) => ({ ...c, isAcknowledged: ackSet.has(c.id) })),
    leaves,
    gatePasses,
    certificates,
    ptmSlots,
    busBoardings,
    lostFound,
    foodMenu,
    feedback,
    progressCards,
    calendar,
  });
});

// Self-service Fee Payment (atomic counter + mandatory UPI UTR verification queue)
router.post('/fees/pay', resolveStudentScope, requirePortalModule('fees'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const studentId = req.targetStudentId!;
  const input = z
    .object({
      installment: z.string().min(2),
      amount: z.number().positive(),
      paymentMode: z.literal('UPI').default('UPI'),
      upiApp: z.enum(['PHONEPE', 'GPAY', 'PAYTM', 'BHIM']),
      transactionId: z
        .string()
        .trim()
        .min(6, 'Please enter a valid 12-digit UTR / Reference Number from your UPI app.')
        .max(36, 'UTR / Reference Number is too long.'),
    })
    .parse(req.body);

  const upiLabelMap: Record<string, string> = {
    PHONEPE: 'PhonePe',
    GPAY: 'Google Pay',
    PAYTM: 'Paytm',
    BHIM: 'BHIM / UPI',
  };

  const payment = await prisma.$transaction(async (tx) => {
    const receiptNo = await nextCounter(schoolId, 'FEE_RECEIPT', 'RCPT', tx);
    return tx.feePayment.create({
      data: {
        schoolId,
        studentId,
        receiptNo,
        installment: input.installment,
        amount: input.amount,
        lateFee: 0,
        gstAmount: 0,
        netPaidAmount: input.amount,
        paymentMode: 'UPI',
        transactionId: input.transactionId,
        clearanceStatus: 'PENDING_CLEARANCE',
        status: 'PENDING',
        remarks: `UPI App: ${upiLabelMap[input.upiApp] || input.upiApp}`,
        paymentDate: new Date().toISOString().slice(0, 10),
      },
    });
  });

  res.status(201).json({ payment });
});

// Apply Student Leave
router.post('/leaves', resolveStudentScope, requirePortalModule('requests'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const studentId = req.targetStudentId!;
  const student = await prisma.student.findUnique({ where: { id: studentId } });
  if (!student) throw new HttpError(404, 'Student not found');

  const input = z
    .object({
      startDate: z.string().min(4),
      endDate: z.string().min(4),
      reason: z.string().min(3),
    })
    .parse(req.body);

  const leave = await prisma.leaveRequest.create({
    data: {
      schoolId,
      studentId,
      applicantName: `${student.firstName} ${student.lastName}`.trim(),
      applicantRole: 'STUDENT',
      ...input,
    },
  });
  res.status(201).json({ leave });
});

// Request Gate Pass with 4-digit Pickup PIN
router.post('/gate-passes', resolveStudentScope, requirePortalModule('requests'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const studentId = req.targetStudentId!;
  const input = z
    .object({
      relationWithStudent: z.string().min(2),
      accompaniedBy: z.string().min(2),
      reason: z.string().min(2),
      pickupDate: z.string().min(4),
      pickupTime: z.string().min(2),
    })
    .parse(req.body);

  const pickupPin = String(Math.floor(1000 + Math.random() * 9000));
  const gatePass = await prisma.gatePass.create({
    data: {
      schoolId,
      studentId,
      ...input,
      pickupPin,
    },
  });
  res.status(201).json({ gatePass });
});

// Apply Certificate
router.post('/certificates', resolveStudentScope, requirePortalModule('requests'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const studentId = req.targetStudentId!;
  const input = z
    .object({
      certificateType: z.string().min(2),
      occasion: z.string().optional(),
      remark: z.string().optional(),
    })
    .parse(req.body);

  const certificate = await prisma.certificateRequest.create({
    data: {
      schoolId,
      studentId,
      ...input,
      appliedDate: new Date().toISOString().slice(0, 10),
    },
  });
  res.status(201).json({ certificate });
});

// 1-Tap Circular Acknowledgement / Consent
router.post('/circulars/:circularId/acknowledge', resolveStudentScope, requirePortalModule('communication'), async (req: AuthenticatedRequest, res) => {
  const studentId = req.targetStudentId!;
  const circularId = String(req.params.circularId);
  const { status } = z
    .object({ status: z.enum(['ACKNOWLEDGED', 'CONSENT_GRANTED', 'DECLINED']).default('ACKNOWLEDGED') })
    .parse(req.body);

  const ack = await prisma.circularAcknowledgement.upsert({
    where: { circularId_studentId: { circularId, studentId } },
    update: { status, parentName: req.user!.fullName },
    create: { circularId, studentId, status, parentName: req.user!.fullName },
  });
  res.json({ acknowledgement: ack });
});

// Atomic Race-Safe PTM Slot Booking (returns 409 Conflict if slot already taken)
router.post('/ptm-slots/:slotId/book', resolveStudentScope, requirePortalModule('communication'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const studentId = req.targetStudentId!;
  const slotId = String(req.params.slotId);

  const updated = await prisma.ptmSlot.updateMany({
    where: { id: slotId, schoolId, isBooked: false },
    data: {
      isBooked: true,
      studentId,
      parentName: req.user!.fullName,
    },
  });

  if (updated.count === 0) {
    throw new HttpError(409, 'This PTM slot is no longer available');
  }

  const slot = await prisma.ptmSlot.findUnique({ where: { id: slotId } });
  res.json({ slot });
});

// Submit Feedback / Claim Lost Item
router.post('/feedback', resolveStudentScope, requirePortalModule('communication'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const input = z
    .object({
      feedbackType: z.enum(['Feedback', 'Suggestion', 'Complaint']).default('Feedback'),
      departmentType: z.enum(['Academic', 'Transport', 'Accounts', 'Admin']).default('Academic'),
      message: z.string().min(3),
    })
    .parse(req.body);

  const fb = await prisma.feedback.create({
    data: {
      schoolId,
      submittedBy: req.user!.fullName,
      ...input,
    },
  });
  res.status(201).json({ feedback: fb });
});

router.post('/lost-found/:id/claim', resolveStudentScope, async (req: AuthenticatedRequest, res) => {
  const id = String(req.params.id);
  const item = await prisma.lostAndFoundItem.update({
    where: { id },
    data: { status: 'CLAIMED', claimedBy: req.user!.fullName },
  });
  res.json({ item });
});

// Privacy-Scoped Child-Only Event & Function Photos
router.get('/photos', resolveStudentScope, requirePortalModule('eventPhotos'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const studentId = req.targetStudentId!;

  const photos = await prisma.eventPhoto.findMany({
    where: {
      schoolId,
      tags: { some: { schoolId, studentId } },
    },
    select: {
      id: true,
      eventTitle: true,
      eventDate: true,
      caption: true,
      imageData: true,
      storageKey: true,
      uploadedByName: true,
      createdAt: true,
    },
    orderBy: [{ eventDate: 'desc' }, { createdAt: 'desc' }],
    take: 60,
  });

  const resolvedPhotos = await Promise.all(
    photos.map(async (p) => ({
      id: p.id,
      eventTitle: p.eventTitle,
      eventDate: p.eventDate,
      caption: p.caption,
      imageData: await resolveReadUrl(p.storageKey, p.imageData),
      uploadedByName: p.uploadedByName,
      createdAt: p.createdAt,
    }))
  );

  res.json({ photos: resolvedPhotos });
});

router.get('/discipline', resolveStudentScope, requireSubFeature('discipline', 'parentDisciplineView', true), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const studentId = req.targetStudentId!;
  const records = await prisma.disciplineRecord.findMany({
    where: { schoolId, studentId },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  const netPoints = records.reduce((sum, r) => sum + (r.points || 0), 0);
  res.json({ records, netPoints });
});

export default router;
