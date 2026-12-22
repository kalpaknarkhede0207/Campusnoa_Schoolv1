import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database';
import { workerPool } from '../concurrency/workerPool';
import { authenticate, authorize, AuthenticatedRequest, resolveTenant } from '../middleware/auth';
import { HttpError } from '../middleware/errorHandler';

const router = Router();
router.use(authenticate, resolveTenant, authorize('SUPER_ADMIN', 'SCHOOL_ADMIN', 'ACCOUNTANT'));

// APAAR, PEN, RTE & DPDP Summary
router.get('/apaar-summary', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const { className, search } = req.query;
  const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit || '25'), 10) || 25));
  const skip = (page - 1) * limit;

  const baseWhere: Record<string, unknown> = { schoolId, isActive: true };
  const filterWhere: Record<string, unknown> = { ...baseWhere };
  if (className && className !== 'All') filterWhere.className = String(className);
  if (search && String(search).trim()) {
    const q = String(search).trim();
    filterWhere.OR = [
      { firstName: { contains: q, mode: 'insensitive' } },
      { lastName: { contains: q, mode: 'insensitive' } },
      { scholarNo: { contains: q, mode: 'insensitive' } },
      { apaarId: { contains: q, mode: 'insensitive' } },
      { penNo: { contains: q, mode: 'insensitive' } },
    ];
  }

  const [total, apaarDone, penDone, dpdpGranted, rteCount, filteredTotal, students] = await Promise.all([
    prisma.student.count({ where: baseWhere }),
    prisma.student.count({ where: { ...baseWhere, apaarId: { not: null } } }),
    prisma.student.count({ where: { ...baseWhere, penNo: { not: null } } }),
    prisma.student.count({ where: { ...baseWhere, dpdpConsentStatus: 'GRANTED' } }),
    prisma.student.count({ where: { ...baseWhere, quotaType: 'RTE' } }),
    prisma.student.count({ where: filterWhere }),
    prisma.student.findMany({
      where: filterWhere,
      orderBy: [{ className: 'asc' }, { section: 'asc' }, { firstName: 'asc' }],
      skip,
      take: limit,
    }),
  ]);

  res.json({
    summary: {
      total,
      apaarDone,
      apaarPct: total > 0 ? Math.round((apaarDone / total) * 100) : 0,
      penDone,
      penPct: total > 0 ? Math.round((penDone / total) * 100) : 0,
      dpdpGranted,
      dpdpPct: total > 0 ? Math.round((dpdpGranted / total) * 100) : 0,
      rteCount,
    },
    students: students.map((s) => ({
      id: s.id,
      scholarNo: s.scholarNo,
      name: `${s.firstName} ${s.lastName}`.trim(),
      className: s.className,
      section: s.section,
      apaarId: s.apaarId,
      penNo: s.penNo,
      quotaType: s.quotaType,
      category: s.category,
      dpdpConsentStatus: s.dpdpConsentStatus,
    })),
    pagination: {
      page,
      limit,
      total: filteredTotal,
      totalPages: Math.max(1, Math.ceil(filteredTotal / limit)),
    },
  });
});

// Update Student APAAR/PEN/DPDP Consent
router.patch('/student/:id', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const id = String(req.params.id);
  const existing = await prisma.student.findFirst({ where: { id, schoolId } });
  if (!existing) throw new HttpError(404, 'Student not found');

  const data = z
    .object({
      apaarId: z.string().optional(),
      penNo: z.string().optional(),
      quotaType: z.enum(['GENERAL', 'RTE', 'SIBLING', 'STAFF_WARD']).optional(),
      dpdpConsentStatus: z.enum(['GRANTED', 'PENDING', 'WITHDRAWN']).optional(),
    })
    .parse(req.body);

  const student = await prisma.student.update({
    where: { id },
    data: {
      ...data,
      dpdpConsentDate: data.dpdpConsentStatus ? new Date().toISOString().slice(0, 10) : existing.dpdpConsentDate,
    },
  });
  res.json({ student });
});

// UDISE+ 2026-27 CSV Export (offloaded to Node worker_threads)
router.get('/udise-export', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const students = await prisma.student.findMany({
    where: { schoolId, isActive: true },
    orderBy: [{ className: 'asc' }, { section: 'asc' }, { firstName: 'asc' }],
  });

  const workerRes = await workerPool.run<{ csv: string; rowCount: number }>('CSV_SERIALIZE', {
    headers: [
      'Scholar No',
      'Admission No',
      'Student Name',
      'Class',
      'Section',
      'Gender',
      'DOB',
      'PEN',
      'APAAR ID',
      'Quota',
      'Category',
      'Religion',
      'Father Name',
      'Mother Name',
      'Mobile',
      'DPDP Consent',
    ],
    rows: students.map((s) => [
      s.scholarNo,
      s.admissionNo,
      `${s.firstName} ${s.lastName}`.trim(),
      s.className,
      s.section,
      s.gender,
      s.dateOfBirth,
      s.penNo || '',
      s.apaarId || '',
      s.quotaType,
      s.category || 'GENERAL',
      s.religion || '',
      s.fatherName,
      s.motherName,
      s.fatherMobile,
      s.dpdpConsentStatus,
    ]),
  });

  res.json({ csv: workerRes.result.csv, rowCount: workerRes.result.rowCount, workerThreadId: workerRes.threadId });
});

// CBSE 9th & 10th Board Registration List
router.get('/board-list', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const students = await prisma.student.findMany({
    where: { schoolId, isActive: true, className: { in: ['9th', '10th'] } },
    orderBy: [{ className: 'asc' }, { section: 'asc' }, { scholarNo: 'asc' }],
  });
  res.json({ students });
});

// DPDP Data Request Log
router.get('/dpdp-requests', async (req: AuthenticatedRequest, res) => {
  const requests = await prisma.dpdpDataRequest.findMany({
    where: { schoolId: req.tenantSchoolId! },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ requests });
});

router.post('/dpdp-requests', async (req: AuthenticatedRequest, res) => {
  const data = z
    .object({
      studentId: z.string().optional(),
      requestedBy: z.string().min(2),
      requestType: z.enum(['EXPORT', 'CORRECTION', 'ERASURE']).default('EXPORT'),
      details: z.string().optional(),
    })
    .parse(req.body);

  const request = await prisma.dpdpDataRequest.create({
    data: { ...data, schoolId: req.tenantSchoolId! },
  });
  res.status(201).json({ request });
});

router.patch('/dpdp-requests/:id', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const id = String(req.params.id);
  const existing = await prisma.dpdpDataRequest.findFirst({ where: { id, schoolId } });
  if (!existing) throw new HttpError(404, 'DPDP request not found');

  const { status } = z.object({ status: z.enum(['OPEN', 'RESOLVED', 'REJECTED']) }).parse(req.body);
  const request = await prisma.dpdpDataRequest.update({
    where: { id },
    data: { status, resolvedAt: status === 'RESOLVED' ? new Date() : null },
  });
  res.json({ request });
});

// Admission, Scholar & TC Registers
router.get('/registers', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const [students, certificates] = await Promise.all([
    prisma.student.findMany({ where: { schoolId }, orderBy: { createdAt: 'desc' } }),
    prisma.certificateRequest.findMany({
      where: { schoolId, certificateType: { contains: 'Transfer', mode: 'insensitive' } },
      include: { student: { select: { scholarNo: true, firstName: true, lastName: true, className: true, section: true } } },
      orderBy: { createdAt: 'desc' },
    }),
  ]);
  res.json({ students, tcRegister: certificates });
});

export default router;
