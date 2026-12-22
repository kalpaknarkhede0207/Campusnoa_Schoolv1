import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database';
import { nextCounter } from '../utils/counters';
import { authenticate, authorize, AuthenticatedRequest, resolveTenant } from '../middleware/auth';
import { HttpError } from '../middleware/errorHandler';

const router = Router();
router.use(authenticate, resolveTenant, authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'ACCOUNTANT'));

// ==========================================
// 1. BANK & PETTY CASH ACCOUNTS MASTER
// ==========================================
router.get('/banks', async (req: AuthenticatedRequest, res) => {
  const banks = await prisma.bankAccount.findMany({
    where: { schoolId: req.tenantSchoolId! },
    orderBy: { accountName: 'asc' },
  });
  res.json({ banks });
});

router.post('/banks', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const data = z
    .object({
      accountName: z.string().min(2),
      accountNo: z.string().min(2),
      ifscCode: z.string().optional(),
      branchName: z.string().optional(),
      accountType: z.enum(['BANK', 'PETTY_CASH']).default('BANK'),
      openingBalance: z.number().default(0),
    })
    .parse(req.body);

  const bank = await prisma.bankAccount.upsert({
    where: { schoolId_accountNo: { schoolId, accountNo: data.accountNo } },
    update: { ...data },
    create: { ...data, currentBalance: data.openingBalance, schoolId },
  });
  res.status(201).json({ bank });
});

router.delete('/banks/:id', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const id = String(req.params.id);
  const existing = await prisma.bankAccount.findFirst({ where: { id, schoolId } });
  if (!existing) throw new HttpError(404, 'Bank account not found');
  await prisma.bankAccount.delete({ where: { id } });
  res.json({ ok: true });
});

// ==========================================
// 2. CHART OF ACCOUNTS (HEADS) & VENDOR MASTER
// ==========================================
router.get('/heads', async (req: AuthenticatedRequest, res) => {
  const heads = await prisma.accountHead.findMany({
    where: { schoolId: req.tenantSchoolId! },
    orderBy: [{ groupType: 'asc' }, { name: 'asc' }],
  });
  res.json({ heads });
});

router.post('/heads', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const data = z
    .object({
      name: z.string().min(2),
      groupType: z.enum(['INCOME', 'EXPENSE', 'ASSET', 'LIABILITY']),
      parentHead: z.string().optional(),
    })
    .parse(req.body);

  const head = await prisma.accountHead.upsert({
    where: { schoolId_groupType_name: { schoolId, groupType: data.groupType, name: data.name } },
    update: { parentHead: data.parentHead },
    create: { ...data, schoolId },
  });
  res.status(201).json({ head });
});

router.delete('/heads/:id', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const id = String(req.params.id);
  const existing = await prisma.accountHead.findFirst({ where: { id, schoolId } });
  if (!existing) throw new HttpError(404, 'Account head not found');
  await prisma.accountHead.delete({ where: { id } });
  res.json({ ok: true });
});

router.get('/vendors', async (req: AuthenticatedRequest, res) => {
  const vendors = await prisma.vendorParty.findMany({
    where: { schoolId: req.tenantSchoolId! },
    orderBy: { name: 'asc' },
  });
  res.json({ vendors });
});

router.post('/vendors', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const data = z
    .object({
      name: z.string().min(2),
      phone: z.string().optional(),
      gstin: z.string().optional(),
      pan: z.string().optional(),
      openingBalance: z.number().default(0),
    })
    .parse(req.body);

  const vendor = await prisma.vendorParty.upsert({
    where: { schoolId_name: { schoolId, name: data.name } },
    update: { ...data },
    create: { ...data, schoolId },
  });
  res.status(201).json({ vendor });
});

// ==========================================
// 3. UNIFIED VOUCHERS (PAYMENT, RECEIPT, CONTRA, JOURNAL, VENDOR_BILL)
// ==========================================
router.get('/vouchers', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const { voucherType } = req.query;
  const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit || '25'), 10) || 25));
  const skip = (page - 1) * limit;

  const where: Record<string, unknown> = { schoolId };
  if (voucherType && voucherType !== 'ALL') where.voucherType = String(voucherType);

  const [vouchers, total] = await Promise.all([
    prisma.accountingVoucher.findMany({
      where,
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      skip,
      take: limit,
    }),
    prisma.accountingVoucher.count({ where }),
  ]);

  res.json({
    vouchers,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
});

