import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/app';
import { prisma } from '../src/config/database';
import { workerPool } from '../src/concurrency/workerPool';

let server: http.Server;
let baseUrl = '';

async function login(identifier: string, password: string) {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier, password }),
  });
  assert.equal(res.status, 200, `Login failed for ${identifier}`);
  return (await res.json()) as { token: string; user: { id: string; role: string; schoolId: string; studentId?: string } };
}

test.before(async () => {
  await workerPool.init();
  const app = createApp();
  server = http.createServer(app);
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (addr && typeof addr !== 'string') {
        baseUrl = `http://127.0.0.1:${addr.port}`;
      }
      resolve();
    });
  });
});

test.after(async () => {
  await workerPool.shutdown();
  await new Promise<void>((resolve) => server.close(() => resolve()));
  await prisma.$disconnect();
});

test('GET /health and GET /health/threads return runtime telemetry', async () => {
  const res = await fetch(`${baseUrl}/health`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.status, 'ok');

  const threadsRes = await fetch(`${baseUrl}/health/threads`);
  assert.equal(threadsRes.status, 200);
  const threadsBody = await threadsRes.json();
  assert.ok(threadsBody.telemetry.workerPool.poolSize >= 1);
  assert.ok(typeof threadsBody.telemetry.eventLoopDelayMs.p99 === 'number');
});

test('Worker pool offloads CPU work to a child thread (threadId !== 0)', async () => {
  const res = await workerPool.run<{ slots: unknown[] }>('TIMETABLE_SOLVE', {
    className: '6th',
    section: 'A',
    subjects: [
      { subject: 'Mathematics', teacherName: 'Test Teacher', periodsPerWeek: 3 },
      { subject: 'Science', teacherName: 'Science Teacher', periodsPerWeek: 2 },
    ],
    existingBusySlots: [],
  });
  assert.ok(res.threadId > 0);
  assert.equal(res.result.slots.length, 5);
});

test('Super Admin login, multi-school switch, and dashboard overview', async () => {
  const { token } = await login('superadmin@campusnoa.edu.in', 'admin123');

  const schoolsRes = await fetch(`${baseUrl}/api/schools`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(schoolsRes.status, 200);
  const { schools } = await schoolsRes.json();
  assert.ok(schools.length >= 2);

  const bhopal = schools.find((s: { code: string }) => s.code === 'CNPS-BPL');
  const indore = schools.find((s: { code: string }) => s.code === 'CNIA-IND');
  assert.ok(bhopal && indore);

  const bhopalOverview = await fetch(`${baseUrl}/api/dashboard/overview`, {
    headers: { Authorization: `Bearer ${token}`, 'x-school-id': bhopal.id },
  });
  assert.equal(bhopalOverview.status, 200);
  const bData = await bhopalOverview.json();
  assert.ok(bData.kpis.totalStudents >= 5);

  const indoreOverview = await fetch(`${baseUrl}/api/dashboard/overview`, {
    headers: { Authorization: `Bearer ${token}`, 'x-school-id': indore.id },
  });
  assert.equal(indoreOverview.status, 200);
  const iData = await indoreOverview.json();
  assert.equal(iData.kpis.totalStudents, 1);
});

test('School Admin cannot access another tenant school', async () => {
  const { token } = await login('admin.bhopal@campusnoa.edu.in', 'admin123');
  const indore = await prisma.school.findUnique({ where: { code: 'CNIA-IND' } });
  assert.ok(indore);

  const crossTenantRes = await fetch(`${baseUrl}/api/students`, {
    headers: { Authorization: `Bearer ${token}`, 'x-school-id': indore.id },
  });
  assert.equal(crossTenantRes.status, 403);
});

test('Rejects student admission above 10th standard (e.g. 11th)', async () => {
  const { token } = await login('admin.bhopal@campusnoa.edu.in', 'admin123');

  const res = await fetch(`${baseUrl}/api/students`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      scholarNo: '9999',
      admissionNo: 'TEST-9999',
      firstName: 'Test',
      lastName: 'Student',
      dateOfBirth: '2009-01-01',
      className: '11th',
      section: 'A',
      fatherName: 'Parent',
      fatherMobile: '+91 9000000000',
      motherName: 'Mother',
      address: 'Bhopal',
    }),
  });
  assert.equal(res.status, 400);
});

test('20 concurrent fee payments generate 20 unique receipt numbers with zero collisions', async () => {
  const { token, user } = await login('admin.bhopal@campusnoa.edu.in', 'admin123');
  const student = await prisma.student.findFirst({ where: { schoolId: user.schoolId, isActive: true } });
  assert.ok(student);

  const requests = Array.from({ length: 20 }).map((_, idx) =>
    fetch(`${baseUrl}/api/fees/payments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        studentId: student.id,
        installment: `Concurrency Test #${idx + 1}`,
        amount: 100,
        paymentMode: 'UPI',
      }),
    })
  );

  const responses = await Promise.all(requests);
  const createdIds: string[] = [];
  const receipts = new Set<string>();
  for (const res of responses) {
    assert.equal(res.status, 201);
    const body = await res.json();
    receipts.add(body.payment.receiptNo);
    createdIds.push(body.payment.id);
  }
  assert.equal(receipts.size, 20);
  await prisma.feePayment.deleteMany({ where: { id: { in: createdIds } } });
});

test('Concurrent PTM slot booking allows one 200 and returns 409 Conflict for second caller', async () => {
  const { token, user } = await login('devendra.parent@campusnoa.edu.in', 'parent123');
  const slot = await prisma.ptmSlot.create({
    data: {
      schoolId: user.schoolId,
      teacherId: 'test-teacher-ptm',
      teacherName: 'Diksha Sharma',
      date: '2026-12-28',
      startTime: '12:00 PM',
      endTime: '12:15 PM',
      isBooked: false,
    },
  });

  try {
    const [r1, r2] = await Promise.all([
      fetch(`${baseUrl}/api/parent-portal/ptm-slots/${slot.id}/book`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({}),
      }),
      fetch(`${baseUrl}/api/parent-portal/ptm-slots/${slot.id}/book`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({}),
      }),
    ]);

    const statuses = [r1.status, r2.status].sort();
    assert.deepEqual(statuses, [200, 409]);
  } finally {
    await prisma.ptmSlot.delete({ where: { id: slot.id } });
  }
});

