'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Card, PageHeader } from '@/components/ui/Primitives';
import { EXAM_TABS } from './_tabs';

interface TimetableSlot {
  id: string;
  className: string;
  section: string;
  day: string;
  periodNumber: number;
  startTime: string;
  endTime: string;
  subject: string;
  teacherName: string;
}

export default function TimetablePage() {
  const { activeSchool } = useAuth();
  const [slots, setSlots] = useState<TimetableSlot[]>([]);

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{ slots: TimetableSlot[] }>('/exams/timetable', {
      schoolId: activeSchool.id,
    });
    setSlots(res.slots);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div>
      <PageHeader
        title="Weekly Class Timetable"
        description="Period-wise class schedule for Nursery to 10th Standard."
      />
      <SectionTabs tabs={EXAM_TABS} />

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
                <th className="px-4 py-3">Class</th>
                <th className="px-4 py-3">Day &amp; Period</th>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">Subject</th>
                <th className="px-4 py-3">Teacher</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {slots.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3"><Badge variant="info">{s.className}-{s.section}</Badge></td>
                  <td className="px-4 py-3 font-medium">{s.day} • Period {s.periodNumber}</td>
                  <td className="px-4 py-3 text-slate-500 tabular-nums">{s.startTime} - {s.endTime}</td>
                  <td className="px-4 py-3 font-semibold text-slate-900">{s.subject}</td>
                  <td className="px-4 py-3 text-slate-600">{s.teacherName}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
