import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database';
import { SCHOOL_CLASSES, schoolClassSchema } from '../config/constants';
import { nextCounter } from '../utils/counters';
import { authenticate, authorize, AuthenticatedRequest, resolveTenant } from '../middleware/auth';
import { authorizeOrDelegated } from '../middleware/delegation';
import { HttpError } from '../middleware/errorHandler';

const router = Router();
router.use(authenticate, resolveTenant, (req: AuthenticatedRequest, res, next) => {
  if (req.path.startsWith('/inquiries')) {
    return authorizeOrDelegated('admissions', 'SUPER_ADMIN', 'SCHOOL_ADMIN', 'ACCOUNTANT')(req, res, next);
  }
  if (req.path.startsWith('/discipline')) {
    return authorizeOrDelegated('discipline', 'SUPER_ADMIN', 'SCHOOL_ADMIN', 'ACCOUNTANT')(req, res, next);
  }
  return authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'ACCOUNTANT')(req, res, next);
});

// Morning 60s Principal Brief
router.get('/morning-brief', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const today = new Date().toISOString().slice(0, 10);

  const [students, todayAtt, staffLeaves, pendingGatePasses, pendingStudentLeaves, activeBuses, unclaimedItems] =
    await Promise.all([
      prisma.student.findMany({ where: { schoolId, isActive: true }, select: { id: true, firstName: true, lastName: true, className: true, section: true, dateOfBirth: true } }),
      prisma.studentAttendance.findMany({ where: { schoolId, date: today }, select: { studentId: true, status: true } }),
      prisma.staffLeaveRequest.findMany({ where: { schoolId, status: 'PENDING' } }),
      prisma.gatePass.count({ where: { schoolId, status: 'PENDING' } }),
      prisma.leaveRequest.count({ where: { schoolId, status: 'PENDING' } }),
      prisma.busRoute.count({ where: { schoolId, isOnline: true } }),
      prisma.lostAndFoundItem.count({ where: { schoolId, status: 'UNCLAIMED' } }),
    ]);

  const monthDay = today.slice(5);
  const todaysBirthdays = students
    .filter((s) => s.dateOfBirth.slice(5) === monthDay)
    .map((s) => ({ id: s.id, name: `${s.firstName} ${s.lastName}`.trim(), className: `${s.className}-${s.section}` }));

  const markedIds = new Set(todayAtt.map((a) => a.studentId));
  const classSections = Array.from(new Set(students.map((s) => `${s.className}-${s.section}`)));
  const unmarkedClasses = classSections.filter((cs) => {
    const [cls, sec] = cs.split('-');
    return !students.some((s) => s.className === cls && s.section === sec && markedIds.has(s.id));
  });

  res.json({
    date: today,
    unmarkedClasses,
    absentStudentsToday: todayAtt.filter((a) => a.status === 'ABSENT').length,
    pendingStaffLeaves: staffLeaves.length,
    pendingGatePasses,
    pendingStudentLeaves,
    activeBuses,
    unclaimedLostItems: unclaimedItems,
    todaysBirthdays,
  });
});

// Admissions Inquiry CRM & Bulk Promotion
router.get('/inquiries', async (req: AuthenticatedRequest, res) => {
  const inquiries = await prisma.admissionInquiry.findMany({
    where: { schoolId: req.tenantSchoolId! },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ inquiries });
});

router.post('/inquiries', async (req: AuthenticatedRequest, res) => {
  const data = z
    .object({
      childName: z.string().min(2),
      targetClass: schoolClassSchema,
      parentName: z.string().min(2),
      parentPhone: z.string().min(6),
      source: z.string().default('Walk-in'),
      followUpDate: z.string().optional(),
      notes: z.string().optional(),
    })
    .parse(req.body);

  const inquiry = await prisma.admissionInquiry.create({
    data: { ...data, schoolId: req.tenantSchoolId! },
  });
  res.status(201).json({ inquiry });
});

router.patch('/inquiries/:id', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const id = String(req.params.id);
  const existing = await prisma.admissionInquiry.findFirst({ where: { id, schoolId } });
  if (!existing) throw new HttpError(404, 'Admission inquiry not found');

  const data = z
    .object({
      status: z.enum(['NEW', 'VISITED', 'REGISTERED', 'ADMITTED', 'CLOSED']).optional(),
      followUpDate: z.string().optional(),
      notes: z.string().optional(),
    })
    .parse(req.body);
  const inquiry = await prisma.admissionInquiry.update({ where: { id }, data });
  res.json({ inquiry });
});

