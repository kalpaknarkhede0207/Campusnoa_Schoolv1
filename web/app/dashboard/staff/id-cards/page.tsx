'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Info, Printer } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Button, PageHeader } from '@/components/ui/Primitives';
import { IdCardField, IdCardView } from '@/components/cards/IdCardView';
import { STAFF_TABS } from '../_tabs';

interface StaffRow {
  id: string;
  employeeCode: string;
  name: string;
  designation: string;
  department: string;
  phone: string;
  email: string;
  photoUrl?: string | null;
  bloodGroup?: string;
  joiningDate?: string;
}

export default function StaffIdCardsPage() {
  const { activeSchool } = useAuth();
  const docSettings = activeSchool?.templateConfig?.documentSettings || {};
  const showIdLogo = docSettings.idCardShowLogo !== false;

  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [dept, setDept] = useState('ALL');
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
    const res = await apiFetch<{ staff: StaffRow[] }>('/staff', { schoolId: activeSchool.id });
    setStaff(res.staff);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const visible = dept === 'ALL' ? staff : staff.filter((s) => s.department === dept);
  const missingStampOrSign = !activeSchool?.stampUrl || !activeSchool?.principalSignatureUrl;

  return (
    <div>
      <PageHeader
        title="Staff & Teacher Identity Cards"
        description="Print CR80 employee identity cards with photos, school branding, stamp & Principal signature."
        actions={
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <select
              value={dept}
              onChange={(e) => setDept(e.target.value)}
              className="px-3 py-2 rounded-[10px] border border-slate-300 text-xs bg-white"
            >
              <option value="ALL">All Departments</option>
              <option value="ACADEMIC">ACADEMIC</option>
              <option value="ACCOUNTS">ACCOUNTS</option>
              <option value="TRANSPORT">TRANSPORT</option>
              <option value="ADMIN">ADMIN</option>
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
              <Printer className="w-3.5 h-3.5" /> Print ({visible.length})
            </Button>
          </div>
        }
      />
      <div className="print:hidden">
        <SectionTabs tabs={STAFF_TABS} />
      </div>

      {missingStampOrSign && (
        <div className="print:hidden mb-4 px-4 py-2.5 rounded-[10px] bg-amber-50 border border-amber-200 text-xs text-[#9A4B00] flex items-center justify-between gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5">
            <Info className="w-4 h-4 shrink-0" />
            Upload your school stamp and Principal signature in Template Studio to display them on all staff ID cards.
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
        {visible.map((st) => {
          const fields: IdCardField[] = [
            { label: 'Dept', value: st.department },
            { label: 'Phone', value: st.phone, mono: true },
            { label: 'Email', value: st.email },
            ...(st.bloodGroup ? [{ label: 'Blood Group', value: st.bloodGroup }] : []),
            ...(st.joiningDate ? [{ label: 'Joined', value: st.joiningDate }] : []),
          ];

          return (
            <IdCardView
              key={st.id}
              variant="staff"
              school={activeSchool}
              orientation={orientation}
              showLogo={showIdLogo}
              fullName={st.name}
              subtitle={st.designation}
              codeLabel="EMP"
              codeValue={st.employeeCode}
              photoUrl={st.photoUrl}
              fields={fields}
            />
          );
        })}
      </div>
    </div>
  );
}
