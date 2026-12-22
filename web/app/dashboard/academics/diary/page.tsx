'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Button, Card, PageHeader } from '@/components/ui/Primitives';
import { ACADEMICS_TABS } from '../_tabs';

interface DiaryEntry {
  id: string;
  date: string;
  className: string;
  section: string;
  subject: string;
  periodsDone: number;
  topicsCovered: string;
  status: string;
  verifiedBy?: string;
  staff: { name: string };
}

export default function TeacherDiaryPage() {
  const { activeSchool } = useAuth();
  const [diaries, setDiaries] = useState<DiaryEntry[]>([]);

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{ diaries: DiaryEntry[] }>('/academics/diaries', {
      schoolId: activeSchool.id,
    });
    setDiaries(res.diaries);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleVerify = async (id: string) => {
    await apiFetch(`/academics/diaries/${id}/verify`, {
      method: 'PATCH',
      schoolId: activeSchool?.id,
    });
    loadData();
  };

  return (
    <div>
      <PageHeader
        title="Teacher Diary Verification"
        description="Review and verify daily classroom teaching entries."
      />
      <SectionTabs tabs={ACADEMICS_TABS} />

      <div className="space-y-3">
        {diaries.map((d) => (
          <Card key={d.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-slate-900">{d.staff.name}</span>
                <Badge variant="info">{d.className}-{d.section} • {d.subject}</Badge>
              </div>
              <p className="text-xs text-slate-700 mt-1">{d.topicsCovered}</p>
              <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
                Date: {d.date} • Periods: {d.periodsDone}
              </p>
            </div>
            <div>
              {d.status === 'VERIFIED' ? (
                <Badge variant="success">
                  <CheckCircle2 className="w-3 h-3 mr-1" /> Verified ({d.verifiedBy})
                </Badge>
              ) : (
                <Button size="sm" onClick={() => handleVerify(d.id)}>
                  Verify Entry
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