router.post('/vouchers', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const data = z
    .object({
      voucherType: z.enum(['PAYMENT', 'RECEIPT', 'CONTRA', 'JOURNAL', 'VENDOR_BILL']),
      date: z.string().default(() => new Date().toISOString().slice(0, 10)),
      headName: z.string().min(2),
      partyName: z.string().optional(),
      bankAccountId: z.string().optional(),
      toBankId: z.string().optional(),
      amount: z.number().positive(),
      paymentMode: z.enum(['CASH', 'BANK', 'UPI', 'CHEQUE', 'TRANSFER']).default('CASH'),
      narration: z.string().optional(),
    })
    .parse(req.body);

  const voucher = await prisma.$transaction(async (tx) => {
    const voucherNo = await nextCounter(schoolId, 'ACCT_VOUCHER', 'VCH', tx);
    const created = await tx.accountingVoucher.create({
      data: {
        ...data,
        schoolId,
        voucherNo,
        createdBy: req.user!.fullName,
      },
    });

    if (data.bankAccountId) {
      if (data.voucherType === 'PAYMENT' || data.voucherType === 'CONTRA') {
        await tx.bankAccount.updateMany({
          where: { id: data.bankAccountId, schoolId },
          data: { currentBalance: { decrement: data.amount } },
        });
      } else if (data.voucherType === 'RECEIPT') {
        await tx.bankAccount.updateMany({
          where: { id: data.bankAccountId, schoolId },
          data: { currentBalance: { increment: data.amount } },
        });
      }
    }

    if (data.voucherType === 'CONTRA' && data.toBankId) {
      await tx.bankAccount.updateMany({
        where: { id: data.toBankId, schoolId },
        data: { currentBalance: { increment: data.amount } },
      });
    }

    return created;
  });

  res.status(201).json({ voucher });
});

// ==========================================
// 4. DAILY CASH DENOMINATION VERIFICATION
// ==========================================
router.get('/cash-verification', async (req: AuthenticatedRequest, res) => {
  const verifications = await prisma.cashVerification.findMany({
    where: { schoolId: req.tenantSchoolId! },
    orderBy: { date: 'desc' },
    take: 30,
  });
  res.json({ verifications });
});

router.post('/cash-verification', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const data = z
    .object({
      date: z.string().default(() => new Date().toISOString().slice(0, 10)),
      denominations: z.object({
        n500: z.number().int().min(0).default(0),
        n200: z.number().int().min(0).default(0),
        n100: z.number().int().min(0).default(0),
        n50: z.number().int().min(0).default(0),
        n20: z.number().int().min(0).default(0),
        n10: z.number().int().min(0).default(0),
        coins: z.number().min(0).default(0),
      }),
      remarks: z.string().optional(),
    })
    .parse(req.body);

  const d = data.denominations;
  const physicalTotal =
    d.n500 * 500 + d.n200 * 200 + d.n100 * 100 + d.n50 * 50 + d.n20 * 20 + d.n10 * 10 + d.coins;

  const [cashFees, cashReceipts, cashPayments, oldExpenses] = await Promise.all([
    prisma.feePayment.aggregate({
      where: { schoolId, status: 'SUCCESS', paymentMode: 'CASH', paymentDate: data.date },
      _sum: { netPaidAmount: true },
    }),
    prisma.accountingVoucher.aggregate({
      where: { schoolId, voucherType: 'RECEIPT', paymentMode: 'CASH', date: data.date },
      _sum: { amount: true },
    }),
    prisma.accountingVoucher.aggregate({
      where: { schoolId, voucherType: 'PAYMENT', paymentMode: 'CASH', date: data.date },
      _sum: { amount: true },
    }),
    prisma.expenseVoucher.aggregate({
      where: { schoolId, paymentMode: 'CASH', date: data.date },
      _sum: { amount: true },
    }),
  ]);

  const systemTotal =
    (cashFees._sum.netPaidAmount || 0) +
    (cashReceipts._sum.amount || 0) -
    (cashPayments._sum.amount || 0) -
    (oldExpenses._sum.amount || 0);

  const difference = physicalTotal - systemTotal;

  const verification = await prisma.cashVerification.upsert({
    where: { schoolId_date: { schoolId, date: data.date } },
    update: {
      denominations: data.denominations,
      physicalTotal,
      systemTotal,
      difference,
      verifiedBy: req.user!.fullName,
      remarks: data.remarks,
    },
    create: {
      schoolId,
      date: data.date,
      denominations: data.denominations,
      physicalTotal,
      systemTotal,
      difference,
      verifiedBy: req.user!.fullName,
      remarks: data.remarks,
    },
  });

  res.status(201).json({ verification });
});

