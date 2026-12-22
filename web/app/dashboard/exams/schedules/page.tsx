'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Card, PageHeader } from '@/components/ui/Primitives';
import { EXAM_TABS } from '../_tabs';

interface ExamSchedule {
  id: string;
  examTitle: string;
  className: string;
  papers: { subject: string; date: string; day: string; startTime: string; endTime: string; maxMarks: number }[];
}

export default function ExamSchedulesPage() {
  const { activeSchool } = useAuth();
  const [schedules, setSchedules] = useState<ExamSchedule[]>([]);

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{ schedules: ExamSchedule[] }>('/exams/schedules', {
      schoolId: activeSchool.id,
    });
    setSchedules(res.schedules);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div>
      <PageHeader
        title="Exam Date Sheets"
        description="Assessment schedules and exam dates for primary classes."
      />
      <SectionTabs tabs={EXAM_TABS} />

      {schedules.length === 0 ? (
        <Card className="p-6 text-xs text-slate-500 text-center">
          No exam schedules published yet.
        </Card>
      ) : (
        <div className="space-y-4">
          {schedules.map((sch) => (
            <Card key={sch.id} className="p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900">{sch.examTitle}</h3>
                <Badge variant="info">Class {sch.className}</Badge>
              </div>
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2">Date</th>
                    <th className="py-2">Day</th>
                    <th className="py-2">Subject</th>
                    <th className="py-2">Time</th>
                    <th className="py-2 text-right">Max Marks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {sch.papers.map((p, idx) => (
                    <tr key={idx}>
                      <td className="py-2">{p.date}</td>
                      <td className="py-2">{p.day}</td>
                      <td className="py-2 font-medium text-slate-900">{p.subject}</td>
                      <td className="py-2">{p.startTime} - {p.endTime}</td>
                      <td className="py-2 text-right">{p.maxMarks}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
