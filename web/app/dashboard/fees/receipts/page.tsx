'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Receipt } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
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
  chequeNo?: string;
  clearanceStatus?: string;
  student: {
    firstName: string;
    lastName: string;
    scholarNo: string;
    className: string;
    section: string;
  };
}

export default function FeeReceiptsPage() {
  const { activeSchool } = useAuth();
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'SUCCESS' | 'REFUNDED'>('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, limit: 25, total: 0, totalPages: 1 });

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const params = new URLSearchParams({ page: String(page), limit: '25' });
    if (search.trim()) params.set('search', search.trim());
    const res = await apiFetch<{
      payments: PaymentRecord[];
      pagination?: { page: number; limit: number; total: number; totalPages: number };
    }>(`/fees/payments?${params.toString()}`, {
      schoolId: activeSchool.id,
    });
    setPayments(res.payments);
    if (res.pagination) setPagination(res.pagination);
  }, [activeSchool?.id, search, page]);

  useEffect(() => {
    setPage(1);
  }, [search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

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

  const visiblePayments =
    statusFilter === 'ALL' ? payments : payments.filter((p) => p.status === statusFilter);

  return (
    <div>
      <PageHeader
        title="Fee Payment Receipts"
        description="Official payment register, fee refunds, and printable receipts."
        actions={
          <div className="flex items-center gap-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search receipt or student..."
              className="px-3 py-1.5 rounded-md border border-slate-300 text-xs bg-white"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
              className="px-3 py-1.5 rounded-md border border-slate-300 text-xs bg-white"
            >
              <option value="ALL">All Receipts</option>
              <option value="SUCCESS">Paid Only</option>
              <option value="REFUNDED">Refunded / Cancelled</option>
            </select>
          </div>
        }
      />
      <SectionTabs tabs={FEE_TABS} />

      <Card className="overflow-hidden">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
              <th className="px-4 py-3">Receipt No</th>
              <th className="px-4 py-3">Student</th>
              <th className="px-4 py-3">Installment</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Mode</th>
              <th className="px-4 py-3 text-right">Amount</th>
              <th className="px-4 py-3 text-right">Print</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 tabular-nums">
            {visiblePayments.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3 font-mono font-medium text-blue-700">{p.receiptNo}</td>
                <td className="px-4 py-3">
                  <span className="font-semibold text-slate-900">
                    {p.student.firstName} {p.student.lastName}
                  </span>
                  <span className="ml-1.5 text-slate-500">
                    ({p.student.className}-{p.student.section})
                  </span>
                </td>
                <td className="px-4 py-3">{p.installment}</td>
                <td className="px-4 py-3">{p.paymentDate}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-1">
                    <Badge variant={p.status === 'REFUNDED' || p.status === 'FAILED' ? 'danger' : 'default'}>
                      {p.status === 'REFUNDED' ? 'REFUNDED' : p.status === 'FAILED' ? 'BOUNCED' : p.paymentMode}
                    </Badge>
                    {p.paymentMode === 'CHEQUE' && p.clearanceStatus === 'PENDING_CLEARANCE' && (
                      <Badge variant="warning">CHQ PENDING</Badge>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3 text-right font-semibold text-emerald-700">
                  ₹{p.netPaidAmount.toLocaleString('en-IN')}
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    {p.paymentMode === 'CHEQUE' && p.clearanceStatus === 'PENDING_CLEARANCE' && (
                      <>
                        <Button size="sm" variant="outline" onClick={() => handleChequeStatus(p.id, 'CLEARED')}>
                          Clear Chq
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => handleChequeStatus(p.id, 'BOUNCED')}>
                          Bounced
                        </Button>
                      </>
                    )}
                    {p.status === 'SUCCESS' && (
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
            ))}
          </tbody>
        </table>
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
