'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  GraduationCap,
  CalendarCheck,
  CreditCard,
  AlertCircle,
  ArrowUpRight,
  FileText,
  Sparkles,
  Bus,
  KeyRound,
  UserCheck,
  UserPlus,
  Users,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
} from 'recharts';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { Card, PageHeader, StatCard, Badge, QuickTile } from '@/components/ui/Primitives';

interface OverviewResponse {
  kpis: {
    totalStudents: number;
    totalStaff: number;
    presentToday: number;
    absentToday: number;
    leaveToday: number;
    markedToday: number;
    attendancePercentage: number;
    totalFeeCollected: number;
    totalFeePending: number;
    pendingRequestsCount: number;
    pendingLeaves: number;
    pendingGatePasses: number;
    pendingCertificates: number;
    avgAuditScore: number;
  };
  charts: {
    studentsByClass: { className: string; count: number }[];
    monthlyCollection: { month: string; amount: number }[];
  };
  recentCirculars: { id: string; title: string; date: string; targetClass?: string }[];
  recentPayments: {
    id: string;
    receiptNo: string;
    netPaidAmount: number;
    paymentMode: string;
    paymentDate: string;
    student: { firstName: string; lastName: string; className: string; section: string };
  }[];
}

interface MorningBrief {
  date: string;
  unmarkedClasses: string[];
  absentStudentsToday: number;
  pendingStaffLeaves: number;
  pendingGatePasses: number;
  pendingStudentLeaves: number;
  activeBuses: number;
  unclaimedLostItems: number;
  todaysBirthdays?: { id: string; name: string; className: string }[];
}

