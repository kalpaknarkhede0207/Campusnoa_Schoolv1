'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Printer } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Button, Card, PageHeader, StatCard } from '@/components/ui/Primitives';
import { FEE_TABS } from '../_tabs';

export default function FinancialStatementsPage() {
  const { activeSchool } = useAuth();
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [tab, setTab] = useState<'dainikee' | 'cashbook' | 'inc_exp' | 'party' | 'handover'>('dainikee');

  const [dainikee, setDainikee] = useState<{
    feeCollection: number;
    nonFeeReceipts: number;
    totalInflow: number;
    totalOutflow: number;
    netSurplus: number;
    contraTotal: number;
    totalBankBalance: number;
  } | null>(null);
  const [cashbook, setCashbook] = useState<{
    entries: { date: string; voucherNo: string; particulars: string; mode: string; debit: number; credit: number }[];
    totalDebit: number;
    totalCredit: number;
    closingBalance: number;
  } | null>(null);
  const [incExp, setIncExp] = useState<{
    incomeRows: { head: string; amount: number }[];
    expenseRows: { head: string; amount: number }[];
    totalIncome: number;
    totalExpense: number;
    netSurplus: number;
  } | null>(null);
  const [partyLedger, setPartyLedger] = useState<{ id: string; name: string; gstin?: string; billed: number; paid: number; netPayable: number }[]>([]);
  const [handover, setHandover] = useState<{ collector: string; cash: number; upi: number; online: number; cheque: number; total: number; count: number }[]>([]);

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const [dRes, cRes, ieRes, pRes, hRes] = await Promise.all([
      apiFetch<NonNullable<typeof dainikee>>(`/accounting/dainikee?date=${date}`, { schoolId: activeSchool.id }),
      apiFetch<NonNullable<typeof cashbook>>('/accounting/cashbook', { schoolId: activeSchool.id }),
      apiFetch<NonNullable<typeof incExp>>('/accounting/income-expenditure', { schoolId: activeSchool.id }),
      apiFetch<{ ledger: typeof partyLedger }>('/accounting/party-ledger', { schoolId: activeSchool.id }),
      apiFetch<{ rows: typeof handover }>(`/accounting/counter-handover?date=${date}`, { schoolId: activeSchool.id }),
    ]);
    setDainikee(dRes);
    setCashbook(cRes);
    setIncExp(ieRes);
    setPartyLedger(pRes.ledger);
    setHandover(hRes.rows);
  }, [activeSchool?.id, date]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div>
      <PageHeader
        title="Financial Statements (Dainikee, Cashbook & Income/Exp)"
        description="CA-ready daily cash summary, chronological Cashbook, Income & Expenditure, Vendor Ledger, and Counter Handover."
        actions={
          <div className="flex items-center gap-2 print:hidden">
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="px-3 py-1.5 rounded border border-slate-300 text-sm bg-white" />
            <Button onClick={() => window.print()}>
              <Printer className="w-3.5 h-3.5" /> Print Statement
            </Button>
          </div>
        }
      />
      <div className="print:hidden">
        <SectionTabs tabs={FEE_TABS} />
        <div className="flex flex-wrap gap-2 mb-5">
          {[
            { key: 'dainikee', label: 'Dainikee (Daily Summary)' },
            { key: 'cashbook', label: 'Cashbook & Bank Book' },
            { key: 'inc_exp', label: 'Income & Expenditure' },
            { key: 'party', label: 'Party / Vendor Ledger' },
            { key: 'handover', label: 'Counter Collection Handover' },
          ].map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key as typeof tab)}
              className={`px-3.5 py-2 rounded-md text-sm font-medium ${
                tab === t.key ? 'bg-blue-700 text-white' : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'dainikee' && dainikee && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Fee Collection" value={`₹${dainikee.feeCollection.toLocaleString('en-IN')}`} subtitle={`Date: ${date}`} icon={<span className="text-sm font-bold">₹</span>} accent="emerald" />
          <StatCard title="Total Inflow" value={`₹${dainikee.totalInflow.toLocaleString('en-IN')}`} subtitle={`Non-Fee: ₹${dainikee.nonFeeReceipts.toLocaleString('en-IN')}`} icon={<span className="text-sm font-bold">+</span>} accent="blue" />
          <StatCard title="Total Outflow" value={`₹${dainikee.totalOutflow.toLocaleString('en-IN')}`} subtitle={`Contra: ₹${dainikee.contraTotal.toLocaleString('en-IN')}`} icon={<span className="text-sm font-bold">-</span>} accent="rose" />
          <StatCard title="Net Daily Surplus" value={`₹${dainikee.netSurplus.toLocaleString('en-IN')}`} subtitle={`Banks: ₹${dainikee.totalBankBalance.toLocaleString('en-IN')}`} icon={<span className="text-sm font-bold">=</span>} accent="violet" />
        </div>
      )}

      {tab === 'cashbook' && cashbook && (
        <Card className="overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-wrap justify-between items-center text-sm tabular-nums">
            <span className="font-semibold text-slate-900">Chronological Cashbook &amp; Bank Book</span>
            <div className="flex gap-4">
              <span className="text-emerald-700">Debit: <strong>₹{cashbook.totalDebit.toLocaleString('en-IN')}</strong></span>
              <span className="text-rose-700">Credit: <strong>₹{cashbook.totalCredit.toLocaleString('en-IN')}</strong></span>
              <span>Closing: <strong>₹{cashbook.closingBalance.toLocaleString('en-IN')}</strong></span>
            </div>
          </div>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 uppercase text-slate-500">
                <th className="px-4 py-2.5">Date</th>
                <th className="px-4 py-2.5">Voucher #</th>
                <th className="px-4 py-2.5">Particulars</th>
                <th className="px-4 py-2.5">Mode</th>
                <th className="px-4 py-2.5 text-right">Debit (₹)</th>
                <th className="px-4 py-2.5 text-right">Credit (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {cashbook.entries.map((e, idx) => (
                <tr key={idx}>
                  <td className="px-4 py-2.5">{e.date}</td>
                  <td className="px-4 py-2.5 font-mono text-blue-700">{e.voucherNo}</td>
                  <td className="px-4 py-2.5">{e.particulars}</td>
                  <td className="px-4 py-2.5"><Badge variant="default">{e.mode}</Badge></td>
                  <td className="px-4 py-2.5 text-right text-emerald-700 font-medium">{e.debit > 0 ? e.debit.toLocaleString('en-IN') : '-'}</td>
                  <td className="px-4 py-2.5 text-right text-rose-700 font-medium">{e.credit > 0 ? e.credit.toLocaleString('en-IN') : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {tab === 'inc_exp' && incExp && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card className="p-5 text-sm">
            <h3 className="text-base font-semibold text-emerald-800 mb-3">Income Heads (Total ₹{incExp.totalIncome.toLocaleString('en-IN')})</h3>
            <div className="divide-y divide-slate-100 tabular-nums">
              {incExp.incomeRows.map((r) => (
                <div key={r.head} className="py-2 flex justify-between">
                  <span>{r.head}</span>
                  <strong className="text-emerald-700">₹{r.amount.toLocaleString('en-IN')}</strong>
                </div>
              ))}
            </div>
          </Card>
          <Card className="p-5 text-sm">
            <h3 className="text-base font-semibold text-rose-800 mb-3">Expenditure Heads (Total ₹{incExp.totalExpense.toLocaleString('en-IN')})</h3>
            <div className="divide-y divide-slate-100 tabular-nums">
              {incExp.expenseRows.map((r) => (
                <div key={r.head} className="py-2 flex justify-between">
                  <span>{r.head}</span>
                  <strong className="text-rose-700">₹{r.amount.toLocaleString('en-IN')}</strong>
                </div>
              ))}
            </div>
            <div className="mt-4 pt-3 border-t border-slate-200 flex justify-between font-bold text-slate-900">
              <span>Net Surplus / Deficit</span>
              <span>₹{incExp.netSurplus.toLocaleString('en-IN')}</span>
            </div>
          </Card>
        </div>
      )}

      {tab === 'party' && (
        <Card className="overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 uppercase text-slate-500">
                <th className="px-4 py-3">Vendor / Party</th>
                <th className="px-4 py-3">GSTIN</th>
                <th className="px-4 py-3 text-right">Billed (₹)</th>
                <th className="px-4 py-3 text-right">Paid (₹)</th>
                <th className="px-4 py-3 text-right">Net Payable (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {partyLedger.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-semibold text-slate-900">{p.name}</td>
                  <td className="px-4 py-3 font-mono">{p.gstin || '-'}</td>
                  <td className="px-4 py-3 text-right">{p.billed.toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3 text-right text-emerald-700">{p.paid.toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3 text-right font-semibold text-rose-700">{p.netPayable.toLocaleString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {tab === 'handover' && (
        <Card className="overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 uppercase text-slate-500">
                <th className="px-4 py-3">Collector / Cashier</th>
                <th className="px-4 py-3 text-right">Receipts</th>
                <th className="px-4 py-3 text-right">Cash (₹)</th>
                <th className="px-4 py-3 text-right">UPI (₹)</th>
                <th className="px-4 py-3 text-right">Online / Chq (₹)</th>
                <th className="px-4 py-3 text-right">Total (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {handover.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-500">No counter collections recorded for {date}.</td></tr>
              ) : (
                handover.map((h) => (
                  <tr key={h.collector}>
                    <td className="px-4 py-3 font-semibold text-slate-900">{h.collector}</td>
                    <td className="px-4 py-3 text-right">{h.count}</td>
                    <td className="px-4 py-3 text-right">{h.cash.toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3 text-right">{h.upi.toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3 text-right">{(h.online + h.cheque).toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3 text-right font-bold text-emerald-700">{h.total.toLocaleString('en-IN')}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
