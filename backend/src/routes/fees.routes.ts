import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database';
import { primaryClassSchema } from '../config/constants';
import { nextCounter } from '../utils/counters';
import { authenticate, authorize, AuthenticatedRequest, resolveTenant } from '../middleware/auth';
import { HttpError } from '../middleware/errorHandler';

const router = Router();
router.use(authenticate, resolveTenant);

// FEE STRUCTURES
router.get('/structures', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const structures = await prisma.feeStructure.findMany({
    where: { schoolId },
    orderBy: [{ className: 'asc' }, { dueDate: 'asc' }],
  });
  res.json({ structures });
});

router.post('/structures', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'ACCOUNTANT'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const schema = z.object({
    className: primaryClassSchema,
    session: z.string().default('2026-2027'),
    installmentName: z.string().min(2),
    dueDate: z.string().min(4),
    lateFeePerDay: z.number().min(0).default(0),
    graceDays: z.number().int().min(0).default(0),
    heads: z.array(
      z.object({
        name: z.string().min(1),
        amount: z.number().positive(),
      })
    ),
  });
  const data = schema.parse(req.body);
  const totalFee = data.heads.reduce((sum, h) => sum + h.amount, 0);

  const structure = await prisma.feeStructure.create({
    data: { ...data, totalFee, schoolId },
  });
  res.status(201).json({ structure });
});

router.put('/structures/:id', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'ACCOUNTANT'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const id = String(req.params.id);
  const existing = await prisma.feeStructure.findFirst({ where: { id, schoolId } });
  if (!existing) throw new HttpError(404, 'Fee structure not found');

  const data = z.object({
    className: primaryClassSchema.optional(),
    session: z.string().optional(),
    installmentName: z.string().min(2).optional(),
    dueDate: z.string().min(4).optional(),
    lateFeePerDay: z.number().min(0).optional(),
    graceDays: z.number().int().min(0).optional(),
    heads: z.array(z.object({ name: z.string().min(1), amount: z.number().positive() })).optional(),
  }).parse(req.body);

  const totalFee = data.heads ? data.heads.reduce((s, h) => s + h.amount, 0) : existing.totalFee;
  const structure = await prisma.feeStructure.update({
    where: { id },
    data: { ...data, totalFee },
  });
  res.json({ structure });
});

router.delete('/structures/:id', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'ACCOUNTANT'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const id = String(req.params.id);
  const existing = await prisma.feeStructure.findFirst({ where: { id, schoolId } });
  if (!existing) throw new HttpError(404, 'Fee structure not found');
  await prisma.feeStructure.delete({ where: { id } });
  res.json({ ok: true });
});

router.post('/structures/copy-session', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'ACCOUNTANT'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const data = z.object({
    fromSession: z.string().min(4),
    toSession: z.string().min(4),
    incrementPct: z.number().min(-50).max(100).default(0),
  }).parse(req.body);

  const source = await prisma.feeStructure.findMany({ where: { schoolId, session: data.fromSession } });
  if (source.length === 0) throw new HttpError(404, `No structures found in session ${data.fromSession}`);

  const factor = 1 + data.incrementPct / 100;
  let copiedCount = 0;
  for (const st of source) {
    const heads = Array.isArray(st.heads)
      ? (st.heads as { name: string; amount: number }[]).map((h) => ({
          name: h.name,
          amount: Math.round(h.amount * factor),
        }))
      : [];
    const totalFee = heads.reduce((s, h) => s + h.amount, 0) || Math.round(st.totalFee * factor);
    await prisma.feeStructure.create({
      data: {
        schoolId,
        className: st.className,
        session: data.toSession,
        installmentName: st.installmentName,
        dueDate: st.dueDate,
        lateFeePerDay: st.lateFeePerDay,
        graceDays: st.graceDays,
        totalFee,
        heads,
      },
    });
    copiedCount++;
  }
  res.status(201).json({ copiedCount });
});

