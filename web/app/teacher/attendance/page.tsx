'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Check } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { Badge, Button, Card, PageHeader } from '@/components/ui/Primitives';

interface ScopedStudent {
  id: string;
  scholarNo: string;
  firstName: string;
  lastName: string;
  className: string;
  section: string;
  medicalAlert?: string;
}

type AttStatus = 'PRESENT' | 'ABSENT' | 'LEAVE' | 'HALF_DAY';

export default function TeacherAttendancePage() {
  const { activeSchool, getLabel } = useAuth();
  const idLabel = getLabel('scholarNoLabel', 'Roll No.');
  const [students, setStudents] = useState<ScopedStudent[]>([]);
  const [classes, setClasses] = useState<{ className: string; section: string }[]>([]);
  const [selectedKey, setSelectedKey] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [statuses, setStatuses] = useState<Record<string, AttStatus>>({});
  const [careType, setCareType] = useState('Nails & Uniform Check');
  const [carePoints, setCarePoints] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState('');

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const [ov, stRes] = await Promise.all([
      apiFetch<{ assignedClasses: { className: string; section: string }[] }>('/teacher/overview', {
        schoolId: activeSchool.id,
      }),
      apiFetch<{ students: ScopedStudent[] }>('/teacher/students', { schoolId: activeSchool.id }),
    ]);
    setClasses(ov.assignedClasses);
    setStudents(stRes.students);
    if (ov.assignedClasses[0] && !selectedKey) {
      setSelectedKey(`${ov.assignedClasses[0].className}|${ov.assignedClasses[0].section}`);
    }
    const initAtt: Record<string, AttStatus> = {};
    const initCare: Record<string, string> = {};
    for (const s of stRes.students) {
      initAtt[s.id] = 'PRESENT';
      initCare[s.id] = 'Clean & Neat';
    }
    setStatuses(initAtt);
    setCarePoints(initCare);
  }, [activeSchool?.id, selectedKey]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const [cls, sec] = selectedKey.split('|');
  const classStudents = students.filter((s) => s.className === cls && s.section === sec);

  // Hydrate previously saved attendance statuses whenever class or date changes
  useEffect(() => {
    if (!activeSchool?.id || !cls || !sec || !date) return;
    let cancelled = false;
    apiFetch<{ statuses?: Record<string, AttStatus> }>(
      `/teacher/attendance?className=${encodeURIComponent(cls)}&section=${encodeURIComponent(sec)}&date=${encodeURIComponent(date)}`,
      { schoolId: activeSchool.id }
    )
      .then((res) => {
        if (cancelled || !res.statuses) return;
        setStatuses((prev) => {
          const next = { ...prev };
          for (const s of students) {
            if (s.className === cls && s.section === sec) {
              next[s.id] = res.statuses![s.id] || 'PRESENT';
            }
          }
          return next;
        });
      })
      .catch(() => {
        // Keep current draft statuses if read fails
      });
    return () => {
      cancelled = true;
    };
  }, [activeSchool?.id, cls, sec, date, students]);

  const handleSaveAttendance = async () => {
    if (!cls || !sec || !activeSchool?.id) return;
    const res = await apiFetch<{ updatedCount: number }>('/teacher/attendance', {
      method: 'POST',
      schoolId: activeSchool.id,
      body: JSON.stringify({
        className: cls,
        section: sec,
        date,
        entries: classStudents.map((s) => ({ studentId: s.id, status: statuses[s.id] || 'PRESENT' })),
      }),
    });
    setMsg(`Saved attendance for ${res.updatedCount} students in ${cls}-${sec}.`);
  };

  const handleBulkDailyCare = async () => {
    if (!cls || !sec || !activeSchool?.id) return;
    const res = await apiFetch<{ count: number }>('/teacher/daily-care/bulk', {
      method: 'POST',
      schoolId: activeSchool.id,
      body: JSON.stringify({
        className: cls,
        section: sec,
        date,
        activityType: careType,
        entries: classStudents.map((s) => ({
          studentId: s.id,
          activityPoint: carePoints[s.id] || 'Clean & Neat',
        })),
      }),
    });
    setMsg(`Logged ${careType} for ${res.count} students in ${cls}-${sec}.`);
  };

  return (
    <div>
      <PageHeader
        title="Daily Attendance & Check-in"
        description="Strictly scoped to your assigned classes across Nursery to 10th."
        actions={
          <div className="flex items-center gap-2">
            <select
              value={selectedKey}
              onChange={(e) => setSelectedKey(e.target.value)}
              className="px-3 py-1.5 rounded-md border border-slate-300 text-xs bg-white"
            >
              {classes.map((c) => (
                <option key={`${c.className}|${c.section}`} value={`${c.className}|${c.section}`}>
                  Class {c.className}-{c.section}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="px-2.5 py-1.5 rounded-md border border-slate-300 text-xs bg-white tabular-nums"
            />
          </div>
        }
      />

      {msg && (
        <Card className="p-3 mb-4 bg-emerald-50 border-emerald-200 text-xs font-medium text-emerald-800">
          {msg}
        </Card>
      )}

      <Card className="p-4 mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs">
          <span className="font-semibold text-slate-800">10s Bulk Daily Care Activity:</span>
          <select
            value={careType}
            onChange={(e) => setCareType(e.target.value)}
            className="px-2.5 py-1.5 rounded border border-slate-300 bg-white text-xs"
          >
            <option value="Nails & Uniform Check">Nails &amp; Uniform Check</option>
            <option value="Tiffin & Meal Check">Tiffin &amp; Meal Check</option>
            <option value="Classroom Participation">Classroom Participation</option>
          </select>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleBulkDailyCare}>
            Save Bulk Care Check
          </Button>
          <Button size="sm" onClick={handleSaveAttendance}>
            <Check className="w-3.5 h-3.5" /> Submit Class Attendance
          </Button>
        </div>
      </Card>

      <Card className="overflow-hidden">
        {/* Mobile Thumb-Friendly Card List */}
        <div className="md:hidden divide-y divide-slate-100">
          {classStudents.length === 0 ? (
            <p className="px-4 py-8 text-center text-xs text-slate-500">
              No students found for this class.
            </p>
          ) : (
            classStudents.map((s) => (
              <div key={s.id} className="p-3.5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {s.firstName} {s.lastName}
                    </p>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      {idLabel} {s.scholarNo}
                    </p>
                  </div>
                  {s.medicalAlert && (
                    <Badge variant="danger">
                      <AlertCircle className="w-3 h-3 mr-1 inline" />
                      {s.medicalAlert}
                    </Badge>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(['PRESENT', 'ABSENT', 'LEAVE'] as AttStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatuses((prev) => ({ ...prev, [s.id]: st }))}
                      className={`min-h-[40px] rounded-xl text-xs font-bold border transition-colors ${
                        statuses[s.id] === st
                          ? st === 'PRESENT'
                            ? 'bg-emerald-700 text-white border-emerald-700'
                            : st === 'ABSENT'
                              ? 'bg-rose-700 text-white border-rose-700'
                              : 'bg-amber-600 text-white border-amber-600'
                          : 'bg-slate-50 text-slate-600 border-slate-200 active:bg-slate-100'
                      }`}
                    >
                      {st === 'PRESENT' ? 'Present' : st === 'ABSENT' ? 'Absent' : 'Leave'}
                    </button>
                  ))}
                </div>
                <select
                  value={carePoints[s.id] || 'Clean & Neat'}
                  onChange={(e) => setCarePoints((prev) => ({ ...prev, [s.id]: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs"
                >
                  <option value="Clean & Neat">Care: Clean &amp; Neat</option>
                  <option value="Finished Tiffin">Care: Finished Tiffin</option>
                  <option value="Needs Follow-up">Care: Needs Follow-up</option>
                </select>
              </div>
            ))
          )}
          {classStudents.length > 0 && (
            <div className="p-3.5 bg-slate-50/70">
              <Button className="w-full" onClick={handleSaveAttendance}>
                <Check className="w-4 h-4" /> Submit Class Attendance
              </Button>
            </div>
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase text-slate-500">
                <th className="px-4 py-3">{idLabel}</th>
                <th className="px-4 py-3">Student &amp; Alerts</th>
                <th className="px-4 py-3">Attendance Status</th>
                <th className="px-4 py-3">Daily Care Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {classStudents.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3 font-mono text-slate-600">{s.scholarNo}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-slate-900">
                        {s.firstName} {s.lastName}
                      </span>
                      {s.medicalAlert && (
                        <Badge variant="danger">
                          <AlertCircle className="w-3 h-3 mr-1 inline" />
                          {s.medicalAlert}
                        </Badge>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      {(['PRESENT', 'ABSENT', 'LEAVE'] as AttStatus[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setStatuses((prev) => ({ ...prev, [s.id]: st }))}
                          className={`px-2 py-1 rounded text-[11px] font-medium border ${
                            statuses[s.id] === st
                              ? st === 'PRESENT'
                                ? 'bg-emerald-700 text-white border-emerald-700'
                                : st === 'ABSENT'
                                  ? 'bg-rose-700 text-white border-rose-700'
                                  : 'bg-amber-600 text-white border-amber-600'
                              : 'bg-white text-slate-600 border-slate-300'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={carePoints[s.id] || 'Clean & Neat'}
                      onChange={(e) => setCarePoints((prev) => ({ ...prev, [s.id]: e.target.value }))}
                      className="px-2 py-1 rounded border border-slate-300 bg-white text-xs"
                    >
                      <option value="Clean & Neat">Clean &amp; Neat</option>
                      <option value="Finished Tiffin">Finished Tiffin</option>
                      <option value="Needs Follow-up">Needs Follow-up</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
