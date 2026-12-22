'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Button, Card, PageHeader } from '@/components/ui/Primitives';
import { OPS_TABS } from '../_tabs';

interface GatePassItem {
  id: string;
  relationWithStudent: string;
  accompaniedBy: string;
  reason: string;
  pickupDate: string;
  pickupTime: string;
  status: string;
  student: { firstName: string; lastName: string; className: string; section: string };
}

export default function GatePassesPage() {
  const { activeSchool } = useAuth();
  const [gatePasses, setGatePasses] = useState<GatePassItem[]>([]);

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{ gatePasses: GatePassItem[] }>('/operations/gate-passes', {
      schoolId: activeSchool.id,
    });
    setGatePasses(res.gatePasses);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAction = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    await apiFetch(`/operations/gate-passes/${id}`, {
      method: 'PATCH',
      schoolId: activeSchool?.id,
      body: JSON.stringify({ status }),
    });
    loadData();
  };

  return (
    <div>
      <PageHeader
        title="Child Pickup Gate Passes"
        description="Verify parent and guardian authorization for early school exit."
      />
      <SectionTabs tabs={OPS_TABS} />

      <div className="space-y-3">
        {gatePasses.map((g) => (
          <Card key={g.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-semibold text-slate-900">
                  {g.student.firstName} {g.student.lastName} ({g.student.className}-{g.student.section})
                </h4>
                <Badge
                  variant={
                    g.status === 'APPROVED' ? 'success' : g.status === 'REJECTED' ? 'danger' : 'warning'
                  }
                >
                  {g.status}
                </Badge>
              </div>
              <p className="text-xs text-slate-600 mt-1">
                Authorized Guardian: <strong>{g.accompaniedBy}</strong> ({g.relationWithStudent}) • {g.reason}
              </p>
              <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
                Pickup: {g.pickupDate} at {g.pickupTime}
              </p>
            </div>
            {g.status === 'PENDING' && (
              <div className="flex gap-2">
                <Button size="sm" onClick={() => handleAction(g.id, 'APPROVED')}>
                  Approve Exit
                </Button>
                <Button size="sm" variant="danger" onClick={() => handleAction(g.id, 'REJECTED')}>
                  Deny
                </Button>
              </div>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
