'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Card, PageHeader } from '@/components/ui/Primitives';
import { LIFE_TABS } from '../_tabs';

interface FoodMenuItem {
  id: string;
  day: string;
  breakfast: string;
  lunch: string;
  snack: string;
}

export default function FoodMenuPage() {
  const { activeSchool } = useAuth();
  const [menu, setMenu] = useState<FoodMenuItem[]>([]);

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{ menu: FoodMenuItem[] }>('/campus-life/food-menu', {
      schoolId: activeSchool.id,
    });
    setMenu(res.menu);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div>
      <PageHeader
        title="Mid-Day Meal & Snack Menu"
        description="Daily nutrition schedule for primary students."
      />
      <SectionTabs tabs={LIFE_TABS} />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {menu.map((m) => (
          <Card key={m.id} className="p-4">
            <h4 className="text-sm font-semibold text-slate-900 pb-2 border-b border-slate-100">
              {m.day}
            </h4>
            <div className="mt-2.5 space-y-1.5 text-xs text-slate-600">
              <p><strong className="text-slate-800">Breakfast:</strong> {m.breakfast}</p>
              <p><strong className="text-slate-800">Lunch:</strong> {m.lunch}</p>
              <p><strong className="text-slate-800">Fruit / Snack:</strong> {m.snack}</p>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