router.post('/promote-class', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const { fromClass } = z.object({ fromClass: schoolClassSchema }).parse(req.body);
  const idx = SCHOOL_CLASSES.indexOf(fromClass);
  const nextClass = idx >= 0 && idx < SCHOOL_CLASSES.length - 1 ? SCHOOL_CLASSES[idx + 1] : null;

  if (!nextClass) {
    const updated = await prisma.student.updateMany({
      where: { schoolId, className: fromClass, isActive: true },
      data: { isActive: false },
    });
    res.json({ promotedTo: 'Graduated (10th Complete)', count: updated.count });
    return;
  }

  const updated = await prisma.student.updateMany({
    where: { schoolId, className: fromClass, isActive: true },
    data: { className: nextClass },
  });
  res.json({ promotedTo: nextClass, count: updated.count });
});

// Teacher Substitutions (Auto-Proxy Assignment)
router.get('/substitutions', async (req: AuthenticatedRequest, res) => {
  const substitutions = await prisma.teacherSubstitution.findMany({
    where: { schoolId: req.tenantSchoolId! },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ substitutions });
});

router.post('/substitutions', async (req: AuthenticatedRequest, res) => {
  const data = z
    .object({
      date: z.string().default(() => new Date().toISOString().slice(0, 10)),
      periodNumber: z.number().int().min(1).max(8),
      className: schoolClassSchema,
      section: z.string().min(1),
      subject: z.string().min(1),
      absentStaffId: z.string().min(1),
      substituteStaffId: z.string().min(1),
    })
    .parse(req.body);

  const sub = await prisma.teacherSubstitution.create({
    data: { ...data, schoolId: req.tenantSchoolId! },
  });
  res.status(201).json({ substitution: sub });
});

// Staff Leave Approvals
router.get('/staff-leaves', async (req: AuthenticatedRequest, res) => {
  const leaves = await prisma.staffLeaveRequest.findMany({
    where: { schoolId: req.tenantSchoolId! },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ leaves });
});

router.patch('/staff-leaves/:id', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const id = String(req.params.id);
  const existing = await prisma.staffLeaveRequest.findFirst({ where: { id, schoolId } });
  if (!existing) throw new HttpError(404, 'Staff leave request not found');

  const { status } = z.object({ status: z.enum(['APPROVED', 'REJECTED']) }).parse(req.body);
  const leave = await prisma.$transaction(async (tx) => {
    const updated = await tx.staffLeaveRequest.update({
      where: { id },
      data: { status, reviewedBy: req.user!.fullName },
    });

    if (status === 'APPROVED' && existing.status !== 'APPROVED') {
      const code =
        existing.leaveType === 'MEDICAL'
          ? 'SL'
          : existing.leaveType === 'EARNED'
            ? 'EL'
            : 'CL';
      const sDate = new Date(existing.startDate);
      const eDate = new Date(existing.endDate);
      const days =
        !isNaN(sDate.getTime()) && !isNaN(eDate.getTime())
          ? Math.max(1, Math.round((eDate.getTime() - sDate.getTime()) / 86400000) + 1)
          : 1;

      await tx.staffLeaveBalance.upsert({
        where: {
          schoolId_staffId_session_leaveType: {
            schoolId,
            staffId: existing.staffId,
            session: '2026-2027',
            leaveType: code,
          },
        },
        update: { usedDays: { increment: days } },
        create: {
          schoolId,
          staffId: existing.staffId,
          session: '2026-2027',
          leaveType: code,
          allocatedDays: 12,
          usedDays: days,
        },
      });
    }
    return updated;
  });
  res.json({ leave });
});

// Payroll Register
router.get('/payroll', async (req: AuthenticatedRequest, res) => {
  const records = await prisma.payrollRecord.findMany({
    where: { schoolId: req.tenantSchoolId! },
    orderBy: [{ month: 'desc' }, { staffName: 'asc' }],
  });
  res.json({ records });
});

// Gate Pickup PIN Desk
router.post('/gate-desk/verify', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const { pickupPin } = z.object({ pickupPin: z.string().length(4) }).parse(req.body);

  const pass = await prisma.gatePass.findFirst({
    where: { schoolId, pickupPin },
    include: { student: { select: { firstName: true, lastName: true, className: true, section: true, scholarNo: true } } },
  });

  if (!pass) throw new HttpError(404, 'No gate pass matches this 4-digit PIN');

  const updated = await prisma.gatePass.update({
    where: { id: pass.id },
    data: { status: 'APPROVED', verifiedBy: req.user!.fullName, verifiedAt: new Date() },
    include: { student: { select: { firstName: true, lastName: true, className: true, section: true, scholarNo: true } } },
  });
  res.json({ gatePass: updated });
});

// Front Office Visitor Register & Lost & Found
router.get('/visitors', async (req: AuthenticatedRequest, res) => {
  const visitors = await prisma.visitorLog.findMany({
    where: { schoolId: req.tenantSchoolId! },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ visitors });
});

