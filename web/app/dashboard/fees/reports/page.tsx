'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Download, Plus } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Button, Card, PageHeader } from '@/components/ui/Primitives';
import { StudentPicker } from '@/components/ui/StudentPicker';
import { FEE_TABS } from '../_tabs';

interface Voucher {
  id: string;
  voucherNo: string;
  date: string;
  category: string;
  paidTo: string;
  amount: number;
  paymentMode: string;
}

interface Concession {
  id: string;
  studentId: string;
  headName: string;
  discountType: string;
  amount: number;
  reason: string;
  approvedBy: string;
}

export default function FeeReportsAndDaybookPage() {
  const { activeSchool } = useAuth();
  const [groupBy, setGroupBy] = useState<'class' | 'mode' | 'defaulters'>('class');
  const [reportRows, setReportRows] = useState<{ label: string; count: number; total: number }[]>([]);
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [summary, setSummary] = useState({ totalIncome: 0, totalExpense: 0, netCashflow: 0 });
  const [concessions, setConcessions] = useState<Concession[]>([]);

  const [vForm, setVForm] = useState({ category: 'Utilities & Maintenance', paidTo: '', amount: 1500, paymentMode: 'CASH' as 'CASH' | 'UPI' });
  const [cForm, setCForm] = useState({ studentId: '', headName: 'Tuition Fee', amount: 1000, reason: '' });

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const [rRes, vRes, cRes] = await Promise.all([
      apiFetch<{ rows: typeof reportRows }>(`/fees/reports?groupBy=${groupBy}`, { schoolId: activeSchool.id }),
      apiFetch<{ vouchers: Voucher[]; summary: typeof summary }>('/fees/vouchers', { schoolId: activeSchool.id }),
      apiFetch<{ concessions: Concession[] }>('/fees/concessions', { schoolId: activeSchool.id }),
    ]);
    setReportRows(rRes.rows);
    setVouchers(vRes.vouchers);
    setSummary(vRes.summary);
    setConcessions(cRes.concessions);
  }, [activeSchool?.id, groupBy]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleTallyExport = async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{ csv: string }>('/fees/tally-export', { schoolId: activeSchool.id });
    const blob = new Blob([res.csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tally-daybook-${activeSchool.code}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAddVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/fees/vouchers', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify({ ...vForm, amount: Number(vForm.amount) }),
    });
    setVForm({ ...vForm, paidTo: '' });
    loadData();
  };

  const handleAddConcession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cForm.studentId) return;
    await apiFetch('/fees/concessions', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify({ ...cForm, amount: Number(cForm.amount) }),
    });
    setCForm({ ...cForm, reason: '' });
    loadData();
  };

  return (
    <div>
      <PageHeader
        title="Consolidated Finance Reports, Daybook & Concessions"
        description="Parameterized fee reports, expense vouchers, scholarships, and Tally CSV export."
        actions={
          <Button onClick={handleTallyExport}>
            <Download className="w-3.5 h-3.5" /> Export Tally Daybook CSV
          </Button>
        }
      />
      <SectionTabs tabs={FEE_TABS} />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5 tabular-nums text-xs">
        <Card className="p-4 border-t-2 border-t-emerald-600">
          <p className="text-[11px] font-semibold uppercase text-slate-500">Fee Receipts (Income)</p>
          <p className="text-xl font-semibold text-emerald-700 mt-1">₹{summary.totalIncome.toLocaleString('en-IN')}</p>
        </Card>
        <Card className="p-4 border-t-2 border-t-rose-600">
          <p className="text-[11px] font-semibold uppercase text-slate-500">Expense Vouchers</p>
          <p className="text-xl font-semibold text-rose-700 mt-1">₹{summary.totalExpense.toLocaleString('en-IN')}</p>
        </Card>
        <Card className="p-4 border-t-2 border-t-violet-600">
          <p className="text-[11px] font-semibold uppercase text-slate-500">Net Cashflow</p>
          <p className="text-xl font-semibold text-slate-900 mt-1">₹{summary.netCashflow.toLocaleString('en-IN')}</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs mb-5">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-900">Parameterized Fee Report</h2>
            <select
              value={groupBy}
              onChange={(e) => setGroupBy(e.target.value as typeof groupBy)}
              className="px-2.5 py-1.5 rounded border border-slate-300 bg-white"
            >
              <option value="class">Group by Class</option>
              <option value="mode">Group by Payment Mode</option>
              <option value="defaulters">Pending Defaulters</option>
            </select>
          </div>
          <div className="divide-y divide-slate-100 tabular-nums">
            {reportRows.map((r, i) => (
              <div key={i} className="py-2 flex justify-between">
                <span className="font-medium text-slate-800">{r.label}</span>
                <span className="font-semibold text-slate-900">₹{r.total.toLocaleString('en-IN')}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">Record Expense Voucher</h2>
          <form onSubmit={handleAddVoucher} className="grid grid-cols-2 gap-2.5 mb-4">
            <input
              required
              placeholder="Expense Category *"
              value={vForm.category}
              onChange={(e) => setVForm({ ...vForm, category: e.target.value })}
              className="px-2.5 py-1.5 rounded border border-slate-300"
            />
            <input
              required
              placeholder="Paid To (Vendor) *"
              value={vForm.paidTo}
              onChange={(e) => setVForm({ ...vForm, paidTo: e.target.value })}
              className="px-2.5 py-1.5 rounded border border-slate-300"
            />
            <input
              type="number"
              required
              value={vForm.amount}
              onChange={(e) => setVForm({ ...vForm, amount: Number(e.target.value) })}
              className="px-2.5 py-1.5 rounded border border-slate-300"
            />
            <Button type="submit" size="sm"><Plus className="w-3.5 h-3.5" /> Add Voucher</Button>
          </form>
          <div className="divide-y divide-slate-100 tabular-nums">
            {vouchers.map((v) => (
              <div key={v.id} className="py-2 flex justify-between">
                <span>
                  <span className="font-mono text-slate-500">{v.voucherNo}</span> • {v.paidTo} ({v.category})
                </span>
                <span className="font-semibold text-rose-700">₹{v.amount.toLocaleString('en-IN')}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="p-5 text-xs">
        <h2 className="text-sm font-semibold text-slate-900 mb-3">Concessions &amp; Scholarships</h2>
        <form onSubmit={handleAddConcession} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 mb-4 items-center">
          <div className="sm:col-span-2">
            <StudentPicker
              value={cForm.studentId}
              showClassFilter={false}
              placeholder="Search student for concession..."
              onSelect={(id) => setCForm({ ...cForm, studentId: id })}
            />
          </div>
          <input
            type="number"
            required
            placeholder="Discount ₹"
            value={cForm.amount}
            onChange={(e) => setCForm({ ...cForm, amount: Number(e.target.value) })}
            className="px-2.5 py-1.5 rounded border border-slate-300"
          />
          <input
            required
            placeholder="Reason (Sibling / RTE / Merit) *"
            value={cForm.reason}
            onChange={(e) => setCForm({ ...cForm, reason: e.target.value })}
            className="px-2.5 py-1.5 rounded border border-slate-300"
          />
          <Button type="submit" size="sm" variant="outline">Grant Concession</Button>
        </form>
        <div className="divide-y divide-slate-100 tabular-nums">
          {concessions.map((c) => (
            <div key={c.id} className="py-2 flex justify-between items-center">
              <span>{c.reason} ({c.headName}) — Approved by {c.approvedBy}</span>
              <Badge variant="purple">₹{c.amount.toLocaleString('en-IN')} OFF</Badge>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