// STUDENT FEE LEDGER
router.get('/ledger', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const { className, search } = req.query;
  const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit || '25'), 10) || 25));
  const skip = (page - 1) * limit;

  const studentWhere: Record<string, unknown> = { schoolId, isActive: true };
  if (className && className !== 'All') studentWhere.className = String(className);
  if (search) {
    const q = String(search).trim();
    studentWhere.OR = [
      { firstName: { contains: q, mode: 'insensitive' } },
      { lastName: { contains: q, mode: 'insensitive' } },
      { scholarNo: { contains: q, mode: 'insensitive' } },
      { fatherName: { contains: q, mode: 'insensitive' } },
      { fatherMobile: { contains: q, mode: 'insensitive' } },
    ];
  }

  const [students, total, structures] = await Promise.all([
    prisma.student.findMany({
      where: studentWhere,
      orderBy: [{ className: 'asc' }, { firstName: 'asc' }],
      skip,
      take: limit,
    }),
    prisma.student.count({ where: studentWhere }),
    prisma.feeStructure.findMany({ where: { schoolId } }),
  ]);

  const studentIds = students.map((s) => s.id);
  const payments = studentIds.length > 0
    ? await prisma.feePayment.findMany({
        where: { schoolId, status: 'SUCCESS', studentId: { in: studentIds } },
      })
    : [];

  const ledger = students.map((student) => {
    const classStructures = structures.filter(
      (s) => s.className === student.className || s.className === 'ALL'
    );
    const totalDue =
      classStructures.length > 0
        ? classStructures.reduce((sum, s) => sum + s.totalFee, 0)
        : 14000;
    const studentPayments = payments.filter((p) => p.studentId === student.id);
    const paidAmount = studentPayments.reduce((sum, p) => sum + p.amount, 0);
    const balance = Math.max(0, totalDue - paidAmount);

    return {
      studentId: student.id,
      scholarNo: student.scholarNo,
      name: `${student.firstName} ${student.lastName}`.trim(),
      className: student.className,
      section: student.section,
      fatherName: student.fatherName,
      fatherMobile: student.fatherMobile,
      totalFee: totalDue,
      paidAmount,
      balance,
      status: balance === 0 ? 'PAID' : paidAmount > 0 ? 'PARTIAL' : 'PENDING',
    };
  });

  res.json({
    ledger,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

// FEE PAYMENTS & RECEIPTS
router.get('/payments', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const { studentId, search, status } = req.query;
  const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit || '25'), 10) || 25));
  const skip = (page - 1) * limit;

  const where: Record<string, unknown> = { schoolId };
  if (studentId) where.studentId = String(studentId);
  if (status && ['SUCCESS', 'PENDING', 'FAILED', 'REFUNDED'].includes(String(status))) {
    where.status = String(status);
  }
  if (search && String(search).trim()) {
    const q = String(search).trim();
    where.OR = [
      { receiptNo: { contains: q, mode: 'insensitive' } },
      { installment: { contains: q, mode: 'insensitive' } },
      { student: { firstName: { contains: q, mode: 'insensitive' } } },
      { student: { lastName: { contains: q, mode: 'insensitive' } } },
      { student: { scholarNo: { contains: q, mode: 'insensitive' } } },
    ];
  }

  const [payments, total] = await Promise.all([
    prisma.feePayment.findMany({
      where,
      include: {
        student: {
          select: {
            firstName: true,
            lastName: true,
            scholarNo: true,
            className: true,
            section: true,
            fatherName: true,
            fatherMobile: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.feePayment.count({ where }),
  ]);

  res.json({
    payments,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

router.get('/payments/:id', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const id = String(req.params.id);
  const payment = await prisma.feePayment.findFirst({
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
          fatherMobile: true,
          photoUrl: true,
        },
      },
      school: {
        select: {
          name: true,
          address: true,
          city: true,
          state: true,
          pincode: true,
          contactNumber: true,
          email: true,
          board: true,
          affiliationNo: true,
          logoUrl: true,
          stampUrl: true,
          principalSignatureUrl: true,
        },
      },
    },
  });
  if (!payment) throw new HttpError(404, 'Receipt not found');
  res.json({ payment });
});

// Verify or Reject Parent-Submitted UPI Payment
router.patch(
  '/payments/:id/verify',
  authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'ACCOUNTANT'),
  async (req: AuthenticatedRequest, res) => {
    const schoolId = req.tenantSchoolId!;
    const id = String(req.params.id);
    const data = z
      .object({
        action: z.enum(['APPROVE', 'REJECT']),
        remarks: z.string().optional(),
      })
      .parse(req.body);

    const existing = await prisma.feePayment.findFirst({ where: { id, schoolId } });
    if (!existing) throw new HttpError(404, 'Payment record not found');
    if (existing.status !== 'PENDING') {
      throw new HttpError(400, `Payment is already ${existing.status}`);
    }

    const notePrefix = existing.remarks ? `${existing.remarks} • ` : '';
    const reviewer = req.user!.fullName;
    const payment = await prisma.feePayment.update({
      where: { id },
      data:
        data.action === 'APPROVE'
          ? {
              status: 'SUCCESS',
              clearanceStatus: 'CLEARED',
              collectedBy: reviewer,
              remarks: `${notePrefix}Verified by ${reviewer}${data.remarks ? ` (${data.remarks})` : ''}`,
            }
          : {
              status: 'FAILED',
              clearanceStatus: 'BOUNCED',
              collectedBy: reviewer,
              remarks: `${notePrefix}Rejected by ${reviewer}${data.remarks ? `: ${data.remarks}` : ''}`,
            },
    });
    res.json({ payment });
  }
);

router.post('/payments', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'ACCOUNTANT'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const schema = z.object({
    studentId: z.string().min(1),
    installment: z.string().min(1),
    amount: z.number().positive(),
    lateFee: z.number().min(0).default(0),
    gstAmount: z.number().min(0).default(0),
    isAdvance: z.boolean().default(false),
    paymentMode: z.enum(['ONLINE', 'CASH', 'CHEQUE', 'UPI']).default('CASH'),
    transactionId: z.string().optional(),
    chequeNo: z.string().optional(),
    chequeDate: z.string().optional(),
    bankName: z.string().optional(),
    paymentDate: z.string().default(() => new Date().toISOString().slice(0, 10)),
    remarks: z.string().optional(),
  });
  const data = schema.parse(req.body);

  const student = await prisma.student.findFirst({ where: { id: data.studentId, schoolId } });
  if (!student) throw new HttpError(404, 'Student not found');

  const netPaidAmount = data.amount + data.lateFee + data.gstAmount;
  const clearanceStatus = data.paymentMode === 'CHEQUE' ? 'PENDING_CLEARANCE' : 'CLEARED';

  const payment = await prisma.$transaction(async (tx) => {
    const receiptNo = await nextCounter(schoolId, 'FEE_RECEIPT', 'RCPT', tx);
    return tx.feePayment.create({
      data: {
        schoolId,
        studentId: data.studentId,
        receiptNo,
        installment: data.isAdvance ? `${data.installment} (Advance)` : data.installment,
        amount: data.amount,
        lateFee: data.lateFee,
        gstAmount: data.gstAmount,
        netPaidAmount,
        paymentMode: data.paymentMode,
        transactionId: data.transactionId,
        chequeNo: data.chequeNo,
        chequeDate: data.chequeDate,
        bankName: data.bankName,
        clearanceStatus,
        isAdvance: data.isAdvance,
        collectedBy: req.user?.fullName || 'Accountant',
        paymentDate: data.paymentDate,
        remarks: data.remarks,
        status: 'SUCCESS',
      },
      include: {
        student: {
          select: { firstName: true, lastName: true, scholarNo: true, className: true, section: true, fatherName: true },
        },
      },
    });
  });

  res.status(201).json({ payment });
});

router.patch('/payments/:id/cheque-status', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'ACCOUNTANT'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const id = String(req.params.id);
  const existing = await prisma.feePayment.findFirst({ where: { id, schoolId } });
  if (!existing) throw new HttpError(404, 'Receipt not found');

  const { clearanceStatus, reason } = z.object({
    clearanceStatus: z.enum(['CLEARED', 'BOUNCED']),
    reason: z.string().optional(),
  }).parse(req.body);

  const payment = await prisma.feePayment.update({
    where: { id },
    data: {
      clearanceStatus,
      status: clearanceStatus === 'BOUNCED' ? 'FAILED' : 'SUCCESS',
      remarks: clearanceStatus === 'BOUNCED' ? `CHEQUE BOUNCED: ${reason || 'Insufficient funds'}` : existing.remarks,
    },
  });
  res.json({ payment });
});

