'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Card, PageHeader } from '@/components/ui/Primitives';
import { ACADEMICS_TABS } from '../_tabs';

interface LessonPlan {
  id: string;
  className: string;
  section: string;
  subject: string;
  startDate: string;
  endDate: string;
  noOfPeriods: number;
  topic: string;
  description: string;
  status: string;
  staff: { name: string };
}

export default function LessonPlansPage() {
  const { activeSchool } = useAuth();
  const [plans, setPlans] = useState<LessonPlan[]>([]);

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{ lessonPlans: LessonPlan[] }>('/academics/lesson-plans', {
      schoolId: activeSchool.id,
    });
    setPlans(res.lessonPlans);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div>
      <PageHeader
        title="Teacher Lesson Plans"
        description="Topic and period-wise teaching plans."
      />
      <SectionTabs tabs={ACADEMICS_TABS} />

      <div className="space-y-3">
        {plans.map((lp) => (
          <Card key={lp.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Badge variant="info">{lp.className}-{lp.section}</Badge>
                <Badge variant="default">{lp.subject}</Badge>
                <Badge variant="default">{lp.noOfPeriods} Periods</Badge>
              </div>
              <h4 className="text-sm font-semibold text-slate-900 mt-1.5">{lp.topic}</h4>
              <p className="text-xs text-slate-600 mt-0.5">{lp.description}</p>
              <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
                Teacher: {lp.staff.name} • {lp.startDate} to {lp.endDate}
              </p>
            </div>
            <Badge variant={lp.status === 'VERIFIED' ? 'success' : 'warning'}>{lp.status}</Badge>
          </Card>
        ))}
      </div>
    </div>
  );
}
