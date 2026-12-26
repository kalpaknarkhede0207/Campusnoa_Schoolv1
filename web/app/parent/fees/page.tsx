'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CreditCard, Printer } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { Badge, Button, Card, Modal, PageHeader } from '@/components/ui/Primitives';

interface FeePaymentRow {
  id: string;
  receiptNo: string;
  installment: string;
  netPaidAmount: number;
  paymentMode: string;
  paymentDate: string;
  transactionId?: string;
}

interface ParentFeesData {
  student: { firstName: string; lastName: string; className: string; section: string; scholarNo: string; school: { name: string } };
  kpis: { totalFee: number; paidAmount: number; balance: number };
  feePayments: FeePaymentRow[];
}

export default function ParentFeesPage() {
  const { activeSchool, activeStudentId, getLabel } = useAuth();
  const idLabel = getLabel('scholarNoLabel', 'Roll No.');
  const [data, setData] = useState<ParentFeesData | null>(null);
  const [installment, setInstallment] = useState('Term 2 Fee');
  const [amount, setAmount] = useState(5500);
  const [paymentMode, setPaymentMode] = useState<'UPI' | 'ONLINE'>('UPI');
  const [paying, setPaying] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState<FeePaymentRow | null>(null);

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<ParentFeesData>('/parent-portal/overview', {
      schoolId: activeSchool.id,
      studentId: activeStudentId || undefined,
    });
    setData(res);
    if (res.kpis.balance > 0) {
      setAmount(Math.min(res.kpis.balance, 5500));
    }
  }, [activeSchool?.id, activeStudentId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSchool?.id || amount <= 0) return;
    setPaying(true);
    try {
      const res = await apiFetch<{ payment: FeePaymentRow }>('/parent-portal/fees/pay', {
        method: 'POST',
        schoolId: activeSchool.id,
        studentId: activeStudentId || undefined,
        body: JSON.stringify({ installment, amount: Number(amount), paymentMode }),
      });
      await loadData();
      setSelectedReceipt(res.payment);
    } finally {
      setPaying(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Fees & Online Payment"
        description={
          data
            ? `${data.student.firstName} ${data.student.lastName} • Class ${data.student.className}-${data.student.section} (${idLabel} ${data.student.scholarNo})`
            : 'View pending fee balance, pay online, and print official fee receipts.'
        }
      />

      {data && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Card className="p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-1.5">
              <CreditCard className="w-4 h-4 text-blue-700" /> Pay School Fee
            </h2>
            <div className="p-3 rounded bg-slate-50 border border-slate-200 text-xs tabular-nums mb-4 space-y-1">
              <div className="flex justify-between"><span>Annual Total:</span><span className="font-semibold">₹{data.kpis.totalFee.toLocaleString('en-IN')}</span></div>
              <div className="flex justify-between"><span>Paid Till Date:</span><span className="font-semibold text-emerald-700">₹{data.kpis.paidAmount.toLocaleString('en-IN')}</span></div>
              <div className="flex justify-between border-t border-slate-200 pt-1"><span>Pending Balance:</span><span className="font-bold text-rose-700">₹{data.kpis.balance.toLocaleString('en-IN')}</span></div>
            </div>
            <form onSubmit={handlePay} className="space-y-3 text-xs">
              <input
                required
                value={installment}
                onChange={(e) => setInstallment(e.target.value)}
                className="w-full px-3 py-2 rounded border border-slate-300"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  required
                  min={1}
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  className="px-3 py-2 rounded border border-slate-300 tabular-nums"
                />
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value as 'UPI' | 'ONLINE')}
                  className="px-3 py-2 rounded border border-slate-300 bg-white"
                >
                  <option value="UPI">UPI</option>
                  <option value="ONLINE">Online Card/Net</option>
                </select>
              </div>
              <Button type="submit" disabled={paying} className="w-full">
                {paying ? 'Processing...' : `Pay ₹${Number(amount).toLocaleString('en-IN')} Now`}
              </Button>
            </form>
          </Card>

          <Card className="p-4 sm:p-5 lg:col-span-2 overflow-hidden">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">Payment Receipts</h2>
            {/* Mobile Receipts List */}
            <div className="md:hidden divide-y divide-slate-100 tabular-nums -mx-1">
              {data.feePayments.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">No fee receipts yet.</p>
              ) : (
                data.feePayments.map((p) => (
                  <div key={p.id} className="py-3 px-1 flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900 truncate">{p.installment}</p>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        {p.receiptNo} • {p.paymentDate}
                      </p>
                    </div>
                    <div className="text-right shrink-0 flex flex-col items-end gap-1">
                      <p className="text-sm font-bold text-emerald-700">
                        ₹{p.netPaidAmount.toLocaleString('en-IN')}
                      </p>
                      <button
                        type="button"
                        onClick={() => setSelectedReceipt(p)}
                        className="text-[11px] text-[#0066CC] font-semibold inline-flex items-center gap-1"
                      >
                        <Printer className="w-3 h-3" /> Print Receipt
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
            {/* Desktop Receipts Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs tabular-nums">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] uppercase text-slate-500">
                    <th className="py-2">Receipt #</th>
                    <th className="py-2">Installment</th>
                    <th className="py-2">Date</th>
                    <th className="py-2 text-right">Amount</th>
                    <th className="py-2 text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.feePayments.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 font-mono font-medium">{p.receiptNo}</td>
                      <td className="py-2.5">{p.installment}</td>
                      <td className="py-2.5 text-slate-500">{p.paymentDate}</td>
                      <td className="py-2.5 text-right font-semibold text-emerald-700">
                        ₹{p.netPaidAmount.toLocaleString('en-IN')}
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          onClick={() => setSelectedReceipt(p)}
                          className="text-blue-700 font-medium hover:underline inline-flex items-center gap-1"
                        >
                          <Printer className="w-3 h-3" /> Print
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      <Modal open={Boolean(selectedReceipt)} onClose={() => setSelectedReceipt(null)} title="Official Fee Receipt">
        {selectedReceipt && data && (
          <div className="space-y-3 text-xs tabular-nums">
            <div className="border-b border-slate-200 pb-2">
              <p className="text-sm font-semibold text-slate-900">{data.student.school.name}</p>
              <p className="text-slate-500">Receipt #{selectedReceipt.receiptNo}</p>
            </div>
            <div className="space-y-1">
              <p><span className="font-medium">Student:</span> {data.student.firstName} {data.student.lastName} ({data.student.className}-{data.student.section})</p>
              <p><span className="font-medium">{idLabel}:</span> {data.student.scholarNo}</p>
              <p><span className="font-medium">Installment:</span> {selectedReceipt.installment}</p>
              <p><span className="font-medium">Mode / Date:</span> {selectedReceipt.paymentMode} • {selectedReceipt.paymentDate}</p>
              <p className="text-sm font-bold text-emerald-700 pt-1">
                Amount Paid: ₹{selectedReceipt.netPaidAmount.toLocaleString('en-IN')}
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Badge variant="success">PAID</Badge>
              <Button size="sm" onClick={() => window.print()}>Print Receipt</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