test('Teacher RBAC: blocks unassigned class (403) and allows assigned class', async () => {
  const { token, user } = await login('EMP-101', 'teacher123');
  // Dynamic unassigned student check so tests pass regardless of manual assignments
  const teacherRow = await prisma.staff.findFirst({ where: { id: user.staffId! }, select: { assignedClasses: true } });
  const assignedList = Array.isArray(teacherRow?.assignedClasses)
    ? (teacherRow!.assignedClasses as Array<{ className: string; section: string }>)
    : [];
  const allActive = await prisma.student.findMany({ where: { schoolId: user.schoolId, isActive: true } });
  const nurseryStudent = allActive.find(
    (s) => !assignedList.some((a) => a.className === s.className && a.section === s.section)
  );
  const tenthStudent = allActive.find((s) => s.className === '10th' && s.section === 'A');
  assert.ok(nurseryStudent && tenthStudent);

  const denied = await fetch(`${baseUrl}/api/teacher/attendance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      className: nurseryStudent.className,
      section: nurseryStudent.section,
      date: '2026-12-06',
      entries: [{ studentId: nurseryStudent.id, status: 'PRESENT' }],
    }),
  });
  assert.equal(denied.status, 403);

  const allowed = await fetch(`${baseUrl}/api/teacher/attendance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      className: '10th',
      section: 'A',
      date: '2026-12-06',
      entries: [{ studentId: tenthStudent.id, status: 'PRESENT' }],
    }),
  });
  assert.equal(allowed.status, 200);
});

test('Parent cross-family RBAC returns 403 when accessing an unrelated student', async () => {
  const { token, user } = await login('devendra.parent@campusnoa.edu.in', 'parent123');
  const unrelated = await prisma.student.findFirst({
    where: {
      schoolId: user.schoolId,
      OR: [{ siblingGroupCode: null }, { siblingGroupCode: { not: 'SIB-CHATURVEDI' } }],
    },
  });
  assert.ok(unrelated);

  const res = await fetch(`${baseUrl}/api/parent-portal/overview`, {
    headers: {
      Authorization: `Bearer ${token}`,
      'x-student-id': unrelated.id,
    },
  });
  assert.equal(res.status, 403);
});

test('Student login is disabled (403) — parents access all student work via Parent Portal', async () => {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier: '240', password: 'student123' }),
  });
  assert.equal(res.status, 403);
});

test('AI endpoints return deterministic/Gemini structured previews', async () => {
  const teacher = await login('diksha.teacher@campusnoa.edu.in', 'teacher123');
  const qcRes = await fetch(`${baseUrl}/api/ai/quick-command`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${teacher.token}` },
    body: JSON.stringify({ text: 'Mark 4th-A all present and assign English poem homework' }),
  });
  assert.equal(qcRes.status, 200);
  const qcBody = await qcRes.json();
  assert.equal(qcBody.preview.className, '4th');

  const admin = await login('admin.bhopal@campusnoa.edu.in', 'admin123');
  const circRes = await fetch(`${baseUrl}/api/ai/draft-circular`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${admin.token}` },
    body: JSON.stringify({ bullets: 'Winter uniform mandatory from Monday', targetClass: 'All' }),
  });
  assert.equal(circRes.status, 200);
  const circBody = await circRes.json();
  assert.ok(circBody.preview.englishContent && circBody.preview.hindiContent);

  const parent = await login('devendra.parent@campusnoa.edu.in', 'parent123');
  const paRes = await fetch(`${baseUrl}/api/ai/parent-assistant`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${parent.token}` },
    body: JSON.stringify({ question: 'What is the pending fee balance?' }),
  });
  assert.equal(paRes.status, 200);
  const paBody = await paRes.json();
  assert.ok(typeof paBody.answer === 'string' && paBody.answer.length > 5);
});

test('Compliance hub: APAAR summary, UDISE+ worker CSV export, board list & DPDP log', async () => {
  const { token } = await login('admin.bhopal@campusnoa.edu.in', 'admin123');

  const apaarRes = await fetch(`${baseUrl}/api/compliance/apaar-summary`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(apaarRes.status, 200);
  const apaarBody = await apaarRes.json();
  assert.ok(apaarBody.summary.total >= 5);
  assert.ok(apaarBody.summary.apaarDone >= 2);

  const udiseRes = await fetch(`${baseUrl}/api/compliance/udise-export`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(udiseRes.status, 200);
  const udiseBody = await udiseRes.json();
  assert.ok(udiseBody.workerThreadId > 0);
  assert.ok(udiseBody.csv.includes('APAAR ID'));

  const boardRes = await fetch(`${baseUrl}/api/compliance/board-list`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(boardRes.status, 200);
  const boardBody = await boardRes.json();
  assert.ok(boardBody.students.length >= 1);

  const dpdpRes = await fetch(`${baseUrl}/api/compliance/dpdp-requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ requestedBy: 'Test Guardian', requestType: 'EXPORT' }),
  });
  assert.equal(dpdpRes.status, 201);
  const dpdpBody = await dpdpRes.json();
  await prisma.dpdpDataRequest.delete({ where: { id: dpdpBody.request.id } });
});

test('Generic Masters, Fee Reports, Vouchers & Tally export', async () => {
  const { token } = await login('admin.bhopal@campusnoa.edu.in', 'admin123');

  const mRes = await fetch(`${baseUrl}/api/masters?masterType=RELIGION`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(mRes.status, 200);
  const mBody = await mRes.json();
  assert.ok(mBody.masters.length >= 3);

  const repRes = await fetch(`${baseUrl}/api/fees/reports?groupBy=class`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(repRes.status, 200);

  const tallyRes = await fetch(`${baseUrl}/api/fees/tally-export`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(tallyRes.status, 200);
  const tallyBody = await tallyRes.json();
  assert.ok(tallyBody.csv.includes('VoucherType'));
});

test('Library book issue decrements availability and return restores it', async () => {
  const { token, user } = await login('admin.bhopal@campusnoa.edu.in', 'admin123');
  const book = await prisma.libraryBook.findFirst({ where: { schoolId: user.schoolId } });
  const student = await prisma.student.findFirst({ where: { schoolId: user.schoolId, isActive: true } });
  assert.ok(book && student);
  const beforeAvail = book.availableCopies;

  const issueRes = await fetch(`${baseUrl}/api/principal/library/issue`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ bookId: book.id, studentId: student.id, dueDate: '2026-12-20' }),
  });
  assert.equal(issueRes.status, 201);
  const issueBody = await issueRes.json();

  const retRes = await fetch(`${baseUrl}/api/principal/library/issues/${issueBody.issue.id}/return`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({}),
  });
  assert.equal(retRes.status, 200);

  const afterBook = await prisma.libraryBook.findUnique({ where: { id: book.id } });
  assert.equal(afterBook?.availableCopies, beforeAvail);
  await prisma.libraryIssue.delete({ where: { id: issueBody.issue.id } });
});

