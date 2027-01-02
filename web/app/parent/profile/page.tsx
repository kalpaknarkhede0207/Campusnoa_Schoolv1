'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { IdCard, Mail, Phone, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { Card, PageHeader } from '@/components/ui/Primitives';

interface ChildProfile {
  student: {
    scholarNo: string;
    admissionNo: string;
    rollNo?: string;
    firstName: string;
    lastName: string;
    className: string;
    section: string;
    dateOfBirth: string;
    bloodGroup?: string;
    house?: string;
    fatherName: string;
    fatherMobile: string;
    motherName: string;
    address: string;
    rfidCardNo?: string;
    medicalAlert?: string;
    photoUrl?: string | null;
    authorizedPickups?: { name: string; relation: string; phone: string }[];
    school: { name: string; code: string; session: string };
  };
  classTeacher?: {
    id: string;
    name: string;
    designation: string;
    qualification: string;
    phone: string;
    email: string;
    photoUrl?: string | null;
  } | null;
}

export default function ParentProfilePage() {
  const { activeSchool, activeStudentId, isRoleFeatureEnabled } = useAuth();
  const showRfid = isRoleFeatureEnabled('PARENT', 'attendance', 'rfidLogs', {
    schoolModuleKey: 'attendance',
    schoolFeatureKey: 'tab_att_rfid',
  });
  const [data, setData] = useState<ChildProfile | null>(null);

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<ChildProfile>('/parent-portal/overview', {
      schoolId: activeSchool.id,
      studentId: activeStudentId || undefined,
    });
    setData(res);
  }, [activeSchool?.id, activeStudentId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const st = data?.student;
  const ct = data?.classTeacher;
  const initials = st ? `${st.firstName[0] || ''}${st.lastName[0] || ''}`.toUpperCase() : '';

  return (
    <div>
      <PageHeader
        title="Child Profile, Digital ID & Authorized Pickups"
        description="Student identity record and approved guardian pickup roster."
      />

      {st && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card className="p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                  <IdCard className="w-4 h-4 text-blue-700" /> Digital Student Card
                </h2>
                <span className="text-xs font-mono text-slate-500">#{st.scholarNo}</span>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 mb-4 pb-4 border-b border-slate-100 items-center sm:items-start">
                <div className="w-20 h-24 rounded-xl overflow-hidden bg-blue-50 border border-blue-200 text-blue-800 font-bold text-lg flex items-center justify-center shrink-0">
                  {st.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={st.photoUrl}
                      alt={`${st.firstName} ${st.lastName}`}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    initials || <User className="w-8 h-8 text-blue-400" />
                  )}
                </div>
                <div className="text-center sm:text-left min-w-0">
                  <p className="text-base font-bold text-slate-900">
                    {st.firstName} {st.lastName}
                  </p>
                  <p className="text-xs font-medium text-slate-600 mt-0.5">
                    Class {st.className}-{st.section} {st.bloodGroup ? `• Blood Group ${st.bloodGroup}` : ''}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {st.school.name} • Session {st.school.session}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs tabular-nums">
                <div><p className="text-slate-400">Name</p><p className="font-semibold text-slate-900">{st.firstName} {st.lastName}</p></div>
                <div><p className="text-slate-400">Class</p><p className="font-semibold text-slate-900">{st.className}-{st.section}</p></div>
                <div><p className="text-slate-400">Admission No</p><p className="font-mono">{st.admissionNo}</p></div>
                <div><p className="text-slate-400">Date of Birth</p><p>{st.dateOfBirth}</p></div>
                <div><p className="text-slate-400">Father</p><p>{st.fatherName} ({st.fatherMobile})</p></div>
                <div><p className="text-slate-400">Mother</p><p>{st.motherName}</p></div>
                {showRfid && (
                  <div><p className="text-slate-400">RFID Card</p><p className="font-mono">{st.rfidCardNo || '—'}</p></div>
                )}
                <div><p className="text-slate-400">Medical Alert</p><p className="text-rose-700 font-medium">{st.medicalAlert || 'None'}</p></div>
                <div className="col-span-2"><p className="text-slate-400">Address</p><p>{st.address}</p></div>
              </div>
            </Card>

            <Card className="p-5">
              <h2 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-700" /> Authorized Campus Pickups
              </h2>
              {st.authorizedPickups && st.authorizedPickups.length > 0 ? (
                <div className="divide-y divide-slate-100 text-xs">
                  {st.authorizedPickups.map((p, idx) => (
                    <div key={idx} className="py-2.5 flex justify-between">
                      <div>
                        <p className="font-semibold text-slate-900">{p.name}</p>
                        <p className="text-slate-500">{p.relation}</p>
                      </div>
                      <span className="font-mono text-slate-700">{p.phone}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-slate-600 space-y-1">
                  <p><span className="font-semibold">Primary Guardian:</span> {st.fatherName} ({st.fatherMobile})</p>
                  <p><span className="font-semibold">Secondary Guardian:</span> {st.motherName}</p>
                </div>
              )}
            </Card>
          </div>

          {ct && (
            <Card className="p-4 border-l-4 border-l-[#009B72] flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-12 h-12 rounded-xl overflow-hidden bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
                  {ct.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={ct.photoUrl} alt={ct.name} className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-6 h-6 text-[#009B72]" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#009B72]">
                    Class Teacher • Emergency Contact
                  </p>
                  <p className="text-sm font-bold text-slate-900 truncate">{ct.name}</p>
                  <p className="text-xs text-slate-500 truncate">
                    {ct.designation} • {ct.qualification}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={`tel:${ct.phone}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#009B72] text-white text-xs font-semibold hover:bg-[#007D5B]"
                >
                  <Phone className="w-3.5 h-3.5" /> Call {ct.phone}
                </a>
                <a
                  href={`mailto:${ct.email}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50"
                >
                  <Mail className="w-3.5 h-3.5" /> Email
                </a>
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