router.post('/visitors', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const data = z
    .object({
      visitorName: z.string().min(2),
      phone: z.string().min(6),
      purpose: z.string().min(2),
      meetingWith: z.string().min(2),
    })
    .parse(req.body);

  const passNo = await nextCounter(schoolId, 'VISITOR_PASS', 'VIS');
  const visitor = await prisma.visitorLog.create({
    data: {
      ...data,
      schoolId,
      passNo,
      date: new Date().toISOString().slice(0, 10),
      inTime: new Date().toTimeString().slice(0, 5),
    },
  });
  res.status(201).json({ visitor });
});

router.get('/lost-found', async (req: AuthenticatedRequest, res) => {
  const items = await prisma.lostAndFoundItem.findMany({
    where: { schoolId: req.tenantSchoolId! },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ items });
});

router.post('/lost-found', async (req: AuthenticatedRequest, res) => {
  const data = z
    .object({
      itemName: z.string().min(2),
      foundWhere: z.string().min(2),
      description: z.string().optional(),
    })
    .parse(req.body);

  const item = await prisma.lostAndFoundItem.create({
    data: {
      ...data,
      schoolId: req.tenantSchoolId!,
      foundDate: new Date().toISOString().slice(0, 10),
    },
  });
  res.status(201).json({ item });
});

router.patch('/lost-found/:id/claim', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const id = String(req.params.id);
  const existing = await prisma.lostAndFoundItem.findFirst({ where: { id, schoolId } });
  if (!existing) throw new HttpError(404, 'Lost & found item not found');

  const { claimedBy } = z.object({ claimedBy: z.string().min(2) }).parse(req.body);
  const item = await prisma.lostAndFoundItem.update({
    where: { id },
    data: { status: 'CLAIMED', claimedBy },
  });
  res.json({ item });
});

// Store & Inventory Indents
router.get('/inventory', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const [items, indents] = await Promise.all([
    prisma.inventoryItem.findMany({ where: { schoolId }, orderBy: { name: 'asc' } }),
    prisma.inventoryIndent.findMany({ where: { schoolId }, orderBy: { createdAt: 'desc' } }),
  ]);
  res.json({ items, indents });
});

router.post('/inventory', async (req: AuthenticatedRequest, res) => {
  const data = z
    .object({
      name: z.string().min(2),
      category: z.string().min(2),
      quantity: z.number().int().min(0),
      unit: z.string().default('pcs'),
      minStock: z.number().int().min(0).default(10),
    })
    .parse(req.body);

  const item = await prisma.inventoryItem.create({
    data: { ...data, schoolId: req.tenantSchoolId! },
  });
  res.status(201).json({ item });
});

// Vehicle Fuel & Service Logbook
router.get('/vehicle-logs', async (req: AuthenticatedRequest, res) => {
  const logs = await prisma.vehicleLog.findMany({
    where: { schoolId: req.tenantSchoolId! },
    orderBy: { date: 'desc' },
  });
  res.json({ logs });
});

router.post('/vehicle-logs', async (req: AuthenticatedRequest, res) => {
  const data = z
    .object({
      busRouteId: z.string().min(1),
      logType: z.enum(['DIESEL', 'SERVICE']).default('DIESEL'),
      date: z.string().default(() => new Date().toISOString().slice(0, 10)),
      amount: z.number().positive(),
      liters: z.number().optional(),
      odometerKm: z.number().int().optional(),
      notes: z.string().optional(),
    })
    .parse(req.body);
  const log = await prisma.vehicleLog.create({
    data: { ...data, schoolId: req.tenantSchoolId! },
  });
  res.status(201).json({ log });
});

// Front Office Calls/Courier/Complaints & Student Discipline
router.get('/front-office-logs', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const [logs, discipline] = await Promise.all([
    prisma.frontOfficeLog.findMany({ where: { schoolId }, orderBy: { createdAt: 'desc' } }),
    prisma.disciplineRecord.findMany({ where: { schoolId }, orderBy: { createdAt: 'desc' } }),
  ]);
  res.json({ logs, discipline });
});

router.post('/front-office-logs', async (req: AuthenticatedRequest, res) => {
  const data = z
    .object({
      logType: z.enum(['CALL', 'COURIER', 'COMPLAINT']).default('CALL'),
      personName: z.string().min(2),
      phone: z.string().optional(),
      subject: z.string().min(2),
      notes: z.string().optional(),
    })
    .parse(req.body);
  const log = await prisma.frontOfficeLog.create({
    data: { ...data, schoolId: req.tenantSchoolId!, date: new Date().toISOString().slice(0, 10) },
  });
  res.status(201).json({ log });
});