test('CSV import is idempotent on duplicate scholarNo (updates instead of P2002) and User Master + Fee Refund work', async () => {
  const { token, user } = await login('admin.bhopal@campusnoa.edu.in', 'admin123');
  const row = {
    scholarNo: 'CSV-TEST-901',
    admissionNo: 'ADM-CSV-901',
    firstName: 'Kabir',
    lastName: 'Verma',
    className: '5th',
    section: 'A',
    fatherName: 'Anil Verma',
    fatherMobile: '+91 9826011122',
  };

  const firstImport = await fetch(`${baseUrl}/api/masters/import-csv`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ importType: 'STUDENTS', rows: [row] }),
  });
  assert.equal(firstImport.status, 201);
  const b1 = await firstImport.json();
  assert.equal(b1.createdCount, 1);

  const secondImport = await fetch(`${baseUrl}/api/masters/import-csv`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ importType: 'STUDENTS', rows: [{ ...row, section: 'B' }] }),
  });
  assert.equal(secondImport.status, 201);
  const b2 = await secondImport.json();
  assert.equal(b2.updatedCount, 1);

  await prisma.student.deleteMany({ where: { schoolId: user.schoolId, scholarNo: 'CSV-TEST-901' } });

  const usersRes = await fetch(`${baseUrl}/api/masters/users`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(usersRes.status, 200);
  const uBody = await usersRes.json();
  assert.ok(uBody.users.length >= 2);
});

test('Cross-tenant IDOR blocked on :id mutations and change-password enforces current password', async () => {
  const bhopal = await login('admin.bhopal@campusnoa.edu.in', 'admin123');
  const indore = await login('admin.indore@campusnoa.edu.in', 'admin123');

  const bhopalMaster = await prisma.genericMaster.findFirst({ where: { schoolId: bhopal.user.schoolId } });
  assert.ok(bhopalMaster);

  const idorDel = await fetch(`${baseUrl}/api/masters/${bhopalMaster.id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${indore.token}` },
  });
  assert.equal(idorDel.status, 404);

  const badPass = await fetch(`${baseUrl}/api/auth/change-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${indore.token}` },
    body: JSON.stringify({ currentPassword: 'wrongpassword', newPassword: 'newpassword123' }),
  });
  assert.equal(badPass.status, 401);

  const goodPass = await fetch(`${baseUrl}/api/auth/change-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${indore.token}` },
    body: JSON.stringify({ currentPassword: 'admin123', newPassword: 'newpassword123' }),
  });
  assert.equal(goodPass.status, 200);

  await fetch(`${baseUrl}/api/auth/change-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${indore.token}` },
    body: JSON.stringify({ currentPassword: 'newpassword123', newPassword: 'admin123' }),
  });
});

test('5000-student scale: lookup, paginated students, payments, compliance, and role-filtered users', async () => {
  const { token } = await login('admin.bhopal@campusnoa.edu.in', 'admin123');

  const lookupRes = await fetch(`${baseUrl}/api/students/lookup?q=240&limit=5`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(lookupRes.status, 200);
  const lookupBody = await lookupRes.json();
  assert.ok(Array.isArray(lookupBody.students));
  assert.ok(lookupBody.students.some((s: { scholarNo: string }) => s.scholarNo === '240'));

  const pageRes = await fetch(`${baseUrl}/api/students?page=1&limit=2`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(pageRes.status, 200);
  const pageBody = await pageRes.json();
  assert.ok(pageBody.students.length <= 2);
  assert.equal(pageBody.pagination.page, 1);
  assert.equal(pageBody.pagination.limit, 2);
  assert.ok(pageBody.pagination.total >= pageBody.students.length);

  const payRes = await fetch(`${baseUrl}/api/fees/payments?page=1&limit=5`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(payRes.status, 200);
  const payBody = await payRes.json();
  assert.ok(payBody.payments.length <= 5);
  assert.equal(payBody.pagination.limit, 5);

  const compRes = await fetch(`${baseUrl}/api/compliance/apaar-summary?page=1&limit=2`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(compRes.status, 200);
  const compBody = await compRes.json();
  assert.ok(compBody.students.length <= 2);
  assert.ok(typeof compBody.summary.total === 'number');
  assert.equal(compBody.pagination.limit, 2);

  const usersRes = await fetch(`${baseUrl}/api/masters/users?role=TEACHER&page=1&limit=10`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(usersRes.status, 200);
  const usersBody = await usersRes.json();
  assert.ok(usersBody.users.every((u: { role: string }) => u.role === 'TEACHER'));
  assert.equal(usersBody.pagination.limit, 10);
});

test('6 Core Modules: Admit Cards, Rooms, Broadsheet, HPC, TC/Restore, Demand Bills & HR Quotas', async () => {
  const { token, user } = await login('admin.bhopal@campusnoa.edu.in', 'admin123');
  const student = await prisma.student.findFirst({ where: { schoolId: user.schoolId, isActive: true, className: '10th', section: 'A' } });
  const staff = await prisma.staff.findFirst({ where: { schoolId: user.schoolId, isActive: true } });
  assert.ok(student && staff);

  // 1. Admit Card & Exam Room Seating
  const roomRes = await fetch(`${baseUrl}/api/exams/rooms`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ roomNo: 'TEST-H1', roomName: 'Test Hall', rows: 4, benchesPerRow: 4, seatsPerBench: 2 }),
  });
  assert.equal(roomRes.status, 201);

  const acRes = await fetch(`${baseUrl}/api/exams/admit-cards/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ examTitle: 'Test Term 1', className: '10th', section: 'A', allowWithDues: true }),
  });
  assert.equal(acRes.status, 201);

  const seatRes = await fetch(`${baseUrl}/api/exams/seating/auto-allocate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ examTitle: 'Test Term 1', examDate: '2026-12-20', className: '10th', section: 'A', invigilatorName: 'Tester' }),
  });
  assert.equal(seatRes.status, 201);

  // 2. Broadsheet, Grade Scale & NEP 2020 HPC
  const [bsRes, gsRes, hpcRes] = await Promise.all([
    fetch(`${baseUrl}/api/exams/broadsheet?className=10th&section=A`, { headers: { Authorization: `Bearer ${token}` } }),
    fetch(`${baseUrl}/api/exams/grade-scale`, { headers: { Authorization: `Bearer ${token}` } }),
    fetch(`${baseUrl}/api/exams/hpc`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        studentId: student.id,
        term: 'Test Term 1',
        stage: 'MIDDLE',
        domains: [{ domain: 'Cognitive', level: 'SKY' }],
      }),
    }),
  ]);
  assert.equal(bsRes.status, 200);
  assert.equal(gsRes.status, 200);
  assert.equal(hpcRes.status, 201);

  // 3. Document Vault, Formal TC -> Alumni & Restore
  const docRes = await fetch(`${baseUrl}/api/students/${student.id}/documents`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ docType: 'BIRTH_CERT', status: 'VERIFIED' }),
  });
  assert.equal(docRes.status, 200);

  const tcRes = await fetch(`${baseUrl}/api/operations/tc-register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ studentId: student.id, reason: 'Test TC', conduct: 'Good' }),
  });
  assert.equal(tcRes.status, 201);

  const restoreRes = await fetch(`${baseUrl}/api/students/${student.id}/restore`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(restoreRes.status, 200);

  // 4. Demand Bills, Followups & CSV FEE_DISCOUNTS
  const [dbRes, fuRes, csvRes] = await Promise.all([
    fetch(`${baseUrl}/api/fees/demand-bills?className=10th&section=A`, { headers: { Authorization: `Bearer ${token}` } }),
    fetch(`${baseUrl}/api/fees/followups`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ studentId: student.id, dueAmount: 1000, callOutcome: 'Promised' }),
    }),
    fetch(`${baseUrl}/api/masters/import-csv`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ importType: 'FEE_DISCOUNTS', rows: [{ scholarNo: student.scholarNo, amount: '500', reason: 'Test' }] }),
    }),
  ]);
  assert.equal(dbRes.status, 200);
  assert.equal(fuRes.status, 201);
  assert.equal(csvRes.status, 201);

  // 5. Staff Leave Quotas, Employee Gate Pass & Teacher My Audits
  const qbRes = await fetch(`${baseUrl}/api/staff/leave-balances`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ staffId: staff.id, leaveType: 'CL', allocatedDays: 12 }),
  });
  assert.equal(qbRes.status, 201);

  const gpRes = await fetch(`${baseUrl}/api/staff/gate-passes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ staffId: staff.id, outTime: '11:00', expectedReturnTime: '12:00', purpose: 'Bank' }),
  });
  assert.equal(gpRes.status, 201);

  const tLogin = await login('EMP-101', 'teacher123');
  const myAudRes = await fetch(`${baseUrl}/api/teacher/my-audits`, {
    headers: { Authorization: `Bearer ${tLogin.token}` },
  });
  assert.equal(myAudRes.status, 200);

  // Cleanup test artifacts
  await prisma.transferCertificate.deleteMany({ where: { schoolId: user.schoolId, studentId: student.id } });
  await prisma.examSeatingAllocation.deleteMany({ where: { schoolId: user.schoolId, examTitle: 'Test Term 1' } });
  await prisma.admitCard.deleteMany({ where: { schoolId: user.schoolId, examTitle: 'Test Term 1' } });
  await prisma.holisticProgressCard.deleteMany({ where: { schoolId: user.schoolId, term: 'Test Term 1' } });
  await prisma.examRoom.deleteMany({ where: { schoolId: user.schoolId, roomNo: 'TEST-H1' } });
});

