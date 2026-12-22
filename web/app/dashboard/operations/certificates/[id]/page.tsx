'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Printer } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { Button, Card, PageHeader } from '@/components/ui/Primitives';

interface CertDetail {
  id: string;
  certificateType: string;
  certificateNo?: string;
  appliedDate: string;
  student: {
    firstName: string;
    lastName: string;
    className: string;
    section: string;
    scholarNo: string;
    fatherName: string;
    dateOfBirth: string;
  };
}

export default function CertificatePrintPage() {
  const { id } = useParams<{ id: string }>();
  const { activeSchool } = useAuth();
  const [cert, setCert] = useState<CertDetail | null>(null);

  useEffect(() => {
    if (!activeSchool?.id || !id) return;
    apiFetch<{ certificate: CertDetail }>(`/operations/certificates/${id}`, {
      schoolId: activeSchool.id,
    })
      .then((res) => setCert(res.certificate))
      .catch(console.error);
  }, [activeSchool?.id, id]);

  if (!cert) return <p className="text-xs text-slate-500">Loading certificate...</p>;

  return (
    <div>
      <div className="mb-3">
        <Link
          href="/dashboard/operations/certificates"
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Certificates
        </Link>
      </div>

      <PageHeader
        title={`${cert.certificateType} Certificate`}
        actions={
          <Button onClick={() => window.print()}>
            <Printer className="w-3.5 h-3.5" /> Print Certificate
          </Button>
        }
      />

      <Card className="p-8 max-w-2xl border-2 border-slate-300 space-y-6">
        <div className="text-center border-b border-slate-200 pb-4">
          <h2 className="text-lg font-bold text-slate-900 uppercase">{activeSchool?.name}</h2>
          <p className="text-xs text-slate-500">{activeSchool?.address}, {activeSchool?.city}</p>
          <p className="mt-3 text-sm font-bold uppercase tracking-wider text-blue-800 underline">
            {cert.certificateType} Certificate
          </p>
        </div>

        <p className="text-sm text-slate-800 leading-relaxed">
          This is to certify that <strong>{cert.student.firstName} {cert.student.lastName}</strong>,
          son/daughter of <strong>{cert.student.fatherName}</strong>, bearing Scholar No.{' '}
          <strong>#{cert.student.scholarNo}</strong> and Date of Birth{' '}
          <strong>{cert.student.dateOfBirth}</strong>, is a bonafide student of Class{' '}
          <strong>{cert.student.className} - {cert.student.section}</strong> during the academic
          session <strong>{activeSchool?.session}</strong>.
        </p>

        <div className="flex justify-between items-end pt-10 text-xs text-slate-600">
          <span className="tabular-nums">Certificate No: {cert.certificateNo || 'PENDING'}</span>
          <span className="border-t border-slate-400 pt-1 px-4 font-medium">Principal Signature</span>
        </div>
      </Card>
    </div>
  );
}