router.get('/discipline', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const [records, students] = await Promise.all([
    prisma.disciplineRecord.findMany({ where: { schoolId }, orderBy: { createdAt: 'desc' }, take: 200 }),
    prisma.student.findMany({
      where: { schoolId, isActive: true },
      select: { id: true, firstName: true, lastName: true, className: true, section: true, house: true, scholarNo: true },
    }),
  ]);

  const studentMap = new Map(students.map((s) => [s.id, s]));
  const houseTotals: Record<string, { house: string; merits: number; incidents: number; netPoints: number }> = {};
  const incidentCounts: Record<string, number> = {};

  const enriched = records.map((r) => {
    const st = studentMap.get(r.studentId);
    const house = st?.house || 'Unassigned';
    if (!houseTotals[house]) houseTotals[house] = { house, merits: 0, incidents: 0, netPoints: 0 };
    if (r.entryType === 'MERIT') houseTotals[house].merits += 1;
    else {
      houseTotals[house].incidents += 1;
      incidentCounts[r.studentId] = (incidentCounts[r.studentId] || 0) + 1;
    }
    houseTotals[house].netPoints += r.points || 0;
    return {
      ...r,
      studentName: st ? `${st.firstName} ${st.lastName}` : 'Unknown Student',
      classLabel: st ? `${st.className}-${st.section}` : '',
      house,
    };
  });

  const houseLeaderboard = Object.values(houseTotals).sort((a, b) => b.netPoints - a.netPoints);
  const escalatedStudents = Object.entries(incidentCounts)
    .filter(([, count]) => count >= 3)
    .map(([studentId, incidentCount]) => {
      const st = studentMap.get(studentId);
      return {
        studentId,
        studentName: st ? `${st.firstName} ${st.lastName}` : 'Unknown',
        classLabel: st ? `${st.className}-${st.section}` : '',
        incidentCount,
      };
    });

  res.json({ records: enriched, houseLeaderboard, escalatedStudents });
});

router.post('/discipline', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const data = z
    .object({
      studentId: z.string().min(1),
      entryType: z.enum(['MERIT', 'INCIDENT']).default('INCIDENT'),
      points: z.number().int().optional(),
      category: z.string().min(2),
      severity: z.enum(['LOW', 'MEDIUM', 'HIGH']).default('LOW'),
      description: z.string().min(2),
      actionTaken: z.string().optional(),
    })
    .parse(req.body);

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
          where: { schoolId, studentId: data.studentId, entryType: 'INCIDENT' },
        })
      : 0;

  const record = await prisma.disciplineRecord.create({
    data: {
      schoolId,
      studentId: data.studentId,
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

// Optional Add-on: Library Books & Issue/Return
router.get('/library', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const [books, issues] = await Promise.all([
    prisma.libraryBook.findMany({ where: { schoolId }, orderBy: { title: 'asc' } }),
    prisma.libraryIssue.findMany({ where: { schoolId }, orderBy: { createdAt: 'desc' } }),
  ]);
  res.json({ books, issues });
});

router.post('/library/books', async (req: AuthenticatedRequest, res) => {
  const data = z
    .object({
      accessionNo: z.string().min(2),
      title: z.string().min(2),
      author: z.string().min(2),
      category: z.string().default('Textbooks'),
      totalCopies: z.number().int().min(1).default(1),
    })
    .parse(req.body);
  const book = await prisma.libraryBook.create({
    data: { ...data, availableCopies: data.totalCopies, schoolId: req.tenantSchoolId! },
  });
  res.status(201).json({ book });
});

router.post('/library/issue', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const data = z
    .object({
      bookId: z.string().min(1),
      studentId: z.string().min(1),
      dueDate: z.string().min(4),
    })
    .parse(req.body);

  const issue = await prisma.$transaction(async (tx) => {
    const updated = await tx.libraryBook.updateMany({
      where: { id: data.bookId, schoolId, availableCopies: { gt: 0 } },
      data: { availableCopies: { decrement: 1 } },
    });
    if (updated.count === 0) throw new HttpError(409, 'No copies available to issue');
    return tx.libraryIssue.create({
      data: {
        ...data,
        schoolId,
        issueDate: new Date().toISOString().slice(0, 10),
      },
    });
  });
  res.status(201).json({ issue });
});

router.patch('/library/issues/:id/return', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const id = String(req.params.id);
  const existing = await prisma.libraryIssue.findFirst({ where: { id, schoolId, status: 'ISSUED' } });
  if (!existing) throw new HttpError(404, 'Active issue record not found');

  const issue = await prisma.$transaction(async (tx) => {
    await tx.libraryBook.update({
      where: { id: existing.bookId },
      data: { availableCopies: { increment: 1 } },
    });
    return tx.libraryIssue.update({
      where: { id },
      data: { status: 'RETURNED', returnDate: new Date().toISOString().slice(0, 10) },
    });
  });
  res.json({ issue });
});

export default router;