test('Finance & Accounting: Fee Structures CRUD, Cheque Bounce, Masters, Vouchers, Cash Verification & Statements', async () => {
  const { token, user } = await login('admin.bhopal@campusnoa.edu.in', 'admin123');
  const student = await prisma.student.findFirst({ where: { schoolId: user.schoolId, isActive: true } });
  assert.ok(student);

  // 1. Fee Structure Create & Delete
  const fsRes = await fetch(`${baseUrl}/api/fees/structures`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      className: '1st',
      session: '2026-2027',
      installmentName: 'Test Package',
      dueDate: '2026-12-31',
      lateFeePerDay: 25,
      graceDays: 5,
      heads: [{ name: 'Tuition', amount: 5000 }],
    }),
  });
  assert.equal(fsRes.status, 201);
  const fsBody = await fsRes.json();

  // 2. Cheque payment + bounce reversal
  const chqRes = await fetch(`${baseUrl}/api/fees/payments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      studentId: student.id,
      installment: 'Test Chq',
      amount: 1000,
      paymentMode: 'CHEQUE',
      chequeNo: '998877',
      bankName: 'SBI',
    }),
  });
  assert.equal(chqRes.status, 201);
  const chqBody = await chqRes.json();
  assert.equal(chqBody.payment.clearanceStatus, 'PENDING_CLEARANCE');

  const bounceRes = await fetch(`${baseUrl}/api/fees/payments/${chqBody.payment.id}/cheque-status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ clearanceStatus: 'BOUNCED', reason: 'Test bounce' }),
  });
  assert.equal(bounceRes.status, 200);
  const bounceBody = await bounceRes.json();
  assert.equal(bounceBody.payment.status, 'FAILED');

  // 3. Bank, Head, Vendor Masters & Unified Voucher
  const bankRes = await fetch(`${baseUrl}/api/accounting/banks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ accountName: 'Test SBI Fee Acct', accountNo: 'TEST-SBI-01', openingBalance: 50000 }),
  });
  assert.equal(bankRes.status, 201);
  const bankBody = await bankRes.json();

  const vchRes = await fetch(`${baseUrl}/api/accounting/vouchers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      voucherType: 'PAYMENT',
      headName: 'Electricity',
      bankAccountId: bankBody.bank.id,
      amount: 2000,
      paymentMode: 'BANK',
    }),
  });
  assert.equal(vchRes.status, 201);

  // 4. Cash Verification, Requisition -> Paid, and Financial Statements
  const [cvRes, reqRes, dRes, cbRes, ieRes, plRes, hoRes] = await Promise.all([
    fetch(`${baseUrl}/api/accounting/cash-verification`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ denominations: { n500: 2, n200: 0, n100: 0, n50: 0, n20: 0, n10: 0, coins: 0 } }),
    }),
    fetch(`${baseUrl}/api/accounting/requisitions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ requestedBy: 'Lab Asst', department: 'SCIENCE', headName: 'Lab', purpose: 'Glassware', amount: 1500 }),
    }),
    fetch(`${baseUrl}/api/accounting/dainikee`, { headers: { Authorization: `Bearer ${token}` } }),
    fetch(`${baseUrl}/api/accounting/cashbook`, { headers: { Authorization: `Bearer ${token}` } }),
    fetch(`${baseUrl}/api/accounting/income-expenditure`, { headers: { Authorization: `Bearer ${token}` } }),
    fetch(`${baseUrl}/api/accounting/party-ledger`, { headers: { Authorization: `Bearer ${token}` } }),
    fetch(`${baseUrl}/api/accounting/counter-handover`, { headers: { Authorization: `Bearer ${token}` } }),
  ]);
  assert.equal(cvRes.status, 201);
  assert.equal(reqRes.status, 201);
  assert.equal(dRes.status, 200);
  assert.equal(cbRes.status, 200);
  assert.equal(ieRes.status, 200);
  assert.equal(plRes.status, 200);
  assert.equal(hoRes.status, 200);

  // Cleanup
  await prisma.feeStructure.delete({ where: { id: fsBody.structure.id } });
  await prisma.feePayment.delete({ where: { id: chqBody.payment.id } });
  await prisma.bankAccount.delete({ where: { id: bankBody.bank.id } });
});

test('Teacher uploads private Event Photo -> only tagged child parent sees it (403 on unassigned class)', async () => {
  const teacher = await login('EMP-101', 'teacher123');
  const parent = await login('devendra.parent@campusnoa.edu.in', 'parent123');

  const teacherStaff = await prisma.staff.findFirst({ where: { id: teacher.user.staffId! }, select: { assignedClasses: true } });
  const assignedList = Array.isArray(teacherStaff?.assignedClasses)
    ? (teacherStaff!.assignedClasses as Array<{ className: string; section: string }>)
    : [];
  const allActive = await prisma.student.findMany({ where: { schoolId: teacher.user.schoolId, isActive: true } });
  const nurseryStudent = allActive.find(
    (s) => !assignedList.some((a) => a.className === s.className && a.section === s.section)
  );
  const chaturvediSiblings = await prisma.student.findMany({
    where: { schoolId: teacher.user.schoolId, siblingGroupCode: 'SIB-CHATURVEDI', isActive: true },
    orderBy: { className: 'asc' },
  });
  const ninthStudent = chaturvediSiblings.find((s) => s.className === '9th' && s.section === 'A');
  const otherSibling = chaturvediSiblings.find((s) => s.id !== ninthStudent?.id);
  const unrelatedStudent = await prisma.student.findFirst({
    where: {
      schoolId: teacher.user.schoolId,
      isActive: true,
      OR: [{ siblingGroupCode: null }, { siblingGroupCode: { not: 'SIB-CHATURVEDI' } }],
    },
  });
  assert.ok(nurseryStudent && ninthStudent && otherSibling && unrelatedStudent);

  // 1. Teacher cannot tag students from an unassigned class
  const deniedUpload = await fetch(`${baseUrl}/api/teacher/event-photos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${teacher.token}` },
    body: JSON.stringify({
      eventTitle: 'Annual Day Practice',
      eventDate: '2026-12-18',
      imageData: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      studentIds: [nurseryStudent.id],
    }),
  });
  assert.equal(deniedUpload.status, 403);

  // 2. Teacher uploads photo tagged strictly for ninthStudent
  const uploadRes = await fetch(`${baseUrl}/api/teacher/event-photos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${teacher.token}` },
    body: JSON.stringify({
      eventTitle: 'Science Exhibition Award',
      eventDate: '2026-12-18',
      caption: 'First prize demonstration',
      imageData: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      studentIds: [ninthStudent.id],
    }),
  });
  assert.equal(uploadRes.status, 201);
  const uploadBody = await uploadRes.json();
  const photoId = uploadBody.photo.id as string;
  assert.ok(photoId);

  // 3. Teacher sees it in their uploaded list
  const tListRes = await fetch(`${baseUrl}/api/teacher/event-photos`, {
    headers: { Authorization: `Bearer ${teacher.token}` },
  });
  assert.equal(tListRes.status, 200);
  const tListBody = await tListRes.json();
  assert.ok(tListBody.photos.some((p: { id: string }) => p.id === photoId));

  // 4. Parent sees the photo when viewing tagged child's gallery
  const taggedParentRes = await fetch(`${baseUrl}/api/parent-portal/photos`, {
    headers: { Authorization: `Bearer ${parent.token}`, 'x-student-id': ninthStudent.id },
  });
  assert.equal(taggedParentRes.status, 200);
  const taggedParentBody = await taggedParentRes.json();
  const foundPhoto = taggedParentBody.photos.find((p: { id: string }) => p.id === photoId);
  assert.ok(foundPhoto);
  assert.equal(foundPhoto.tags, undefined); // Never leaks tag list of other students

  // 5. Same parent viewing their untagged sibling does NOT see the photo (child-level privacy)
  const untaggedSiblingRes = await fetch(`${baseUrl}/api/parent-portal/photos`, {
    headers: { Authorization: `Bearer ${parent.token}`, 'x-student-id': otherSibling.id },
  });
  assert.equal(untaggedSiblingRes.status, 200);
  const untaggedSiblingBody = await untaggedSiblingRes.json();
  assert.ok(!untaggedSiblingBody.photos.some((p: { id: string }) => p.id === photoId));

  // 6. Parent trying to access unrelated student gets 403
  const unrelatedRes = await fetch(`${baseUrl}/api/parent-portal/photos`, {
    headers: { Authorization: `Bearer ${parent.token}`, 'x-student-id': unrelatedStudent.id },
  });
  assert.equal(unrelatedRes.status, 403);

  // 7. Teacher deletes the photo
  const delRes = await fetch(`${baseUrl}/api/teacher/event-photos/${photoId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${teacher.token}` },
  });
  assert.equal(delRes.status, 200);
});

test('Template Studio: presets endpoint, white-label theme/module persistence & cross-tenant 403', async () => {
  const superAdmin = await login('superadmin@campusnoa.edu.in', 'admin123');
  const bhopalAdmin = await login('admin.bhopal@campusnoa.edu.in', 'admin123');
  const indoreAdmin = await login('admin.indore@campusnoa.edu.in', 'admin123');

  // 1. Presets endpoint returns presets, colorPresets & moduleCatalog
  const presetsRes = await fetch(`${baseUrl}/api/schools/presets`, {
    headers: { Authorization: `Bearer ${bhopalAdmin.token}` },
  });
  assert.equal(presetsRes.status, 200);
  const presetsBody = await presetsRes.json();
  assert.ok(Array.isArray(presetsBody.presets) && presetsBody.presets.length >= 4);
  assert.ok(Array.isArray(presetsBody.colorPresets) && presetsBody.colorPresets.length >= 4);
  assert.ok(Array.isArray(presetsBody.moduleCatalog) && presetsBody.moduleCatalog.length >= 10);

  // 2. Super Admin creates a school with PRE_PRIMARY preset -> auto-seeds enabledModules
  const testCode = `TP${Date.now().toString().slice(-6)}`;
  const createRes = await fetch(`${baseUrl}/api/schools`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${superAdmin.token}` },
    body: JSON.stringify({
      name: 'Preset Test Preschool',
      code: testCode,
      address: '101 Test Lane',
      city: 'Pune',
      state: 'Maharashtra',
      pincode: '411001',
      contactNumber: '+91 9826000011',
      email: `test.${testCode.toLowerCase()}@campusnoa.edu.in`,
      templatePreset: 'PRE_PRIMARY',
    }),
  });
  assert.equal(createRes.status, 201);
  const createBody = await createRes.json();
  const createdSchoolId = createBody.school.id as string;
  assert.equal(createBody.school.templatePreset, 'PRE_PRIMARY');
  assert.equal(createBody.school.enabledModules.library, false);
  assert.equal(createBody.school.enabledModules.eventPhotos, true);

  // 3. Indore admin cannot update Bhopal school's template config (403)
  const crossRes = await fetch(`${baseUrl}/api/schools/${bhopalAdmin.user.schoolId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${indoreAdmin.token}` },
    body: JSON.stringify({ sidebarColor: '#5B1A18' }),
  });
  assert.equal(crossRes.status, 403);

  // 4. Super Admin updates theme colors & module flags on created school
  const patchRes = await fetch(`${baseUrl}/api/schools/${createdSchoolId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${superAdmin.token}` },
    body: JSON.stringify({
      sidebarColor: '#4A1413',
      secondaryColor: '#C28E2C',
      enabledModules: { library: true, eventPhotos: false },
      templateConfig: { scholarNoLabel: 'GR No.', receiptPrefix: 'PTP/2026/' },
    }),
  });
  assert.equal(patchRes.status, 200);
  const patchBody = await patchRes.json();
  assert.equal(patchBody.school.sidebarColor, '#4A1413');
  assert.equal(patchBody.school.secondaryColor, '#C28E2C');
  assert.equal(patchBody.school.enabledModules.library, true);
  assert.equal(patchBody.school.enabledModules.eventPhotos, false);
  assert.equal(patchBody.school.templateConfig.scholarNoLabel, 'GR No.');

  // Cleanup test school
  await prisma.school.delete({ where: { id: createdSchoolId } });
});

