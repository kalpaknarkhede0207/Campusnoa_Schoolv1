'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Printer } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { Badge, Button, Card, PageHeader } from '@/components/ui/Primitives';

interface ReceiptDetail {
  id: string;
  receiptNo: string;
  installment: string;
  amount: number;
  lateFee: number;
  netPaidAmount: number;
  paymentMode: string;
  transactionId?: string;
  paymentDate: string;
  student: {
    firstName: string;
    lastName: string;
    scholarNo: string;
    className: string;
    section: string;
    fatherName: string;
  };
}

export default function ReceiptDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { activeSchool } = useAuth();
  const [payment, setPayment] = useState<ReceiptDetail | null>(null);

  useEffect(() => {
    if (!activeSchool?.id || !id) return;
    apiFetch<{ payment: ReceiptDetail }>(`/fees/payments/${id}`, {
      schoolId: activeSchool.id,
    })
      .then((res) => setPayment(res.payment))
      .catch(console.error);
  }, [activeSchool?.id, id]);

  if (!payment) return <p className="text-xs text-slate-500">Loading receipt...</p>;

  return (
    <div>
      <div className="mb-3">
        <Link
          href="/dashboard/fees/receipts"
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Payment Receipts
        </Link>
      </div>

      <PageHeader
        title={`Official Fee Receipt — ${payment.receiptNo}`}
        actions={
          <Button onClick={() => window.print()}>
            <Printer className="w-3.5 h-3.5" /> Print Receipt
          </Button>
        }
      />

      <Card className="p-6 max-w-xl space-y-4">
        <div className="text-center border-b border-slate-200 pb-3">
          <h2 className="text-base font-bold text-slate-900 uppercase">{activeSchool?.name}</h2>
          <p className="text-xs text-slate-500">{activeSchool?.address}, {activeSchool?.city}</p>
          <div className="mt-2"><Badge variant="info">Receipt #{payment.receiptNo}</Badge></div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-xs bg-slate-50 border border-slate-200 p-3.5 rounded-md tabular-nums">
          <p>Student: <strong>{payment.student.firstName} {payment.student.lastName}</strong></p>
          <p>Class: <strong>{payment.student.className}-{payment.student.section}</strong></p>
          <p>Scholar No: <strong>#{payment.student.scholarNo}</strong></p>
          <p>Father: <strong>{payment.student.fatherName}</strong></p>
          <p>Date: <strong>{payment.paymentDate}</strong></p>
          <p>Mode: <strong>{payment.paymentMode}</strong></p>
        </div>

        <table className="w-full text-xs border border-slate-200 tabular-nums">
          <tbody className="divide-y divide-slate-100">
            <tr>
              <td className="px-3.5 py-2">{payment.installment}</td>
              <td className="px-3.5 py-2 text-right font-medium">₹{payment.amount.toLocaleString('en-IN')}</td>
            </tr>
            <tr>
              <td className="px-3.5 py-2">Late Fee</td>
              <td className="px-3.5 py-2 text-right font-medium">₹{payment.lateFee.toLocaleString('en-IN')}</td>
            </tr>
            <tr className="bg-slate-50 font-semibold text-sm">
              <td className="px-3.5 py-2.5">Net Paid</td>
              <td className="px-3.5 py-2.5 text-right text-emerald-700">
                ₹{payment.netPaidAmount.toLocaleString('en-IN')}
              </td>
            </tr>
          </tbody>
        </table>

        {payment.transactionId && (
          <p className="text-[11px] font-mono text-slate-500">
            Transaction Ref: {payment.transactionId}
          </p>
        )}
      </Card>
    </div>
  );
}
