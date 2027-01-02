'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Printer } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { Badge, Button, Card, PageHeader } from '@/components/ui/Primitives';

interface StudentDetail {
  id: string;
  scholarNo: string;
  admissionNo: string;
  rollNo?: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: string;
  bloodGroup?: string;
  house?: string;
  className: string;
  section: string;
  medium: string;
  fatherName: string;
  fatherMobile: string;
  motherName: string;
  address: string;
  rfidCardNo?: string;
  photoUrl?: string | null;
  busStopName?: string;
  busRoute?: { routeNumber: string; routeName: string; busNumber: string };
  attendances: { id: string; date: string; status: string; markedVia: string }[];
  feePayments: { id: string; receiptNo: string; installment: string; netPaidAmount: number; paymentDate: string }[];
  progressCards: { id: string; examName: string; percentage: number; overallGrade: string }[];
}

const DOC_TYPES = ['BIRTH_CERT', 'AADHAAR', 'APAAR_CARD', 'PREV_TC', 'PHOTO', 'CASTE_CERT'] as const;

export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { activeSchool, isFeatureEnabled } = useAuth();
  const showRfid = isFeatureEnabled('attendance', 'tab_att_rfid', true);
  const [student, setStudent] = useState<StudentDetail | null>(null);
  const [docs, setDocs] = useState<{ docType: string; status: string; docNumber?: string }[]>([]);
  const [loading, setLoading] = useState(true);

  const loadStudent = useCallback(async () => {
    if (!activeSchool?.id || !id) return;
    setLoading(true);
    try {
      const [res, dRes] = await Promise.all([
        apiFetch<{ student: StudentDetail }>(`/students/${id}`, { schoolId: activeSchool.id }),
        apiFetch<{ documents: { docType: string; status: string; docNumber?: string }[] }>(`/students/${id}/documents`, { schoolId: activeSchool.id }),
      ]);
      setStudent(res.student);
      setDocs(dRes.documents);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [activeSchool?.id, id]);

  useEffect(() => {
    loadStudent();
  }, [loadStudent]);

  const handleDocStatus = async (docType: string, status: 'VERIFIED' | 'PENDING' | 'MISSING') => {
    await apiFetch(`/students/${id}/documents`, {
      method: 'PUT',
      schoolId: activeSchool?.id,
      body: JSON.stringify({ docType, status }),
    });
    loadStudent();
  };

  if (loading) {
    return <p className="text-xs text-slate-500">Loading student record...</p>;
  }

  if (!student) {
    return (
      <Card className="p-6 text-center">
        <p className="text-sm font-medium text-slate-800">Student record not found.</p>
        <Link href="/dashboard/students" className="text-xs text-blue-700 hover:underline mt-2 inline-block">
          Back to Student Register
        </Link>
      </Card>
    );
  }

  return (
    <div>
      <div className="mb-3">
        <Link
          href="/dashboard/students"
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Student Register
        </Link>
      </div>

      <PageHeader
        title={`${student.firstName} ${student.lastName}`}
        description={`Roll No. ${student.scholarNo} • Class ${student.className} - ${student.section} • Admission No. ${student.admissionNo}`}
        actions={
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="w-3.5 h-3.5" /> Print Profile &amp; ID
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left: Personal & ID Card */}
        <div className="space-y-5">
          <Card className="p-5 border-t-4 border-t-blue-700">
            <div className="flex items-center justify-between text-[11px] text-slate-500 pb-3 border-b border-slate-200">
              <span className="font-semibold uppercase text-slate-800">{activeSchool?.name}</span>
              <span>{activeSchool?.session}</span>
            </div>
            <div className="mt-4 flex items-center gap-3.5">
              <div className="w-20 h-20 rounded-[12px] overflow-hidden bg-[#F2F6F9] border-2 border-slate-200 flex items-center justify-center font-bold text-xl text-[#0B2545] shrink-0">
                {student.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={student.photoUrl}
                    alt={`${student.firstName} ${student.lastName}`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  `${student.firstName.charAt(0)}${student.lastName.charAt(0) || ''}`.toUpperCase()
                )}
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-slate-900">
                  {student.firstName} {student.lastName}
                </h3>
                <p className="text-xs text-slate-600">
                  Class {student.className}-{student.section} • Roll {student.rollNo || '-'}
                </p>
                <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                  Roll No. {student.scholarNo}
                </p>
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">DOB</span>
                <span className="font-medium tabular-nums">{student.dateOfBirth}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Blood Group</span>
                <span className="font-medium">{student.bloodGroup || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">House</span>
                <span className="font-medium">{student.house || '-'}</span>
              </div>
              {showRfid && (
                <div className="flex justify-between">
                  <span className="text-slate-500">RFID Tag</span>
                  <span className="font-mono">{student.rfidCardNo || 'Unassigned'}</span>
                </div>
              )}
            </div>
            {(activeSchool?.stampUrl || activeSchool?.principalSignatureUrl) && (
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-end justify-end gap-3">
                {activeSchool?.stampUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={activeSchool.stampUrl} alt="School Stamp" className="h-10 w-10 object-contain opacity-85" />
                )}
                <div className="text-center">
                  {activeSchool?.principalSignatureUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={activeSchool.principalSignatureUrl} alt="Principal Signature" className="h-8 object-contain mx-auto" />
                  )}
                  <p className="text-[9px] font-semibold text-[#52627A] border-t border-slate-300 pt-0.5 mt-0.5">
                    Principal Signature
                  </p>
                </div>
              </div>
            )}
          </Card>

          <Card className="p-5">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-3">
              Parent &amp; Transport Details
            </h4>
            <div className="text-xs space-y-2">
              <p><span className="text-slate-500">Father:</span> <strong>{student.fatherName}</strong></p>
              <p><span className="text-slate-500">Mobile:</span> <strong className="tabular-nums">{student.fatherMobile}</strong></p>
              <p><span className="text-slate-500">Mother:</span> <strong>{student.motherName}</strong></p>
              <p><span className="text-slate-500">Address:</span> {student.address}</p>
              {student.busRoute && (
                <p className="pt-2 border-t border-slate-100">
                  <span className="text-slate-500">Bus Route:</span> {student.busRoute.routeNumber} ({student.busStopName})
                </p>
              )}
            </div>
          </Card>
        </div>

        {/* Right: Attendance, Fees, Progress Cards */}
        <div className="lg:col-span-2 space-y-5">
          <Card className="p-5">
            <h4 className="text-sm font-semibold text-slate-900 mb-3">Recent Attendance</h4>
            {student.attendances.length === 0 ? (
              <p className="text-xs text-slate-500">No attendance marked yet.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {student.attendances.map((a) => (
                  <div
                    key={a.id}
                    className="px-2.5 py-1.5 rounded border border-slate-200 text-xs flex items-center gap-2 tabular-nums"
                  >
                    <span className="text-slate-600">{a.date}</span>
                    <Badge
                      variant={
                        a.status === 'PRESENT'
                          ? 'success'
                          : a.status === 'ABSENT'
                            ? 'danger'
                            : 'warning'
                      }
                    >
                      {a.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-5">
            <h4 className="text-sm font-semibold text-slate-900 mb-3">Fee Receipts</h4>
            {student.feePayments.length === 0 ? (
              <p className="text-xs text-slate-500">No fee payments recorded.</p>
            ) : (
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2">Receipt</th>
                    <th className="py-2">Installment</th>
                    <th className="py-2">Date</th>
                    <th className="py-2 text-right">Amount</th>
                    <th className="py-2 text-right">View</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {student.feePayments.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2 font-mono">{p.receiptNo}</td>
                      <td className="py-2">{p.installment}</td>
                      <td className="py-2">{p.paymentDate}</td>
                      <td className="py-2 text-right font-semibold">₹{p.netPaidAmount}</td>
                      <td className="py-2 text-right">
                        <Link
                          href={`/dashboard/fees/receipts/${p.id}`}
                          className="text-blue-700 hover:underline"
                        >
                          Print
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>

          <Card className="p-5">
            <h4 className="text-sm font-semibold text-slate-900 mb-3">Document Verification Vault</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              {DOC_TYPES.map((dt) => {
                const current = docs.find((d) => d.docType === dt);
                const status = current?.status || 'PENDING';
                return (
                  <div key={dt} className="p-2.5 rounded border border-slate-200 flex items-center justify-between">
                    <span className="font-medium text-slate-800">{dt.replace('_', ' ')}</span>
                    <div className="flex items-center gap-1.5">
                      <Badge variant={status === 'VERIFIED' ? 'success' : status === 'MISSING' ? 'danger' : 'warning'}>
                        {status}
                      </Badge>
                      <button
                        type="button"
                        onClick={() => handleDocStatus(dt, status === 'VERIFIED' ? 'PENDING' : 'VERIFIED')}
                        className="px-2 py-0.5 rounded border border-slate-300 bg-white hover:bg-slate-50 text-[11px]"
                      >
                        {status === 'VERIFIED' ? 'Undo' : 'Verify'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card className="p-5">
            <h4 className="text-sm font-semibold text-slate-900 mb-3">Progress Cards</h4>
            {student.progressCards.length === 0 ? (
              <p className="text-xs text-slate-500">No progress cards published.</p>
            ) : (
              <div className="space-y-2">
                {student.progressCards.map((pc) => (
                  <div
                    key={pc.id}
                    className="flex items-center justify-between p-3 rounded border border-slate-200 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-slate-900">{pc.examName}</span>
                      <span className="ml-2 text-slate-500 tabular-nums">
                        {pc.percentage}% • Grade {pc.overallGrade}
                      </span>
                    </div>
                    <Link
                      href={`/dashboard/exams/progress-cards/${pc.id}`}
                      className="text-blue-700 font-medium hover:underline"
                    >
                      Open Report Card
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
