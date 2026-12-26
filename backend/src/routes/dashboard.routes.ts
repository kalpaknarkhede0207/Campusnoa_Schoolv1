import { Router } from 'express';
import { prisma } from '../config/database';
import { SCHOOL_CLASSES } from '../config/constants';
import { authenticate, AuthenticatedRequest, resolveTenant } from '../middleware/auth';

const CLASS_ORDER = new Map<string, number>(SCHOOL_CLASSES.map((c, i) => [c, i]));
const classRank = (name: string) => CLASS_ORDER.get(name) ?? 999;

const router = Router();
router.use(authenticate, resolveTenant);

router.get('/overview', async (req: AuthenticatedRequest, res) => {
  const schoolId = req.tenantSchoolId!;
  const today = new Date().toISOString().slice(0, 10);

  const [
    school,
    totalStudents,
    activeStudents,
    totalStaff,
    todayAttendance,
    feePayments,
    feeStructures,
    pendingLeaves,
    pendingGatePasses,
    pendingCertificates,
    recentCirculars,
    recentPayments,
    staffAudits,
  ] = await Promise.all([
    prisma.school.findUnique({ where: { id: schoolId } }),
    prisma.student.count({ where: { schoolId, isActive: true } }),
    prisma.student.findMany({
      where: { schoolId, isActive: true },
      select: { id: true, className: true },
    }),
    prisma.staff.count({ where: { schoolId, isActive: true } }),
    prisma.studentAttendance.findMany({ where: { schoolId, date: today } }),
    prisma.feePayment.findMany({ where: { schoolId, status: 'SUCCESS' } }),
    prisma.feeStructure.findMany({ where: { schoolId } }),
    prisma.leaveRequest.count({ where: { schoolId, status: 'PENDING' } }),
    prisma.gatePass.count({ where: { schoolId, status: 'PENDING' } }),
    prisma.certificateRequest.count({ where: { schoolId, status: 'APPLIED' } }),
    prisma.circular.findMany({ where: { schoolId }, orderBy: { createdAt: 'desc' }, take: 5 }),
    prisma.feePayment.findMany({
      where: { schoolId },
      include: { student: { select: { firstName: true, lastName: true, className: true, section: true } } },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),
    prisma.staffAudit.findMany({ where: { schoolId } }),
  ]);

  const presentToday = todayAttendance.filter((a) => a.status === 'PRESENT').length;
  const absentToday = todayAttendance.filter((a) => a.status === 'ABSENT').length;
  const leaveToday = todayAttendance.filter((a) => a.status === 'LEAVE').length;
  const attendancePercentage =
    todayAttendance.length > 0 ? Math.round((presentToday / todayAttendance.length) * 100) : 0;

  const totalCollected = feePayments.reduce((sum, p) => sum + p.amount, 0);
  const paidByStudent = new Map<string, number>();
  for (const p of feePayments) {
    paidByStudent.set(p.studentId, (paidByStudent.get(p.studentId) || 0) + p.amount);
  }
  const totalPending = activeStudents.reduce((sum, student) => {
    const classStructures = feeStructures.filter(
      (s) => s.className === student.className || s.className === 'ALL'
    );
    const totalDue =
      classStructures.length > 0
        ? classStructures.reduce((s, f) => s + f.totalFee, 0)
        : 14000;
    const paid = paidByStudent.get(student.id) || 0;
    return sum + Math.max(0, totalDue - paid);
  }, 0);

  const avgAuditScore =
    staffAudits.length > 0
      ? Math.round(staffAudits.reduce((sum, a) => sum + a.ratingPercentage, 0) / staffAudits.length)
      : 0;

  // Class-wise student distribution
  const studentsByClassRaw = await prisma.student.groupBy({
    by: ['className'],
    where: { schoolId, isActive: true },
    _count: { id: true },
  });

  // Monthly fee trend (grouped by month of paymentDate)
  const monthlyMap = new Map<string, number>();
  for (const p of feePayments) {
    const monthKey = p.paymentDate.slice(0, 7);
    monthlyMap.set(monthKey, (monthlyMap.get(monthKey) || 0) + p.amount);
  }
  const monthlyCollection = Array.from(monthlyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, amount]) => ({ month, amount }));

  res.json({
    school,
    kpis: {
      totalStudents,
      totalStaff,
      presentToday,
      absentToday,
      leaveToday,
      markedToday: todayAttendance.length,
      attendancePercentage,
      totalFeeCollected: totalCollected,
      totalFeePending: totalPending,
      pendingRequestsCount: pendingLeaves + pendingGatePasses + pendingCertificates,
      pendingLeaves,
      pendingGatePasses,
      pendingCertificates,
      avgAuditScore,
    },
    charts: {
      studentsByClass: studentsByClassRaw
        .map((row) => ({
          className: row.className,
          count: row._count.id,
        }))
        .sort((a, b) => classRank(a.className) - classRank(b.className)),
      monthlyCollection,
    },
    recentCirculars,
    recentPayments,
  });
});

export default router;
