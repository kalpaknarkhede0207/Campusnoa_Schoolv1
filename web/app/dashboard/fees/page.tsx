'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { CreditCard, Plus } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { SCHOOL_CLASSES } from '@/lib/constants';
import { Badge, Button, Card, Modal, PageHeader, PaginationBar } from '@/components/ui/Primitives';
import { FEE_TABS } from './_tabs';

interface LedgerRow {
  studentId: string;
  scholarNo: string;
  name: string;
  className: string;
  section: string;
  fatherName: string;
  totalFee: number;
  paidAmount: number;
  balance: number;
  status: 'PAID' | 'PARTIAL' | 'PENDING';
}

export default function FeesLedgerPage() {
  const { activeSchool } = useAuth();
  const router = useRouter();
  const [ledger, setLedger] = useState<LedgerRow[]>([]);
  const [collectTarget, setCollectTarget] = useState<LedgerRow | null>(null);
  const [classFilter, setClassFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, limit: 25, total: 0, totalPages: 1 });

  const [payForm, setPayForm] = useState({
    installment: 'Installment Payment',
    amount: 4000,
    lateFee: 0,
    gstAmount: 0,
    isAdvance: false,
    paymentMode: 'UPI' as 'ONLINE' | 'CASH' | 'CHEQUE' | 'UPI',
    transactionId: '',
    chequeNo: '',
    chequeDate: new Date().toISOString().slice(0, 10),
    bankName: '',
  });

  const loadFees = useCallback(async () => {
    if (!activeSchool?.id) return;
    const params = new URLSearchParams({ page: String(page), limit: '25' });
    if (classFilter !== 'All') params.set('className', classFilter);
    if (search.trim()) params.set('search', search.trim());
    const res = await apiFetch<{
      ledger: LedgerRow[];
      pagination?: { page: number; limit: number; total: number; totalPages: number };
    }>(`/fees/ledger?${params.toString()}`, {
      schoolId: activeSchool.id,
    });
    setLedger(res.ledger);
    if (res.pagination) setPagination(res.pagination);
  }, [activeSchool?.id, classFilter, search, page]);

  useEffect(() => {
    setPage(1);
  }, [classFilter, search]);

  useEffect(() => {
    loadFees();
  }, [loadFees]);

  const handleCollect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collectTarget || !activeSchool?.id) return;
    const res = await apiFetch<{ payment: { id: string } }>('/fees/payments', {
      method: 'POST',
      schoolId: activeSchool.id,
      body: JSON.stringify({
        studentId: collectTarget.studentId,
        installment: payForm.installment,
        amount: Number(payForm.amount),
        lateFee: Number(payForm.lateFee),
        gstAmount: Number(payForm.gstAmount),
        isAdvance: payForm.isAdvance,
        paymentMode: payForm.paymentMode,
        transactionId: payForm.transactionId || undefined,
        chequeNo: payForm.paymentMode === 'CHEQUE' ? payForm.chequeNo : undefined,
        chequeDate: payForm.paymentMode === 'CHEQUE' ? payForm.chequeDate : undefined,
        bankName: payForm.paymentMode === 'CHEQUE' ? payForm.bankName : undefined,
      }),
    });
    setCollectTarget(null);
    router.push(`/dashboard/fees/receipts/${res.payment.id}`);
  };

  return (
    <div>
      <PageHeader
        title="Fees & Accounts"
        description="Student fee ledger and installment collection."
      />
      <SectionTabs tabs={FEE_TABS} />

      <Card className="p-3 sm:p-3.5 mb-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student name, roll no., or mobile..."
            className="sm:col-span-2 px-3 py-2 rounded-xl md:rounded-md border border-slate-300 text-xs bg-white"
          />
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="px-3 py-2 rounded-xl md:rounded-md border border-slate-300 text-xs bg-white"
          >
            <option value="All">All Classes</option>
            {SCHOOL_CLASSES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </Card>

      <Card className="overflow-hidden">
        {/* Mobile Inset Card List */}
        <div className="md:hidden divide-y divide-slate-100 tabular-nums">
          {ledger.length === 0 ? (
            <p className="px-4 py-8 text-center text-xs text-slate-500">No fee records found.</p>
          ) : (
            ledger.map((row) => (
              <div key={row.studentId} className="p-3.5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{row.name}</p>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                      Roll No. {row.scholarNo} • {row.className}-{row.section} • {row.fatherName}
                    </p>
                  </div>
                  <Badge variant={row.status === 'PAID' ? 'success' : row.status === 'PARTIAL' ? 'warning' : 'danger'}>
                    {row.status}
                  </Badge>
                </div>
                <div className="grid grid-cols-3 gap-2 bg-[#F2F2F7]/80 rounded-xl p-2 text-center">
                  <div>
                    <p className="text-[10px] text-slate-500 uppercase font-medium">Annual</p>
                    <p className="text-xs font-semibold text-slate-800">₹{row.totalFee.toLocaleString('en-IN')}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500 uppercase font-medium">Paid</p>
                    <p className="text-xs font-semibold text-emerald-700">₹{row.paidAmount.toLocaleString('en-IN')}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500 uppercase font-medium">Balance</p>
                    <p className={`text-xs font-bold ${row.balance === 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                      ₹{row.balance.toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>
                <Button
                  size="sm"
                  className="w-full"
                  disabled={row.balance === 0}
                  onClick={() => {
                    setCollectTarget(row);
                    setPayForm({
                      installment: 'Installment Payment',
                      amount: row.balance,
                      lateFee: 0,
                      gstAmount: 0,
                      isAdvance: false,
                      paymentMode: 'UPI',
                      transactionId: '',
                      chequeNo: '',
                      chequeDate: new Date().toISOString().slice(0, 10),
                      bankName: '',
                    });
                  }}
                >
                  {row.balance === 0 ? (
                    'Fully Paid'
                  ) : (
                    <>
                      <Plus className="w-3.5 h-3.5" /> Collect ₹{row.balance.toLocaleString('en-IN')}
                    </>
                  )}
                </Button>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Class</th>
                <th className="px-4 py-3 text-right">Annual Fee</th>
                <th className="px-4 py-3 text-right">Paid</th>
                <th className="px-4 py-3 text-right">Balance</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {ledger.map((row) => (
                <tr key={row.studentId} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{row.name}</p>
                    <p className="text-[11px] text-slate-500">Roll No. {row.scholarNo} • {row.fatherName}</p>
                  </td>
                  <td className="px-4 py-3"><Badge variant="info">{row.className}-{row.section}</Badge></td>
                  <td className="px-4 py-3 text-right">₹{row.totalFee.toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3 text-right font-medium text-emerald-700">₹{row.paidAmount.toLocaleString('en-IN')}</td>
                  <td className={`px-4 py-3 text-right font-semibold ${row.balance === 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                    ₹{row.balance.toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={row.status === 'PAID' ? 'success' : row.status === 'PARTIAL' ? 'warning' : 'danger'}>
                      {row.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      size="sm"
                      disabled={row.balance === 0}
                      onClick={() => {
                        setCollectTarget(row);
                        setPayForm({
                          installment: 'Installment Payment',
                          amount: row.balance,
                          lateFee: 0,
                          gstAmount: 0,
                          isAdvance: false,
                          paymentMode: 'UPI',
                          transactionId: '',
                          chequeNo: '',
                          chequeDate: new Date().toISOString().slice(0, 10),
                          bankName: '',
                        });
                      }}
                    >
                      <Plus className="w-3 h-3" /> Collect
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <PaginationBar
          page={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          limit={pagination.limit}
          onPageChange={setPage}
        />
      </Card>

      <Modal
        open={Boolean(collectTarget)}
        onClose={() => setCollectTarget(null)}
        title={`Collect Fee — ${collectTarget?.name || ''}`}
      >
        {collectTarget && (
          <form onSubmit={handleCollect} className="space-y-3">
            <div className="p-2.5 rounded bg-slate-50 border border-slate-200 text-xs flex justify-between tabular-nums">
              <span>Roll No. {collectTarget.scholarNo} ({collectTarget.className}-{collectTarget.section})</span>
              <strong>Balance: ₹{collectTarget.balance.toLocaleString('en-IN')}</strong>
            </div>
            <input
              required
              placeholder="Installment Name"
              value={payForm.installment}
              onChange={(e) => setPayForm({ ...payForm, installment: e.target.value })}
              className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
            />
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Fee Amount (₹)</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={payForm.amount}
                  onChange={(e) => setPayForm({ ...payForm, amount: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Late Fee (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={payForm.lateFee}
                  onChange={(e) => setPayForm({ ...payForm, lateFee: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">GST (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={payForm.gstAmount}
                  onChange={(e) => setPayForm({ ...payForm, gstAmount: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
                />
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={payForm.isAdvance}
                onChange={(e) => setPayForm({ ...payForm, isAdvance: e.target.checked })}
              />
              Record as Advance Fee (credit toward upcoming quarters)
            </label>
            <div className="grid grid-cols-2 gap-3">
              <select
                value={payForm.paymentMode}
                onChange={(e) =>
                  setPayForm({
                    ...payForm,
                    paymentMode: e.target.value as 'ONLINE' | 'CASH' | 'CHEQUE' | 'UPI',
                  })
                }
                className="px-3 py-2 rounded-md border border-slate-300 text-xs bg-white"
              >
                <option value="UPI">UPI</option>
                <option value="CASH">Cash</option>
                <option value="ONLINE">Online</option>
                <option value="CHEQUE">Cheque</option>
              </select>
              <input
                placeholder="Reference / Txn ID"
                value={payForm.transactionId}
                onChange={(e) => setPayForm({ ...payForm, transactionId: e.target.value })}
                className="px-3 py-2 rounded-md border border-slate-300 text-xs"
              />
            </div>
            {payForm.paymentMode === 'CHEQUE' && (
              <div className="grid grid-cols-3 gap-2 p-2.5 rounded bg-amber-50/70 border border-amber-200">
                <input
                  required
                  placeholder="Cheque No *"
                  value={payForm.chequeNo}
                  onChange={(e) => setPayForm({ ...payForm, chequeNo: e.target.value })}
                  className="px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
                />
                <input
                  required
                  placeholder="Bank Name *"
                  value={payForm.bankName}
                  onChange={(e) => setPayForm({ ...payForm, bankName: e.target.value })}
                  className="px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
                />
                <input
                  type="date"
                  value={payForm.chequeDate}
                  onChange={(e) => setPayForm({ ...payForm, chequeDate: e.target.value })}
                  className="px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
                />
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setCollectTarget(null)}>
                Cancel
              </Button>
              <Button type="submit">
                <CreditCard className="w-3.5 h-3.5" /> Record Payment
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
