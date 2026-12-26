'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Check, Send } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { PRIMARY_CLASSES, SECTIONS } from '@/lib/constants';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Button, Card, PageHeader } from '@/components/ui/Primitives';

const ATT_TABS = [
  { href: '/dashboard/attendance', label: 'Daily Class Register', exact: true },
  { href: '/dashboard/attendance/rfid', label: 'RFID Gate Logs' },
  { href: '/dashboard/attendance/daily-activity', label: 'Daily Activity & Hygiene' },
];

type StatusType = 'PRESENT' | 'ABSENT' | 'LEAVE' | 'HALF_DAY';

interface RosterItem {
  studentId: string;
  scholarNo: string;
  rollNo?: string;
  name: string;
  fatherName: string;
  className: string;
  section: string;
  status: StatusType | null;
  markedVia?: string | null;
  markedByName?: string | null;
  markedAt?: string | null;
}

interface ClassSubmission {
  className: string;
  section: string;
  totalStudents: number;
  markedCount: number;
  presentCount: number;
  absentCount: number;
  leaveCount: number;
  status: 'MARKED' | 'PARTIAL' | 'PENDING';
  markedByName: string | null;
  markedVia: string | null;
  lastMarkedAt: string | null;
}

export default function AttendancePage() {
  const { user, activeSchool } = useAuth();
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [className, setClassName] = useState('All');
  const [section, setSection] = useState('All');
  const [markedVia, setMarkedVia] = useState<'MANUAL' | 'QR' | 'AI_FACE'>('MANUAL');
  const [sendSms, setSendSms] = useState(true);
  const [roster, setRoster] = useState<RosterItem[]>([]);
  const [classSubmissions, setClassSubmissions] = useState<ClassSubmission[]>([]);
  const [allowPrincipalMark, setAllowPrincipalMark] = useState(false);
  const [draftStatus, setDraftStatus] = useState<Record<string, StatusType>>({});
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  const canMark = user?.role === 'SUPER_ADMIN' || user?.role === 'TEACHER' || allowPrincipalMark;

  const loadRoster = useCallback(async () => {
    if (!activeSchool?.id) return;
    const params = new URLSearchParams({ date });
    if (className !== 'All') params.set('className', className);
    if (section !== 'All') params.set('section', section);

    const res = await apiFetch<{
      roster: RosterItem[];
      classSubmissions?: ClassSubmission[];
      allowPrincipalAttendanceMarking?: boolean;
    }>(`/attendance?${params.toString()}`, {
      schoolId: activeSchool.id,
    });

    setRoster(res.roster);
    setClassSubmissions(res.classSubmissions || []);
    setAllowPrincipalMark(res.allowPrincipalAttendanceMarking === true);
    const initial: Record<string, StatusType> = {};
    for (const item of res.roster) {
      initial[item.studentId] = item.status || 'PRESENT';
    }
    setDraftStatus(initial);
  }, [activeSchool?.id, date, className, section]);

  useEffect(() => {
    loadRoster();
  }, [loadRoster]);

  const handleSubmit = async () => {
    if (!activeSchool?.id || roster.length === 0) return;
    setSaving(true);
    setSavedMsg('');
    try {
      const entries = roster.map((r) => ({
        studentId: r.studentId,
        status: draftStatus[r.studentId] || 'PRESENT',
      }));
      await apiFetch('/attendance/bulk', {
        method: 'POST',
        schoolId: activeSchool.id,
        body: JSON.stringify({ date, markedVia, sendSms, entries }),
      });
      setSavedMsg(`Saved attendance for ${entries.length} students.`);
      loadRoster();
    } finally {
      setSaving(false);
    }
  };

  const counts = roster.reduce(
    (acc, r) => {
      const st = draftStatus[r.studentId] || 'PRESENT';
      if (st === 'PRESENT') acc.present++;
      else if (st === 'ABSENT') acc.absent++;
      else acc.leave++;
      return acc;
    },
    { present: 0, absent: 0, leave: 0 }
  );

  return (
    <div>
      <PageHeader
        title="Attendance & Daily Care"
        description="Select class, section, and date to mark daily student attendance."
      />

      <SectionTabs tabs={ATT_TABS} />

      <Card className="p-3.5 mb-5">
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
          <div>
            <label className="text-[11px] font-semibold text-slate-500 uppercase">Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-slate-500 uppercase">Class</label>
            <select
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-md border border-slate-300 text-xs bg-white"
            >
              <option value="All">All Classes</option>
              {PRIMARY_CLASSES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[11px] font-semibold text-slate-500 uppercase">Section</label>
            <select
              value={section}
              onChange={(e) => setSection(e.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-md border border-slate-300 text-xs bg-white"
            >
              <option value="All">All Sections</option>
              {SECTIONS.map((s) => (
                <option key={s} value={s}>Section {s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[11px] font-semibold text-slate-500 uppercase">Mode</label>
            <select
              value={markedVia}
              onChange={(e) => setMarkedVia(e.target.value as typeof markedVia)}
              className="mt-1 w-full px-3 py-2 rounded-md border border-slate-300 text-xs bg-white"
            >
              <option value="MANUAL">Manual Sheet</option>
              <option value="QR">QR Code Scan</option>
              <option value="AI_FACE">Photo Scan</option>
            </select>
          </div>
          <label className="flex items-center gap-2 px-3 py-2 rounded-md bg-slate-50 border border-slate-200 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={sendSms}
              onChange={(e) => setSendSms(e.target.checked)}
            />
            Send Parent SMS
          </label>
        </div>
      </Card>

      {savedMsg && (
        <div className="mb-4 p-2.5 rounded-md bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800 flex items-center gap-2">
          <Check className="w-4 h-4" /> {savedMsg}
        </div>
      )}

      {classSubmissions.length > 0 && (
        <Card className="p-4 mb-5 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Class-Wise Teacher Attendance Tracker ({date})
              </h2>
              <p className="text-[11px] text-slate-500">
                Shows which teacher marked attendance for each class. Click a class card to filter the register.
              </p>
            </div>
            <Badge variant="success">
              {classSubmissions.filter((c) => c.status === 'MARKED').length} / {classSubmissions.length} Classes Marked
            </Badge>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {classSubmissions.map((cs) => {
              const selected = className === cs.className && section === cs.section;
              return (
                <button
                  key={`${cs.className}-${cs.section}`}
                  type="button"
                  onClick={() => {
                    setClassName(cs.className);
                    setSection(cs.section);
                  }}
                  className={`text-left p-3 rounded-lg border transition-all ${
                    selected
                      ? 'border-[#0066CC] bg-blue-50/70 ring-1 ring-[#0066CC]/30'
                      : cs.status === 'MARKED'
                        ? 'border-emerald-200 bg-emerald-50/40 hover:bg-emerald-50/70'
                        : 'border-amber-200 bg-amber-50/40 hover:bg-amber-50/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">
                      Class {cs.className}-{cs.section}
                    </span>
                    <Badge
                      variant={
                        cs.status === 'MARKED'
                          ? 'success'
                          : cs.status === 'PARTIAL'
                            ? 'warning'
                            : 'default'
                      }
                    >
                      {cs.status}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1 truncate">
                    {cs.markedByName ? `By: ${cs.markedByName}` : 'Not marked yet'}
                  </p>
                  <p className="text-[10px] text-slate-500 mt-0.5 tabular-nums">
                    {cs.markedCount}/{cs.totalStudents} marked • P:{cs.presentCount} A:{cs.absentCount} L:{cs.leaveCount}
                  </p>
                </button>
              );
            })}
          </div>
        </Card>
      )}

      <Card className="overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs tabular-nums">
            <Badge variant="success">Present: {counts.present}</Badge>
            <Badge variant="danger">Absent: {counts.absent}</Badge>
            <Badge variant="warning">Leave: {counts.leave}</Badge>
          </div>
          {canMark ? (
            <Button onClick={handleSubmit} disabled={saving || roster.length === 0}>
              <Send className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Submit Attendance'}
            </Button>
          ) : (
            <Badge variant="info">View-Only — Marked by Teachers</Badge>
          )}
        </div>

        {/* Mobile Thumb-Friendly Card List */}
        <div className="md:hidden divide-y divide-slate-100">
          {roster.length === 0 ? (
            <p className="px-4 py-8 text-center text-xs text-slate-500">No students found.</p>
          ) : (
            roster.map((r) => {
              const current = draftStatus[r.studentId] || 'PRESENT';
              return (
                <div key={r.studentId} className="p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{r.name}</p>
                      <p className="text-[11px] text-slate-500 tabular-nums truncate mt-0.5">
                        Roll No. {r.scholarNo} • {r.fatherName}
                      </p>
                      <p className="text-[10px] text-slate-500 mt-0.5 truncate">
                        {r.markedByName
                          ? `By ${r.markedByName}${r.markedAt ? ` • ${new Date(r.markedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}`
                          : 'Not marked yet'}
                      </p>
                    </div>
                    <Badge variant="info">{r.className}-{r.section}</Badge>
                  </div>
                  {canMark ? (
                    <div className="grid grid-cols-3 gap-2">
                      {(['PRESENT', 'ABSENT', 'LEAVE'] as StatusType[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() =>
                            setDraftStatus((prev) => ({ ...prev, [r.studentId]: st }))
                          }
                          className={`min-h-[40px] rounded-xl text-xs font-bold transition-colors border ${
                            current === st
                              ? st === 'PRESENT'
                                ? 'bg-emerald-700 text-white border-emerald-700'
                                : st === 'ABSENT'
                                  ? 'bg-rose-600 text-white border-rose-600'
                                  : 'bg-amber-600 text-white border-amber-600'
                              : 'bg-slate-50 text-slate-600 border-slate-200 active:bg-slate-100'
                          }`}
                        >
                          {st === 'PRESENT' ? 'Present' : st === 'ABSENT' ? 'Absent' : 'Leave'}
                        </button>
                      ))}
                    </div>
                  ) : r.status ? (
                    <Badge
                      variant={
                        r.status === 'PRESENT'
                          ? 'success'
                          : r.status === 'ABSENT'
                            ? 'danger'
                            : 'warning'
                      }
                    >
                      {r.status}
                    </Badge>
                  ) : (
                    <Badge variant="default">PENDING</Badge>
                  )}
                </div>
              );
            })
          )}
          {canMark && roster.length > 0 && (
            <div className="p-3.5 bg-slate-50/70">
              <Button className="w-full" onClick={handleSubmit} disabled={saving}>
                <Send className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Submit Attendance'}
              </Button>
            </div>
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] uppercase text-slate-500 bg-white">
                <th className="px-4 py-2.5">Scholar / Roll</th>
                <th className="px-4 py-2.5">Student &amp; Father</th>
                <th className="px-4 py-2.5">Class</th>
                <th className="px-4 py-2.5">Marked By</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {roster.map((r) => {
                const current = draftStatus[r.studentId] || 'PRESENT';
                return (
                  <tr key={r.studentId} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-mono text-slate-600 tabular-nums">
                      #{r.scholarNo} / {r.rollNo || '-'}
                    </td>
                    <td className="px-4 py-2.5">
                      <p className="font-semibold text-slate-900">{r.name}</p>
                      <p className="text-[11px] text-slate-500">{r.fatherName}</p>
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge variant="info">{r.className}-{r.section}</Badge>
                    </td>
                    <td className="px-4 py-2.5 text-[11px]">
                      {r.markedByName ? (
                        <div>
                          <p className="font-semibold text-slate-800">{r.markedByName}</p>
                          <p className="text-[10px] text-slate-500">
                            {r.markedVia || 'MANUAL'}
                            {r.markedAt ? ` • ${new Date(r.markedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}
                          </p>
                        </div>
                      ) : (
                        <span className="text-slate-400">Not marked</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      {canMark ? (
                        <div className="inline-flex gap-1">
                          {(['PRESENT', 'ABSENT', 'LEAVE'] as StatusType[]).map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() =>
                                setDraftStatus((prev) => ({ ...prev, [r.studentId]: st }))
                              }
                              className={`px-2.5 py-1 rounded text-[11px] font-semibold ${
                                current === st
                                  ? st === 'PRESENT'
                                    ? 'bg-emerald-700 text-white'
                                    : st === 'ABSENT'
                                      ? 'bg-rose-600 text-white'
                                      : 'bg-amber-600 text-white'
                                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                              }`}
                            >
                              {st === 'PRESENT' ? 'P' : st === 'ABSENT' ? 'A' : 'L'}
                            </button>
                          ))}
                        </div>
                      ) : r.status ? (
                        <Badge
                          variant={
                            r.status === 'PRESENT'
                              ? 'success'
                              : r.status === 'ABSENT'
                                ? 'danger'
                                : 'warning'
                          }
                        >
                          {r.status}
                        </Badge>
                      ) : (
                        <Badge variant="default">PENDING</Badge>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
