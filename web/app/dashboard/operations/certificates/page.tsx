'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Button, Card, PageHeader } from '@/components/ui/Primitives';
import { OPS_TABS } from '../_tabs';

interface CertItem {
  id: string;
  certificateType: string;
  status: string;
  certificateNo?: string;
  appliedDate: string;
  student: {
    firstName: string;
    lastName: string;
    className: string;
    section: string;
    scholarNo: string;
  };
}

export default function CertificatesPage() {
  const { activeSchool } = useAuth();
  const [certificates, setCertificates] = useState<CertItem[]>([]);

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{ certificates: CertItem[] }>('/operations/certificates', {
      schoolId: activeSchool.id,
    });
    setCertificates(res.certificates);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const generateCert = async (id: string) => {
    await apiFetch(`/operations/certificates/${id}`, {
      method: 'PATCH',
      schoolId: activeSchool?.id,
      body: JSON.stringify({ status: 'GENERATED' }),
    });
    loadData();
  };

  return (
    <div>
      <PageHeader
        title="Student Certificates"
        description="Issue Bonafide, Birth, Character, and Transfer Certificates."
      />
      <SectionTabs tabs={OPS_TABS} />

      <div className="space-y-3">
        {certificates.map((c) => (
          <Card key={c.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-semibold text-slate-900">{c.certificateType}</h4>
                <Badge variant={c.status === 'GENERATED' ? 'success' : 'warning'}>{c.status}</Badge>
              </div>
              <p className="text-xs text-slate-700 mt-1">
                {c.student.firstName} {c.student.lastName} • {c.student.className}-{c.student.section} (Scholar #{c.student.scholarNo})
              </p>
              <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
                Applied: {c.appliedDate} {c.certificateNo ? `• No: ${c.certificateNo}` : ''}
              </p>
            </div>
            <div>
              {c.status === 'APPLIED' ? (
                <Button size="sm" onClick={() => generateCert(c.id)}>
                  Generate Certificate
                </Button>
              ) : (
                <Link
                  href={`/dashboard/operations/certificates/${c.id}`}
                  className="px-3 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  View &amp; Print
                </Link>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
