'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Sparkles, Printer } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Button, Card, PageHeader } from '@/components/ui/Primitives';
import { StudentPicker } from '@/components/ui/StudentPicker';
import { EXAM_TABS } from '../_tabs';

interface HpcCard {
  id: string;
  term: string;
  stage: string;
  domains: { domain: string; level: string; observation?: string }[];
  teacherReflection?: string;
  parentReflection?: string;
  peerFeedback?: string;
  student: { scholarNo: string; firstName: string; lastName: string; className: string; section: string };
}

export default function HolisticProgressCardPage() {
  const { activeSchool } = useAuth();
  const [cards, setCards] = useState<HpcCard[]>([]);
  const [studentId, setStudentId] = useState('');
  const [term, setTerm] = useState('Term 1 (2026-27)');
  const [stage, setStage] = useState<'FOUNDATIONAL' | 'PREPARATORY' | 'MIDDLE'>('FOUNDATIONAL');
  const [cognitiveLevel, setCognitiveLevel] = useState<'STREAM' | 'MOUNTAIN' | 'SKY'>('MOUNTAIN');
  const [socioLevel, setSocioLevel] = useState<'STREAM' | 'MOUNTAIN' | 'SKY'>('SKY');
  const [teacherReflection, setTeacherReflection] = useState('');
  const [parentReflection, setParentReflection] = useState('');

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{ hpcCards: HpcCard[] }>('/exams/hpc', { schoolId: activeSchool.id });
    setCards(res.hpcCards);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId) return;
    await apiFetch('/exams/hpc', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify({
        studentId,
        term,
        stage,
        domains: [
          { domain: 'Cognitive & Numeracy', level: cognitiveLevel, observation: 'Hands-on activity readiness' },
          { domain: 'Socio-Emotional & Teamwork', level: socioLevel, observation: 'Collaborative classroom participation' },
        ],
        teacherReflection,
        parentReflection,
      }),
    });
    setTeacherReflection('');
    setParentReflection('');
    loadData();
  };

  return (
    <div>
      <PageHeader
        title="NEP 2020 Holistic Progress Card (HPC)"
        description="360-degree multi-dimensional assessment (Stream / Mountain / Sky) for Foundational, Preparatory & Middle stages (Nursery–8th)."
        actions={
          <Button onClick={() => window.print()} className="print:hidden">
            <Printer className="w-3.5 h-3.5" /> Print HPC Cards
          </Button>
        }
      />
      <div className="print:hidden">
        <SectionTabs tabs={EXAM_TABS} />
      </div>

      <Card className="p-5 mb-5 print:hidden">
        <h2 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-indigo-700" /> Record Holistic Progress Card
        </h2>
        <form onSubmit={handleSave} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <StudentPicker value={studentId} showClassFilter={false} placeholder="Search student (Nursery–8th)..." onSelect={setStudentId} />
            <input value={term} onChange={(e) => setTerm(e.target.value)} className="px-3 py-2 rounded border border-slate-300" />
            <select value={stage} onChange={(e) => setStage(e.target.value as typeof stage)} className="px-3 py-2 rounded border border-slate-300 bg-white">
              <option value="FOUNDATIONAL">Foundational (Nursery–2nd)</option>
              <option value="PREPARATORY">Preparatory (3rd–5th)</option>
              <option value="MIDDLE">Middle (6th–8th)</option>
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select value={cognitiveLevel} onChange={(e) => setCognitiveLevel(e.target.value as typeof cognitiveLevel)} className="px-3 py-2 rounded border border-slate-300 bg-white">
              <option value="STREAM">Cognitive Domain: STREAM (Beginning)</option>
              <option value="MOUNTAIN">Cognitive Domain: MOUNTAIN (Progressing)</option>
              <option value="SKY">Cognitive Domain: SKY (Proficient)</option>
            </select>
            <select value={socioLevel} onChange={(e) => setSocioLevel(e.target.value as typeof socioLevel)} className="px-3 py-2 rounded border border-slate-300 bg-white">
              <option value="STREAM">Socio-Emotional: STREAM (Beginning)</option>
              <option value="MOUNTAIN">Socio-Emotional: MOUNTAIN (Progressing)</option>
              <option value="SKY">Socio-Emotional: SKY (Proficient)</option>
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input placeholder="Teacher Reflection & Strengths" value={teacherReflection} onChange={(e) => setTeacherReflection(e.target.value)} className="px-3 py-2 rounded border border-slate-300" />
            <input placeholder="Parent Observation / Feedback" value={parentReflection} onChange={(e) => setParentReflection(e.target.value)} className="px-3 py-2 rounded border border-slate-300" />
          </div>
          <Button type="submit" size="sm" disabled={!studentId}>Save HPC Assessment</Button>
        </form>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {cards.map((c) => (
          <Card key={c.id} className="p-5 break-inside-avoid">
            <div className="flex items-start justify-between border-b border-slate-200 pb-2.5 mb-3">
              <div>
                <p className="text-sm font-bold text-slate-900">{c.student.firstName} {c.student.lastName}</p>
                <p className="text-xs text-slate-500">Class {c.student.className}-{c.student.section} • {c.term}</p>
              </div>
              <Badge variant="purple">{c.stage}</Badge>
            </div>
            <div className="space-y-2 text-xs mb-3">
              {c.domains.map((d, idx) => (
                <div key={idx} className="flex items-center justify-between p-2 rounded bg-slate-50 border border-slate-200">
                  <span className="font-medium text-slate-800">{d.domain}</span>
                  <Badge variant={d.level === 'SKY' ? 'success' : 'info'}>{d.level}</Badge>
                </div>
              ))}
            </div>
            {c.teacherReflection && <p className="text-xs text-slate-700"><strong>Teacher:</strong> {c.teacherReflection}</p>}
            {c.parentReflection && <p className="text-xs text-slate-700 mt-1"><strong>Parent:</strong> {c.parentReflection}</p>}
          </Card>
        ))}
      </div>
    </div>
  );
}
