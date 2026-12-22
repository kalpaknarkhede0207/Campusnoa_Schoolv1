import { isMainThread, parentPort, threadId } from 'node:worker_threads';

export interface WorkerRequest {
  taskId: string;
  type: 'TIMETABLE_SOLVE' | 'PROXY_RANK' | 'PAYROLL_COMPUTE' | 'CSV_SERIALIZE';
  payload: unknown;
}

interface TimetableInput {
  className: string;
  section: string;
  subjects: { subject: string; teacherName: string; periodsPerWeek: number }[];
  existingBusySlots: { day: string; periodNumber: number; teacherName: string }[];
}

interface ProxyInput {
  day: string;
  periodNumber: number;
  className: string;
  absentStaffId: string;
  staff: { id: string; name: string; department: string; assignedClasses?: unknown }[];
  busyTeacherNames: string[];
  weeklySubCounts: Record<string, number>;
}

interface PayrollInput {
  month: string;
  staff: { id: string; name: string; designation: string; department: string }[];
  attendanceCounts: Record<string, number>;
}

interface CsvInput {
  headers: string[];
  rows: (string | number | boolean | null | undefined)[][];
}

const DAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'] as const;
const PERIOD_TIMES = [
  { period: 1, start: '08:30 AM', end: '09:10 AM' },
  { period: 2, start: '09:10 AM', end: '09:50 AM' },
  { period: 3, start: '09:50 AM', end: '10:30 AM' },
  { period: 4, start: '10:50 AM', end: '11:30 AM' },
  { period: 5, start: '11:30 AM', end: '12:10 PM' },
  { period: 6, start: '12:10 PM', end: '12:50 PM' },
];

function solveTimetable(input: TimetableInput) {
  const busy = new Set(input.existingBusySlots.map((b) => `${b.day}:${b.periodNumber}:${b.teacherName}`));
  const generated: {
    className: string;
    section: string;
    day: string;
    periodNumber: number;
    startTime: string;
    endTime: string;
    subject: string;
    teacherName: string;
  }[] = [];

  const remaining = input.subjects.map((s) => ({ ...s }));
  for (const day of DAYS) {
    for (const p of PERIOD_TIMES) {
      const candidate = remaining.find(
        (r) => r.periodsPerWeek > 0 && !busy.has(`${day}:${p.period}:${r.teacherName}`)
      );
      if (candidate) {
        candidate.periodsPerWeek -= 1;
        busy.add(`${day}:${p.period}:${candidate.teacherName}`);
        generated.push({
          className: input.className,
          section: input.section,
          day,
          periodNumber: p.period,
          startTime: p.start,
          endTime: p.end,
          subject: candidate.subject,
          teacherName: candidate.teacherName,
        });
      }
    }
  }

  return { slots: generated, unallocated: remaining.filter((r) => r.periodsPerWeek > 0) };
}

function rankProxySubstitutes(input: ProxyInput) {
  const busySet = new Set(input.busyTeacherNames.map((n) => n.toLowerCase()));
  const ranked = input.staff
    .filter((s) => s.id !== input.absentStaffId && !busySet.has(s.name.toLowerCase()))
    .map((s) => {
      const assigned = Array.isArray(s.assignedClasses) ? s.assignedClasses : [];
      const knowsClass = assigned.some(
        (a: { className?: string }) => a?.className === input.className
      );
      const subCount = input.weeklySubCounts[s.id] || 0;
      const score = (s.department === 'ACADEMIC' ? 40 : 10) + (knowsClass ? 35 : 0) - subCount * 5;
      return {
        staffId: s.id,
        name: s.name,
        department: s.department,
        knowsClass,
        weeklySubstitutions: subCount,
        score,
      };
    })
    .sort((a, b) => b.score - a.score);

  return { candidates: ranked };
}

function computePayroll(input: PayrollInput) {
  const records = input.staff.map((m) => {
    const base = m.designation.toLowerCase().includes('coordinator')
      ? 42000
      : m.department === 'ACADEMIC'
        ? 32000
        : 22000;
    const daysPresent = input.attendanceCounts[m.id] ?? 24;
    const allowances = Math.round(base * 0.15);
    const pfDeduction = Math.round(base * 0.08);
    const unpaidLeaveDeduction = daysPresent < 20 ? (20 - daysPresent) * 500 : 0;
    const deductions = pfDeduction + unpaidLeaveDeduction;
    const netPay = base + allowances - deductions;

    return {
      staffId: m.id,
      staffName: m.name,
      month: input.month,
      basicSalary: base,
      allowances,
      deductions,
      netPay,
    };
  });
  return { records };
}

function serializeCsv(input: CsvInput) {
  const escapeCell = (val: unknown) => {
    const str = val == null ? '' : String(val);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const lines = [input.headers.map(escapeCell).join(',')];
  for (const row of input.rows) {
    lines.push(row.map(escapeCell).join(','));
  }
  return { csv: lines.join('\n'), rowCount: input.rows.length };
}

export function executeCpuTask(req: Omit<WorkerRequest, 'taskId'>) {
  switch (req.type) {
    case 'TIMETABLE_SOLVE':
      return solveTimetable(req.payload as TimetableInput);
    case 'PROXY_RANK':
      return rankProxySubstitutes(req.payload as ProxyInput);
    case 'PAYROLL_COMPUTE':
      return computePayroll(req.payload as PayrollInput);
    case 'CSV_SERIALIZE':
      return serializeCsv(req.payload as CsvInput);
    default:
      throw new Error(`Unknown worker task type: ${String(req.type)}`);
  }
}

if (!isMainThread && parentPort) {
  parentPort.on('message', (msg: WorkerRequest) => {
    try {
      const result = executeCpuTask(msg);
      parentPort!.postMessage({ taskId: msg.taskId, ok: true, threadId, result });
    } catch (err) {
      parentPort!.postMessage({
        taskId: msg.taskId,
        ok: false,
        threadId,
        error: err instanceof Error ? err.message : 'Worker execution failed',
      });
    }
  });
}
