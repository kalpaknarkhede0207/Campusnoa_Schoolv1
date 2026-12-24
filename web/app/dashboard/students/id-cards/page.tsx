'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Printer } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SCHOOL_CLASSES, SECTIONS } from '@/lib/constants';
import { Button, Card, PageHeader } from '@/components/ui/Primitives';

interface StudentRow {
  id: string;
  scholarNo: string;
  admissionNo: string;
  firstName: string;
  lastName: string;
  className: string;
  section: string;
  bloodGroup?: string;
  fatherName: string;
  fatherMobile: string;
  rfidCardNo?: string;
  house?: string;
  photoUrl?: string | null;
}

export default function BulkIdCardsPage() {
  const { activeSchool } = useAuth();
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

  return (
    <div>
      <div className="mb-3 print:hidden">
        <Link
          href="/dashboard/students"
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Student Register
        </Link>
      </div>

      <PageHeader
        title="Bulk Student I-Card Generator"
        description="Print Portrait or Landscape student identity cards by class (Nursery to 10th)."
        actions={
          <div className="flex items-center gap-2 print:hidden">
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="px-3 py-1.5 rounded-md border border-slate-300 text-xs bg-white"
            >
              {SCHOOL_CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select
              value={sectionFilter}
              onChange={(e) => setSectionFilter(e.target.value)}
              className="px-3 py-1.5 rounded-md border border-slate-300 text-xs bg-white"
            >
              {SECTIONS.map((sec) => <option key={sec} value={sec}>Section {sec}</option>)}
            </select>
            <select
              value={orientation}
              onChange={(e) => setOrientation(e.target.value as 'LANDSCAPE' | 'PORTRAIT')}
              className="px-3 py-1.5 rounded-md border border-slate-300 text-xs bg-white"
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

      <div
        className={`grid gap-4 ${
          orientation === 'PORTRAIT'
            ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
            : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
        }`}
      >
        {students.map((st) => {
          const initials = `${st.firstName[0] || ''}${st.lastName[0] || ''}`.toUpperCase();
          return (
            <Card key={st.id} className="overflow-hidden border-slate-300">
              <div className="bg-slate-900 text-white px-4 py-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  {showIdLogo && activeSchool?.logoUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={activeSchool.logoUrl}
                      alt={activeSchool.name}
                      className="w-6 h-6 rounded bg-white object-contain p-0.5 shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{activeSchool?.name}</p>
                    <p className="text-[10px] text-blue-200">Session {activeSchool?.session}</p>
                  </div>
                </div>
                <span className="text-[10px] font-mono bg-white/15 px-1.5 py-0.5 rounded shrink-0">
                  #{st.scholarNo}
                </span>
              </div>
              <div className={`p-4 text-xs tabular-nums ${orientation === 'PORTRAIT' ? 'text-center' : 'flex items-center gap-3'}`}>
                <div
                  className={`w-12 h-12 rounded-lg overflow-hidden bg-blue-50 border border-blue-200 text-blue-800 font-bold flex items-center justify-center shrink-0 ${
                    orientation === 'PORTRAIT' ? 'mx-auto mb-2' : ''
                  }`}
                >
                  {st.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={st.photoUrl}
                      alt={`${st.firstName} ${st.lastName}`}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    initials
                  )}
                </div>
                <div className="min-w-0 space-y-0.5">
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {st.firstName} {st.lastName}
                  </p>
                  <p className="text-slate-600 font-medium">
                    Class {st.className}-{st.section} {showBloodGroup && st.bloodGroup ? `• ${st.bloodGroup}` : ''}
                  </p>
                  <p className="text-[11px] text-slate-500">Father: {st.fatherName}</p>
                  {showFatherMobile && (
                    <p className="text-[11px] text-slate-500 font-mono">{st.fatherMobile}</p>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
