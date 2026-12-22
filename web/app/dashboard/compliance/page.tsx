'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Download, ShieldCheck, FileText } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SCHOOL_CLASSES } from '@/lib/constants';
import { Badge, Button, Card, PageHeader, PaginationBar, RadialRing } from '@/components/ui/Primitives';

interface ComplianceSummary {
  summary: {
    total: number;
    apaarDone: number;
    apaarPct: number;
    penDone: number;
    penPct: number;
    dpdpGranted: number;
    dpdpPct: number;
    rteCount: number;
  };
  students: {
    id: string;
    scholarNo: string;
    name: string;
    className: string;
    section: string;
    apaarId?: string;
    penNo?: string;
    quotaType: string;
    dpdpConsentStatus: string;
  }[];
  pagination?: { page: number; limit: number; total: number; totalPages: number };
}

interface DpdpRequest {
  id: string;
  requestedBy: string;
  requestType: string;
  details?: string;
  status: string;
}

export default function ComplianceHubPage() {
  const { activeSchool } = useAuth();
  const [data, setData] = useState<ComplianceSummary | null>(null);
  const [boardList, setBoardList] = useState<{ id: string; scholarNo: string; firstName: string; lastName: string; className: string; section: string; apaarId?: string; penNo?: string }[]>([]);
  const [dpdpReqs, setDpdpReqs] = useState<DpdpRequest[]>([]);
  const [tab, setTab] = useState<'apaar' | 'board' | 'dpdp'>('apaar');
  const [reqForm, setReqForm] = useState({ requestedBy: '', requestType: 'EXPORT', details: '' });
  const [exportMsg, setExportMsg] = useState('');
  const [classFilter, setClassFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const params = new URLSearchParams({ page: String(page), limit: '25' });
    if (classFilter !== 'All') params.set('className', classFilter);
    if (search.trim()) params.set('search', search.trim());
    const [sumRes, bRes, dRes] = await Promise.all([
      apiFetch<ComplianceSummary>(`/compliance/apaar-summary?${params.toString()}`, { schoolId: activeSchool.id }),
      apiFetch<{ students: typeof boardList }>('/compliance/board-list', { schoolId: activeSchool.id }),
      apiFetch<{ requests: DpdpRequest[] }>('/compliance/dpdp-requests', { schoolId: activeSchool.id }),
    ]);
    setData(sumRes);
    setBoardList(bRes.students);
    setDpdpReqs(dRes.requests);
  }, [activeSchool?.id, classFilter, search, page]);

  useEffect(() => {
    setPage(1);
  }, [classFilter, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleExportUdise = async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{ csv: string; rowCount: number; workerThreadId: number }>(
      '/compliance/udise-export',
      { schoolId: activeSchool.id }
    );
    const blob = new Blob([res.csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `udise-2026-27-${activeSchool.code}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setExportMsg(`Exported ${res.rowCount} UDISE+ rows via Worker Thread #${res.workerThreadId}.`);
  };

  const handleGrantConsent = async (id: string) => {
    await apiFetch(`/compliance/student/${id}`, {
      method: 'PATCH',
      schoolId: activeSchool?.id,
      body: JSON.stringify({ dpdpConsentStatus: 'GRANTED' }),
    });
    loadData();
  };

  const handleAddDpdpReq = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/compliance/dpdp-requests', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify(reqForm),
    });
    setReqForm({ requestedBy: '', requestType: 'EXPORT', details: '' });
    loadData();
  };

  return (
    <div>
      <PageHeader
        title="Compliance & Regulatory Hub (UDISE+, APAAR, DPDP)"
        description="India 2026–27 school compliance: 12-digit APAAR, PEN, RTE quota, CBSE 9th/10th registration, and DPDP consent."
        actions={
          <Button onClick={handleExportUdise}>
            <Download className="w-3.5 h-3.5" /> Export UDISE+ 2026-27 CSV
          </Button>
        }
      />

      {exportMsg && (
        <Card className="p-3 mb-4 bg-emerald-50 border-emerald-200 text-xs font-medium text-emerald-800">
          {exportMsg}
        </Card>
      )}

      {data && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
          <Card className="p-4 border-t-2 border-t-indigo-600 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase text-slate-500">APAAR ID Mapped</p>
              <p className="text-lg font-semibold text-slate-900 mt-1 tabular-nums">
                {data.summary.apaarDone} / {data.summary.total}
              </p>
            </div>
            <RadialRing percentage={data.summary.apaarPct} color="#4338CA" size={64} />
          </Card>

          <Card className="p-4 border-t-2 border-t-sky-600 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase text-slate-500">UDISE+ PEN Mapped</p>
              <p className="text-lg font-semibold text-slate-900 mt-1 tabular-nums">
                {data.summary.penDone} / {data.summary.total}
              </p>
            </div>
            <RadialRing percentage={data.summary.penPct} color="#0369A1" size={64} />
          </Card>

          <Card className="p-4 border-t-2 border-t-emerald-600 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase text-slate-500">DPDP Consent</p>
              <p className="text-lg font-semibold text-slate-900 mt-1 tabular-nums">
                {data.summary.dpdpGranted} / {data.summary.total}
              </p>
            </div>
            <RadialRing percentage={data.summary.dpdpPct} color="#059669" size={64} />
          </Card>

          <Card className="p-4 border-t-2 border-t-violet-600 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase text-slate-500">RTE Quota Seats</p>
              <p className="text-2xl font-semibold text-slate-900 mt-1 tabular-nums">
                {data.summary.rteCount}
              </p>
              <p className="text-[11px] text-slate-500">Active RTE Enrolled</p>
            </div>
            <div className="p-2.5 rounded-lg bg-violet-50 text-violet-700 border border-violet-200">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </Card>
        </div>
      )}

      <div className="flex flex-wrap gap-1.5 mb-5 border-b border-slate-200 pb-2">
        {[
          { key: 'apaar', label: 'APAAR / PEN / Quota Register' },
          { key: 'board', label: 'CBSE 9th & 10th Board List' },
          { key: 'dpdp', label: 'DPDP Data Request Log' },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key as typeof tab)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium ${
              tab === t.key ? 'bg-blue-700 text-white' : 'bg-white border border-slate-200 text-slate-600'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'apaar' && data && (
        <Card className="overflow-hidden">
          <div className="p-3.5 border-b border-slate-200 bg-slate-50/60 flex flex-wrap gap-3 items-center justify-between">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student, scholar #, APAAR ID, or PEN..."
              className="flex-1 min-w-[220px] px-3 py-1.5 rounded-md border border-slate-300 text-xs bg-white"
            />
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="px-3 py-1.5 rounded-md border border-slate-300 text-xs bg-white"
            >
              <option value="All">All Classes</option>
              {SCHOOL_CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs tabular-nums">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase text-slate-500">
                  <th className="px-4 py-3">Scholar #</th>
                  <th className="px-4 py-3">Student &amp; Class</th>
                  <th className="px-4 py-3">APAAR ID (12-Digit)</th>
                  <th className="px-4 py-3">PEN</th>
                  <th className="px-4 py-3">Quota</th>
                  <th className="px-4 py-3">DPDP Consent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.students.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono">{s.scholarNo}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{s.name}</p>
                      <p className="text-[11px] text-slate-500">Class {s.className}-{s.section}</p>
                    </td>
                    <td className="px-4 py-3 font-mono">{s.apaarId || <span className="text-amber-700">Pending</span>}</td>
                    <td className="px-4 py-3 font-mono">{s.penNo || <span className="text-slate-400">—</span>}</td>
                    <td className="px-4 py-3"><Badge variant={s.quotaType === 'RTE' ? 'purple' : 'default'}>{s.quotaType}</Badge></td>
                    <td className="px-4 py-3">
                      {s.dpdpConsentStatus === 'GRANTED' ? (
                        <Badge variant="success">GRANTED</Badge>
                      ) : (
                        <Button size="sm" variant="outline" onClick={() => handleGrantConsent(s.id)}>
                          Mark Consent
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data.pagination && (
            <PaginationBar
              page={data.pagination.page}
              totalPages={data.pagination.totalPages}
              total={data.pagination.total}
              limit={data.pagination.limit}
              onPageChange={setPage}
            />
          )}
        </Card>
      )}

      {tab === 'board' && (
        <Card className="p-5 text-xs">
          <h2 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-indigo-700" /> CBSE 9th &amp; 10th Board Registration Checklist
          </h2>
          <div className="divide-y divide-slate-100 tabular-nums">
            {boardList.map((b) => (
              <div key={b.id} className="py-2.5 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-slate-900">
                    {b.firstName} {b.lastName} ({b.className}-{b.section})
                  </p>
                  <p className="text-slate-500 font-mono">
                    Scholar #{b.scholarNo} • APAAR: {b.apaarId || 'Pending'} • PEN: {b.penNo || 'Pending'}
                  </p>
                </div>
                <Badge variant={b.apaarId && b.penNo ? 'success' : 'warning'}>
                  {b.apaarId && b.penNo ? 'READY' : 'NEEDS ID'}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      {tab === 'dpdp' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          <Card className="p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">Log DPDP Parental Data Request</h2>
            <form onSubmit={handleAddDpdpReq} className="space-y-3">
              <input
                required
                placeholder="Parent / Guardian Name *"
                value={reqForm.requestedBy}
                onChange={(e) => setReqForm({ ...reqForm, requestedBy: e.target.value })}
                className="w-full px-3 py-2 rounded border border-slate-300"
              />
              <select
                value={reqForm.requestType}
                onChange={(e) => setReqForm({ ...reqForm, requestType: e.target.value })}
                className="w-full px-3 py-2 rounded border border-slate-300 bg-white"
              >
                <option value="EXPORT">Data Copy Export</option>
                <option value="CORRECTION">Record Correction</option>
                <option value="ERASURE">Data Erasure / Withdrawal</option>
              </select>
              <textarea
                rows={2}
                placeholder="Request details..."
                value={reqForm.details}
                onChange={(e) => setReqForm({ ...reqForm, details: e.target.value })}
                className="w-full px-3 py-2 rounded border border-slate-300"
              />
              <Button type="submit">Log Request</Button>
            </form>
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">DPDP Request Register</h2>
            <div className="divide-y divide-slate-100">
              {dpdpReqs.map((r) => (
                <div key={r.id} className="py-2.5 flex justify-between items-start">
                  <div>
                    <p className="font-semibold text-slate-900">{r.requestedBy} ({r.requestType})</p>
                    {r.details && <p className="text-slate-500 mt-0.5">{r.details}</p>}
                  </div>
                  <Badge variant={r.status === 'RESOLVED' ? 'success' : 'warning'}>{r.status}</Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
