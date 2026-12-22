'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { Badge, Button, Card, PageHeader } from '@/components/ui/Primitives';

interface RequestsData {
  leaves: { id: string; startDate: string; endDate: string; reason: string; status: string }[];
  gatePasses: { id: string; passNumber: string; pickupPin?: string; accompaniedBy: string; pickupDate: string; pickupTime: string; status: string }[];
  certificates: { id: string; certificateType: string; certificateNumber?: string; appliedDate: string; status: string }[];
}

export default function ParentRequestsPage() {
  const { activeSchool, activeStudentId } = useAuth();
  const [data, setData] = useState<RequestsData | null>(null);
  const [leaveForm, setLeaveForm] = useState({
    startDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    reason: '',
  });
  const [gpForm, setGpForm] = useState({
    relationWithStudent: 'Father',
    accompaniedBy: '',
    reason: '',
    pickupDate: new Date().toISOString().slice(0, 10),
    pickupTime: '01:00 PM',
  });
  const [certType, setCertType] = useState('Bonafide Certificate');

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<RequestsData>('/parent-portal/overview', {
      schoolId: activeSchool.id,
      studentId: activeStudentId || undefined,
    });
    setData(res);
  }, [activeSchool?.id, activeStudentId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/parent-portal/leaves', {
      method: 'POST',
      schoolId: activeSchool?.id,
      studentId: activeStudentId || undefined,
      body: JSON.stringify(leaveForm),
    });
    setLeaveForm({ ...leaveForm, reason: '' });
    loadData();
  };

  const handleGatePass = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/parent-portal/gate-passes', {
      method: 'POST',
      schoolId: activeSchool?.id,
      studentId: activeStudentId || undefined,
      body: JSON.stringify(gpForm),
    });
    setGpForm({ ...gpForm, accompaniedBy: '', reason: '' });
    loadData();
  };

  const handleCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/parent-portal/certificates', {
      method: 'POST',
      schoolId: activeSchool?.id,
      studentId: activeStudentId || undefined,
      body: JSON.stringify({ certificateType: certType }),
    });
    loadData();
  };

  return (
    <div>
      <PageHeader
        title="Leave Requests, Gate Pickup PIN & Certificates"
        description="Apply student leave, generate 4-digit security gate pickup PINs, and request school certificates."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">Request Gate Pass (4-Digit PIN)</h2>
          <form onSubmit={handleGatePass} className="space-y-2.5 mb-4">
            <input
              required
              placeholder="Accompanied By Name *"
              value={gpForm.accompaniedBy}
              onChange={(e) => setGpForm({ ...gpForm, accompaniedBy: e.target.value })}
              className="w-full px-3 py-2 rounded border border-slate-300"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                value={gpForm.relationWithStudent}
                onChange={(e) => setGpForm({ ...gpForm, relationWithStudent: e.target.value })}
                className="px-3 py-2 rounded border border-slate-300"
              />
              <input
                value={gpForm.pickupTime}
                onChange={(e) => setGpForm({ ...gpForm, pickupTime: e.target.value })}
                className="px-3 py-2 rounded border border-slate-300"
              />
            </div>
            <input
              required
              placeholder="Reason for early pickup *"
              value={gpForm.reason}
              onChange={(e) => setGpForm({ ...gpForm, reason: e.target.value })}
              className="w-full px-3 py-2 rounded border border-slate-300"
            />
            <Button type="submit" size="sm" className="w-full">Generate Pickup PIN</Button>
          </form>
          <div className="space-y-2">
            {data?.gatePasses.map((gp) => (
              <div key={gp.id} className="p-2.5 rounded border border-slate-200 flex justify-between items-center tabular-nums">
                <div>
                  <p className="font-semibold">{gp.accompaniedBy}</p>
                  <p className="text-[11px] text-slate-500">{gp.pickupDate} • {gp.pickupTime}</p>
                </div>
                <div className="text-right">
                  {gp.pickupPin && <p className="font-mono font-bold text-blue-700 text-sm">PIN {gp.pickupPin}</p>}
                  <Badge variant={gp.status === 'APPROVED' ? 'success' : 'warning'}>{gp.status}</Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">Apply Student Leave</h2>
          <form onSubmit={handleLeave} className="space-y-2.5 mb-4">
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={leaveForm.startDate}
                onChange={(e) => setLeaveForm({ ...leaveForm, startDate: e.target.value })}
                className="px-2.5 py-2 rounded border border-slate-300"
              />
              <input
                type="date"
                value={leaveForm.endDate}
                onChange={(e) => setLeaveForm({ ...leaveForm, endDate: e.target.value })}
                className="px-2.5 py-2 rounded border border-slate-300"
              />
            </div>
            <input
              required
              placeholder="Leave reason *"
              value={leaveForm.reason}
              onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })}
              className="w-full px-3 py-2 rounded border border-slate-300"
            />
            <Button type="submit" size="sm" className="w-full">Submit Leave</Button>
          </form>
          <div className="space-y-2">
            {data?.leaves.map((l) => (
              <div key={l.id} className="p-2.5 rounded border border-slate-200 flex justify-between items-center">
                <div>
                  <p className="font-medium">{l.reason}</p>
                  <p className="text-[11px] text-slate-500 tabular-nums">{l.startDate}–{l.endDate}</p>
                </div>
                <Badge variant={l.status === 'APPROVED' ? 'success' : 'warning'}>{l.status}</Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">Certificate Requests</h2>
          <form onSubmit={handleCertificate} className="space-y-2.5 mb-4">
            <select
              value={certType}
              onChange={(e) => setCertType(e.target.value)}
              className="w-full px-3 py-2 rounded border border-slate-300 bg-white"
            >
              <option value="Bonafide Certificate">Bonafide Certificate</option>
              <option value="Fee Paid Statement">Fee Paid Statement</option>
              <option value="Transfer Certificate">Transfer Certificate</option>
            </select>
            <Button type="submit" size="sm" variant="outline" className="w-full">Apply Certificate</Button>
          </form>
          <div className="space-y-2">
            {data?.certificates.map((c) => (
              <div key={c.id} className="p-2.5 rounded border border-slate-200 flex justify-between items-center">
                <div>
                  <p className="font-medium">{c.certificateType}</p>
                  <p className="text-[11px] text-slate-500">{c.certificateNumber || c.appliedDate}</p>
                </div>
                <Badge variant={c.status === 'ISSUED' ? 'success' : 'info'}>{c.status}</Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
