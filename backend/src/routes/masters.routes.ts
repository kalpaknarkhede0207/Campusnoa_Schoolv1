import { Router } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { prisma } from '../config/database';
import { SCHOOL_CLASSES } from '../config/constants';
import { nextCounter } from '../utils/counters';
import { authenticate, authorize, AuthenticatedRequest, resolveTenant } from '../middleware/auth';
import { HttpError } from '../middleware/errorHandler';

const router = Router();
router.use(authenticate, resolveTenant, authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'ACCOUNTANT'));

// Generic Masters CRUD
router.get('/', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const masterType = req.query.masterType ? String(req.query.masterType) : undefined;
  const masters = await prisma.genericMaster.findMany({
    where: { schoolId, ...(masterType ? { masterType } : {}) },
    orderBy: [{ masterType: 'asc' }, { name: 'asc' }],
  });
  res.json({ masters });
});

router.post('/', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const data = z
    .object({
      masterType: z.string().min(2),
      name: z.string().min(1),
      code: z.string().optional(),
    })
    .parse(req.body);

  const item = await prisma.genericMaster.upsert({
    where: { schoolId_masterType_name: { schoolId, masterType: data.masterType, name: data.name } },
    update: { code: data.code, isActive: true },
    create: { ...data, schoolId },
  });
  res.status(201).json({ master: item });
});

router.delete('/:id', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const id = String(req.params.id);
  const existing = await prisma.genericMaster.findFirst({ where: { id, schoolId } });
  if (!existing) throw new HttpError(404, 'Master entry not found');

  await prisma.genericMaster.delete({ where: { id } });
  res.json({ ok: true });
});

// User Master
router.get('/users', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const { role, search } = req.query;
  const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit || '25'), 10) || 25));
  const skip = (page - 1) * limit;

  const where: Record<string, unknown> = { schoolId };
  if (role && role !== 'ALL') where.role = String(role);
  if (search && String(search).trim()) {
    const q = String(search).trim();
    where.OR = [
      { fullName: { contains: q, mode: 'insensitive' } },
      { email: { contains: q, mode: 'insensitive' } },
      { phone: { contains: q, mode: 'insensitive' } },
    ];
  }

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        email: true,
        phone: true,
        fullName: true,
        role: true,
        isActive: true,
        lastLoginAt: true,
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.user.count({ where }),
  ]);

  res.json({
    users,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

router.post('/users', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const data = z
    .object({
      email: z.string().email(),
      phone: z.string().optional(),
      fullName: z.string().min(2),
      role: z.enum(['SCHOOL_ADMIN', 'TEACHER', 'ACCOUNTANT', 'STAFF']),
      password: z.string().min(6).default('campus123'),
    })
    .parse(req.body);

  const normalizedEmail = data.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  if (existing) throw new HttpError(409, 'A user with this email already exists');

  const passwordHash = await bcrypt.hash(data.password, 10);
  const rolePrefix =
    data.role === 'TEACHER'
      ? 'TCH'
      : data.role === 'ACCOUNTANT'
        ? 'ACC'
        : data.role === 'SCHOOL_ADMIN'
          ? 'ADM'
          : 'STF';
  const roleDept =
    data.role === 'TEACHER'
      ? 'ACADEMIC'
      : data.role === 'ACCOUNTANT'
        ? 'FINANCE'
        : 'ADMIN';
  const roleDesignation =
    data.role === 'TEACHER'
      ? 'Teacher'
      : data.role === 'ACCOUNTANT'
        ? 'Accountant'
        : data.role === 'SCHOOL_ADMIN'
          ? 'School Admin'
          : 'Staff';

  const result = await prisma.$transaction(async (tx) => {
    let staff = await tx.staff.findFirst({
      where: { schoolId, email: { equals: normalizedEmail, mode: 'insensitive' } },
    });
    if (!staff) {
      const code = `${rolePrefix}-${Math.floor(100 + Math.random() * 900)}${Date.now().toString().slice(-3)}`;
      staff = await tx.staff.create({
        data: {
          schoolId,
          employeeCode: code,
          name: data.fullName,
          qualification: 'Pending update',
          designation: roleDesignation,
          department: roleDept,
          category: data.role,
          phone: data.phone?.trim() || 'Not provided',
          email: normalizedEmail,
          dateOfBirth: '1990-01-01',
          dateOfJoining: new Date().toISOString().slice(0, 10),
          address: 'Pending update',
        },
      });
    }

    const user = await tx.user.create({
      data: {
        schoolId,
        email: normalizedEmail,
        phone: data.phone,
        fullName: data.fullName,
        role: data.role,
        passwordHash,
        staffId: staff.id,
      },
      select: { id: true, email: true, phone: true, fullName: true, role: true, isActive: true, staffId: true },
    });

    return { user, staff };
  });

  res.status(201).json(result);
});

router.patch('/users/:id/toggle', authorize('SUPER_ADMIN', 'SCHOOL_ADMIN'), async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const id = String(req.params.id);
  const existing = await prisma.user.findFirst({ where: { id, schoolId } });
  if (!existing) throw new HttpError(404, 'User not found');

  const user = await prisma.user.update({
    where: { id },
    data: { isActive: !existing.isActive },
    select: { id: true, email: true, fullName: true, role: true, isActive: true },
  });
  res.json({ user });
});

