'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  CalendarCheck,
  CreditCard,
  BookOpen,
  Send,
  Users,
  User,
  KeyRound,
  Bus,
  Calendar,
  Camera,
  Phone,
  Mail,
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { getWingForClass } from '@/lib/constants';
import {
  Badge,
  Button,
  Card,
  PageHeader,
  QuickTile,
  RadialRing,
} from '@/components/ui/Primitives';

interface SiblingRow {
  id: string;
  scholarNo: string;
  firstName: string;
  lastName: string;
  className: string;
  section: string;
}

interface ParentOverview {
  student: {
    id: string;
    scholarNo: string;
    firstName: string;
    lastName: string;
    className: string;
    section: string;
    medicalAlert?: string;
    photoUrl?: string | null;
    school: { name: string; code: string; session: string };
  };
  classTeacher?: {
    id: string;
    name: string;
    designation: string;
    qualification: string;
    phone: string;
    email: string;
    photoUrl?: string | null;
  } | null;
  kpis: {
    attendancePct: number;
    presentDays: number;
    totalMarkedDays: number;
    totalFee: number;
    paidAmount: number;
    balance: number;
  };
  homework: { id: string; subject: string; title: string; dueDate: string }[];
  dailyActivities: { id: string; date: string; activityType: string; activityPoint: string }[];
  rfidLogs: { id: string; date: string; inTime: string; outTime?: string; rfidCardNo: string }[];
  circulars: { id: string; title: string; date: string; requiresAck?: boolean; isAcknowledged?: boolean }[];
}

