'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, CheckCircle2, MessageCircle, Printer, XCircle } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { buildWhatsAppUrl, renderPaymentAckMessage } from '@/lib/whatsapp';
import { Button, PageHeader } from '@/components/ui/Primitives';
import {
  OfficialFeeReceipt,
  ReceiptSchoolInfo,
  ReceiptStudentInfo,
} from '@/components/fees/OfficialFeeReceipt';

interface ReceiptDetail {
  id: string;
  receiptNo: string;
  installment: string;
  amount: number;
  lateFee: number;
  gstAmount?: number;
  netPaidAmount: number;
  paymentMode: string;
  transactionId?: string | null;
  paymentDate: string;
  status: string;
  collectedBy?: string | null;
  remarks?: string | null;
  student: ReceiptStudentInfo;
  school?: ReceiptSchoolInfo;
}

export default function ReceiptDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { activeSchool, getLabel, isFeatureEnabled } = useAuth();
  const idLabel = getLabel('scholarNoLabel', 'Roll No.');
  const showAck = isFeatureEnabled('fees', 'whatsappPaymentAck', true);
  const [payment, setPayment] = useState<ReceiptDetail | null>(null);
  const [busy, setBusy] = useState(false);

  const loadReceipt = useCallback(async () => {
    if (!activeSchool?.id || !id) return;
    try {
      const res = await apiFetch<{ payment: ReceiptDetail }>(`/fees/payments/${id}`, {
        schoolId: activeSchool.id,
      });
      setPayment(res.payment);
    } catch (err) {
      console.error(err);
    }
  }, [activeSchool?.id, id]);

  useEffect(() => {
    loadReceipt();
  }, [loadReceipt]);

  const handleVerify = async (action: 'APPROVE' | 'REJECT') => {
    if (!activeSchool?.id || !id) return;
    setBusy(true);
    try {
      await apiFetch(`/fees/payments/${id}/verify`, {
        method: 'PATCH',
        schoolId: activeSchool.id,
        body: JSON.stringify({ action }),
      });
      await loadReceipt();
    } finally {
      setBusy(false);
    }
  };

  if (!payment) return <p className="text-xs text-slate-500">Loading receipt...</p>;

  const schoolInfo: ReceiptSchoolInfo = payment.school || {
    name: activeSchool?.name || 'School',
    address: activeSchool?.address,
    city: activeSchool?.city,
    state: activeSchool?.state,
    pincode: activeSchool?.pincode,
    contactNumber: activeSchool?.contactNumber,
    email: activeSchool?.email,
    board: activeSchool?.board,
    affiliationNo: activeSchool?.affiliationNo,
    logoUrl: activeSchool?.logoUrl,
    stampUrl: activeSchool?.stampUrl,
    principalSignatureUrl: activeSchool?.principalSignatureUrl,
  };

  return (
    <div>
      <div className="mb-3 print:hidden">
        <Link
          href="/dashboard/fees/receipts"
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Payment Receipts
        </Link>
      </div>

      <div className="print:hidden">
        <PageHeader
          title={`Official Fee Receipt — ${payment.receiptNo}`}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {payment.status === 'PENDING' && (
                <>
                  <Button disabled={busy} onClick={() => handleVerify('APPROVE')}>
                    <CheckCircle2 className="w-3.5 h-3.5" /> Verify &amp; Mark Paid
                  </Button>
                  <Button variant="danger" disabled={busy} onClick={() => handleVerify('REJECT')}>
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </Button>
                </>
              )}
              {payment.status === 'SUCCESS' && showAck && payment.student.fatherMobile && (
                <a
                  href={buildWhatsAppUrl(
                    payment.student.fatherMobile,
                    renderPaymentAckMessage(
                      activeSchool?.templateConfig?.feeReminderConfig?.ackTemplate,
                      {
                        studentName: `${payment.student.firstName} ${payment.student.lastName}`.trim(),
                        amount: payment.netPaidAmount,
                        receiptNo: payment.receiptNo,
                        date: payment.paymentDate,
                        schoolName: schoolInfo.name,
                      }
                    )
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#009B72] hover:bg-[#007D5B] text-white text-xs font-semibold"
                >
                  <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Ack
                </a>
              )}
              <Button variant="outline" onClick={() => window.print()}>
                <Printer className="w-3.5 h-3.5" /> Print / Save as PDF
              </Button>
            </div>
          }
        />
      </div>

      <div className="max-w-2xl">
        <OfficialFeeReceipt
          school={schoolInfo}
          student={payment.student}
          payment={payment}
          idLabel={idLabel}
        />
      </div>
    </div>
  );
}
