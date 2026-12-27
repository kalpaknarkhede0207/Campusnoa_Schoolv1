'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { CheckCircle2, Clock, MessageCircle, Receipt, XCircle } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { buildWhatsAppUrl, renderPaymentAckMessage } from '@/lib/whatsapp';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Button, Card, PageHeader, PaginationBar } from '@/components/ui/Primitives';
import { FEE_TABS } from '../_tabs';

interface PaymentRecord {
  id: string;
  receiptNo: string;
  installment: string;
  netPaidAmount: number;
  paymentMode: string;
  paymentDate: string;
  status: string;
  transactionId?: string | null;
  remarks?: string | null;
  chequeNo?: string;
  clearanceStatus?: string;
  student: {
    firstName: string;
    lastName: string;
    scholarNo: string;
    className: string;
    section: string;
    fatherMobile?: string;
  };
}

export default function FeeReceiptsPage() {
  const { activeSchool, isFeatureEnabled } = useAuth();
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'SUCCESS' | 'REFUNDED'>('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [lastVerified, setLastVerified] = useState<PaymentRecord | null>(null);
  const [pagination, setPagination] = useState({ page: 1, limit: 25, total: 0, totalPages: 1 });

  const showAck = isFeatureEnabled('fees', 'whatsappPaymentAck', true);
  const showRefunds = isFeatureEnabled('fees', 'feeRefunds', true);
  const showCheque = isFeatureEnabled('fees', 'chequeTracking', true);

  const getAckLink = (p: PaymentRecord) =>
    buildWhatsAppUrl(
      p.student.fatherMobile,
      renderPaymentAckMessage(activeSchool?.templateConfig?.feeReminderConfig?.ackTemplate, {
        studentName: `${p.student.firstName} ${p.student.lastName}`.trim(),
        amount: p.netPaidAmount,
        receiptNo: p.receiptNo,
        date: p.paymentDate,
        schoolName: activeSchool?.name || 'Campusnoa School',
      })
    );

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const params = new URLSearchParams({ page: String(page), limit: '25' });
    if (search.trim()) params.set('search', search.trim());
    if (statusFilter !== 'ALL') params.set('status', statusFilter);
    const res = await apiFetch<{
      payments: PaymentRecord[];
      pagination?: { page: number; limit: number; total: number; totalPages: number };
    }>(`/fees/payments?${params.toString()}`, {
      schoolId: activeSchool.id,
    });
    setPayments(res.payments);
    if (res.pagination) setPagination(res.pagination);
  }, [activeSchool?.id, search, statusFilter, page]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleVerify = async (p: PaymentRecord, action: 'APPROVE' | 'REJECT') => {
    setBusyId(p.id);
    try {
      await apiFetch(`/fees/payments/${p.id}/verify`, {
        method: 'PATCH',
        schoolId: activeSchool?.id,
        body: JSON.stringify({ action }),
      });
      if (action === 'APPROVE') {
        setLastVerified({ ...p, status: 'SUCCESS' });
      }
      await loadData();
    } finally {
      setBusyId(null);
    }
  };

  const handleRefund = async (id: string) => {
    await apiFetch(`/fees/payments/${id}/refund`, {
      method: 'PATCH',
      schoolId: activeSchool?.id,
      body: JSON.stringify({ reason: 'Refunded at school counter' }),
    });
    loadData();
  };

  const handleChequeStatus = async (id: string, clearanceStatus: 'CLEARED' | 'BOUNCED') => {
    await apiFetch(`/fees/payments/${id}/cheque-status`, {
      method: 'PATCH',
      schoolId: activeSchool?.id,
      body: JSON.stringify({ clearanceStatus }),
    });
    loadData();
  };

  const pendingCount = payments.filter((p) => p.status === 'PENDING').length;

  return (
    <div>
      <PageHeader
        title="Fee Payment Receipts"
        description="Verify parent UPI payments, manage refunds, and print official receipts."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search receipt, UTR, or student..."
              className="px-3 py-1.5 rounded-md border border-slate-300 text-xs bg-white"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
              className="px-3 py-1.5 rounded-md border border-slate-300 text-xs bg-white"
            >
              <option value="ALL">All Receipts</option>
              <option value="PENDING">Pending UPI Verification</option>
              <option value="SUCCESS">Verified Paid</option>
              <option value="REFUNDED">Refunded / Cancelled</option>
            </select>
          </div>
        }
      />
      <SectionTabs tabs={FEE_TABS} />

      {lastVerified && (
        <div className="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3 text-xs text-emerald-900">
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              Verified <strong>{lastVerified.receiptNo}</strong> (₹{lastVerified.netPaidAmount.toLocaleString('en-IN')}) for{' '}
              {lastVerified.student.firstName} {lastVerified.student.lastName}!
            </span>
          </div>
          <div className="flex items-center gap-2">
            {showAck && getAckLink(lastVerified) && (
              <a
                href={getAckLink(lastVerified)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#009B72] hover:bg-[#007D5B] text-white font-semibold"
              >
                <MessageCircle className="w-3.5 h-3.5" /> Send WhatsApp Acknowledgement
              </a>
            )}
            <button
              type="button"
              onClick={() => setLastVerified(null)}
              className="text-emerald-700 hover:underline font-medium"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {pendingCount > 0 && statusFilter !== 'PENDING' && (
        <div className="mb-4 p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
          <div className="flex items-center gap-2 font-semibold">
            <Clock className="w-4 h-4 text-amber-600" />
            <span>
              {pendingCount} parent UPI payment{pendingCount === 1 ? '' : 's'} waiting for your verification
            </span>
          </div>
          <Button size="sm" variant="outline" onClick={() => setStatusFilter('PENDING')}>
            Review Pending
          </Button>
        </div>
      )}

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
                <th className="px-4 py-3">Receipt No</th>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Installment / UTR</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {payments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    No receipts found for the selected filter.
                  </td>
                </tr>
              ) : (
                payments.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-mono font-medium text-blue-700 whitespace-nowrap">
                      {p.receiptNo}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-semibold text-slate-900">
                        {p.student.firstName} {p.student.lastName}
                      </span>
                      <span className="ml-1.5 text-slate-500 whitespace-nowrap">
                        ({p.student.className}-{p.student.section})
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-slate-800">{p.installment}</p>
                      {p.transactionId && (
                        <p className="text-[10px] font-mono text-slate-500 mt-0.5">
                          UTR: {p.transactionId}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{p.paymentDate}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1">
                        <Badge
                          variant={
                            p.status === 'SUCCESS'
                              ? 'success'
                              : p.status === 'PENDING'
                                ? 'warning'
                                : 'danger'
                          }
                        >
                          {p.status === 'SUCCESS'
                            ? `PAID • ${p.paymentMode}`
                            : p.status === 'PENDING'
                              ? 'UPI PENDING'
                              : p.status === 'REFUNDED'
                                ? 'REFUNDED'
                                : 'REJECTED'}
                        </Badge>
                        {p.paymentMode === 'CHEQUE' && p.clearanceStatus === 'PENDING_CLEARANCE' && (
                          <Badge variant="warning">CHQ PENDING</Badge>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-emerald-700 whitespace-nowrap">
                      ₹{p.netPaidAmount.toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {p.status === 'PENDING' && (
                          <>
                            <Button
                              size="sm"
                              disabled={busyId === p.id}
                              onClick={() => handleVerify(p, 'APPROVE')}
                            >
                              <CheckCircle2 className="w-3 h-3" /> Verify
                            </Button>
                            <Button
                              size="sm"
                              variant="danger"
                              disabled={busyId === p.id}
                              onClick={() => handleVerify(p, 'REJECT')}
                            >
                              <XCircle className="w-3 h-3" /> Reject
                            </Button>
                          </>
                        )}
                        {showCheque && p.paymentMode === 'CHEQUE' && p.clearanceStatus === 'PENDING_CLEARANCE' && (
                          <>
                            <Button size="sm" variant="outline" onClick={() => handleChequeStatus(p.id, 'CLEARED')}>
                              Clear Chq
                            </Button>
                            <Button size="sm" variant="danger" onClick={() => handleChequeStatus(p.id, 'BOUNCED')}>
                              Bounced
                            </Button>
                          </>
                        )}
                        {p.status === 'SUCCESS' && showAck && getAckLink(p) && (
                          <a
                            href={getAckLink(p)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#009B72] hover:bg-[#007D5B] text-white font-medium"
                          >
                            <MessageCircle className="w-3 h-3" /> Ack
                          </a>
                        )}
                        {p.status === 'SUCCESS' && showRefunds && (
                          <Button size="sm" variant="outline" onClick={() => handleRefund(p.id)}>
                            Refund
                          </Button>
                        )}
                        <Link
                          href={`/dashboard/fees/receipts/${p.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                        >
                          <Receipt className="w-3 h-3" /> Receipt
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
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
    </div>
  );
}
