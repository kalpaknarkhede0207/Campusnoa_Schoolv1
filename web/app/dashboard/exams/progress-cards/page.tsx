'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Button, Card, PageHeader } from '@/components/ui/Primitives';
import { EXAM_TABS } from '../_tabs';

interface ProgressCard {
  id: string;
  examName: string;
  session: string;
  totalMarks: number;
  obtainedMarks: number;
  percentage: number;
  overallGrade: string;
  student: {
    firstName: string;
    lastName: string;
    scholarNo: string;
    className: string;
    section: string;
  };
}

export default function ProgressCardsPage() {
  const { activeSchool } = useAuth();
  const [cards, setCards] = useState<ProgressCard[]>([]);
  const [rankSort, setRankSort] = useState(false);

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{ progressCards: ProgressCard[] }>('/exams/progress-cards', {
      schoolId: activeSchool.id,
    });
    setCards(res.progressCards);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const orderedCards = rankSort
    ? [...cards].sort((a, b) => b.percentage - a.percentage)
    : cards;

  return (
    <div>
      <PageHeader
        title="Student Progress Cards & Class Ranking"
        description="Academic marks, co-scholastic habits, and merit ranking."
        actions={
          <Button variant={rankSort ? 'primary' : 'outline'} size="sm" onClick={() => setRankSort((r) => !r)}>
            {rankSort ? 'Showing Merit Rank Order' : 'Sort by Class Rank'}
          </Button>
        }
      />
      <SectionTabs tabs={EXAM_TABS} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {orderedCards.map((card, idx) => (
          <Card key={card.id} className="p-4 flex items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                {rankSort && <Badge variant="purple">Rank #{idx + 1}</Badge>}
                <span className="text-sm font-semibold text-slate-900">
                  {card.student.firstName} {card.student.lastName}
                </span>
                <Badge variant="info">{card.student.className}-{card.student.section}</Badge>
              </div>
              <p className="text-xs text-slate-500 mt-1 tabular-nums">
                {card.examName} ({card.session}) • Scholar #{card.student.scholarNo}
              </p>
              <p className="text-xs font-semibold text-slate-800 mt-1.5 tabular-nums">
                {card.obtainedMarks}/{card.totalMarks} ({card.percentage}%) • Grade {card.overallGrade}
              </p>
            </div>
            <Link
              href={`/dashboard/exams/progress-cards/${card.id}`}
              className="px-3 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 shrink-0"
            >
              Open &amp; Print
            </Link>
          </Card>
        ))}
      </div>
    </div>
  );
}
