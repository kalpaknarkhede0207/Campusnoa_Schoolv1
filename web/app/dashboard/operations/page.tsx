'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Check, X } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Button, Card, PageHeader } from '@/components/ui/Primitives';
import { OPS_TABS } from './_tabs';

interface LeaveItem {
  id: string;
  applicantName: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: string;
  student?: { className: string; section: string; scholarNo: string };
}

export default function LeavesPage() {
  const { activeSchool } = useAuth();
  const [leaves, setLeaves] = useState<LeaveItem[]>([]);

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{ leaves: LeaveItem[] }>('/operations/leaves', {
      schoolId: activeSchool.id,
    });
    setLeaves(res.leaves);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAction = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    await apiFetch(`/operations/leaves/${id}`, {
      method: 'PATCH',
      schoolId: activeSchool?.id,
      body: JSON.stringify({ status }),
    });
    loadData();
  };

  return (
    <div>
      <PageHeader
        title="Leave Applications"
        description="Approve or reject student leave requests."
      />
      <SectionTabs tabs={OPS_TABS} />

      <div className="space-y-3">
        {leaves.map((l) => (
          <Card key={l.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-semibold text-slate-900">{l.applicantName}</h4>
                {l.student && (
                  <Badge variant="info">
                    {l.student.className}-{l.student.section} (#{l.student.scholarNo})
                  </Badge>
                )}
                <Badge
                  variant={
                    l.status === 'APPROVED' ? 'success' : l.status === 'REJECTED' ? 'danger' : 'warning'
                  }
                >
                  {l.status}
                </Badge>
              </div>
              <p className="text-xs text-slate-600 mt-1">{l.reason}</p>
              <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
                {l.startDate} to {l.endDate}
              </p>
            </div>
            {l.status === 'PENDING' && (
              <div className="flex gap-2">
                <Button size="sm" onClick={() => handleAction(l.id, 'APPROVED')}>
                  <Check className="w-3.5 h-3.5" /> Approve
                </Button>
                <Button size="sm" variant="danger" onClick={() => handleAction(l.id, 'REJECTED')}>
                  <X className="w-3.5 h-3.5" /> Reject
                </Button>
              </div>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
