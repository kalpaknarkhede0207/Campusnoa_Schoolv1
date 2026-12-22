'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Sparkles, UserCheck } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SCHOOL_CLASSES, ALL_SCHOOL_SUBJECTS, SECTIONS } from '@/lib/constants';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Button, Card, PageHeader } from '@/components/ui/Primitives';
import { ACADEMICS_TABS } from '../_tabs';

interface StaffRow {
  id: string;
  name: string;
  employeeCode: string;
  designation: string;
}

interface ProxyCandidate {
  staffId: string;
  name: string;
  employeeCode: string;
  reason: string;
  score: number;
}

interface SubstitutionRow {
  id: string;
  date: string;
  periodNumber: number;
  className: string;
  section: string;
  subject: string;
  absentStaffId: string;
  substituteStaffId: string;
}

export default function SubstitutionsPage() {
  const { activeSchool } = useAuth();
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [subs, setSubs] = useState<SubstitutionRow[]>([]);
  const [candidates, setCandidates] = useState<ProxyCandidate[]>([]);
  const [workerThreadId, setWorkerThreadId] = useState<number | null>(null);
  const [loadingRank, setLoadingRank] = useState(false);

  const [form, setForm] = useState({
    day: 'MONDAY' as 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY',
    periodNumber: 2,
    className: '6th',
    section: 'A',
    subject: 'Mathematics',
    absentStaffId: '',
  });

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const [stRes, subRes] = await Promise.all([
      apiFetch<{ staff: StaffRow[] }>('/staff', { schoolId: activeSchool.id }),
      apiFetch<{ substitutions: SubstitutionRow[] }>('/principal/substitutions', {
        schoolId: activeSchool.id,
      }),
    ]);
    setStaff(stRes.staff);
    setSubs(subRes.substitutions);
    if (stRes.staff[0] && !form.absentStaffId) {
      setForm((prev) => ({ ...prev, absentStaffId: stRes.staff[0].id }));
    }
  }, [activeSchool?.id, form.absentStaffId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSuggest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSchool?.id || !form.absentStaffId) return;
    setLoadingRank(true);
    try {
      const res = await apiFetch<{ candidates: ProxyCandidate[]; workerThreadId: number }>(
        '/ai/suggest-proxies',
        {
          method: 'POST',
          schoolId: activeSchool.id,
          body: JSON.stringify({
            day: form.day,
            periodNumber: Number(form.periodNumber),
            className: form.className,
            absentStaffId: form.absentStaffId,
          }),
        }
      );
      setCandidates(res.candidates);
      setWorkerThreadId(res.workerThreadId);
    } finally {
      setLoadingRank(false);
    }
  };

  const handleAssign = async (substituteStaffId: string) => {
    if (!activeSchool?.id) return;
    await apiFetch('/principal/substitutions', {
      method: 'POST',
      schoolId: activeSchool.id,
      body: JSON.stringify({
        date: new Date().toISOString().slice(0, 10),
        periodNumber: Number(form.periodNumber),
        className: form.className,
        section: form.section,
        subject: form.subject,
        absentStaffId: form.absentStaffId,
        substituteStaffId,
      }),
    });
    setCandidates([]);
    loadData();
  };

  const staffNameById = (id: string) => staff.find((s) => s.id === id)?.name || id;

  return (
    <div>
      <PageHeader
        title="Morning Auto-Proxy & Substitutions"
        description="Find clash-free substitute teachers using worker-thread timetable availability scoring."
      />
      <SectionTabs tabs={ACADEMICS_TABS} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-blue-700" />
            Find Clash-Free Substitute Teacher
          </h2>
          <form onSubmit={handleSuggest} className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="text-[11px] font-medium text-slate-600">Absent Teacher</label>
              <select
                value={form.absentStaffId}
                onChange={(e) => setForm({ ...form, absentStaffId: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-md border border-slate-300 text-xs bg-white"
              >
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.employeeCode})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-medium text-slate-600">Day</label>
              <select
                value={form.day}
                onChange={(e) => setForm({ ...form, day: e.target.value as typeof form.day })}
                className="mt-1 w-full px-3 py-2 rounded-md border border-slate-300 text-xs bg-white"
              >
                {['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'].map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-medium text-slate-600">Period (1–8)</label>
              <input
                type="number"
                min={1}
                max={8}
                value={form.periodNumber}
                onChange={(e) => setForm({ ...form, periodNumber: Number(e.target.value) })}
                className="mt-1 w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="text-[11px] font-medium text-slate-600">Class &amp; Section</label>
              <div className="mt-1 flex gap-2">
                <select
                  value={form.className}
                  onChange={(e) => setForm({ ...form, className: e.target.value })}
                  className="flex-1 px-2.5 py-2 rounded-md border border-slate-300 text-xs bg-white"
                >
                  {SCHOOL_CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <select
                  value={form.section}
                  onChange={(e) => setForm({ ...form, section: e.target.value })}
                  className="w-16 px-2 py-2 rounded-md border border-slate-300 text-xs bg-white"
                >
                  {SECTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="text-[11px] font-medium text-slate-600">Subject</label>
              <select
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-md border border-slate-300 text-xs bg-white"
              >
                {ALL_SCHOOL_SUBJECTS.map((sub) => <option key={sub} value={sub}>{sub}</option>)}
              </select>
            </div>
            <div className="col-span-2 pt-1">
              <Button type="submit" disabled={loadingRank}>
                {loadingRank ? 'Computing Availability...' : 'Rank Available Substitutes'}
              </Button>
            </div>
          </form>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-900">Recommended Proxy Teachers</h2>
            {workerThreadId !== null && (
              <Badge variant="info">Worker Thread #{workerThreadId}</Badge>
            )}
          </div>
          {candidates.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              Select an absent teacher and period to compute conflict-free substitute rankings.
            </p>
          ) : (
            <div className="space-y-2">
              {candidates.map((c) => (
                <div
                  key={c.staffId}
                  className="p-3 rounded-md border border-slate-200 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-xs font-semibold text-slate-900">
                      {c.name} <span className="text-slate-400 font-mono">({c.employeeCode})</span>
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{c.reason}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="success">Score {c.score}</Badge>
                    <Button size="sm" onClick={() => handleAssign(c.staffId)}>
                      <UserCheck className="w-3 h-3" /> Assign
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700">
          Assigned Substitutions
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] uppercase text-slate-500">
                <th className="px-4 py-2.5">Date</th>
                <th className="px-4 py-2.5">Period</th>
                <th className="px-4 py-2.5">Class</th>
                <th className="px-4 py-2.5">Subject</th>
                <th className="px-4 py-2.5">Absent Teacher</th>
                <th className="px-4 py-2.5">Substitute Assigned</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {subs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                    No substitutions assigned yet.
                  </td>
                </tr>
              ) : (
                subs.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-2.5">{s.date}</td>
                    <td className="px-4 py-2.5 font-medium">P{s.periodNumber}</td>
                    <td className="px-4 py-2.5">{s.className}-{s.section}</td>
                    <td className="px-4 py-2.5">{s.subject}</td>
                    <td className="px-4 py-2.5 text-slate-600">{staffNameById(s.absentStaffId)}</td>
                    <td className="px-4 py-2.5 font-semibold text-blue-700">{staffNameById(s.substituteStaffId)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