// ==========================================
// 5. FUND / CHEQUE REQUISITIONS
// ==========================================
router.get('/requisitions', async (req: AuthenticatedRequest, res) => {
  const requisitions = await prisma.fundRequisition.findMany({
    where: { schoolId: req.tenantSchoolId! },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  res.json({ requisitions });
});

router.post('/requisitions', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const data = z
    .object({
      requestedBy: z.string().min(2),
      department: z.string().min(2),
      headName: z.string().min(2),
      purpose: z.string().min(2),
      amount: z.number().positive(),
    })
    .parse(req.body);

  const requisitionNo = await nextCounter(schoolId, 'REQ', 'REQ');
  const requisition = await prisma.fundRequisition.create({
    data: { ...data, schoolId, requisitionNo },
  });
  res.status(201).json({ requisition });
});

router.patch('/requisitions/:id', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'ACCOUNTANT'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const id = String(req.params.id);
  const existing = await prisma.fundRequisition.findFirst({ where: { id, schoolId } });
  if (!existing) throw new HttpError(404, 'Requisition not found');

  const { status } = z.object({ status: z.enum(['APPROVED', 'REJECTED', 'PAID']) }).parse(req.body);

  const requisition = await prisma.$transaction(async (tx) => {
    let voucherNo = existing.voucherNo;
    if (status === 'PAID' && existing.status !== 'PAID') {
      voucherNo = await nextCounter(schoolId, 'ACCT_VOUCHER', 'VCH', tx);
      await tx.accountingVoucher.create({
        data: {
          schoolId,
          voucherNo,
          voucherType: 'PAYMENT',
          date: new Date().toISOString().slice(0, 10),
          headName: existing.headName,
          partyName: existing.requestedBy,
          amount: existing.amount,
          paymentMode: 'BANK',
          narration: `Requisition ${existing.requisitionNo}: ${existing.purpose}`,
          createdBy: req.user!.fullName,
        },
      });
    }

    return tx.fundRequisition.update({
      where: { id },
      data: { status, approvedBy: req.user!.fullName, voucherNo },
    });
  });

  res.json({ requisition });
});

// ==========================================
// 6. FINANCIAL STATEMENTS (DAINIKEE, CASHBOOK, INCOME & EXP, PARTY LEDGER, COUNTER HANDOVER)
// ==========================================
router.get('/dainikee', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const date = String(req.query.date || new Date().toISOString().slice(0, 10));

  const [feePayments, acctVouchers, expVouchers, banks] = await Promise.all([
    prisma.feePayment.findMany({ where: { schoolId, status: 'SUCCESS', paymentDate: date } }),
    prisma.accountingVoucher.findMany({ where: { schoolId, date } }),
    prisma.expenseVoucher.findMany({ where: { schoolId, date } }),
    prisma.bankAccount.findMany({ where: { schoolId } }),
  ]);

  const feeCollection = feePayments.reduce((s, p) => s + p.netPaidAmount, 0);
  const nonFeeReceipts = acctVouchers.filter((v) => v.voucherType === 'RECEIPT').reduce((s, v) => s + v.amount, 0);
  const voucherPayments = acctVouchers.filter((v) => v.voucherType === 'PAYMENT').reduce((s, v) => s + v.amount, 0);
  const expensePayments = expVouchers.reduce((s, v) => s + v.amount, 0);
  const contraTotal = acctVouchers.filter((v) => v.voucherType === 'CONTRA').reduce((s, v) => s + v.amount, 0);
  const totalBankBalance = banks.reduce((s, b) => s + b.currentBalance, 0);

  res.json({
    date,
    feeCollection,
    nonFeeReceipts,
    totalInflow: feeCollection + nonFeeReceipts,
    totalOutflow: voucherPayments + expensePayments,
    netSurplus: feeCollection + nonFeeReceipts - (voucherPayments + expensePayments),
    contraTotal,
    totalBankBalance,
    banks,
  });
});

