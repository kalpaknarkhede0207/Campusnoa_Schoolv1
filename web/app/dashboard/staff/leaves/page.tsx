'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Button, Card, PageHeader } from '@/components/ui/Primitives';
import { STAFF_TABS } from '../_tabs';

interface StaffLeave {
  id: string;
  staffName: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewedBy?: string;
}

interface LeaveBalance {
  id: string;
  staffId: string;
  leaveType: string;
  allocatedDays: number;
  usedDays: number;
}

interface StaffMember {
  id: string;
  name: string;
  employeeCode: string;
}

interface EmpGatePass {
  id: string;
  staffName: string;
  employeeCode: string;
  date: string;
  outTime: string;
  expectedReturnTime: string;
  actualReturnTime?: string;
  purpose: string;
  status: string;
}

export default function PrincipalStaffLeavesPage() {
  const { activeSchool } = useAuth();
  const [leaves, setLeaves] = useState<StaffLeave[]>([]);
  const [balances, setBalances] = useState<LeaveBalance[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [gatePasses, setGatePasses] = useState<EmpGatePass[]>([]);
  const [quotaForm, setQuotaForm] = useState({ staffId: '', leaveType: 'CL' as 'CL' | 'EL' | 'SL', allocatedDays: 12 });
  const [gpForm, setGpForm] = useState({ staffId: '', outTime: '11:30', expectedReturnTime: '13:00', purpose: '' });

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const [res, bRes, gRes] = await Promise.all([
      apiFetch<{ leaves: StaffLeave[] }>('/principal/staff-leaves', { schoolId: activeSchool.id }),
      apiFetch<{ balances: LeaveBalance[]; staff: StaffMember[] }>('/staff/leave-balances', { schoolId: activeSchool.id }),
      apiFetch<{ gatePasses: EmpGatePass[] }>('/staff/gate-passes', { schoolId: activeSchool.id }),
    ]);
    setLeaves(res.leaves);
    setBalances(bRes.balances);
    setStaff(bRes.staff);
    setGatePasses(gRes.gatePasses);
    if (bRes.staff[0] && !quotaForm.staffId) {
      setQuotaForm((prev) => ({ ...prev, staffId: bRes.staff[0].id }));
      setGpForm((prev) => ({ ...prev, staffId: bRes.staff[0].id }));
    }
  }, [activeSchool?.id, quotaForm.staffId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAction = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    await apiFetch(`/principal/staff-leaves/${id}`, {
      method: 'PATCH',
      schoolId: activeSchool?.id,
      body: JSON.stringify({ status }),
    });
    loadData();
  };

  const handleSaveQuota = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quotaForm.staffId) return;
    await apiFetch('/staff/leave-balances', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify({ ...quotaForm, allocatedDays: Number(quotaForm.allocatedDays) }),
    });
    loadData();
  };

  const handleCreateGatePass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gpForm.staffId) return;
    await apiFetch('/staff/gate-passes', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify(gpForm),
    });
    setGpForm({ ...gpForm, purpose: '' });
    loadData();
  };

  const handleMarkReturned = async (id: string) => {
    await apiFetch(`/staff/gate-passes/${id}/return`, { method: 'PATCH', schoolId: activeSchool?.id });
    loadData();
  };

  const staffName = (id: string) => staff.find((s) => s.id === id)?.name || id;

  return (
    <div>
      <PageHeader
        title="Staff Leave Approvals"
        description="Approve or reject leave requests from teaching and non-teaching staff."
      />
      <SectionTabs tabs={STAFF_TABS} />

      <div className="space-y-3">
        {leaves.length === 0 ? (
          <Card className="p-8 text-center text-xs text-slate-500">
            No staff leave applications submitted.
          </Card>
        ) : (
          leaves.map((l) => (
            <Card key={l.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900">{l.staffName}</span>
                  <Badge variant="info">{l.leaveType}</Badge>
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
                  {l.reviewedBy ? ` • Reviewed by ${l.reviewedBy}` : ''}
                </p>
              </div>

              {l.status === 'PENDING' && (
                <div className="flex gap-2">
                  <Button size="sm" variant="primary" onClick={() => handleAction(l.id, 'APPROVED')}>
                    Approve
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => handleAction(l.id, 'REJECTED')}>
                    Reject
                  </Button>
                </div>
              )}
            </Card>
          ))
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mt-6">
        <Card className="p-5 text-xs">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">Annual Leave Quotas (CL / EL / SL)</h2>
          <form onSubmit={handleSaveQuota} className="grid grid-cols-1 sm:grid-cols-4 gap-2 mb-4">
            <select value={quotaForm.staffId} onChange={(e) => setQuotaForm({ ...quotaForm, staffId: e.target.value })} className="sm:col-span-2 px-2.5 py-2 rounded border border-slate-300 bg-white">
              {staff.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.employeeCode})</option>)}
            </select>
            <select value={quotaForm.leaveType} onChange={(e) => setQuotaForm({ ...quotaForm, leaveType: e.target.value as 'CL' | 'EL' | 'SL' })} className="px-2.5 py-2 rounded border border-slate-300 bg-white">
              <option value="CL">CL</option>
              <option value="EL">EL</option>
              <option value="SL">SL</option>
            </select>
            <div className="flex gap-1.5">
              <input type="number" min={0} max={60} value={quotaForm.allocatedDays} onChange={(e) => setQuotaForm({ ...quotaForm, allocatedDays: Number(e.target.value) })} className="w-16 px-2 py-2 rounded border border-slate-300" />
              <Button type="submit" size="sm">Set</Button>
            </div>
          </form>
          <div className="divide-y divide-slate-100 tabular-nums">
            {balances.map((b) => (
              <div key={b.id} className="py-2 flex justify-between items-center">
                <span className="font-medium text-slate-800">{staffName(b.staffId)} • <Badge variant="info">{b.leaveType}</Badge></span>
                <span className="text-slate-600">Used {b.usedDays} / {b.allocatedDays} (Rem: <strong>{Math.max(0, b.allocatedDays - b.usedDays)}</strong>)</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5 text-xs">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">Employee Gate Pass</h2>
          <form onSubmit={handleCreateGatePass} className="grid grid-cols-1 sm:grid-cols-4 gap-2 mb-4">
            <select value={gpForm.staffId} onChange={(e) => setGpForm({ ...gpForm, staffId: e.target.value })} className="sm:col-span-2 px-2.5 py-2 rounded border border-slate-300 bg-white">
              {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <input required placeholder="Out (11:30)" value={gpForm.outTime} onChange={(e) => setGpForm({ ...gpForm, outTime: e.target.value })} className="px-2.5 py-2 rounded border border-slate-300" />
            <input required placeholder="Return (13:00)" value={gpForm.expectedReturnTime} onChange={(e) => setGpForm({ ...gpForm, expectedReturnTime: e.target.value })} className="px-2.5 py-2 rounded border border-slate-300" />
            <input required placeholder="Purpose (Bank / Official) *" value={gpForm.purpose} onChange={(e) => setGpForm({ ...gpForm, purpose: e.target.value })} className="sm:col-span-3 px-2.5 py-2 rounded border border-slate-300" />
            <Button type="submit" size="sm">Issue Pass</Button>
          </form>
          <div className="divide-y divide-slate-100 tabular-nums">
            {gatePasses.map((g) => (
              <div key={g.id} className="py-2 flex justify-between items-center">
                <div>
                  <p className="font-semibold text-slate-900">{g.staffName} ({g.employeeCode})</p>
                  <p className="text-slate-500">{g.date} • Out {g.outTime} • {g.purpose}</p>
                </div>
                {g.status === 'OUT' ? (
                  <Button size="sm" variant="outline" onClick={() => handleMarkReturned(g.id)}>Mark Returned</Button>
                ) : (
                  <Badge variant="success">RETURNED {g.actualReturnTime || ''}</Badge>
                )}
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