test('Role Portal Module Access: blocks disabled role module (403) and enforces school-wide OFF override', async () => {
  const admin = await login('admin.bhopal@campusnoa.edu.in', 'admin123');
  const teacher = await login('EMP-101', 'teacher123');
  const parent = await login('devendra.parent@campusnoa.edu.in', 'parent123');
  const schoolId = admin.user.schoolId!;

  const original = await prisma.school.findUnique({
    where: { id: schoolId },
    select: { enabledModules: true, templateConfig: true },
  });

  try {
    // 1. Disable eventPhotos for PARENT only (keep school-wide ON & TEACHER ON)
    const r1 = await fetch(`${baseUrl}/api/schools/${schoolId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${admin.token}` },
      body: JSON.stringify({
        enabledModules: { ...(original?.enabledModules as Record<string, boolean> || {}), eventPhotos: true },
        templateConfig: {
          ...(original?.templateConfig as Record<string, unknown> || {}),
          roleModuleAccess: {
            PARENT: { eventPhotos: false },
            TEACHER: { eventPhotos: true },
          },
        },
      }),
    });
    assert.equal(r1.status, 200);

    const parentBlocked = await fetch(`${baseUrl}/api/parent-portal/photos`, {
      headers: { Authorization: `Bearer ${parent.token}` },
    });
    assert.equal(parentBlocked.status, 403);

    const teacherAllowed = await fetch(`${baseUrl}/api/teacher/event-photos`, {
      headers: { Authorization: `Bearer ${teacher.token}` },
    });
    assert.equal(teacherAllowed.status, 200);

    // 2. Disable eventPhotos school-wide -> blocks BOTH Teacher and Parent
    const r2 = await fetch(`${baseUrl}/api/schools/${schoolId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${admin.token}` },
      body: JSON.stringify({
        enabledModules: { ...(original?.enabledModules as Record<string, boolean> || {}), eventPhotos: false },
      }),
    });
    assert.equal(r2.status, 200);

    const teacherBlocked = await fetch(`${baseUrl}/api/teacher/event-photos`, {
      headers: { Authorization: `Bearer ${teacher.token}` },
    });
    assert.equal(teacherBlocked.status, 403);

    const parentStillBlocked = await fetch(`${baseUrl}/api/parent-portal/photos`, {
      headers: { Authorization: `Bearer ${parent.token}` },
    });
    assert.equal(parentStillBlocked.status, 403);
  } finally {
    await prisma.school.update({
      where: { id: schoolId },
      data: {
        enabledModules: (original?.enabledModules ?? null) as never,
        templateConfig: (original?.templateConfig ?? null) as never,
      },
    });
  }
});