router.get('/cashbook', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const [feePayments, acctVouchers, expVouchers] = await Promise.all([
    prisma.feePayment.findMany({
      where: { schoolId, status: 'SUCCESS' },
      include: { student: { select: { firstName: true, lastName: true, scholarNo: true } } },
      orderBy: { paymentDate: 'desc' },
      take: 100,
    }),
    prisma.accountingVoucher.findMany({
      where: { schoolId },
      orderBy: { date: 'desc' },
      take: 100,
    }),
    prisma.expenseVoucher.findMany({
      where: { schoolId },
      orderBy: { date: 'desc' },
      take: 100,
    }),
  ]);

  const entries = [
    ...feePayments.map((p) => ({
      date: p.paymentDate,
      voucherNo: p.receiptNo,
      particulars: `Fee Receipt: ${p.student.firstName} ${p.student.lastName} (#${p.student.scholarNo})`,
      mode: p.paymentMode,
      debit: p.netPaidAmount,
      credit: 0,
    })),
    ...acctVouchers.map((v) => ({
      date: v.date,
      voucherNo: v.voucherNo,
      particulars: `${v.voucherType}: ${v.headName}${v.partyName ? ` — ${v.partyName}` : ''}`,
      mode: v.paymentMode,
      debit: v.voucherType === 'RECEIPT' ? v.amount : 0,
      credit: v.voucherType === 'PAYMENT' ? v.amount : 0,
    })),
    ...expVouchers.map((e) => ({
      date: e.date,
      voucherNo: e.voucherNo,
      particulars: `Expense: ${e.category} — ${e.paidTo}`,
      mode: e.paymentMode,
      debit: 0,
      credit: e.amount,
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  const totalDebit = entries.reduce((s, e) => s + e.debit, 0);
  const totalCredit = entries.reduce((s, e) => s + e.credit, 0);

  res.json({ entries, totalDebit, totalCredit, closingBalance: totalDebit - totalCredit });
});

router.get('/income-expenditure', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const [feePayments, acctVouchers, expVouchers] = await Promise.all([
    prisma.feePayment.findMany({ where: { schoolId, status: 'SUCCESS' } }),
    prisma.accountingVoucher.findMany({ where: { schoolId } }),
    prisma.expenseVoucher.findMany({ where: { schoolId } }),
  ]);

  const incomeByHead: Record<string, number> = {};
  const expenseByHead: Record<string, number> = {};

  for (const p of feePayments) {
    const key = p.installment || 'Tuition & School Fees';
    incomeByHead[key] = (incomeByHead[key] || 0) + p.netPaidAmount;
  }
  for (const v of acctVouchers) {
    if (v.voucherType === 'RECEIPT') {
      incomeByHead[v.headName] = (incomeByHead[v.headName] || 0) + v.amount;
    } else if (v.voucherType === 'PAYMENT' || v.voucherType === 'VENDOR_BILL') {
      expenseByHead[v.headName] = (expenseByHead[v.headName] || 0) + v.amount;
    }
  }
  for (const e of expVouchers) {
    expenseByHead[e.category] = (expenseByHead[e.category] || 0) + e.amount;
  }

  const incomeRows = Object.entries(incomeByHead).map(([head, amount]) => ({ head, amount }));
  const expenseRows = Object.entries(expenseByHead).map(([head, amount]) => ({ head, amount }));
  const totalIncome = incomeRows.reduce((s, r) => s + r.amount, 0);
  const totalExpense = expenseRows.reduce((s, r) => s + r.amount, 0);

  res.json({ incomeRows, expenseRows, totalIncome, totalExpense, netSurplus: totalIncome - totalExpense });
});

router.get('/party-ledger', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const [vendors, vouchers] = await Promise.all([
    prisma.vendorParty.findMany({ where: { schoolId }, orderBy: { name: 'asc' } }),
    prisma.accountingVoucher.findMany({
      where: { schoolId, partyName: { not: null } },
      orderBy: { date: 'desc' },
    }),
  ]);

  const ledger = vendors.map((v) => {
    const partyVouchers = vouchers.filter((vc) => vc.partyName === v.name);
    const billed = partyVouchers.filter((vc) => vc.voucherType === 'VENDOR_BILL').reduce((s, vc) => s + vc.amount, 0);
    const paid = partyVouchers.filter((vc) => vc.voucherType === 'PAYMENT').reduce((s, vc) => s + vc.amount, 0);
    return {
      id: v.id,
      name: v.name,
      gstin: v.gstin,
      phone: v.phone,
      openingBalance: v.openingBalance,
      billed,
      paid,
      netPayable: v.openingBalance + billed - paid,
    };
  });

  res.json({ ledger });
});

router.get('/counter-handover', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const date = String(req.query.date || new Date().toISOString().slice(0, 10));
  const payments = await prisma.feePayment.findMany({
    where: { schoolId, status: 'SUCCESS', paymentDate: date },
  });

  const byCollector: Record<string, { collector: string; cash: number; upi: number; online: number; cheque: number; total: number; count: number }> = {};
  for (const p of payments) {
    const name = p.collectedBy || 'Counter Admin';
    if (!byCollector[name]) {
      byCollector[name] = { collector: name, cash: 0, upi: 0, online: 0, cheque: 0, total: 0, count: 0 };
    }
    const row = byCollector[name];
    row.count += 1;
    row.total += p.netPaidAmount;
    if (p.paymentMode === 'CASH') row.cash += p.netPaidAmount;
    else if (p.paymentMode === 'UPI') row.upi += p.netPaidAmount;
    else if (p.paymentMode === 'ONLINE') row.online += p.netPaidAmount;
    else if (p.paymentMode === 'CHEQUE') row.cheque += p.netPaidAmount;
  }

  res.json({ date, rows: Object.values(byCollector) });
});

export default router;
