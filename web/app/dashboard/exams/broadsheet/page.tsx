'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Award, Printer } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SCHOOL_CLASSES, SECTIONS, ALL_SCHOOL_SUBJECTS } from '@/lib/constants';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Button, Card, PageHeader } from '@/components/ui/Primitives';
import { StudentPicker } from '@/components/ui/StudentPicker';
import { EXAM_TABS } from '../_tabs';

interface BroadsheetRow {
  studentId: string;
  scholarNo: string;
  name: string;
  className: string;
  section: string;
  examName: string;
  marksBySubject: Record<string, { obtained: number; max: number; grade: string }>;
  totalMax: number;
  totalObtained: number;
  percentage: number;
  cbseGrade: string;
  rank: number | null;
}

export default function BroadsheetPage() {
  const { activeSchool } = useAuth();
  const [className, setClassName] = useState('10th');
  const [section, setSection] = useState('A');
  const [rows, setRows] = useState<BroadsheetRow[]>([]);
  const [subjects, setSubjects] = useState<string[]>([]);
  const [grades, setGrades] = useState<{ grade: string; minPct: number; maxPct: number; remark: string }[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [optSubjects, setOptSubjects] = useState<string[]>(['Sanskrit', 'Computer Science']);
  const [optMsg, setOptMsg] = useState('');

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const [bRes, gRes] = await Promise.all([
      apiFetch<{ rows: BroadsheetRow[]; subjects: string[] }>(
        `/exams/broadsheet?className=${encodeURIComponent(className)}&section=${encodeURIComponent(section)}`,
        { schoolId: activeSchool.id }
      ),
      apiFetch<{ grades: typeof grades }>('/exams/grade-scale', { schoolId: activeSchool.id }),
    ]);
    setRows(bRes.rows);
    setSubjects(bRes.subjects);
    setGrades(gRes.grades);
  }, [activeSchool?.id, className, section]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveOptional = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId) return;
    await apiFetch(`/exams/subject-allocation/${selectedStudentId}`, {
      method: 'PATCH',
      schoolId: activeSchool?.id,
      body: JSON.stringify({ optionalSubjects: optSubjects }),
    });
    setOptMsg('Saved optional subject allocation.');
  };

  return (
    <div>
      <PageHeader
        title="Result Broadsheet, Ranker List & Subject Allocation"
        description="Class-wise consolidated mark sheet, CBSE 8-point grading scale (A1–E2), and student optional subject mapping."
        actions={
          <Button onClick={() => window.print()} className="print:hidden">
            <Printer className="w-3.5 h-3.5" /> Print Broadsheet
          </Button>
        }
      />
      <div className="print:hidden">
        <SectionTabs tabs={EXAM_TABS} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-5 print:hidden">
        <Card className="p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">Optional / Additional Subject Allocation</h2>
          <form onSubmit={handleSaveOptional} className="space-y-3 text-xs">
            <StudentPicker
              value={selectedStudentId}
              placeholder="Search student (e.g. 9th/10th) to assign optional subjects..."
              onSelect={(id) => {
                setSelectedStudentId(id);
                setOptMsg('');
              }}
            />
            <div className="flex flex-wrap gap-2">
              {ALL_SCHOOL_SUBJECTS.map((sub) => {
                const checked = optSubjects.includes(sub);
                return (
                  <label key={sub} className={`px-2.5 py-1 rounded border cursor-pointer ${checked ? 'bg-blue-50 border-blue-300 text-blue-800 font-medium' : 'bg-white border-slate-200 text-slate-600'}`}>
                    <input
                      type="checkbox"
                      className="mr-1.5"
                      checked={checked}
                      onChange={() =>
                        setOptSubjects((prev) =>
                          prev.includes(sub) ? prev.filter((x) => x !== sub) : [...prev, sub]
                        )
                      }
                    />
                    {sub}
                  </label>
                );
              })}
            </div>
            <div className="flex items-center gap-3">
              <Button type="submit" size="sm" disabled={!selectedStudentId}>Save Subject Allocation</Button>
              {optMsg && <span className="text-emerald-700 font-medium">{optMsg}</span>}
            </div>
          </form>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-2 flex items-center gap-1.5">
            <Award className="w-4 h-4 text-amber-600" /> CBSE 8-Point Grade Master
          </h2>
          <div className="grid grid-cols-3 gap-1.5 text-xs tabular-nums">
            {grades.map((g) => (
              <div key={g.grade} className="p-2 rounded bg-slate-50 border border-slate-200">
                <span className="font-bold text-slate-900">{g.grade}</span>
                <span className="ml-1 text-slate-500">{g.minPct}–{Math.round(g.maxPct)}%</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-slate-900">
            Consolidated Result Broadsheet — {className} ({section})
          </h2>
          <div className="flex gap-2 print:hidden">
            <select value={className} onChange={(e) => setClassName(e.target.value)} className="px-3 py-1.5 rounded border border-slate-300 text-xs bg-white">
              {SCHOOL_CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={section} onChange={(e) => setSection(e.target.value)} className="px-3 py-1.5 rounded border border-slate-300 text-xs bg-white">
              {SECTIONS.map((s) => <option key={s} value={s}>Section {s}</option>)}
            </select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs tabular-nums">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 uppercase text-slate-500">
                <th className="px-3 py-2.5">Rank</th>
                <th className="px-3 py-2.5">Scholar #</th>
                <th className="px-3 py-2.5">Student</th>
                {subjects.map((sub) => (
                  <th key={sub} className="px-3 py-2.5 text-right">{sub}</th>
                ))}
                <th className="px-3 py-2.5 text-right">Total</th>
                <th className="px-3 py-2.5 text-right">%</th>
                <th className="px-3 py-2.5">Grade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.studentId}>
                  <td className="px-3 py-2.5 font-bold">{r.rank ? `#${r.rank}` : '-'}</td>
                  <td className="px-3 py-2.5 font-mono">{r.scholarNo}</td>
                  <td className="px-3 py-2.5 font-semibold text-slate-900">{r.name}</td>
                  {subjects.map((sub) => {
                    const m = r.marksBySubject[sub];
                    return (
                      <td key={sub} className="px-3 py-2.5 text-right">
                        {m ? `${m.obtained}/${m.max}` : '-'}
                      </td>
                    );
                  })}
                  <td className="px-3 py-2.5 text-right font-semibold">{r.totalMax > 0 ? `${r.totalObtained}/${r.totalMax}` : '-'}</td>
                  <td className="px-3 py-2.5 text-right font-semibold">{r.totalMax > 0 ? `${r.percentage}%` : '-'}</td>
                  <td className="px-3 py-2.5"><Badge variant={r.cbseGrade.startsWith('A') ? 'success' : 'info'}>{r.cbseGrade}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
