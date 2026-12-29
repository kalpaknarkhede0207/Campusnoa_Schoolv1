'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { MapPin, Sparkles, Clock, AlertTriangle, CheckCircle2, CalendarCheck, BookOpen, Award, MessageSquare } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { Badge, Button, Card, PageHeader, QuickTile, StatCard } from '@/components/ui/Primitives';

interface TeacherOverview {
  staff: { id: string; name: string; employeeCode: string; designation: string };
  assignedClasses: { className: string; section: string }[];
  selfAttendance: { inTime: string; verificationStatus: string; checkInDistanceMeters?: number } | null;
  myPeriods: { id: string; day: string; periodNumber: number; startTime: string; endTime: string; className: string; section: string; subject: string; room?: string }[];
  substitutions: { id: string; periodNumber: number; className: string; section: string; subject: string }[];
  pendingStudentLeavesCount: number;
  pendingDiariesCount: number;
}

interface QuickCommandPreview {
  className: string;
  section: string;
  intent: string;
  attendance: { defaultStatus: string; exceptionNames: string[]; exceptionStatus: string } | null;
  homework: { subject: string; title: string; description: string; dueDate: string } | null;
  dailyCare: { activityType: string; defaultPoint: string } | null;
}

export default function TeacherHomePage() {
  const { activeSchool } = useAuth();
  const [data, setData] = useState<TeacherOverview | null>(null);
  const [cmdText, setCmdText] = useState('');
  const [parsing, setParsing] = useState(false);
  const [preview, setPreview] = useState<QuickCommandPreview | null>(null);
  const [cmdMsg, setCmdMsg] = useState('');
  const [checkingIn, setCheckingIn] = useState(false);
  const [checkInError, setCheckInError] = useState('');

  const checkInWin = (activeSchool?.templateConfig as { staffCheckInWindow?: { enabled?: boolean; startTime?: string; endTime?: string } } | undefined)?.staffCheckInWindow;
  const nowIstHHMM = new Date().toLocaleTimeString('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const isCheckInClosedByTime = Boolean(
    checkInWin?.enabled &&
      checkInWin.startTime &&
      checkInWin.endTime &&
      (nowIstHHMM < checkInWin.startTime || nowIstHHMM > checkInWin.endTime)
  );

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<TeacherOverview>('/teacher/overview', { schoolId: activeSchool.id });
    setData(res);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSelfCheckIn = async () => {
    if (!activeSchool?.id || !data?.staff?.id) return;
    setCheckingIn(true);
    setCheckInError('');
    try {
      const lat = activeSchool.geoFenceLat ?? 23.2599;
      const lng = activeSchool.geoFenceLng ?? 77.4126;
      await apiFetch('/staff/attendance/check-in', {
        method: 'POST',
        schoolId: activeSchool.id,
        body: JSON.stringify({
          staffId: data.staff.id,
          checkInLat: lat,
          checkInLng: lng,
        }),
      });
      await loadData();
    } catch (err) {
      setCheckInError(err instanceof Error ? err.message : 'Check-in failed');
    } finally {
      setCheckingIn(false);
    }
  };

  const handleParseCommand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cmdText.trim() || !activeSchool?.id) return;
    setParsing(true);
    setCmdMsg('');
    try {
      const res = await apiFetch<{ preview: QuickCommandPreview }>('/ai/quick-command', {
        method: 'POST',
        schoolId: activeSchool.id,
        body: JSON.stringify({ text: cmdText }),
      });
      setPreview(res.preview);
    } finally {
      setParsing(false);
    }
  };

  const handleConfirmCommand = async () => {
    if (!preview || !activeSchool?.id) return;
    const today = new Date().toISOString().slice(0, 10);
    if (preview.homework) {
      await apiFetch('/academics/homework', {
        method: 'POST',
        schoolId: activeSchool.id,
        body: JSON.stringify({
          className: preview.className,
          section: preview.section,
          subject: preview.homework.subject,
          title: preview.homework.title,
          description: preview.homework.description,
          assignDate: today,
          dueDate: preview.homework.dueDate,
        }),
      });
    }
    if (preview.attendance) {
      const stRes = await apiFetch<{ students: { id: string; firstName: string; lastName: string; className: string; section: string }[] }>(
        '/teacher/students',
        { schoolId: activeSchool.id }
      );
      const classStudents = stRes.students.filter(
        (s) => s.className === preview.className && s.section === preview.section
      );
      if (classStudents.length > 0) {
        const exc = preview.attendance.exceptionNames.map((n) => n.toLowerCase());
        await apiFetch('/teacher/attendance', {
          method: 'POST',
          schoolId: activeSchool.id,
          body: JSON.stringify({
            className: preview.className,
            section: preview.section,
            date: today,
            entries: classStudents.map((s) => {
              const full = `${s.firstName} ${s.lastName}`.toLowerCase();
              const isExc = exc.some((ex) => full.includes(ex));
              return {
                studentId: s.id,
                status: isExc ? preview.attendance!.exceptionStatus : preview.attendance!.defaultStatus,
              };
            }),
          }),
        });
      }
    }
    setCmdMsg(`Confirmed and saved to Class ${preview.className}-${preview.section}.`);
    setPreview(null);
    setCmdText('');
  };

  return (
    <div>
      <PageHeader
        title={data?.staff ? `Welcome, ${data.staff.name}` : 'Teacher Home'}
        description={
          data?.staff
            ? `${data.staff.designation} (${data.staff.employeeCode}) • Assigned: ${data.assignedClasses.map((c) => `${c.className}-${c.section}`).join(', ') || 'None'}`
            : 'Loading schedule...'
        }
        actions={
          <div className="flex flex-col items-end gap-1">
            <Button
              onClick={handleSelfCheckIn}
              disabled={checkingIn || Boolean(data?.selfAttendance) || isCheckInClosedByTime}
            >
              <MapPin className="w-3.5 h-3.5" />
              {data?.selfAttendance
                ? `Checked In (${data.selfAttendance.inTime})`
                : isCheckInClosedByTime
                  ? `Check-in Closed (${checkInWin?.startTime}–${checkInWin?.endTime} IST)`
                  : checkingIn
                    ? 'Checking In...'
                    : 'Self GPS Check-in'}
            </Button>
            {checkInWin?.enabled && !data?.selfAttendance && (
              <span className="text-[11px] text-[#52627A]">
                Allowed window: {checkInWin.startTime} – {checkInWin.endTime} IST
              </span>
            )}
            {checkInError && (
              <span className="text-[11px] font-medium text-rose-700">{checkInError}</span>
            )}
          </div>
        }
      />

      {data && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
            <StatCard
              title="Assigned Classes"
              value={data.assignedClasses.length}
              subtitle={data.assignedClasses.map((c) => `${c.className}-${c.section}`).join(', ')}
              icon={<CheckCircle2 className="w-4 h-4" />}
              accent="blue"
            />
            <StatCard
              title="Periods Scheduled"
              value={data.myPeriods.length}
              subtitle={`${data.substitutions.length} proxy assignments today`}
              icon={<Clock className="w-4 h-4" />}
              accent="indigo"
            />
            <StatCard
              title="Student Leaves"
              value={data.pendingStudentLeavesCount}
              subtitle="Pending class teacher review"
              icon={<AlertTriangle className="w-4 h-4" />}
              accent="amber"
            />
            <StatCard
              title="Geofence Check-In"
              value={data.selfAttendance ? data.selfAttendance.verificationStatus : 'Pending'}
              subtitle={data.selfAttendance ? `In at ${data.selfAttendance.inTime}` : 'Tap GPS Check-in above'}
              icon={<MapPin className="w-4 h-4" />}
              accent="emerald"
            />
          </div>

          <div className="mb-5">
            <h2 className="text-[13px] font-semibold uppercase tracking-wide text-slate-500 mb-2.5">
              Quick Teaching Actions
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              <QuickTile href="/teacher/attendance" title="30s Attendance" subtitle="Mark & hygiene care" icon={<CalendarCheck className="w-5 h-5" />} tone="emerald" />
              <QuickTile href="/teacher/academics" title="Homework & Plans" subtitle="WhatsApp & Quizzes" icon={<BookOpen className="w-5 h-5" />} tone="indigo" />
              <QuickTile href="/teacher/marks" title="Marks & NEP" subtitle="Theory & Co-Scholastic" icon={<Award className="w-5 h-5" />} tone="violet" />
              <QuickTile href="/teacher/leaves" title="Leaves & PTM" subtitle="Approve & slot setup" icon={<Clock className="w-5 h-5" />} tone="amber" />
              <QuickTile href="/teacher/communication" title="Circulars & Chat" subtitle="Parent inbox" icon={<MessageSquare className="w-5 h-5" />} tone="sky" />
            </div>
          </div>

          <Card className="p-4 mb-5">
            <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 mb-2">
              <Sparkles className="w-4 h-4 text-blue-700" />
              Teacher Quick Command (Preview Before Saving)
            </div>
            <form onSubmit={handleParseCommand} className="flex flex-col sm:flex-row gap-2">
              <input
                value={cmdText}
                onChange={(e) => setCmdText(e.target.value)}
                placeholder="e.g. Mark 9th-A all present except Deepa absent and assign Maths Linear Equations homework"
                className="flex-1 px-3 py-2 rounded-md border border-slate-300 text-sm"
              />
              <Button type="submit" disabled={parsing || cmdText.trim().length < 3}>
                {parsing ? 'Parsing...' : 'Preview Action'}
              </Button>
            </form>
            {cmdMsg && (
              <p className="mt-2 text-sm text-emerald-700 font-medium">{cmdMsg}</p>
            )}
            {preview && (
              <div className="mt-3 p-3 rounded-md bg-slate-50 border border-slate-200 text-sm space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900">
                    Preview: Class {preview.className}-{preview.section} ({preview.intent})
                  </span>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => setPreview(null)}>Cancel</Button>
                    <Button size="sm" onClick={handleConfirmCommand}>Confirm &amp; Execute</Button>
                  </div>
                </div>
                {preview.attendance && (
                  <p className="text-slate-600">
                    Attendance: {preview.attendance.defaultStatus}
                    {preview.attendance.exceptionNames.length > 0
                      ? ` (Exceptions [${preview.attendance.exceptionStatus}]: ${preview.attendance.exceptionNames.join(', ')})`
                      : ''}
                  </p>
                )}
                {preview.homework && (
                  <p className="text-slate-600">
                    Homework ({preview.homework.subject}): {preview.homework.title} — Due {preview.homework.dueDate}
                  </p>
                )}
              </div>
            )}
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card className="p-5">
              <h2 className="text-base font-semibold text-slate-900 mb-3">My Timetable Slots</h2>
              <div className="divide-y divide-slate-100 text-sm tabular-nums">
                {data.myPeriods.length === 0 ? (
                  <p className="text-slate-500 py-4">No timetable periods assigned yet.</p>
                ) : (
                  data.myPeriods.map((p) => (
                    <div key={p.id} className="py-2.5 flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-slate-900">
                          {p.day} • P{p.periodNumber} ({p.startTime}–{p.endTime})
                        </p>
                        <p className="text-slate-500">
                          Class {p.className}-{p.section} • {p.subject}
                        </p>
                      </div>
                      <Badge variant="info">{p.room || 'Room A'}</Badge>
                    </div>
                  ))
                )}
              </div>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-semibold text-slate-900">Substitute Class Alerts</h2>
                <Link href="/teacher/attendance" className="text-[13px] font-medium text-blue-700 hover:underline">
                  Mark Attendance
                </Link>
              </div>
              {data.substitutions.length === 0 ? (
                <p className="text-sm text-slate-500 py-4">No proxy classes assigned to you today.</p>
              ) : (
                <div className="space-y-2 text-sm">
                  {data.substitutions.map((s) => (
                    <div key={s.id} className="p-3 rounded-md bg-amber-50 border border-amber-200 flex items-center justify-between">
                      <span className="font-medium text-amber-900">
                        Period {s.periodNumber} • Class {s.className}-{s.section}
                      </span>
                      <Badge variant="warning">{s.subject}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