// FEE CONCESSIONS & SCHOLARSHIPS
router.get('/concessions', async (req: AuthenticatedRequest, res) => {
  const concessions = await prisma.feeConcession.findMany({
    where: { schoolId: req.tenantSchoolId! },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ concessions });
});

router.post('/concessions', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'ACCOUNTANT'), async (req: AuthenticatedRequest, res) => {
  const data = z
    .object({
      studentId: z.string().min(1),
      headName: z.string().default('Tuition Fee'),
      discountType: z.enum(['FIXED', 'PERCENTAGE']).default('FIXED'),
      amount: z.number().positive(),
      reason: z.string().min(2),
    })
    .parse(req.body);

  const concession = await prisma.feeConcession.create({
    data: { ...data, schoolId: req.tenantSchoolId!, approvedBy: req.user!.fullName },
  });
  res.status(201).json({ concession });
});

// DAYBOOK & EXPENSE VOUCHERS
router.get('/vouchers', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const [vouchers, payments] = await Promise.all([
    prisma.expenseVoucher.findMany({ where: { schoolId }, orderBy: { date: 'desc' } }),
    prisma.feePayment.findMany({ where: { schoolId, status: 'SUCCESS' } }),
  ]);
  const totalIncome = payments.reduce((s, p) => s + p.netPaidAmount, 0);
  const totalExpense = vouchers.reduce((s, v) => s + v.amount, 0);
  res.json({ vouchers, summary: { totalIncome, totalExpense, netCashflow: totalIncome - totalExpense } });
});

