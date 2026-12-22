'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Cpu, Printer } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Button, Card, Modal, PageHeader } from '@/components/ui/Primitives';
import { STAFF_TABS } from '../_tabs';

interface PayrollRecord {
  id: string;
  month: string;
  staffId: string;
  staffName: string;
  basicSalary: number;
  allowances: number;
  deductions: number;
  netPay: number;
  status: string;
  paidDate?: string;
}

export default function PrincipalPayrollPage() {
  const { activeSchool } = useAuth();
  const [records, setRecords] = useState<PayrollRecord[]>([]);
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [running, setRunning] = useState(false);
  const [jobMsg, setJobMsg] = useState('');
  const [payslipTarget, setPayslipTarget] = useState<PayrollRecord | null>(null);

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{ records: PayrollRecord[] }>('/principal/payroll', {
      schoolId: activeSchool.id,
    });
    setRecords(res.records);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleComputePayroll = async () => {
    if (!activeSchool?.id) return;
    setRunning(true);
    setJobMsg('');
    try {
      const res = await apiFetch<{ job: { id: string; status: string } }>('/jobs/payroll-batch', {
        method: 'POST',
        schoolId: activeSchool.id,
        body: JSON.stringify({ month }),
      });
      setJobMsg(`Queued payroll job ${res.job.id} in Node worker pool. Refreshing register...`);
      setTimeout(() => {
        loadData();
      }, 1500);
    } finally {
      setRunning(false);
    }
  };

  const formatInr = (val?: number) => `₹${Number(val ?? 0).toLocaleString('en-IN')}`;
  const totalNet = records.reduce((s, r) => s + Number(r.netPay ?? 0), 0);
  const estPf = Math.round(records.reduce((s, r) => s + Number(r.basicSalary ?? 0) * 0.12, 0));

  return (
    <div>
      <PageHeader
        title="Staff Payroll, Payslips & PF/TDS Summary"
        description="Worker-thread computed monthly salaries, allowances, statutory deductions, and printable payslips."
        actions={
          <div className="flex items-center gap-2">
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="px-2.5 py-1.5 rounded-md border border-slate-300 text-xs bg-white tabular-nums"
            />
            <Button onClick={handleComputePayroll} disabled={running}>
              <Cpu className="w-3.5 h-3.5" />
              {running ? 'Queuing...' : 'Run Monthly Payroll'}
            </Button>
          </div>
        }
      />
      <SectionTabs tabs={STAFF_TABS} />

      {records.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4 tabular-nums text-xs">
          <Card className="p-3.5 border-t-2 border-t-emerald-600">
            <p className="text-[11px] uppercase font-semibold text-slate-500">Total Net Disbursement</p>
            <p className="text-lg font-semibold text-slate-900 mt-0.5">{formatInr(totalNet)}</p>
          </Card>
          <Card className="p-3.5 border-t-2 border-t-indigo-600">
            <p className="text-[11px] uppercase font-semibold text-slate-500">Est. EPF Contribution (12%)</p>
            <p className="text-lg font-semibold text-slate-900 mt-0.5">{formatInr(estPf)}</p>
          </Card>
          <Card className="p-3.5 border-t-2 border-t-violet-600">
            <p className="text-[11px] uppercase font-semibold text-slate-500">Payslips Generated</p>
            <p className="text-lg font-semibold text-slate-900 mt-0.5">{records.length}</p>
          </Card>
        </div>
      )}

      {jobMsg && (
        <Card className="p-3 mb-4 bg-blue-50 border-blue-200 text-xs text-blue-800">
          {jobMsg}
        </Card>
      )}

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase text-slate-500">
                <th className="px-4 py-3">Month</th>
                <th className="px-4 py-3">Staff Member</th>
                <th className="px-4 py-3 text-right">Basic Salary</th>
                <th className="px-4 py-3 text-right">Allowances</th>
                <th className="px-4 py-3 text-right">Deductions</th>
                <th className="px-4 py-3 text-right">Net Pay</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Payslip</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {records.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                    No payroll records generated yet. Click &ldquo;Run Monthly Payroll&rdquo; above.
                  </td>
                </tr>
              ) : (
                records.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-800">{r.month}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{r.staffName}</td>
                    <td className="px-4 py-3 text-right">{formatInr(r.basicSalary)}</td>
                    <td className="px-4 py-3 text-right text-slate-600">{formatInr(r.allowances)}</td>
                    <td className="px-4 py-3 text-right text-rose-700">{formatInr(r.deductions)}</td>
                    <td className="px-4 py-3 text-right font-semibold text-emerald-700">{formatInr(r.netPay)}</td>
                    <td className="px-4 py-3">
                      <Badge variant={r.status === 'PAID' ? 'success' : 'info'}>{r.status}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button size="sm" variant="outline" onClick={() => setPayslipTarget(r)}>
                        <Printer className="w-3 h-3" /> Payslip
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={Boolean(payslipTarget)} onClose={() => setPayslipTarget(null)} title="Monthly Salary Payslip">
        {payslipTarget && (
          <div className="space-y-3 text-xs tabular-nums">
            <div className="border-b border-slate-200 pb-2">
              <p className="text-sm font-semibold text-slate-900">{activeSchool?.name}</p>
              <p className="text-slate-500">Salary Slip • Month {payslipTarget.month}</p>
            </div>
            <p><span className="font-medium">Employee:</span> {payslipTarget.staffName}</p>
            <div className="border border-slate-200 rounded p-3 space-y-1.5">
              <div className="flex justify-between"><span>Basic Salary:</span><span>{formatInr(payslipTarget.basicSalary)}</span></div>
              <div className="flex justify-between"><span>Allowances:</span><span>{formatInr(payslipTarget.allowances)}</span></div>
              <div className="flex justify-between text-rose-700"><span>Deductions (PF/Absent):</span><span>-{formatInr(payslipTarget.deductions)}</span></div>
              <div className="flex justify-between font-bold text-emerald-700 border-t border-slate-200 pt-1.5 text-sm">
                <span>Net Payable:</span>
                <span>{formatInr(payslipTarget.netPay)}</span>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button size="sm" onClick={() => window.print()}>Print Payslip</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