export default function ParentHomePage() {
  const { activeSchool, activeStudentId, selectStudent } = useAuth();
  const [siblings, setSiblings] = useState<SiblingRow[]>([]);
  const [data, setData] = useState<ParentOverview | null>(null);
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [assistantReply, setAssistantReply] = useState<{ answer: string; sources: string[] } | null>(null);

  useEffect(() => {
    if (!activeSchool?.id) return;
    apiFetch<{ siblings: SiblingRow[] }>('/parent-portal/siblings', { schoolId: activeSchool.id })
      .then((res) => {
        setSiblings(res.siblings);
        if (res.siblings[0] && !activeStudentId) {
          selectStudent(res.siblings[0].id);
        }
      })
      .catch(console.error);
  }, [activeSchool?.id, activeStudentId, selectStudent]);

  const loadOverview = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<ParentOverview>('/parent-portal/overview', {
      schoolId: activeSchool.id,
      studentId: activeStudentId || undefined,
    });
    setData(res);
  }, [activeSchool?.id, activeStudentId]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleAskAssistant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || !activeSchool?.id) return;
    setAsking(true);
    try {
      const res = await apiFetch<{ answer: string; sources: string[] }>('/ai/parent-assistant', {
        method: 'POST',
        schoolId: activeSchool.id,
        studentId: activeStudentId || undefined,
        body: JSON.stringify({ question }),
      });
      setAssistantReply(res);
    } finally {
      setAsking(false);
    }
  };

  const feePaidPct = data && data.kpis.totalFee > 0
    ? Math.round((data.kpis.paidAmount / data.kpis.totalFee) * 100)
    : 100;

  return (
    <div>
      <PageHeader
        title={data ? `${data.student.firstName} ${data.student.lastName}` : 'Parent Overview'}
        description={
          data
            ? `Class ${data.student.className}-${data.student.section} (${getWingForClass(data.student.className).replace('_', ' ')}) • Roll No. ${data.student.scholarNo}`
            : 'Loading child dashboard...'
        }
        actions={
          siblings.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[13px] font-medium text-slate-500 mr-1 flex items-center gap-1">
                <Users className="w-3.5 h-3.5" /> Sibling:
              </span>
              {siblings.map((sib) => {
                const active = (activeStudentId || data?.student.id) === sib.id;
                return (
                  <button
                    key={sib.id}
                    onClick={() => {
                      setAssistantReply(null);
                      selectStudent(sib.id);
                    }}
                    className={`px-3 py-1.5 rounded-md text-[13px] font-medium border ${
                      active
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {sib.firstName} ({sib.className})
                  </button>
                );
              })}
            </div>
          )
        }
      />

      {data && (
        <>
          {data.student.medicalAlert && (
            <Card className="p-3 mb-4 bg-rose-50 border-rose-200 flex items-center gap-2 text-sm font-medium text-rose-800">
              <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0" />
              <span>Medical / Allergy Alert on File: {data.student.medicalAlert}</span>
            </Card>
          )}

          {data.classTeacher && (
            <Card className="p-4 mb-5 border-l-4 border-l-[#009B72] flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-12 h-12 rounded-xl overflow-hidden bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
                  {data.classTeacher.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={data.classTeacher.photoUrl}
                      alt={data.classTeacher.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-6 h-6 text-[#009B72]" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#009B72]">
                    Class Teacher • Emergency Contact
                  </p>
                  <p className="text-sm font-bold text-slate-900 truncate">
                    {data.classTeacher.name}
                  </p>
                  <p className="text-xs text-slate-500 truncate">
                    {data.classTeacher.designation} • {data.classTeacher.qualification}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={`tel:${data.classTeacher.phone}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#009B72] text-white text-xs font-semibold hover:bg-[#007D5B]"
                >
                  <Phone className="w-3.5 h-3.5" /> Call {data.classTeacher.phone}
                </a>
                <a
                  href={`mailto:${data.classTeacher.email}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50"
                >
                  <Mail className="w-3.5 h-3.5" /> Email
                </a>
              </div>
            </Card>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-5">
            <Card variant="hero" className="p-5 flex flex-col justify-between">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-wider text-blue-200 font-semibold">
                    Active Child Profile
                  </p>
                  <p className="text-lg font-semibold text-white mt-1">
                    {data.student.firstName} {data.student.lastName}
                  </p>
                </div>
                {data.student.photoUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={data.student.photoUrl}
                    alt={`${data.student.firstName} ${data.student.lastName}`}
                    className="w-14 h-14 rounded-xl object-cover border-2 border-white/40 shrink-0"
                  />
                )}
              </div>
              <div>
                <p className="text-sm text-blue-100 mt-0.5">
                  Class {data.student.className}-{data.student.section} • Roll No. {data.student.scholarNo}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-white/15 flex items-center justify-between text-[13px] tabular-nums">
                <span className="text-blue-100">Session {data.student.school.session}</span>
                <Link href="/parent/profile" className="text-white font-medium hover:underline">
                  View ID Card →
                </Link>
              </div>
            </Card>

            <Card className="p-4 border-t-2 border-t-emerald-600 flex items-center justify-between gap-3">
              <div>
                <p className="text-[13px] font-semibold uppercase tracking-wide text-slate-500">
                  Attendance
                </p>
                <p className="mt-1 text-xl font-semibold text-slate-900 tabular-nums">
                  {data.kpis.presentDays} / {data.kpis.totalMarkedDays} Days
                </p>
                <p className="text-[13px] text-emerald-700 font-medium mt-0.5">
                  {data.kpis.totalMarkedDays - data.kpis.presentDays} Absent / Leave
                </p>
              </div>
              <RadialRing percentage={data.kpis.attendancePct} color="#059669" />
            </Card>

            <Card className="p-4 border-t-2 border-t-violet-600 flex items-center justify-between gap-3">
              <div>
                <p className="text-[13px] font-semibold uppercase tracking-wide text-slate-500">
                  Fees Status
                </p>
                <p className="mt-1 text-xl font-semibold text-slate-900 tabular-nums">
                  ₹{data.kpis.balance.toLocaleString('en-IN')} Due
                </p>
                <Link href="/parent/fees" className="text-[13px] text-violet-700 font-semibold hover:underline mt-0.5 inline-block">
                  Paid ₹{data.kpis.paidAmount.toLocaleString('en-IN')} → Pay
                </Link>
              </div>
              <RadialRing percentage={feePaidPct} color="#6D28D9" />
            </Card>
          </div>

          <div className="mb-5">
            <h2 className="text-[13px] font-semibold uppercase tracking-wide text-slate-500 mb-2.5">
              Quick Services
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              <QuickTile href="/parent/profile" title="Profile & ID" subtitle="Authorized pickups" icon={<User className="w-5 h-5" />} tone="indigo" />
              <QuickTile href="/parent/fees" title="Pay Fees" subtitle="UPI & receipts" icon={<CreditCard className="w-5 h-5" />} tone="violet" />
              <QuickTile href="/parent/requests" title="Gate Pass PIN" subtitle="4-digit security PIN" icon={<KeyRound className="w-5 h-5" />} tone="amber" />
              <QuickTile href="/parent/transport" title="Bus GPS" subtitle="Route & driver" icon={<Bus className="w-5 h-5" />} tone="sky" />
              <QuickTile href="/parent/photos" title="Child Photos" subtitle="Event moments" icon={<Camera className="w-5 h-5" />} tone="emerald" />
              <QuickTile href="/parent/communication" title="PTM & Consent" subtitle={`${data.circulars.filter((c) => c.requiresAck && !c.isAcknowledged).length} pending`} icon={<Calendar className="w-5 h-5" />} tone="rose" />
              <QuickTile href="/parent/academics" title="Homework" subtitle={`${data.homework.length} ${data.homework.length === 1 ? 'task' : 'tasks'}`} icon={<BookOpen className="w-5 h-5" />} tone="indigo" />
            </div>
          </div>

          <Card className="p-4 mb-5">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-700 mb-2">
              School Helpdesk Q&amp;A (Grounded in School Records)
            </h2>
            <form onSubmit={handleAskAssistant} className="flex flex-col sm:flex-row gap-2">
              <input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask about fee balance, bus route, food menu, homework, or upcoming calendar..."
                className="flex-1 px-3 py-2 rounded-md border border-slate-300 text-sm"
              />
              <Button type="submit" size="sm" disabled={asking || question.trim().length < 2}>
                <Send className="w-3.5 h-3.5" /> {asking ? 'Checking...' : 'Ask Helpdesk'}
              </Button>
            </form>
            {assistantReply && (
              <div className="mt-3 p-3 rounded-md bg-slate-50 border border-slate-200 text-sm">
                <p className="text-slate-800">{assistantReply.answer}</p>
                {assistantReply.sources.length > 0 && (
                  <p className="text-xs text-slate-500 mt-1">
                    Source: {assistantReply.sources.join(', ')}
                  </p>
                )}
              </div>
            )}
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card className="p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-semibold text-slate-900 flex items-center gap-1.5">
                  <CalendarCheck className="w-4 h-4 text-emerald-700" /> End-of-Day Child Digest
                </h2>
                <Link href="/parent/attendance" className="text-[13px] font-medium text-blue-700 hover:underline">
                  Full Calendar
                </Link>
              </div>
              <div className="space-y-2 text-sm">
                {data.rfidLogs.slice(0, 2).map((r) => (
                  <div key={r.id} className="p-2.5 rounded bg-slate-50 border border-slate-200 flex justify-between tabular-nums">
                    <span className="font-medium text-slate-800">RFID {r.rfidCardNo}</span>
                    <span className="text-slate-500">{r.date} • In {r.inTime}{r.outTime ? ` / Out ${r.outTime}` : ''}</span>
                  </div>
                ))}
                {data.dailyActivities.slice(0, 4).map((d) => (
                  <div key={d.id} className="p-2.5 rounded border border-slate-200 flex justify-between items-center">
                    <span className="font-medium text-slate-800">{d.activityType}</span>
                    <Badge variant="success">{d.activityPoint}</Badge>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-semibold text-slate-900">Homework &amp; Notices</h2>
                <Link href="/parent/academics" className="text-[13px] font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0">
                  View All
                </Link>
              </div>
              <div className="divide-y divide-slate-100 text-sm">
                {data.homework.slice(0, 4).map((h) => (
                  <div key={h.id} className="py-2 flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-slate-900">{h.title}</p>
                      <p className="text-slate-500">{h.subject}</p>
                    </div>
                    <Badge variant="info">Due {h.dueDate}</Badge>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