test('User Role -> Staff Auto-Sync, Teacher Students CRUD/Photo, Profile & Parent Class Teacher Card', async () => {
  const admin = await login('admin.bhopal@campusnoa.edu.in', 'admin123');
  const teacher = await login('EMP-101', 'teacher123');
  const parent = await login('devendra.parent@campusnoa.edu.in', 'parent123');
  const schoolId = admin.user.schoolId!;

  // 1. Adding a TEACHER in User Master auto-creates a linked Staff record
  const uniqueEmail = `new.teacher.${Date.now()}@campusnoa.edu.in`;
  const createUserRes = await fetch(`${baseUrl}/api/masters/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${admin.token}` },
    body: JSON.stringify({
      email: uniqueEmail,
      fullName: 'Meera Kulkarni',
      phone: '+91 9826012345',
      role: 'TEACHER',
    }),
  });
  assert.equal(createUserRes.status, 201);
  const createUserBody = await createUserRes.json();
  assert.ok(createUserBody.user.staffId);
  assert.ok(createUserBody.staff.id);

  // Appears immediately in /api/staff?category=TEACHER
  const staffRes = await fetch(`${baseUrl}/api/staff?category=TEACHER`, {
    headers: { Authorization: `Bearer ${admin.token}` },
  });
  assert.equal(staffRes.status, 200);
  const staffBody = await staffRes.json();
  assert.ok(staffBody.staff.some((s: { id: string }) => s.id === createUserBody.staff.id));

  // Admin assigns class to the newly added teacher
  const assignRes = await fetch(`${baseUrl}/api/staff/${createUserBody.staff.id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${admin.token}` },
    body: JSON.stringify({
      assignedClasses: [{ className: '5th', section: 'A', subject: 'Science' }],
    }),
  });
  assert.equal(assignRes.status, 200);

  // 2. Teacher can edit student details & photo on assigned class (9th-A), blocked on unassigned (Nursery-A)
  const ninthStudent = await prisma.student.findFirst({
    where: { schoolId, siblingGroupCode: 'SIB-CHATURVEDI', className: '9th', section: 'A', isActive: true },
  });
  const teacherStaff = await prisma.staff.findFirst({ where: { id: teacher.user.staffId! }, select: { assignedClasses: true } });
  const assignedList = Array.isArray(teacherStaff?.assignedClasses)
    ? (teacherStaff!.assignedClasses as Array<{ className: string; section: string }>)
    : [];
  const allActive = await prisma.student.findMany({ where: { schoolId, isActive: true } });
  const nurseryStudent = allActive.find(
    (s) => !assignedList.some((a) => a.className === s.className && a.section === s.section)
  );
  assert.ok(ninthStudent && nurseryStudent);
  const origStudentPhoto = ninthStudent.photoUrl;

  const deniedEdit = await fetch(`${baseUrl}/api/teacher/students/${nurseryStudent.id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${teacher.token}` },
    body: JSON.stringify({ bloodGroup: 'AB+' }),
  });
  assert.equal(deniedEdit.status, 403);

  const testPhoto = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
  const editStuRes = await fetch(`${baseUrl}/api/teacher/students/${ninthStudent.id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${teacher.token}` },
    body: JSON.stringify({ photoUrl: testPhoto }),
  });
  assert.equal(editStuRes.status, 200);

  // 3. Teacher updates own profile & photo
  const profRes = await fetch(`${baseUrl}/api/teacher/profile`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${teacher.token}` },
  });
  assert.equal(profRes.status, 200);
  const profOrigBody = await profRes.json();
  const origTeacherId = profOrigBody.profile.id as string;
  const origTeacherPhoto = profOrigBody.profile.photoUrl as string | null;

  const profPatch = await fetch(`${baseUrl}/api/teacher/profile`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${teacher.token}` },
    body: JSON.stringify({ photoUrl: testPhoto }),
  });
  assert.equal(profPatch.status, 200);

  // 4. Parent overview receives student.photoUrl + classTeacher emergency contact card
  const parentOv = await fetch(`${baseUrl}/api/parent-portal/overview`, {
    headers: { Authorization: `Bearer ${parent.token}`, 'x-student-id': ninthStudent.id },
  });
  assert.equal(parentOv.status, 200);
  const parentOvBody = await parentOv.json();
  assert.equal(parentOvBody.student.photoUrl, testPhoto);
  assert.ok(parentOvBody.classTeacher);
  assert.ok(parentOvBody.classTeacher.phone);

  // 5. Teacher report cards endpoint works
  const rcRes = await fetch(`${baseUrl}/api/teacher/report-cards`, {
    headers: { Authorization: `Bearer ${teacher.token}` },
  });
  assert.equal(rcRes.status, 200);

  // Cleanup
  await prisma.student.update({ where: { id: ninthStudent.id }, data: { photoUrl: origStudentPhoto } });
  await prisma.staff.update({ where: { id: origTeacherId }, data: { photoUrl: origTeacherPhoto } });
  await prisma.user.delete({ where: { id: createUserBody.user.id } });
  await prisma.staff.delete({ where: { id: createUserBody.staff.id } });
});

