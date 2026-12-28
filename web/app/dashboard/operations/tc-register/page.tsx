'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { FileCheck2, Printer } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Button, Card, PageHeader, PaginationBar } from '@/components/ui/Primitives';
import { StudentPicker } from '@/components/ui/StudentPicker';
import { OPS_TABS } from '../_tabs';

interface TcRow {
  id: string;
  tcNumber: string;
  issueDate: string;
  reason: string;
  conduct: string;
  lastClassAttended: string;
  promotedToClass?: string;
  udisePen?: string;
  apaarId?: string;
  currentInstitution?: string | null;
  alumniPhone?: string | null;
  alumniEmail?: string | null;
  student: { scholarNo: string; firstName: string; lastName: string; fatherName: string };
}

interface AlumniRow {
  id: string;
  scholarNo: string;
  firstName: string;
  lastName: string;
  className: string;
  section: string;
  tcNumber?: string;
  tcIssuedDate?: string;
  passedOutSession?: string;
  fatherMobile: string;
}

export default function TcRegisterAndAlumniPage() {
  const { activeSchool, isFeatureEnabled } = useAuth();
  const showAlumniFields = isFeatureEnabled('transport', 'alumniContactFields', true);
  const [tcs, setTcs] = useState<TcRow[]>([]);
  const [alumni, setAlumni] = useState<AlumniRow[]>([]);
  const [alPage, setAlPage] = useState(1);
  const [alPagination, setAlPagination] = useState({ page: 1, limit: 25, total: 0, totalPages: 1 });
  const [form, setForm] = useState({ studentId: '', reason: 'Parent Transfer / Relocation', conduct: 'Good', promotedToClass: '', currentInstitution: '', alumniPhone: '', alumniEmail: '' });
  const [editingTc, setEditingTc] = useState<TcRow | null>(null);
  const [alumniForm, setAlumniForm] = useState({ currentInstitution: '', alumniPhone: '', alumniEmail: '' });

  const handleSaveAlumni = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTc || !activeSchool?.id) return;
    await apiFetch(`/operations/tc-register/${editingTc.id}/alumni`, {
      method: 'PATCH',
      schoolId: activeSchool.id,
      body: JSON.stringify(alumniForm),
    });
    setEditingTc(null);
    loadData();
  };

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const [tcRes, alRes] = await Promise.all([
      apiFetch<{ transferCertificates: TcRow[] }>('/operations/tc-register', { schoolId: activeSchool.id }),
      apiFetch<{ alumni: AlumniRow[]; pagination: typeof alPagination }>(`/students/alumni?page=${alPage}&limit=25`, { schoolId: activeSchool.id }),
    ]);
    setTcs(tcRes.transferCertificates);
    setAlumni(alRes.alumni);
    setAlPagination(alRes.pagination);
  }, [activeSchool?.id, alPage]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleIssueTc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.studentId) return;
    await apiFetch('/operations/tc-register', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify(form),
    });
    setForm({ studentId: '', reason: 'Parent Transfer / Relocation', conduct: 'Good', promotedToClass: '', currentInstitution: '', alumniPhone: '', alumniEmail: '' });
    loadData();
  };

  return (
    <div>
      <PageHeader
        title="Formal TC Register & Alumni Directory"
        description="Issue CBSE/UDISE Transfer Certificates (auto-deactivates student and archives into Alumni Directory)."
        actions={
          <Button onClick={() => window.print()} className="print:hidden">
            <Printer className="w-3.5 h-3.5" /> Print Register
          </Button>
        }
      />
      <div className="print:hidden">
        <SectionTabs tabs={OPS_TABS} />
      </div>

      <Card className="p-5 mb-5 print:hidden">
        <h2 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-1.5">
          <FileCheck2 className="w-4 h-4 text-blue-700" /> Issue Formal Transfer Certificate (TC)
        </h2>
        <form onSubmit={handleIssueTc} className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs items-end">
          <div className="sm:col-span-2">
            <StudentPicker
              value={form.studentId}
              showClassFilter={false}
              placeholder="Search student to issue TC..."
              onSelect={(id) => setForm({ ...form, studentId: id })}
            />
          </div>
          <input required placeholder="Reason for Leaving *" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} className="px-3 py-2 rounded border border-slate-300" />
          <Button type="submit" disabled={!form.studentId}>Issue TC &amp; Move to Alumni</Button>
        </form>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="overflow-hidden">
          <div className="p-4 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">Issued TC Register ({tcs.length})</h2>
          </div>
          <div className="divide-y divide-slate-100 p-4 text-xs tabular-nums">
            {tcs.map((t) => (
              <div key={t.id} className="py-2.5 flex justify-between items-start">
                <div>
                  <p className="font-semibold text-slate-900">
                    {t.student.firstName} {t.student.lastName} <span className="font-mono text-blue-700">({t.tcNumber})</span>
                  </p>
                  <p className="text-slate-500">
                    Roll No. {t.student.scholarNo} • Class {t.lastClassAttended} • {t.reason}
                  </p>
                  {showAlumniFields && (t.currentInstitution || t.alumniPhone || t.alumniEmail) && (
                    <p className="text-[11px] text-emerald-700 mt-0.5">
                      {t.currentInstitution ? `Now at: ${t.currentInstitution}` : ''}
                      {t.alumniPhone ? ` • ${t.alumniPhone}` : ''}
                      {t.alumniEmail ? ` • ${t.alumniEmail}` : ''}
                    </p>
                  )}
                </div>
                <div className="flex flex-col items-end gap-1">
                  <Badge variant="info">{t.issueDate}</Badge>
                  {showAlumniFields && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTc(t);
                        setAlumniForm({
                          currentInstitution: t.currentInstitution || '',
                          alumniPhone: t.alumniPhone || '',
                          alumniEmail: t.alumniEmail || '',
                        });
                      }}
                      className="text-[11px] font-semibold text-blue-700 hover:underline print:hidden"
                    >
                      Edit Alumni Info
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>

        {editingTc && (
          <Card className="p-5 lg:col-span-2 border-blue-200 bg-blue-50/40 print:hidden">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              Update Alumni Details — {editingTc.student.firstName} {editingTc.student.lastName} ({editingTc.tcNumber})
            </h3>
            <form onSubmit={handleSaveAlumni} className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
              <input
                placeholder="Current College / Company"
                value={alumniForm.currentInstitution}
                onChange={(e) => setAlumniForm({ ...alumniForm, currentInstitution: e.target.value })}
                className="px-3 py-2 rounded border border-slate-300 bg-white"
              />
              <input
                placeholder="Alumni Phone / WhatsApp"
                value={alumniForm.alumniPhone}
                onChange={(e) => setAlumniForm({ ...alumniForm, alumniPhone: e.target.value })}
                className="px-3 py-2 rounded border border-slate-300 bg-white"
              />
              <input
                type="email"
                placeholder="Alumni Email"
                value={alumniForm.alumniEmail}
                onChange={(e) => setAlumniForm({ ...alumniForm, alumniEmail: e.target.value })}
                className="px-3 py-2 rounded border border-slate-300 bg-white"
              />
              <div className="flex gap-2">
                <Button type="submit" size="sm">Save</Button>
                <Button type="button" variant="secondary" size="sm" onClick={() => setEditingTc(null)}>Cancel</Button>
              </div>
            </form>
          </Card>
        )}

        <Card className="overflow-hidden">
          <div className="p-4 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">Alumni Directory ({alPagination.total})</h2>
          </div>
          <div className="divide-y divide-slate-100 p-4 text-xs tabular-nums">
            {alumni.map((a) => (
              <div key={a.id} className="py-2.5 flex justify-between items-center">
                <div>
                  <p className="font-semibold text-slate-900">{a.firstName} {a.lastName}</p>
                  <p className="text-slate-500">
                    Roll No. {a.scholarNo} • Last Class {a.className}-{a.section} • {a.tcNumber || a.passedOutSession || 'Alumni'}
                  </p>
                </div>
                <span className="text-slate-500">{a.fatherMobile}</span>
              </div>
            ))}
          </div>
          <PaginationBar
            page={alPagination.page}
            totalPages={alPagination.totalPages}
            total={alPagination.total}
            limit={alPagination.limit}
            onPageChange={setAlPage}
          />
        </Card>
      </div>
    </div>
  );
}