// Holidays
router.get('/holidays', async (req: AuthenticatedRequest, res) => {
  const holidays = await prisma.holiday.findMany({
    where: { schoolId: req.tenantSchoolId! },
    orderBy: { date: 'asc' },
  });
  res.json({ holidays });
});

router.post('/holidays', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const data = z
    .object({
      date: z.string().min(4),
      title: z.string().min(2),
      type: z.string().default('PUBLIC'),
    })
    .parse(req.body);
  const holiday = await prisma.holiday.upsert({
    where: { schoolId_date: { schoolId, date: data.date } },
    update: { title: data.title, type: data.type },
    create: { ...data, schoolId },
  });
  res.status(201).json({ holiday });
});

// Idempotent Unified CSV Import Wizard (STUDENTS | STAFF | FEE_RECEIPTS | ENQUIRIES | DUE_FEES | FEE_DISCOUNTS)
router.post('/import-csv', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const { importType, rows } = z
    .object({
      importType: z.enum(['STUDENTS', 'STAFF', 'FEE_RECEIPTS', 'ENQUIRIES', 'DUE_FEES', 'FEE_DISCOUNTS']),
      rows: z.array(z.record(z.string(), z.string())).min(1).max(200),
    })
    .parse(req.body);

  let createdCount = 0;
  let updatedCount = 0;
  let skippedCount = 0;

  if (importType === 'STUDENTS') {
    for (const r of rows) {
      const cls = SCHOOL_CLASSES.includes(r.className as (typeof SCHOOL_CLASSES)[number]) ? r.className : '1st';
      const scholarNo = (r.scholarNo || '').trim();
      const admissionNo = (r.admissionNo || '').trim();

      const existing = scholarNo || admissionNo
        ? await prisma.student.findFirst({
            where: {
              schoolId,
              OR: [
                ...(scholarNo ? [{ scholarNo }] : []),
                ...(admissionNo ? [{ admissionNo }] : []),
              ],
            },
          })
        : null;

      if (existing) {
        await prisma.student.update({
          where: { id: existing.id },
          data: {
            firstName: r.firstName || existing.firstName,
            lastName: r.lastName ?? existing.lastName,
            className: cls,
            section: r.section || existing.section,
            fatherMobile: r.fatherMobile || existing.fatherMobile,
            apaarId: r.apaarId || existing.apaarId,
            penNo: r.penNo || existing.penNo,
          },
        });
        updatedCount++;
      } else {
        await prisma.student.create({
          data: {
            schoolId,
            scholarNo: scholarNo || `IMP-${Date.now().toString().slice(-5)}-${createdCount}`,
            admissionNo: admissionNo || `ADM-${Date.now().toString().slice(-5)}-${createdCount}`,
            firstName: r.firstName || 'Student',
            lastName: r.lastName || '',
            dateOfBirth: r.dateOfBirth || '2018-01-01',
            className: cls,
            section: r.section || 'A',
            fatherName: r.fatherName || 'Parent',
            fatherMobile: r.fatherMobile || '+91 90000 00000',
            motherName: r.motherName || 'Mother',
            address: r.address || 'City',
            apaarId: r.apaarId || undefined,
            penNo: r.penNo || undefined,
          },
        });
        createdCount++;
      }
    }
  } else if (importType === 'STAFF') {
    for (const r of rows) {
      const empCode = (r.employeeCode || '').trim();
      if (!empCode) {
        skippedCount++;
        continue;
      }
      const existing = await prisma.staff.findFirst({ where: { schoolId, employeeCode: empCode } });
      if (existing) {
        await prisma.staff.update({
          where: { id: existing.id },
          data: {
            name: r.name || existing.name,
            designation: r.designation || existing.designation,
            phone: r.phone || existing.phone,
            email: r.email || existing.email,
          },
        });
        updatedCount++;
      } else {
        await prisma.staff.create({
          data: {
            schoolId,
            employeeCode: empCode,
            name: r.name || 'Staff Member',
            qualification: r.qualification || 'B.Ed',
            designation: r.designation || 'Teacher',
            department: r.department || 'ACADEMIC',
            category: 'TEACHER',
            phone: r.phone || '+91 90000 00000',
            email: r.email || `${empCode.toLowerCase()}@campusnoa.edu.in`,
            dateOfBirth: r.dateOfBirth || '1990-01-01',
            dateOfJoining: r.dateOfJoining || new Date().toISOString().slice(0, 10),
            address: r.address || 'Campus City',
          },
        });
        createdCount++;
      }
    }
  } else if (importType === 'FEE_RECEIPTS') {
    for (const r of rows) {
      const scholarNo = (r.scholarNo || '').trim();
      const student = scholarNo
        ? await prisma.student.findFirst({ where: { schoolId, scholarNo } })
        : null;
      const amount = Number(r.amount || 0);
      if (!student || !amount || amount <= 0) {
        skippedCount++;
        continue;
      }
      const receiptNo = await nextCounter(schoolId, 'FEE_RECEIPT', 'RCPT');
      await prisma.feePayment.create({
        data: {
          schoolId,
          studentId: student.id,
          receiptNo,
          installment: r.installment || 'Imported Fee',
          amount,
          lateFee: 0,
          netPaidAmount: amount,
          paymentMode: (['ONLINE', 'CASH', 'CHEQUE', 'UPI'].includes(r.paymentMode) ? r.paymentMode : 'CASH') as 'CASH',
          paymentDate: r.paymentDate || new Date().toISOString().slice(0, 10),
          status: 'SUCCESS',
        },
      });
      createdCount++;
    }
  } else if (importType === 'DUE_FEES') {
    for (const r of rows) {
      const cls = SCHOOL_CLASSES.includes(r.className as (typeof SCHOOL_CLASSES)[number]) ? r.className : '1st';
      const totalFee = Number(r.totalFee || r.amount || 0);
      if (!totalFee || totalFee <= 0) {
        skippedCount++;
        continue;
      }
      await prisma.feeStructure.create({
        data: {
          schoolId,
          className: cls,
          session: r.session || '2026-2027',
          installmentName: r.installmentName || 'Opening Balance',
          totalFee,
          dueDate: r.dueDate || new Date().toISOString().slice(0, 10),
          heads: [{ head: r.feeType || 'Opening Due / Tuition', amount: totalFee }],
        },
      });
      createdCount++;
    }
  } else if (importType === 'FEE_DISCOUNTS') {
    for (const r of rows) {
      const scholarNo = (r.scholarNo || '').trim();
      const student = scholarNo ? await prisma.student.findFirst({ where: { schoolId, scholarNo } }) : null;
      const amount = Number(r.amount || 0);
      if (!student || !amount || amount <= 0) {
        skippedCount++;
        continue;
      }
      await prisma.feeConcession.create({
        data: {
          schoolId,
          studentId: student.id,
          headName: r.headName || 'Tuition Fee',
          discountType: r.discountType || 'FIXED',
          amount,
          reason: r.reason || 'Bulk CSV Concession',
          approvedBy: req.user!.fullName,
        },
      });
      createdCount++;
    }
  } else {
    for (const r of rows) {
      const cls = SCHOOL_CLASSES.includes(r.targetClass as (typeof SCHOOL_CLASSES)[number]) ? r.targetClass : 'Nursery';
      await prisma.admissionInquiry.create({
        data: {
          schoolId,
          childName: r.childName || 'Child',
          targetClass: cls,
          parentName: r.parentName || 'Parent',
          parentPhone: r.parentPhone || '+91 90000 00000',
          source: r.source || 'CSV Import',
        },
      });
      createdCount++;
    }
  }

  await prisma.auditLog.create({
    data: {
      schoolId,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: `CSV_IMPORT_${importType}`,
      entityType: importType,
      entityId: `${createdCount} created, ${updatedCount} updated, ${skippedCount} skipped`,
    },
  });

  res.status(201).json({
    importedCount: createdCount + updatedCount,
    createdCount,
    updatedCount,
    skippedCount,
  });
});

// Audit Logs & Backup JSON Export
router.get('/audit-logs', async (req: AuthenticatedRequest, res) => {
  const logs = await prisma.auditLog.findMany({
    where: { schoolId: req.tenantSchoolId! },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  res.json({ logs });
});

router.get('/backup-export', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const [school, students, staff, feePayments, circulars] = await Promise.all([
    prisma.school.findUnique({ where: { id: schoolId } }),
    prisma.student.findMany({ where: { schoolId } }),
    prisma.staff.findMany({ where: { schoolId } }),
    prisma.feePayment.findMany({ where: { schoolId } }),
    prisma.circular.findMany({ where: { schoolId } }),
  ]);
  res.json({
    exportedAt: new Date().toISOString(),
    school,
    counts: {
      students: students.length,
      staff: staff.length,
      feePayments: feePayments.length,
      circulars: circulars.length,
    },
    data: { students, staff, feePayments, circulars },
  });
});

export default router;
