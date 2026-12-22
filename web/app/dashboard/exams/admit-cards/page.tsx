'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Printer, Sparkles, ShieldAlert } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SCHOOL_CLASSES, SECTIONS } from '@/lib/constants';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Button, Card, PageHeader } from '@/components/ui/Primitives';
import { EXAM_TABS } from '../_tabs';

interface AdmitCardRow {
  id: string;
  examTitle: string;
  examRollNo: string;
  noDuesVerified: boolean;
  feeBalanceAtIssue: number;
  student: {
    id: string;
    scholarNo: string;
    admissionNo: string;
    firstName: string;
    lastName: string;
    className: string;
    section: string;
    fatherName: string;
    fatherMobile: string;
  };
}

export default function AdmitCardsPage() {
  const { activeSchool } = useAuth();
  const [examTitle, setExamTitle] = useState('Half-Yearly Examination 2026-27');
  const [className, setClassName] = useState('10th');
  const [section, setSection] = useState('A');
  const [allowWithDues, setAllowWithDues] = useState(false);
  const [viewMode, setViewMode] = useState<'CARDS' | 'SIGNATURE'>('CARDS');
  const [cards, setCards] = useState<AdmitCardRow[]>([]);
  const [statusMsg, setStatusMsg] = useState('');
  const [blocked, setBlocked] = useState<{ studentId: string; name: string; scholarNo: string; balance: number }[]>([]);

  const loadCards = useCallback(async () => {
    if (!activeSchool?.id) return;
    const params = new URLSearchParams({ examTitle, className, section });
    const res = await apiFetch<{ admitCards: AdmitCardRow[] }>(`/exams/admit-cards?${params.toString()}`, {
      schoolId: activeSchool.id,
    });
    setCards(res.admitCards);
  }, [activeSchool?.id, examTitle, className, section]);

  useEffect(() => {
    loadCards();
  }, [loadCards]);

  const handleGenerate = async () => {
    if (!activeSchool?.id) return;
    setStatusMsg('');
    const res = await apiFetch<{
      generatedCount: number;
      blockedCount: number;
      blockedWithDues: typeof blocked;
    }>('/exams/admit-cards/generate', {
      method: 'POST',
      schoolId: activeSchool.id,
      body: JSON.stringify({ examTitle, className, section, allowWithDues }),
    });
    setBlocked(res.blockedWithDues || []);
    setStatusMsg(`Generated ${res.generatedCount} Admit Cards for ${className}-${section}. ${res.blockedCount} held due to pending fees.`);
    loadCards();
  };

  return (
    <div>
      <PageHeader
        title="Admit Cards & Exam Roll Numbers"
        description="Generate sequential exam roll numbers with Fee No-Dues gate and print Hall Tickets or Exam Signature Sheets."
        actions={
          <div className="flex items-center gap-2 print:hidden">
            <Button variant="outline" onClick={() => setViewMode(viewMode === 'CARDS' ? 'SIGNATURE' : 'CARDS')}>
              {viewMode === 'CARDS' ? 'Switch to Signature Sheet' : 'Switch to Hall Tickets'}
            </Button>
            <Button onClick={() => window.print()}>
              <Printer className="w-3.5 h-3.5" /> Print ({cards.length})
            </Button>
          </div>
        }
      />
      <div className="print:hidden">
        <SectionTabs tabs={EXAM_TABS} />
      </div>

      <Card className="p-4 mb-5 print:hidden">
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">Examination Title</label>
            <input
              value={examTitle}
              onChange={(e) => setExamTitle(e.target.value)}
              className="w-full px-3 py-2 rounded border border-slate-300 text-sm bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Class</label>
            <select value={className} onChange={(e) => setClassName(e.target.value)} className="w-full px-3 py-2 rounded border border-slate-300 text-sm bg-white">
              {SCHOOL_CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Section</label>
            <select value={section} onChange={(e) => setSection(e.target.value)} className="w-full px-3 py-2 rounded border border-slate-300 text-sm bg-white">
              {SECTIONS.map((s) => <option key={s} value={s}>Section {s}</option>)}
            </select>
          </div>
          <Button onClick={handleGenerate}>
            <Sparkles className="w-3.5 h-3.5" /> Generate Roll No.
          </Button>
        </div>
        <label className="mt-3 inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={allowWithDues}
            onChange={(e) => setAllowWithDues(e.target.checked)}
          />
          Override Fee No-Dues Gate (issue temporary admit card even if fee balance &gt; ₹0)
        </label>
        {statusMsg && <p className="mt-2 text-xs font-medium text-emerald-700">{statusMsg}</p>}
        {blocked.length > 0 && (
          <div className="mt-3 p-3 rounded bg-amber-50 border border-amber-200 text-xs text-amber-900">
            <p className="font-semibold flex items-center gap-1.5 mb-1">
              <ShieldAlert className="w-4 h-4" /> Held by No-Dues Gate ({blocked.length} students):
            </p>
            <p>{blocked.map((b) => `${b.name} (#${b.scholarNo}: ₹${b.balance})`).join(' • ')}</p>
          </div>
        )}
      </Card>

      {viewMode === 'CARDS' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {cards.map((c) => (
            <Card key={c.id} className="p-4 border-slate-300 break-inside-avoid">
              <div className="flex items-start justify-between border-b border-slate-200 pb-2.5 mb-3">
                <div>
                  <p className="text-sm font-bold text-slate-900">{activeSchool?.name}</p>
                  <p className="text-xs text-slate-600">{c.examTitle} • Admit Card</p>
                </div>
                <Badge variant={c.noDuesVerified ? 'success' : 'warning'}>
                  Roll #{c.examRollNo}
                </Badge>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <p><span className="text-slate-500">Student:</span> <strong>{c.student.firstName} {c.student.lastName}</strong></p>
                <p><span className="text-slate-500">Class:</span> <strong>{c.student.className}-{c.student.section}</strong></p>
                <p><span className="text-slate-500">Scholar No:</span> {c.student.scholarNo}</p>
                <p><span className="text-slate-500">Father:</span> {c.student.fatherName}</p>
              </div>
              <div className="mt-4 pt-2.5 border-t border-dashed border-slate-300 flex justify-between text-[11px] text-slate-500">
                <span>Student Sign</span>
                <span>Controller of Examinations</span>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="overflow-hidden">
          <div className="p-4 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">
              Exam Attendance &amp; Signature Sheet — {examTitle} ({className}-{section})
            </h2>
          </div>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 uppercase text-slate-500">
                <th className="px-4 py-2.5">Exam Roll No</th>
                <th className="px-4 py-2.5">Scholar #</th>
                <th className="px-4 py-2.5">Student Name</th>
                <th className="px-4 py-2.5">Answer Sheet No.</th>
                <th className="px-4 py-2.5">Student Signature</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {cards.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-mono font-semibold">{c.examRollNo}</td>
                  <td className="px-4 py-3 font-mono">{c.student.scholarNo}</td>
                  <td className="px-4 py-3 font-medium">{c.student.firstName} {c.student.lastName}</td>
                  <td className="px-4 py-3 text-slate-400">__________________</td>
                  <td className="px-4 py-3 text-slate-400">__________________</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
