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
      {welcomeBannerUrl && (
        <div className="mb-5 relative h-40 sm:h-48 w-full rounded-xl overflow-hidden border border-slate-200 shadow-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={welcomeBannerUrl}
            alt={activeSchool?.name || 'School Welcome Banner'}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-900/30 to-transparent flex flex-col justify-end p-5">
            <h2 className="text-lg sm:text-xl font-bold text-white drop-shadow-sm">
              {activeSchool?.name}
            </h2>
            {welcomeSubtitle && (
              <p className="text-xs sm:text-sm text-slate-100/95 mt-0.5 max-w-2xl drop-shadow-sm">
                {welcomeSubtitle}
              </p>
            )}
          </div>
        </div>
      )}

      <PageHeader
        title="Campus Overview"
        description={
          activeSchool
            ? welcomeSubtitle || activeSchool.tagline || activeSchool.name
            : 'Loading school summary...'
        }
        actions={
          <div className="flex gap-2">
            <Link
              href="/dashboard/attendance"
              className="px-3 py-1.5 rounded-md bg-white border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Attendance Register
            </Link>
            <Link
              href="/dashboard/fees"
              className="px-3 py-1.5 rounded-md bg-blue-700 text-sm font-medium text-white hover:bg-blue-800"
            >
              Fee Ledger
            </Link>
          </div>
        }
      />

      {loading || !data ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="p-5 h-28 bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {brief && (
            <Card className="p-4 mb-5 border-l-4 border-l-blue-700">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-blue-700" />
                  <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-800">
                    Today&apos;s Summary • {brief.date}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href="/dashboard/academics/substitutions"
                    className="text-[13px] font-medium text-blue-700 hover:underline"
                  >
                    Substitute Teachers
                  </Link>
                  <span className="text-slate-300">|</span>
                  <Link
                    href="/dashboard/operations/gate-desk"
                    className="text-[13px] font-medium text-blue-700 hover:underline"
                  >
                    Gate Pickup PIN
                  </Link>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 text-sm tabular-nums">
                <div className="p-2 rounded bg-slate-50 border border-slate-200">
                  <p className="text-xs text-slate-500">Unmarked Classes</p>
                  <p className="font-semibold text-slate-900 mt-0.5 text-base">{brief.unmarkedClasses.length}</p>
                </div>
                <div className="p-2 rounded bg-slate-50 border border-slate-200">
                  <p className="text-xs text-slate-500">Absent Today</p>
                  <p className="font-semibold text-rose-700 mt-0.5 text-base">{brief.absentStudentsToday}</p>
                </div>
                <Link href="/dashboard/staff/leaves" className="p-2 rounded bg-slate-50 border border-slate-200 hover:bg-slate-100">
                  <p className="text-xs text-slate-500 flex items-center gap-1"><UserCheck className="w-3.5 h-3.5" /> Staff Leaves</p>
                  <p className="font-semibold text-slate-900 mt-0.5 text-base">{brief.pendingStaffLeaves}</p>
                </Link>
                <Link href="/dashboard/operations" className="p-2 rounded bg-slate-50 border border-slate-200 hover:bg-slate-100">
                  <p className="text-xs text-slate-500">Student Leaves</p>
                  <p className="font-semibold text-slate-900 mt-0.5 text-base">{brief.pendingStudentLeaves}</p>
                </Link>
                <Link href="/dashboard/operations/gate-desk" className="p-2 rounded bg-slate-50 border border-slate-200 hover:bg-slate-100">
                  <p className="text-xs text-slate-500 flex items-center gap-1"><KeyRound className="w-3.5 h-3.5" /> Gate Passes</p>
                  <p className="font-semibold text-slate-900 mt-0.5 text-base">{brief.pendingGatePasses}</p>
                </Link>
                <Link href="/dashboard/operations/transport" className="p-2 rounded bg-slate-50 border border-slate-200 hover:bg-slate-100">
                  <p className="text-xs text-slate-500 flex items-center gap-1"><Bus className="w-3.5 h-3.5" /> Active Buses</p>
                  <p className="font-semibold text-slate-900 mt-0.5 text-base">{brief.activeBuses}</p>
                </Link>
                <Link href="/dashboard/front-office" className="p-2 rounded bg-slate-50 border border-slate-200 hover:bg-slate-100">
                  <p className="text-xs text-slate-500">Lost &amp; Found</p>
                  <p className="font-semibold text-slate-900 mt-0.5 text-base">{brief.unclaimedLostItems}</p>
                </Link>
              </div>
              {risks && (risks.unmarkedClasses?.length || risks.feeDefaulters?.length) ? (
                <p className="mt-2.5 text-[13px] text-slate-700 bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5 tabular-nums">
                  <span className="font-semibold text-amber-900">Attention Needed Today:</span>{' '}
                  {risks.unmarkedClasses?.length ? `Unmarked classes: ${risks.unmarkedClasses.slice(0, 6).join(', ')}. ` : ''}
                  {risks.feeDefaulters?.length ? `${risks.feeDefaulters.length} students have pending fee balances.` : ''}
                </p>
              ) : null}
              <p className="mt-2 text-[13px] text-slate-600">
                <span className="font-semibold text-slate-800">Today&apos;s Birthdays:</span>{' '}
                {brief.todaysBirthdays && brief.todaysBirthdays.length > 0
                  ? brief.todaysBirthdays.map((b) => `${b.name} (${b.className})`).join(', ')
                  : 'No student birthdays today'}
              </p>
            </Card>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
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
              subtitle={`${data.kpis.presentToday} Present, ${data.kpis.absentToday} Absent`}
              icon={<CalendarCheck className="w-4 h-4" />}
              accent="emerald"
            />
            <StatCard
              title="Fees Collected"
              value={`₹${data.kpis.totalFeeCollected.toLocaleString('en-IN')}`}
              subtitle={`₹${data.kpis.totalFeePending.toLocaleString('en-IN')} Estimated Balance`}
              icon={<CreditCard className="w-4 h-4" />}
              accent="violet"
            />
            <StatCard
              title="Pending Approvals"
              value={data.kpis.pendingRequestsCount}
              subtitle={`${data.kpis.pendingLeaves} Leaves • ${data.kpis.pendingGatePasses} Gate Pass • ${data.kpis.pendingCertificates} Certs`}
              icon={<AlertCircle className="w-4 h-4" />}
              accent="amber"
            />
          </div>

          <div className="mb-5">
            <h2 className="text-[13px] font-semibold uppercase tracking-wide text-slate-500 mb-2.5">
              Quick Access Desks
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <QuickTile href="/dashboard/students/new" title="New Admission" subtitle="Enroll Nursery–10th" icon={<UserPlus className="w-5 h-5" />} tone="indigo" />
              <QuickTile href="/dashboard/fees" title="Collect Fee" subtitle="Ledger & receipts" icon={<CreditCard className="w-5 h-5" />} tone="violet" />
              <QuickTile href="/dashboard/attendance" title="Attendance" subtitle="Register & RFID" icon={<CalendarCheck className="w-5 h-5" />} tone="emerald" />
              <QuickTile href="/dashboard/staff" title="Assign Faculty" subtitle="Standard matrix" icon={<Users className="w-5 h-5" />} tone="sky" />
              <QuickTile href="/dashboard/compliance" title="UDISE+ & APAAR" subtitle="Compliance hub" icon={<ShieldCheck className="w-5 h-5" />} tone="amber" />
              <QuickTile href="/dashboard/settings" title="Masters & CSV" subtitle="Import & users" icon={<Sliders className="w-5 h-5" />} tone="rose" />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
            <Card className="p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">Fee Collection by Month</h3>
                  <p className="text-[13px] text-slate-500">Session {activeSchool?.session}</p>
                </div>
                <Badge variant="default">INR</Badge>
              </div>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.charts.monthlyCollection}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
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

            <Card className="p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Students by Class (Nursery - 10th)
                  </h3>
                  <p className="text-[13px] text-slate-500">Active headcount</p>
                </div>
                <Badge variant="info">Avg Inspection: {data.kpis.avgAuditScore}%</Badge>
              </div>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.charts.studentsByClass}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="className" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#1e40af" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card className="p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-slate-500" />
                  Recent Fee Receipts
                </h3>
                <Link
                  href="/dashboard/fees/receipts"
                  className="text-[13px] font-medium text-blue-700 hover:underline inline-flex items-center gap-1"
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
                      className="py-2.5 flex items-center justify-between hover:bg-slate-50 px-1 rounded"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {p.student.firstName} {p.student.lastName}
                        </p>
                        <p className="text-[13px] text-slate-500 tabular-nums">
                          {p.receiptNo} • {p.student.className}-{p.student.section} • {p.paymentDate}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-emerald-700 tabular-nums">
                          ₹{p.netPaidAmount.toLocaleString('en-IN')}
                        </p>
                        <Badge variant="default">{p.paymentMode}</Badge>
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-slate-500" />
                  Recent Circulars
                </h3>
                <Link
                  href="/dashboard/communication"
                  className="text-[13px] font-medium text-blue-700 hover:underline inline-flex items-center gap-1"
                >
                  View All <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="divide-y divide-slate-100">
                {data.recentCirculars.length === 0 ? (
                  <p className="text-sm text-slate-500 py-4">No circulars issued.</p>
                ) : (
                  data.recentCirculars.map((c) => (
                    <div key={c.id} className="py-2.5 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">{c.title}</p>
                        <p className="text-[13px] text-slate-500 tabular-nums">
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
