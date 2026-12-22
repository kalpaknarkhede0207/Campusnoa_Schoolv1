'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Card, PageHeader } from '@/components/ui/Primitives';
import { EXAM_TABS } from '../_tabs';

interface OnlineExam {
  id: string;
  title: string;
  className: string;
  subject: string;
  date: string;
  durationMinutes: number;
  totalMarks: number;
  _count: { submissions: number };
}

export default function OnlineExamsPage() {
  const { activeSchool } = useAuth();
  const [exams, setExams] = useState<OnlineExam[]>([]);

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{ exams: OnlineExam[] }>('/exams/online', {
      schoolId: activeSchool.id,
    });
    setExams(res.exams);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div>
      <PageHeader
        title="Online School Quizzes"
        description="Multiple-choice practice quizzes for classes 1st to 10th."
      />
      <SectionTabs tabs={EXAM_TABS} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {exams.map((ex) => (
          <Card key={ex.id} className="p-4">
            <div className="flex gap-2">
              <Badge variant="info">Class {ex.className}</Badge>
              <Badge variant="default">{ex.subject}</Badge>
            </div>
            <h3 className="text-sm font-semibold text-slate-900 mt-2">{ex.title}</h3>
            <div className="mt-3 pt-2.5 border-t border-slate-100 flex justify-between text-xs text-slate-500 tabular-nums">
              <span>{ex.date} • {ex.durationMinutes} mins</span>
              <span>Marks: {ex.totalMarks} • Attempts: {ex._count.submissions}</span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