test('Shared Teacher Directory (?scope=all canEdit) & Principal Attendance Submission Tracker (markedByName)', async () => {
  const admin = await login('admin.bhopal@campusnoa.edu.in', 'admin123');
  const teacher = await login('EMP-101', 'teacher123');
  const schoolId = admin.user.schoolId!;

  // 1. Teacher ?scope=all returns all students with accurate canEdit flags
  const allRes = await fetch(`${baseUrl}/api/teacher/students?scope=all`, {
    headers: { Authorization: `Bearer ${teacher.token}` },
  });
  assert.equal(allRes.status, 200);
  const allBody = await allRes.json();
  const assignedRow = allBody.students.find((s: { className: string; section: string }) => s.className === '10th' && s.section === 'A');
  const unassignedRow = allBody.students.find((s: { canEdit: boolean }) => s.canEdit === false);
  assert.ok(assignedRow && unassignedRow);
  assert.equal(assignedRow.canEdit, true);
  assert.equal(unassignedRow.canEdit, false);

  // 2. Teacher marks attendance -> Principal sees markedByName + classSubmissions
  const testDate = '2026-12-23';
  const tenthStudents = await prisma.student.findMany({
    where: { schoolId, className: '10th', section: 'A', isActive: true },
  });
  const markRes = await fetch(`${baseUrl}/api/teacher/attendance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${teacher.token}` },
    body: JSON.stringify({
      className: '10th',
      section: 'A',
      date: testDate,
      entries: tenthStudents.map((s) => ({ studentId: s.id, status: 'PRESENT' })),
    }),
  });
  assert.equal(markRes.status, 200);

  const prinRes = await fetch(`${baseUrl}/api/attendance?date=${testDate}&className=10th&section=A`, {
    headers: { Authorization: `Bearer ${admin.token}` },
  });
  assert.equal(prinRes.status, 200);
  const prinBody = await prinRes.json();
  assert.equal(prinBody.roster[0].markedByName, teacher.user.fullName);
  const tenthSummary = prinBody.classSubmissions.find(
    (c: { className: string; section: string }) => c.className === '10th' && c.section === 'A'
  );
  assert.ok(tenthSummary);
  assert.equal(tenthSummary.status, 'MARKED');
  assert.equal(tenthSummary.markedByName, teacher.user.fullName);

  // Cleanup test attendance
  await prisma.studentAttendance.deleteMany({
    where: { schoolId, date: testDate, studentId: { in: tenthStudents.map((s) => s.id) } },
  });
});