router.post('/vouchers', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'ACCOUNTANT'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const data = z
    .object({
      date: z.string().default(() => new Date().toISOString().slice(0, 10)),
      category: z.string().min(2),
      paidTo: z.string().min(2),
      amount: z.number().positive(),
      paymentMode: z.enum(['CASH', 'UPI', 'ONLINE', 'CHEQUE']).default('CASH'),
      description: z.string().optional(),
    })
    .parse(req.body);

  const voucherNo = await nextCounter(schoolId, 'EXPENSE_VOUCHER', 'EXP');
  const voucher = await prisma.expenseVoucher.create({
    data: { ...data, schoolId, voucherNo },
  });
  res.status(201).json({ voucher });
});

// CONSOLIDATED PARAMETERIZED FEE REPORT & TALLY EXPORT
router.get('/reports', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const groupBy = String(req.query.groupBy || 'class');
  const [payments, vouchers, concessions, students, structures] = await Promise.all([
    prisma.feePayment.findMany({
      where: { schoolId, status: 'SUCCESS' },
      include: { student: { select: { className: true, section: true, firstName: true, lastName: true, scholarNo: true } } },
    }),
    prisma.expenseVoucher.findMany({ where: { schoolId } }),
    prisma.feeConcession.findMany({ where: { schoolId } }),
    prisma.student.findMany({ where: { schoolId, isActive: true } }),
    prisma.feeStructure.findMany({ where: { schoolId } }),
  ]);

  if (groupBy === 'mode') {
    const byMode: Record<string, { label: string; count: number; total: number }> = {};
    for (const p of payments) {
      byMode[p.paymentMode] = byMode[p.paymentMode] || { label: p.paymentMode, count: 0, total: 0 };
      byMode[p.paymentMode].count += 1;
      byMode[p.paymentMode].total += p.netPaidAmount;
    }
    res.json({ groupBy, rows: Object.values(byMode) });
    return;
  }

  if (groupBy === 'defaulters') {
    const rows = students
      .map((s) => {
        const due = structures.filter((f) => f.className === s.className).reduce((sum, f) => sum + f.totalFee, 0) || 16500;
        const paid = payments.filter((p) => p.studentId === s.id).reduce((sum, p) => sum + p.amount, 0);
        const disc = concessions.filter((c) => c.studentId === s.id).reduce((sum, c) => sum + c.amount, 0);
        const balance = Math.max(0, due - paid - disc);
        return { label: `${s.firstName} ${s.lastName} (${s.className}-${s.section})`, count: 1, total: balance };
      })
      .filter((r) => r.total > 0);
    res.json({ groupBy, rows });
    return;
  }

  const byClass: Record<string, { label: string; count: number; total: number }> = {};
  for (const p of payments) {
    const cls = p.student?.className || 'Unknown';
    byClass[cls] = byClass[cls] || { label: `Class ${cls}`, count: 0, total: 0 };
    byClass[cls].count += 1;
    byClass[cls].total += p.netPaidAmount;
  }
  res.json({
    groupBy,
    rows: Object.values(byClass),
    totals: {
      receipts: payments.reduce((s, p) => s + p.netPaidAmount, 0),
      concessions: concessions.reduce((s, c) => s + c.amount, 0),
      expenses: vouchers.reduce((s, v) => s + v.amount, 0),
    },
  });
});

router.get('/tally-export', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const [payments, vouchers] = await Promise.all([
    prisma.feePayment.findMany({
      where: { schoolId, status: 'SUCCESS' },
      include: { student: { select: { firstName: true, lastName: true, scholarNo: true } } },
    }),
    prisma.expenseVoucher.findMany({ where: { schoolId } }),
  ]);

  const lines = ['Date,VoucherType,VoucherNo,LedgerParty,Mode,Debit,Credit'];
  for (const p of payments) {
    lines.push(
      `${p.paymentDate},Receipt,${p.receiptNo},"${p.student.firstName} ${p.student.lastName} (#${p.student.scholarNo})",${p.paymentMode},0,${p.netPaidAmount}`
    );
  }
  for (const v of vouchers) {
    lines.push(`${v.date},Payment,${v.voucherNo},"${v.paidTo} (${v.category})",${v.paymentMode},${v.amount},0`);
  }

  res.json({ csv: lines.join('\n'), recordCount: payments.length + vouchers.length });
});

