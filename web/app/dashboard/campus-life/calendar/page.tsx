'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Card, PageHeader } from '@/components/ui/Primitives';
import { LIFE_TABS } from '../_tabs';

interface CalendarEvent {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  type: string;
  description?: string;
}

export default function CalendarPage() {
  const { activeSchool } = useAuth();
  const [calendar, setCalendar] = useState<CalendarEvent[]>([]);

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{ calendar: CalendarEvent[] }>('/campus-life/calendar', {
      schoolId: activeSchool.id,
    });
    setCalendar(res.calendar);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div>
      <PageHeader
        title="Academic Calendar"
        description="Session holidays, exams, and school events."
      />
      <SectionTabs tabs={LIFE_TABS} />

      <div className="space-y-3">
        {calendar.map((ev) => (
          <Card key={ev.id} className="p-4 flex items-start justify-between gap-4">
            <div>
              <h4 className="text-sm font-semibold text-slate-900">{ev.title}</h4>
              <p className="text-xs text-slate-600 mt-0.5">{ev.description}</p>
              <p className="text-xs font-mono text-blue-700 mt-1 tabular-nums">
                {ev.startDate} to {ev.endDate}
              </p>
            </div>
            <Badge variant={ev.type === 'VACATION' || ev.type === 'HOLIDAY' ? 'warning' : 'info'}>
              {ev.type}
            </Badge>
          </Card>
        ))}
      </div>
    </div>
  );
}
