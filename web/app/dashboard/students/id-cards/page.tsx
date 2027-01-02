'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Info, Printer } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SCHOOL_CLASSES, SECTIONS } from '@/lib/constants';
import { Button, PageHeader } from '@/components/ui/Primitives';
import { IdCardField, IdCardView } from '@/components/cards/IdCardView';

interface StudentRow {
  id: string;
  scholarNo: string;
  admissionNo: string;
  rollNo?: string;
  firstName: string;
  lastName: string;
  className: string;
  section: string;
  dateOfBirth?: string;
  bloodGroup?: string;
  fatherName: string;
  fatherMobile: string;
  address?: string;
  rfidCardNo?: string;
  house?: string;
  photoUrl?: string | null;
}

export default function BulkIdCardsPage() {
  const { activeSchool, isFeatureEnabled } = useAuth();
  const showRfid = isFeatureEnabled('attendance', 'tab_att_rfid', true);
  const docSettings = activeSchool?.templateConfig?.documentSettings || {};
  const showIdLogo = docSettings.idCardShowLogo !== false;
  const showBloodGroup = docSettings.idCardShowBloodGroup !== false;
  const showFatherMobile = docSettings.idCardShowFatherMobile !== false;

  const [students, setStudents] = useState<StudentRow[]>([]);
  const [classFilter, setClassFilter] = useState('Nursery');
  const [sectionFilter, setSectionFilter] = useState('A');
  const [orientation, setOrientation] = useState<'LANDSCAPE' | 'PORTRAIT'>(
    docSettings.idCardOrientation === 'PORTRAIT' ? 'PORTRAIT' : 'LANDSCAPE'
  );

  useEffect(() => {
    if (docSettings.idCardOrientation === 'PORTRAIT' || docSettings.idCardOrientation === 'LANDSCAPE') {
      setOrientation(docSettings.idCardOrientation);
    }
  }, [docSettings.idCardOrientation]);

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const params = new URLSearchParams({
      className: classFilter,
      section: sectionFilter,
      limit: '100',
    });
    const res = await apiFetch<{ students: StudentRow[] }>(`/students?${params.toString()}`, {
      schoolId: activeSchool.id,
    });
    setStudents(res.students);
  }, [activeSchool?.id, classFilter, sectionFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const missingStampOrSign = !activeSchool?.stampUrl || !activeSchool?.principalSignatureUrl;

  return (
    <div>
      <div className="mb-3 print:hidden">
        <Link
          href="/dashboard/students"
          className="inline-flex items-center gap-1 text-xs font-medium text-[#52627A] hover:text-[#0B2545]"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Student Register
        </Link>
      </div>

      <PageHeader
        title="Bulk Student I-Card Generator"
        description="Print CR80 Portrait or Landscape student identity cards with photos, school branding, stamp & Principal signature."
        actions={
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="px-3 py-2 rounded-[10px] border border-slate-300 text-xs bg-white"
            >
              {SCHOOL_CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select
              value={sectionFilter}
              onChange={(e) => setSectionFilter(e.target.value)}
              className="px-3 py-2 rounded-[10px] border border-slate-300 text-xs bg-white"
            >
              {SECTIONS.map((sec) => <option key={sec} value={sec}>Section {sec}</option>)}
            </select>
            <select
              value={orientation}
              onChange={(e) => setOrientation(e.target.value as 'LANDSCAPE' | 'PORTRAIT')}
              className="px-3 py-2 rounded-[10px] border border-slate-300 text-xs bg-white"
            >
              <option value="LANDSCAPE">Landscape Card</option>
              <option value="PORTRAIT">Portrait Card</option>
            </select>
            <Button onClick={() => window.print()}>
              <Printer className="w-3.5 h-3.5" /> Print Batch ({students.length})
            </Button>
          </div>
        }
      />

      {missingStampOrSign && (
        <div className="print:hidden mb-4 px-4 py-2.5 rounded-[10px] bg-amber-50 border border-amber-200 text-xs text-[#9A4B00] flex items-center justify-between gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5">
            <Info className="w-4 h-4 shrink-0" />
            Upload your school stamp and Principal signature in Template Studio to show them automatically on every ID card.
          </span>
          <Link href="/dashboard/settings/template" className="font-semibold text-[#0A66C2] hover:underline">
            Open Template Studio →
          </Link>
        </div>
      )}

      <div
        className={`grid gap-4 print:gap-3 ${
          orientation === 'PORTRAIT'
            ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 print:grid-cols-3'
            : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3 print:grid-cols-2'
        }`}
      >
        {students.map((st) => {
          const fields: IdCardField[] = [
            { label: 'Father', value: st.fatherName },
            ...(showFatherMobile ? [{ label: 'Mobile', value: st.fatherMobile, mono: true }] : []),
            ...(st.dateOfBirth ? [{ label: 'DOB', value: st.dateOfBirth }] : []),
            ...(showBloodGroup && st.bloodGroup ? [{ label: 'Blood Group', value: st.bloodGroup }] : []),
            ...(st.house ? [{ label: 'House', value: st.house }] : []),
            ...(showRfid && st.rfidCardNo ? [{ label: 'RFID', value: st.rfidCardNo, mono: true }] : []),
          ];

          return (
            <IdCardView
              key={st.id}
              variant="student"
              school={activeSchool}
              orientation={orientation}
              showLogo={showIdLogo}
              fullName={`${st.firstName} ${st.lastName}`.trim()}
              subtitle={`Class ${st.className} - ${st.section}${st.rollNo ? ` • Roll ${st.rollNo}` : ''}`}
              codeLabel="ID"
              codeValue={st.scholarNo}
              photoUrl={st.photoUrl}
              fields={fields}
            />
          );
        })}
      </div>
    </div>
  );
}
