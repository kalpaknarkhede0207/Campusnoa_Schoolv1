'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Sparkles, CheckCircle2, Printer } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { CO_SCHOLASTIC_TRAITS, SUBJECTS_BY_WING, getWingForClass } from '@/lib/constants';
import { Badge, Button, Card, PageHeader } from '@/components/ui/Primitives';

interface ScopedStudent {
  id: string;
  scholarNo: string;
  firstName: string;
  lastName: string;
  className: string;
  section: string;
}

export default function TeacherMarksPage() {
  const { activeSchool } = useAuth();
  const [students, setStudents] = useState<ScopedStudent[]>([]);
  const [studentId, setStudentId] = useState('');
  const [examName, setExamName] = useState('Unit Test 1 (2026-27)');
  const [subjectMarks, setSubjectMarks] = useState<Record<string, { theory: number; internal: number; maxMarks: number }>>({});
  const [coScholastic, setCoScholastic] = useState<Record<string, string>>({});
  const [teacherRemarks, setTeacherRemarks] = useState('');
  const [scanText, setScanText] = useState('');
  const [msg, setMsg] = useState('');
  const [publishedCardId, setPublishedCardId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{ students: ScopedStudent[] }>('/teacher/students', {
      schoolId: activeSchool.id,
    });
    setStudents(res.students);
    if (res.students[0] && !studentId) {
      setStudentId(res.students[0].id);
    }
  }, [activeSchool?.id, studentId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeStudent = students.find((s) => s.id === studentId);
  const wing = activeStudent ? getWingForClass(activeStudent.className) : 'PRIMARY';
  const wingSubjects = SUBJECTS_BY_WING[wing].slice(0, 5);

  useEffect(() => {
    const nextMarks: Record<string, { theory: number; internal: number; maxMarks: number }> = {};
    for (const sub of wingSubjects) {
      nextMarks[sub] = wing === 'MIDDLE_SECONDARY'
        ? { theory: 68, internal: 18, maxMarks: 100 }
        : { theory: 84, internal: 0, maxMarks: 100 };
    }
    setSubjectMarks(nextMarks);
    const nextCo: Record<string, string> = {};
    for (const trait of CO_SCHOLASTIC_TRAITS) {
      nextCo[trait] = 'A';
    }
    setCoScholastic(nextCo);
  }, [studentId, wing]);

  const computeGrade = (pct: number) =>
    pct >= 90 ? 'A+' : pct >= 80 ? 'A' : pct >= 70 ? 'B+' : pct >= 60 ? 'B' : 'C';

  const handleDraftRemarks = async () => {
    if (!activeStudent || !activeSchool?.id) return;
    const vals = Object.values(subjectMarks);
    const maxTotal = vals.reduce((s, v) => s + v.maxMarks, 0) || 100;
    const obtTotal = vals.reduce((s, v) => s + v.theory + v.internal, 0);
    const pct = Math.round((obtTotal / maxTotal) * 100);
    const res = await apiFetch<{ preview: { englishRemark: string } }>('/ai/draft-remarks', {
      method: 'POST',
      schoolId: activeSchool.id,
      body: JSON.stringify({
        studentName: `${activeStudent.firstName} ${activeStudent.lastName}`,
        className: activeStudent.className,
        percentage: pct,
        attendancePct: 92,
      }),
    });
    setTeacherRemarks(res.preview.englishRemark);
  };

  const handleScanMarksheet = async () => {
    if (!activeStudent || !activeSchool?.id) return;
    const res = await apiFetch<{ preview: { entries: { scholarNo: string; marksObtained: number }[] } }>(
      '/ai/scan-marksheet',
      {
        method: 'POST',
        schoolId: activeSchool.id,
        body: JSON.stringify({
          className: activeStudent.className,
          section: activeStudent.section,
          maxMarks: 100,
          rawText: scanText,
        }),
      }
    );
    const match = res.preview.entries.find((e) => e.scholarNo === activeStudent.scholarNo);
    if (match && wingSubjects[0]) {
      setSubjectMarks((prev) => ({
        ...prev,
        [wingSubjects[0]]: {
          ...prev[wingSubjects[0]],
          theory: wing === 'MIDDLE_SECONDARY' ? Math.max(0, match.marksObtained - 18) : match.marksObtained,
        },
      }));
      setMsg(`Extracted score ${match.marksObtained} for ${activeStudent.firstName} from marksheet.`);
    }
  };

  const handlePublishCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStudent || !activeSchool?.id) return;
    const subjectsPayload = wingSubjects.map((sub) => {
      const m = subjectMarks[sub] || { theory: 80, internal: 0, maxMarks: 100 };
      const obtained = m.theory + m.internal;
      return {
        subject: sub,
        maxMarks: m.maxMarks,
        ...(wing === 'MIDDLE_SECONDARY' ? { theoryMarks: m.theory, internalMarks: m.internal } : {}),
        marksObtained: obtained,
        grade: computeGrade((obtained / m.maxMarks) * 100),
      };
    });

    const res = await apiFetch<{ progressCard?: { id: string } }>('/teacher/marks', {
      method: 'POST',
      schoolId: activeSchool.id,
      body: JSON.stringify({
        studentId: activeStudent.id,
        examName,
        subjects: subjectsPayload,
        coScholastic: Object.entries(coScholastic).map(([trait, grade]) => ({ trait, grade })),
        attendanceDays: 88,
        totalWorkingDays: 95,
        teacherRemarks: teacherRemarks || 'Consistent effort across class assessments.',
      }),
    });
    setPublishedCardId(res.progressCard?.id || null);
    setMsg(`Published progress card for ${activeStudent.firstName} ${activeStudent.lastName}.`);
  };

  return (
    <div>
      <PageHeader
        title="Marks Entry & NEP 2020 Progress Cards"
        description="Enter Theory/Internal marks (6th–10th), foundational grades, and co-scholastic habits."
      />

      {msg && (
        <Card className="p-3 mb-4 bg-emerald-50 border-emerald-200 text-xs font-medium text-emerald-800 flex items-center justify-between gap-3 flex-wrap">
          <span>{msg}</span>
          {publishedCardId && (
            <Link
              href={`/teacher/marks/report-card/${publishedCardId}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#06285B] text-white text-xs font-semibold hover:bg-[#0B387A]"
            >
              <Printer className="w-3.5 h-3.5" /> Print Report Card
            </Link>
          )}
        </Card>
      )}

      <Card className="p-5 mb-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
          <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-blue-700" /> Register Marksheet OCR Scanner
          </span>
          <Button size="sm" variant="outline" onClick={handleScanMarksheet}>
            Extract Marks
          </Button>
        </div>
        <textarea
          rows={2}
          value={scanText}
          onChange={(e) => setScanText(e.target.value)}
          placeholder="Paste register lines e.g. '240 Deepa Chaturvedi 91' to auto-fill first subject score..."
          className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
        />
      </Card>

      <Card className="p-5">
        <form onSubmit={handlePublishCard} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-[11px] font-medium text-slate-600">Student</label>
              <select
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-md border border-slate-300 text-xs bg-white"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.firstName} {s.lastName} ({s.className}-{s.section})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-medium text-slate-600">Exam / Term</label>
              <input
                value={examName}
                onChange={(e) => setExamName(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
              />
            </div>
            <div className="flex items-end">
              <Badge variant="info">Wing: {wing.replace('_', ' ')}</Badge>
            </div>
          </div>

          {/* Mobile Marks Cards */}
          <div className="md:hidden border border-slate-200 rounded-2xl divide-y divide-slate-100 overflow-hidden tabular-nums">
            {wingSubjects.map((sub) => {
              const m = subjectMarks[sub] || { theory: 0, internal: 0, maxMarks: 100 };
              return (
                <div key={sub} className="p-3 space-y-2 bg-white">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">{sub}</span>
                    <Badge variant="info">
                      {m.theory + m.internal} / {m.maxMarks}
                    </Badge>
                  </div>
                  <div className={`grid ${wing === 'MIDDLE_SECONDARY' ? 'grid-cols-2' : 'grid-cols-1'} gap-2`}>
                    <div>
                      <label className="block text-[10px] font-medium uppercase text-slate-500 mb-1">
                        {wing === 'MIDDLE_SECONDARY' ? 'Theory (80)' : 'Marks Obtained'}
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={m.maxMarks}
                        value={m.theory}
                        onChange={(e) =>
                          setSubjectMarks((prev) => ({
                            ...prev,
                            [sub]: { ...m, theory: Number(e.target.value) },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                      />
                    </div>
                    {wing === 'MIDDLE_SECONDARY' && (
                      <div>
                        <label className="block text-[10px] font-medium uppercase text-slate-500 mb-1">
                          Internal (20)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={20}
                          value={m.internal}
                          onChange={(e) =>
                            setSubjectMarks((prev) => ({
                              ...prev,
                              [sub]: { ...m, internal: Number(e.target.value) },
                            }))
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                        />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Marks Table */}
          <div className="hidden md:block overflow-x-auto border border-slate-200 rounded-md">
            <table className="w-full text-left border-collapse text-xs tabular-nums">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
                  <th className="px-3 py-2">Subject</th>
                  <th className="px-3 py-2">{wing === 'MIDDLE_SECONDARY' ? 'Theory (80)' : 'Marks'}</th>
                  {wing === 'MIDDLE_SECONDARY' && <th className="px-3 py-2">Internal (20)</th>}
                  <th className="px-3 py-2">Total / Max</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {wingSubjects.map((sub) => {
                  const m = subjectMarks[sub] || { theory: 0, internal: 0, maxMarks: 100 };
                  return (
                    <tr key={sub}>
                      <td className="px-3 py-2 font-medium text-slate-800">{sub}</td>
                      <td className="px-3 py-2">
                        <input
                          type="number"
                          min={0}
                          max={m.maxMarks}
                          value={m.theory}
                          onChange={(e) =>
                            setSubjectMarks((prev) => ({
                              ...prev,
                              [sub]: { ...m, theory: Number(e.target.value) },
                            }))
                          }
                          className="w-20 px-2 py-1 rounded border border-slate-300 text-xs"
                        />
                      </td>
                      {wing === 'MIDDLE_SECONDARY' && (
                        <td className="px-3 py-2">
                          <input
                            type="number"
                            min={0}
                            max={20}
                            value={m.internal}
                            onChange={(e) =>
                              setSubjectMarks((prev) => ({
                                ...prev,
                                [sub]: { ...m, internal: Number(e.target.value) },
                              }))
                            }
                            className="w-20 px-2 py-1 rounded border border-slate-300 text-xs"
                          />
                        </td>
                      )}
                      <td className="px-3 py-2 font-semibold text-slate-900">
                        {m.theory + m.internal} / {m.maxMarks}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {CO_SCHOLASTIC_TRAITS.map((trait) => (
              <div key={trait} className="p-2 rounded border border-slate-200 text-xs">
                <p className="text-[11px] text-slate-600 truncate">{trait}</p>
                <select
                  value={coScholastic[trait] || 'A'}
                  onChange={(e) => setCoScholastic((prev) => ({ ...prev, [trait]: e.target.value }))}
                  className="mt-1 w-full px-2 py-1 rounded border border-slate-300 text-xs bg-white"
                >
                  {['A+', 'A', 'B+', 'B'].map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
            ))}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-slate-700">Teacher Remark</label>
              <Button type="button" size="sm" variant="outline" onClick={handleDraftRemarks}>
                <Sparkles className="w-3 h-3" /> Draft NEP 2020 Remark
              </Button>
            </div>
            <textarea
              rows={2}
              value={teacherRemarks}
              onChange={(e) => setTeacherRemarks(e.target.value)}
              className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
            />
          </div>

          <Button type="submit">
            <CheckCircle2 className="w-3.5 h-3.5" /> Save &amp; Publish Progress Card
          </Button>
        </form>
      </Card>
    </div>
  );
}