router.patch('/payments/:id/refund', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'ACCOUNTANT'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const id = String(req.params.id);
  const { reason } = z.object({ reason: z.string().min(2).default('Fee refunded at counter') }).parse(req.body);
  const existing = await prisma.feePayment.findFirst({ where: { id, schoolId } });
  if (!existing) throw new HttpError(404, 'Receipt not found');

  const payment = await prisma.feePayment.update({
    where: { id },
    data: { status: 'REFUNDED', remarks: `REFUNDED: ${reason}` },
  });
  res.json({ payment });
});

// PRINTABLE DEMAND BILLS (SCOPED BY CLASS & SECTION)
router.get('/demand-bills', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const className = String(req.query.className || 'Nursery');
  const section = String(req.query.section || 'A');

  const [students, structures] = await Promise.all([
    prisma.student.findMany({
      where: { schoolId, isActive: true, className, section },
      orderBy: [{ firstName: 'asc' }, { scholarNo: 'asc' }],
    }),
    prisma.feeStructure.findMany({ where: { schoolId } }),
  ]);

  const studentIds = students.map((s) => s.id);
  const [payments, concessions] = studentIds.length > 0
    ? await Promise.all([
        prisma.feePayment.findMany({
          where: { schoolId, status: 'SUCCESS', studentId: { in: studentIds } },
        }),
        prisma.feeConcession.findMany({
          where: { schoolId, studentId: { in: studentIds } },
        }),
      ])
    : [[], []];

  const classStructures = structures.filter((s) => s.className === className || s.className === 'ALL');
  const grossFee = classStructures.length > 0 ? classStructures.reduce((s, x) => s + x.totalFee, 0) : 14000;

  const bills = students.map((st) => {
    const paid = payments.filter((p) => p.studentId === st.id).reduce((s, p) => s + p.amount, 0);
    const discount = concessions.filter((c) => c.studentId === st.id).reduce((s, c) => s + c.amount, 0);
    const netPayable = Math.max(0, grossFee - discount);
    const balance = Math.max(0, netPayable - paid);
    return {
      studentId: st.id,
      scholarNo: st.scholarNo,
      name: `${st.firstName} ${st.lastName}`.trim(),
      className: st.className,
      section: st.section,
      fatherName: st.fatherName,
      fatherMobile: st.fatherMobile,
      grossFee,
      discount,
      netPayable,
      paid,
      balance,
      heads: classStructures.map((h) => ({ head: h.installmentName, amount: h.totalFee })),
    };
  });

  res.json({ bills });
});

// DEFAULTER FOLLOW-UP CALL LOGS
router.get('/followups', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const logs = await prisma.feeFollowupLog.findMany({
    where: { schoolId },
    include: {
      student: { select: { scholarNo: true, firstName: true, lastName: true, className: true, section: true, fatherMobile: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  res.json({ followups: logs });
});

router.post('/followups', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'ACCOUNTANT'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const data = z
    .object({
      studentId: z.string().min(1),
      dueAmount: z.number().min(0),
      callOutcome: z.string().min(2),
      nextFollowupDate: z.string().optional(),
      remarks: z.string().optional(),
    })
    .parse(req.body);

  const student = await prisma.student.findFirst({ where: { id: data.studentId, schoolId } });
  if (!student) throw new HttpError(404, 'Student not found');

  const log = await prisma.feeFollowupLog.create({
    data: {
      ...data,
      schoolId,
      followedUpBy: req.user!.fullName,
    },
    include: {
      student: { select: { scholarNo: true, firstName: true, lastName: true, className: true, section: true, fatherMobile: true } },
    },
  });
  res.status(201).json({ followup: log });
});

// DELETED / REFUNDED RECEIPT AUDIT
router.get('/deleted-receipts', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit || '25'), 10) || 25));
  const skip = (page - 1) * limit;

  const where = { schoolId, status: { not: 'SUCCESS' as const } };
  const [receipts, total] = await Promise.all([
    prisma.feePayment.findMany({
      where,
      include: {
        student: { select: { scholarNo: true, firstName: true, lastName: true, className: true, section: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.feePayment.count({ where }),
  ]);

  res.json({
    receipts,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
});

export default router;