interface DailyRisks {
  unmarkedClasses?: string[];
  absentStudentsToday?: number;
  pendingStaffLeaves?: number;
  feeDefaulters?: { studentId: string; name: string; className: string; section: string; balance: number }[];
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatMonthShort(value: string) {
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  if (!match) return value;
  const idx = Number(match[2]) - 1;
  return MONTH_NAMES[idx] || value;
}

function formatINRCompact(value: number) {
  if (value >= 100000) return `₹${(value / 100000).toFixed(value % 100000 === 0 ? 0 : 1)}L`;
  if (value >= 1000) return `₹${Math.round(value / 1000)}k`;
  return `₹${value}`;
}

export default function DashboardOverviewPage() {
  const { activeSchool } = useAuth();
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [brief, setBrief] = useState<MorningBrief | null>(null);
  const [risks, setRisks] = useState<DailyRisks | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeSchool?.id) return;
    const controller = new AbortController();
    setLoading(true);
    Promise.all([
      apiFetch<OverviewResponse>('/dashboard/overview', {
        schoolId: activeSchool.id,
        signal: controller.signal,
      }),
      apiFetch<MorningBrief>('/principal/morning-brief', {
        schoolId: activeSchool.id,
        signal: controller.signal,
      }).catch(() => null),
      apiFetch<DailyRisks>('/ai/daily-risks', {
        schoolId: activeSchool.id,
        signal: controller.signal,
      }).catch(() => null),
    ])
      .then(([overview, morning, dailyRisks]) => {
        setData(overview);
        setBrief(morning);
        setRisks(dailyRisks);
      })
      .catch((err) => {
        if ((err as Error).name !== 'AbortError') console.error(err);
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [activeSchool?.id]);

  const welcomeBannerUrl = activeSchool?.templateConfig?.welcomeBannerUrl;
  const welcomeSubtitle = activeSchool?.templateConfig?.welcomeSubtitle;

  return (
    <div>
      {welcomeBannerUrl ? (
        <div className="mb-5 relative h-40 sm:h-48 w-full rounded-[20px] overflow-hidden border border-slate-200/80 shadow-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={welcomeBannerUrl}
            alt={activeSchool?.name || 'School Welcome Banner'}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-900/30 to-transparent flex flex-col justify-end p-5 sm:p-6">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              Good Morning, Principal
            </p>
            <h2 className="text-xl sm:text-2xl font-bold text-white drop-shadow-sm">
              {activeSchool?.name}
            </h2>
            {welcomeSubtitle && (
              <p className="text-xs sm:text-sm text-slate-100/95 mt-0.5 max-w-2xl drop-shadow-sm">
                {welcomeSubtitle}
              </p>
            )}
          </div>
        </div>
      ) : (
        <div
          className="mb-5 rounded-[20px] p-5 sm:p-6 text-white shadow-sm border border-white/10"
          style={{
            background: 'linear-gradient(120deg, var(--brand-primary, #06285B) 0%, var(--brand-secondary, #009B72) 100%)',
          }}
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-200">
            Good Morning, Principal
          </p>
          <div className="mt-1 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                {activeSchool?.name || 'Today’s School Summary'}
              </h2>
              <p className="text-xs sm:text-sm text-sky-100/90 mt-1">
                {welcomeSubtitle || activeSchool?.tagline || 'Nursery to 10th Standard • Live Campus Overview'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/dashboard/attendance"
                className="px-4 py-2 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur border border-white/25 text-xs sm:text-sm font-semibold text-white transition-colors"
              >
                Attendance
              </Link>
              <Link
                href="/dashboard/fees"
                className="px-4 py-2 rounded-full bg-white text-[#06285B] hover:bg-slate-100 text-xs sm:text-sm font-bold shadow-sm transition-colors"
              >
                Fees &amp; Receipts
              </Link>
            </div>
          </div>
        </div>
      )}

      {loading || !data ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="p-5 h-28 rounded-[20px] bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {brief && (
            <Card className="p-4 sm:p-5 mb-5 rounded-[20px] border-slate-200/80 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#009B72]" />
                  <h2 className="text-sm font-bold tracking-tight text-slate-900">
                    Today&apos;s Summary • {brief.date}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href="/dashboard/academics/substitutions"
                    className="px-3 py-1 rounded-full bg-blue-50 hover:bg-blue-100 text-xs font-semibold text-[#0066CC] transition-colors"
                  >
                    Substitute Teachers
                  </Link>
                  <Link
                    href="/dashboard/operations/gate-desk"
                    className="px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 transition-colors"
                  >
                    Gate Pickup PIN
                  </Link>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 text-sm tabular-nums">
                <div className="p-3 rounded-2xl bg-[#F2F2F7]/80 border border-slate-200/70">
                  <p className="text-[11px] font-medium text-slate-500">Unmarked Classes</p>
                  <p className="font-bold text-slate-900 mt-0.5 text-lg">{brief.unmarkedClasses.length}</p>
                </div>
                <div className="p-3 rounded-2xl bg-rose-50/70 border border-rose-200/70">
                  <p className="text-[11px] font-medium text-rose-700">Absent Today</p>
                  <p className="font-bold text-rose-700 mt-0.5 text-lg">{brief.absentStudentsToday}</p>
                </div>
                <Link href="/dashboard/staff/leaves" className="p-3 rounded-2xl bg-[#F2F2F7]/80 border border-slate-200/70 hover:bg-slate-200/60 transition-colors">
                  <p className="text-[11px] font-medium text-slate-500 flex items-center gap-1"><UserCheck className="w-3.5 h-3.5" /> Staff Leaves</p>
                  <p className="font-bold text-slate-900 mt-0.5 text-lg">{brief.pendingStaffLeaves}</p>
                </Link>
                <Link href="/dashboard/operations" className="p-3 rounded-2xl bg-[#F2F2F7]/80 border border-slate-200/70 hover:bg-slate-200/60 transition-colors">
                  <p className="text-[11px] font-medium text-slate-500">Student Leaves</p>
                  <p className="font-bold text-slate-900 mt-0.5 text-lg">{brief.pendingStudentLeaves}</p>
                </Link>
                <Link href="/dashboard/operations/gate-desk" className="p-3 rounded-2xl bg-[#F2F2F7]/80 border border-slate-200/70 hover:bg-slate-200/60 transition-colors">
                  <p className="text-[11px] font-medium text-slate-500 flex items-center gap-1"><KeyRound className="w-3.5 h-3.5" /> Gate Passes</p>
                  <p className="font-bold text-slate-900 mt-0.5 text-lg">{brief.pendingGatePasses}</p>
                </Link>
                <Link href="/dashboard/operations/transport" className="p-3 rounded-2xl bg-[#F2F2F7]/80 border border-slate-200/70 hover:bg-slate-200/60 transition-colors">
                  <p className="text-[11px] font-medium text-slate-500 flex items-center gap-1"><Bus className="w-3.5 h-3.5" /> Active Buses</p>
                  <p className="font-bold text-slate-900 mt-0.5 text-lg">{brief.activeBuses}</p>
                </Link>
                <Link href="/dashboard/front-office" className="p-3 rounded-2xl bg-[#F2F2F7]/80 border border-slate-200/70 hover:bg-slate-200/60 transition-colors">
                  <p className="text-[11px] font-medium text-slate-500">Lost &amp; Found</p>
                  <p className="font-bold text-slate-900 mt-0.5 text-lg">{brief.unclaimedLostItems}</p>
                </Link>
              </div>
              {risks && (risks.unmarkedClasses?.length || risks.feeDefaulters?.length) ? (
                <div className="mt-3 text-[13px] text-amber-900 bg-amber-50 border border-amber-200 rounded-2xl px-3.5 py-2.5 tabular-nums">
                  <span className="font-bold">Attention Needed Today:</span>{' '}
                  {risks.unmarkedClasses?.length ? `Unmarked classes: ${risks.unmarkedClasses.slice(0, 6).join(', ')}. ` : ''}
                  {risks.feeDefaulters?.length ? `${risks.feeDefaulters.length} students have pending fee balances.` : ''}
                </div>
              ) : null}
              <p className="mt-2.5 text-[13px] text-slate-600">
                <span className="font-semibold text-slate-800">Today&apos;s Birthdays:</span>{' '}
                {brief.todaysBirthdays && brief.todaysBirthdays.length > 0
                  ? brief.todaysBirthdays.map((b) => `${b.name} (${b.className})`).join(', ')
                  : 'No student birthdays today'}
              </p>
            </Card>
          )}

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-5">
            <StatCard
              title="Enrolled Students"
              value={data.kpis.totalStudents}
              subtitle={`${data.kpis.totalStaff} Active Staff`}
              icon={<GraduationCap className="w-4 h-4" />}
              accent="blue"
            />
            <StatCard
              title="Today's Attendance"
              value={`${data.kpis.attendancePercentage}%`}
              subtitle={`${data.kpis.presentToday} P • ${data.kpis.absentToday} A`}
              icon={<CalendarCheck className="w-4 h-4" />}
              accent="emerald"
            />
            <StatCard
              title="Fees Collected"
              value={`₹${data.kpis.totalFeeCollected.toLocaleString('en-IN')}`}
              subtitle={`₹${data.kpis.totalFeePending.toLocaleString('en-IN')} Pending`}
              icon={<CreditCard className="w-4 h-4" />}
              accent="violet"
            />
            <StatCard
              title="Pending Approvals"
              value={data.kpis.pendingRequestsCount}
              subtitle={`${data.kpis.pendingLeaves} Leaves • ${data.kpis.pendingGatePasses} Gate • ${data.kpis.pendingCertificates} Certs`}
              icon={<AlertCircle className="w-4 h-4" />}
              accent="amber"
            />
          </div>

          <div className="mb-5">
            <h2 className="text-[12px] sm:text-[13px] font-semibold uppercase tracking-wide text-slate-500 mb-2.5">
              Quick Access Desks
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 gap-2.5 sm:gap-3">
              <QuickTile href="/dashboard/students/new" title="New Admission" subtitle="Enroll student" icon={<UserPlus className="w-4 h-4 sm:w-5 sm:h-5" />} tone="indigo" />
              <QuickTile href="/dashboard/fees" title="Collect Fee" subtitle="Ledger & receipts" icon={<CreditCard className="w-4 h-4 sm:w-5 sm:h-5" />} tone="violet" />
              <QuickTile href="/dashboard/attendance" title="Attendance" subtitle="Register & RFID" icon={<CalendarCheck className="w-4 h-4 sm:w-5 sm:h-5" />} tone="emerald" />
              <QuickTile href="/dashboard/staff" title="Staff" subtitle="Assign classes" icon={<Users className="w-4 h-4 sm:w-5 sm:h-5" />} tone="sky" />
              <QuickTile href="/dashboard/compliance" title="Govt. Reports" subtitle="UDISE+ & APAAR" icon={<ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5" />} tone="amber" />
              <QuickTile href="/dashboard/settings" title="Setup & Import" subtitle="CSV & users" icon={<Sliders className="w-4 h-4 sm:w-5 sm:h-5" />} tone="rose" />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 mb-5">
            <Card className="p-4 sm:p-5">
              <div className="flex items-start justify-between gap-2 mb-3 sm:mb-4">
                <div className="min-w-0">
                  <h3 className="text-[15px] sm:text-base font-semibold text-slate-900">Fee Collection by Month</h3>
                  <p className="text-xs sm:text-[13px] text-slate-500">Session {activeSchool?.session}</p>
                </div>
                <Badge variant="default">INR</Badge>
              </div>
              <div className="h-48 sm:h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.charts.monthlyCollection} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="month" tickFormatter={formatMonthShort} tick={{ fontSize: 11 }} />
                    <YAxis tickFormatter={formatINRCompact} tick={{ fontSize: 11 }} width={52} />
                    <Tooltip
                      labelFormatter={(label) => formatMonthShort(String(label))}
                      formatter={(value) => [`₹${Number(value).toLocaleString('en-IN')}`, 'Collected']}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #e2e8f0',
                        fontSize: '12px',
                        padding: '6px 10px',
                        boxShadow: '0 4px 12px rgba(15,23,42,0.08)',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="amount"
                      stroke="#6d28d9"
                      fill="#ede9fe"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-4 sm:p-5">
              <div className="flex items-start justify-between gap-2 mb-3 sm:mb-4">
                <div className="min-w-0">
                  <h3 className="text-[15px] sm:text-base font-semibold text-slate-900">
                    Students by Class
                  </h3>
                  <p className="text-xs sm:text-[13px] text-slate-500">Nursery – 10th headcount</p>
                </div>
                <Badge variant="info">Audit {data.kpis.avgAuditScore}%</Badge>
              </div>
              <div className="h-48 sm:h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.charts.studentsByClass} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="className" tick={{ fontSize: 10 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} width={40} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #e2e8f0',
                        fontSize: '12px',
                        padding: '6px 10px',
                        boxShadow: '0 4px 12px rgba(15,23,42,0.08)',
                      }}
                    />
                    <Bar dataKey="count" fill="#1e40af" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
            <Card className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="text-[15px] sm:text-base font-semibold text-slate-900 flex items-center gap-2 min-w-0 truncate">
                  <CreditCard className="w-4 h-4 text-slate-500 shrink-0" />
                  <span className="truncate">Recent Fee Receipts</span>
                </h3>
                <Link
                  href="/dashboard/fees/receipts"
                  className="text-xs sm:text-[13px] font-semibold text-[#0066CC] hover:underline inline-flex items-center gap-0.5 whitespace-nowrap shrink-0"
                >
                  All Receipts <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="divide-y divide-slate-100">
                {data.recentPayments.length === 0 ? (
                  <p className="text-sm text-slate-500 py-4">No receipts recorded.</p>
                ) : (
                  data.recentPayments.map((p) => (
                    <Link
                      key={p.id}
                      href={`/dashboard/fees/receipts/${p.id}`}
                      className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50 active:bg-slate-100/70 -mx-1 px-1 rounded-xl transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {p.student.firstName} {p.student.lastName}
                        </p>
                        <p className="text-[11px] sm:text-[12px] text-slate-500 tabular-nums truncate mt-0.5">
                          {p.receiptNo} • {p.student.className}-{p.student.section}
                        </p>
                        <p className="text-[10px] text-slate-400 tabular-nums sm:hidden mt-0.5">
                          {p.paymentDate}
                        </p>
                      </div>
                      <div className="text-right shrink-0 flex flex-col items-end gap-1">
                        <p className="text-sm font-bold text-emerald-700 tabular-nums">
                          ₹{p.netPaidAmount.toLocaleString('en-IN')}
                        </p>
                        <Badge variant="default">{p.paymentMode}</Badge>
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </Card>

            <Card className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="text-[15px] sm:text-base font-semibold text-slate-900 flex items-center gap-2 min-w-0 truncate">
                  <FileText className="w-4 h-4 text-slate-500 shrink-0" />
                  <span className="truncate">Recent Circulars</span>
                </h3>
                <Link
                  href="/dashboard/communication"
                  className="text-xs sm:text-[13px] font-semibold text-[#0066CC] hover:underline inline-flex items-center gap-0.5 whitespace-nowrap shrink-0"
                >
                  View All <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="divide-y divide-slate-100">
                {data.recentCirculars.length === 0 ? (
                  <p className="text-sm text-slate-500 py-4">No circulars issued.</p>
                ) : (
                  data.recentCirculars.map((c) => (
                    <div key={c.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-slate-900 truncate">{c.title}</p>
                        <p className="text-[11px] sm:text-[12px] text-slate-500 tabular-nums mt-0.5">
                          {c.date} • Class: {c.targetClass || 'All'}
                        </p>
                      </div>
                      <Badge variant="info">Issued</Badge>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