test('Principal Attendance Policy: View-Only (403) when staff-managed, allowed (200) when owner mode ON', async () => {
  const admin = await login('admin.bhopal@campusnoa.edu.in', 'admin123');
  const schoolId = admin.user.schoolId!;
  const origSchool = await prisma.school.findUnique({ where: { id: schoolId }, select: { templateConfig: true } });
  const stu = await prisma.student.findFirst({ where: { schoolId, isActive: true } });
  assert.ok(stu);

  try {
    // 1. Policy OFF (default staff-managed school) -> Principal gets 403
    await prisma.school.update({
      where: { id: schoolId },
      data: {
        templateConfig: {
          ...((origSchool?.templateConfig as Record<string, unknown>) || {}),
          allowPrincipalAttendanceMarking: false,
        },
      },
    });
    const blockedRes = await fetch(`${baseUrl}/api/attendance/bulk`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${admin.token}` },
      body: JSON.stringify({
        date: '2026-12-23',
        entries: [{ studentId: stu.id, status: 'PRESENT' }],
      }),
    });
    assert.equal(blockedRes.status, 403);

    // 2. Policy ON (owner-principal school) -> Principal gets 200
    await prisma.school.update({
      where: { id: schoolId },
      data: {
        templateConfig: {
          ...((origSchool?.templateConfig as Record<string, unknown>) || {}),
          allowPrincipalAttendanceMarking: true,
        },
      },
    });
    const allowedRes = await fetch(`${baseUrl}/api/attendance/bulk`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${admin.token}` },
      body: JSON.stringify({
        date: '2026-12-23',
        entries: [{ studentId: stu.id, status: 'PRESENT' }],
      }),
    });
    assert.equal(allowedRes.status, 200);
    await prisma.studentAttendance.deleteMany({ where: { schoolId, date: '2026-12-23', studentId: stu.id } });
  } finally {
    await prisma.school.update({
      where: { id: schoolId },
      data: { templateConfig: (origSchool?.templateConfig ?? null) as never },
    });
  }
});

test('Module Licensing Lock: SCHOOL_ADMIN cannot unlock unpaid modules or overwrite licensedModules', async () => {
  const superAdmin = await login('superadmin@campusnoa.edu.in', 'admin123');
  const admin = await login('admin.bhopal@campusnoa.edu.in', 'admin123');
  const schoolId = admin.user.schoolId!;
  const origSchool = await prisma.school.findUnique({
    where: { id: schoolId },
    select: { enabledModules: true, templateConfig: true },
  });

  try {
    // 1. Vendor (SUPER_ADMIN) locks transport & library
    const lockRes = await fetch(`${baseUrl}/api/schools/${schoolId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${superAdmin.token}`,
      },
      body: JSON.stringify({
        templateConfig: {
          planName: 'Finance + Events Bundle',
          licensedModules: { transport: false, library: false, fees: true },
        },
      }),
    });
    assert.equal(lockRes.status, 200);
    const lockData = (await lockRes.json()) as {
      school: { enabledModules: Record<string, boolean>; templateConfig: Record<string, unknown> };
    };
    assert.equal(lockData.school.enabledModules.transport, false);
    assert.equal(lockData.school.enabledModules.library, false);

    // 2. Principal (SCHOOL_ADMIN) tries to bypass lock via PATCH API
    const hijackRes = await fetch(`${baseUrl}/api/schools/${schoolId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${admin.token}`,
      },
      body: JSON.stringify({
        enabledModules: { transport: true, library: true, fees: true },
        templateConfig: {
          planName: 'Hacked Free Plan',
          licensedModules: { transport: true, library: true, fees: true },
        },
      }),
    });
    assert.equal(hijackRes.status, 200);
    const hijackData = (await hijackRes.json()) as {
      school: {
        enabledModules: Record<string, boolean>;
        templateConfig: { planName?: string; licensedModules?: Record<string, boolean> };
      };
    };
    assert.equal(hijackData.school.templateConfig.planName, 'Finance + Events Bundle');
    assert.equal(hijackData.school.templateConfig.licensedModules?.transport, false);
    assert.equal(hijackData.school.enabledModules.transport, false);
    assert.equal(hijackData.school.enabledModules.library, false);
    assert.equal(hijackData.school.enabledModules.fees, true);
  } finally {
    await prisma.school.update({
      where: { id: schoolId },
      data: {
        enabledModules: (origSchool?.enabledModules ?? null) as never,
        templateConfig: (origSchool?.templateConfig ?? null) as never,
      },
    });
  }
});

test('App Role Control (enabledAppRoles): SUPER_ADMIN disables PARENT login (403) and SCHOOL_ADMIN cannot override', async () => {
  const superAdmin = await login('superadmin@campusnoa.edu.in', 'admin123');
  const admin = await login('admin.bhopal@campusnoa.edu.in', 'admin123');
  const schoolId = admin.user.schoolId!;
  const origSchool = await prisma.school.findUnique({
    where: { id: schoolId },
    select: { templateConfig: true },
  });

  try {
    // 1. Vendor disables PARENT role for this school
    const disableRes = await fetch(`${baseUrl}/api/schools/${schoolId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${superAdmin.token}`,
      },
      body: JSON.stringify({
        templateConfig: {
          enabledAppRoles: { SCHOOL_ADMIN: true, TEACHER: true, PARENT: false },
        },
      }),
    });
    assert.equal(disableRes.status, 200);

    // 2. SCHOOL_ADMIN tries to re-enable PARENT role via API -> blocked/preserved
    const overrideRes = await fetch(`${baseUrl}/api/schools/${schoolId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${admin.token}`,
      },
      body: JSON.stringify({
        templateConfig: {
          enabledAppRoles: { SCHOOL_ADMIN: true, TEACHER: true, PARENT: true },
        },
      }),
    });
    assert.equal(overrideRes.status, 200);
    const overrideData = (await overrideRes.json()) as {
      school: { templateConfig: { enabledAppRoles?: { PARENT?: boolean } } };
    };
    assert.equal(overrideData.school.templateConfig.enabledAppRoles?.PARENT, false);

    // 3. Parent login is blocked with 403
    const parentLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: 'devendra.parent@campusnoa.edu.in', password: 'parent123' }),
    });
    assert.equal(parentLoginRes.status, 403);

    // 4. Teacher login still succeeds with 200
    const teacherLogin = await login('diksha.teacher@campusnoa.edu.in', 'teacher123');
    assert.ok(teacherLogin.token);
  } finally {
    await prisma.school.update({
      where: { id: schoolId },
      data: { templateConfig: (origSchool?.templateConfig ?? null) as never },
    });
  }
});
