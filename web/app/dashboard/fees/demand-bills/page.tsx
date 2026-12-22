'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { PhoneCall, Printer } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SCHOOL_CLASSES, SECTIONS } from '@/lib/constants';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Button, Card, PageHeader } from '@/components/ui/Primitives';
import { StudentPicker } from '@/components/ui/StudentPicker';
import { FEE_TABS } from '../_tabs';

interface DemandBill {
  studentId: string;
  scholarNo: string;
  name: string;
  className: string;
  section: string;
  fatherName: string;
  fatherMobile: string;
  grossFee: number;
  discount: number;
  netPayable: number;
  paid: number;
  balance: number;
}

interface FollowupItem {
  id: string;
  dueAmount: number;
  callOutcome: string;
  nextFollowupDate?: string;
  remarks?: string;
  followedUpBy: string;
  student: { scholarNo: string; firstName: string; lastName: string; className: string; section: string; fatherMobile: string };
}

interface DeletedReceipt {
  id: string;
  receiptNo: string;
  netPaidAmount: number;
  paymentDate: string;
  status: string;
  remarks?: string;
  student: { scholarNo: string; firstName: string; lastName: string; className: string; section: string };
}

export default function DemandBillsAndFollowupPage() {
  const { activeSchool } = useAuth();
  const [tab, setTab] = useState<'bills' | 'followups' | 'deleted'>('bills');
  const [className, setClassName] = useState('Nursery');
  const [section, setSection] = useState('A');
  const [bills, setBills] = useState<DemandBill[]>([]);
  const [followups, setFollowups] = useState<FollowupItem[]>([]);
  const [deletedReceipts, setDeletedReceipts] = useState<DeletedReceipt[]>([]);
  const [fForm, setFForm] = useState({ studentId: '', dueAmount: 4000, callOutcome: 'Parent Promised Next Week', nextFollowupDate: '', remarks: '' });

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const [bRes, fRes, dRes] = await Promise.all([
      apiFetch<{ bills: DemandBill[] }>(`/fees/demand-bills?className=${encodeURIComponent(className)}&section=${encodeURIComponent(section)}`, { schoolId: activeSchool.id }),
      apiFetch<{ followups: FollowupItem[] }>('/fees/followups', { schoolId: activeSchool.id }),
      apiFetch<{ receipts: DeletedReceipt[] }>('/fees/deleted-receipts', { schoolId: activeSchool.id }),
    ]);
    setBills(bRes.bills);
    setFollowups(fRes.followups);
    setDeletedReceipts(dRes.receipts);
  }, [activeSchool?.id, className, section]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAddFollowup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fForm.studentId) return;
    await apiFetch('/fees/followups', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify({ ...fForm, dueAmount: Number(fForm.dueAmount) }),
    });
    setFForm({ studentId: '', dueAmount: 4000, callOutcome: 'Parent Promised Next Week', nextFollowupDate: '', remarks: '' });
    loadData();
  };

  return (
    <div>
      <PageHeader
        title="Demand Bills, Defaulter Follow-up & Deleted Receipts"
        description="Print class-wise fee demand notices, track defaulter parent calls, and audit refunded/cancelled receipts."
        actions={
          <Button onClick={() => window.print()} className="print:hidden">
            <Printer className="w-3.5 h-3.5" /> Print Demand Bills
          </Button>
        }
      />
      <div className="print:hidden">
        <SectionTabs tabs={FEE_TABS} />
        <div className="flex gap-2 mb-5">
          <button onClick={() => setTab('bills')} className={`px-3 py-1.5 rounded-md text-xs font-medium ${tab === 'bills' ? 'bg-blue-700 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
            Printable Demand Bills
          </button>
          <button onClick={() => setTab('followups')} className={`px-3 py-1.5 rounded-md text-xs font-medium ${tab === 'followups' ? 'bg-blue-700 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
            Defaulter Follow-up Log ({followups.length})
          </button>
          <button onClick={() => setTab('deleted')} className={`px-3 py-1.5 rounded-md text-xs font-medium ${tab === 'deleted' ? 'bg-blue-700 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
            Deleted / Refunded Receipts ({deletedReceipts.length})
          </button>
        </div>
      </div>

      {tab === 'bills' && (
        <>
          <Card className="p-3.5 mb-4 flex gap-3 items-center print:hidden">
            <select value={className} onChange={(e) => setClassName(e.target.value)} className="px-3 py-1.5 rounded border border-slate-300 text-xs bg-white">
              {SCHOOL_CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={section} onChange={(e) => setSection(e.target.value)} className="px-3 py-1.5 rounded border border-slate-300 text-xs bg-white">
              {SECTIONS.map((s) => <option key={s} value={s}>Section {s}</option>)}
            </select>
            <span className="text-xs text-slate-500">Showing {bills.filter((b) => b.balance > 0).length} pending demand bills</span>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {bills.filter((b) => b.balance > 0).map((b) => (
              <Card key={b.studentId} className="p-4 border-slate-300 break-inside-avoid text-xs">
                <div className="flex justify-between items-start border-b border-slate-200 pb-2 mb-2.5">
                  <div>
                    <p className="font-bold text-slate-900">{activeSchool?.name}</p>
                    <p className="text-slate-500">Fee Demand Notice • Session {activeSchool?.session}</p>
                  </div>
                  <Badge variant="danger">Due ₹{b.balance.toLocaleString('en-IN')}</Badge>
                </div>
                <p className="font-semibold text-slate-900">{b.name} (#{b.scholarNo}) — {b.className}-{b.section}</p>
                <p className="text-slate-500 mb-2">Father: {b.fatherName} ({b.fatherMobile})</p>
                <div className="grid grid-cols-4 gap-2 p-2 rounded bg-slate-50 border border-slate-200 tabular-nums">
                  <div><span className="text-slate-500 block">Gross</span><strong>₹{b.grossFee}</strong></div>
                  <div><span className="text-slate-500 block">Discount</span><strong>₹{b.discount}</strong></div>
                  <div><span className="text-slate-500 block">Paid</span><strong className="text-emerald-700">₹{b.paid}</strong></div>
                  <div><span className="text-slate-500 block">Balance</span><strong className="text-rose-700">₹{b.balance}</strong></div>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      {tab === 'followups' && (
        <Card className="p-5 text-xs">
          <h2 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-1.5">
            <PhoneCall className="w-4 h-4 text-blue-700" /> Log Defaulter Follow-up Call
          </h2>
          <form onSubmit={handleAddFollowup} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 mb-4 items-center">
            <div className="sm:col-span-2">
              <StudentPicker value={fForm.studentId} showClassFilter={false} placeholder="Search defaulter student..." onSelect={(id) => setFForm({ ...fForm, studentId: id })} />
            </div>
            <input type="number" required placeholder="Due ₹" value={fForm.dueAmount} onChange={(e) => setFForm({ ...fForm, dueAmount: Number(e.target.value) })} className="px-3 py-2 rounded border border-slate-300" />
            <Button type="submit" size="sm" disabled={!fForm.studentId}>Save Follow-up</Button>
            <input required placeholder="Call Outcome *" value={fForm.callOutcome} onChange={(e) => setFForm({ ...fForm, callOutcome: e.target.value })} className="sm:col-span-2 px-3 py-2 rounded border border-slate-300" />
            <input type="date" value={fForm.nextFollowupDate} onChange={(e) => setFForm({ ...fForm, nextFollowupDate: e.target.value })} className="px-3 py-2 rounded border border-slate-300" />
            <input placeholder="Remarks" value={fForm.remarks} onChange={(e) => setFForm({ ...fForm, remarks: e.target.value })} className="px-3 py-2 rounded border border-slate-300" />
          </form>
          <div className="divide-y divide-slate-100 tabular-nums">
            {followups.map((f) => (
              <div key={f.id} className="py-2.5 flex justify-between items-center">
                <div>
                  <p className="font-semibold text-slate-900">{f.student.firstName} {f.student.lastName} ({f.student.className}-{f.student.section}) • {f.student.fatherMobile}</p>
                  <p className="text-slate-500">{f.callOutcome} {f.nextFollowupDate ? `• Next: ${f.nextFollowupDate}` : ''} • By {f.followedUpBy}</p>
                </div>
                <Badge variant="warning">₹{f.dueAmount.toLocaleString('en-IN')}</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      {tab === 'deleted' && (
        <Card className="p-5 text-xs">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">Deleted / Refunded Receipt Audit</h2>
          <div className="divide-y divide-slate-100 tabular-nums">
            {deletedReceipts.length === 0 ? (
              <p className="text-slate-500 py-4">No refunded or deleted receipts.</p>
            ) : (
              deletedReceipts.map((r) => (
                <div key={r.id} className="py-2.5 flex justify-between items-center">
                  <div>
                    <p className="font-semibold text-slate-900 font-mono">{r.receiptNo} — {r.student.firstName} {r.student.lastName}</p>
                    <p className="text-slate-500">{r.paymentDate} • {r.remarks || 'Refunded'}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-rose-700">₹{r.netPaidAmount}</span>
                    <Badge variant="danger">{r.status}</Badge>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
