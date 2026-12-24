'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Printer, User } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { Button, Card } from '@/components/ui/Primitives';
import { CampusNoaLogo } from '@/components/ui/CampusNoaLogo';

interface ReportCardData {
  id: string;
  examName: string;
  session: string;
  subjects: { subject: string; maxMarks: number; theoryMarks?: number; internalMarks?: number; marksObtained: number; grade: string }[];
  coScholastic?: { trait: string; grade: string }[];
  totalMarks: number;
  obtainedMarks: number;
  percentage: number;
  overallGrade: string;
  attendanceDays: number;
  totalWorkingDays: number;
  teacherRemarks?: string;
  publishedDate: string;
  student: {
    scholarNo: string;
    firstName: string;
    lastName: string;
    className: string;
    section: string;
    fatherName: string;
    motherName: string;
    dateOfBirth: string;
    photoUrl?: string | null;
    school: { name: string; address: string; city: string; board: string; logoUrl?: string | null };
  };
}

export default function TeacherReportCardPrintPage() {
  const params = useParams();
  const id = String(params.id || '');
  const { activeSchool, getLabel } = useAuth();
  const idLabel = getLabel('scholarNoLabel', 'Roll No.');
  const [card, setCard] = useState<ReportCardData | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id || !activeSchool?.id) return;
    apiFetch<{ reportCard: ReportCardData }>(`/teacher/report-cards/${id}`, {
      schoolId: activeSchool.id,
    })
      .then((res) => setCard(res.reportCard))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load report card'));
  }, [id, activeSchool?.id]);

  if (error) {
    return (
      <Card className="p-6 text-center space-y-3">
        <p className="text-sm text-rose-600 font-medium">{error}</p>
        <Link href="/teacher/marks" className="text-xs text-blue-700 hover:underline">
          ← Back to Marks Entry
        </Link>
      </Card>
    );
  }

  if (!card) {
    return <p className="text-xs text-slate-500 p-6">Loading report card...</p>;
  }

  const docSettings = activeSchool?.templateConfig?.documentSettings || {};
  const sigLeft = docSettings.signatureLeft?.trim() || 'Class Teacher';
  const sigMiddle = docSettings.signatureMiddle?.trim() || 'Parent / Guardian';
  const sigRight = docSettings.signatureRight?.trim() || 'Principal';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between print:hidden">
        <Link
          href="/teacher/marks"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Marks Entry
        </Link>
        <Button onClick={() => window.print()}>
          <Printer className="w-4 h-4" /> Print Report Card
        </Button>
      </div>

      <Card className="p-8 max-w-3xl mx-auto border-2 border-[#06285B] print:border print:shadow-none space-y-6 bg-white">
        <div className="flex items-center justify-between border-b-2 border-[#06285B] pb-4 gap-4">
          <CampusNoaLogo
            variant="light"
            compact
            customLogoUrl={card.student.school.logoUrl}
            schoolName={card.student.school.name}
          />
          <div className="text-right">
            <h1 className="text-lg font-extrabold text-[#06285B]">{card.student.school.name}</h1>
            <p className="text-xs text-slate-600">{card.student.school.address}, {card.student.school.city}</p>
            <p className="text-xs font-bold text-[#009B72] mt-0.5">
              {card.examName} • Session {card.session}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 bg-slate-50 border border-slate-200 rounded-lg p-4">
          <div className="grid grid-cols-2 gap-x-8 gap-y-1 text-xs flex-1">
            <p><span className="font-semibold text-slate-500">Student:</span> <strong className="text-slate-900">{card.student.firstName} {card.student.lastName}</strong></p>
            <p><span className="font-semibold text-slate-500">{idLabel}:</span> <strong className="text-slate-900">{card.student.scholarNo}</strong></p>
            <p><span className="font-semibold text-slate-500">Class:</span> <strong>{card.student.className}-{card.student.section}</strong></p>
            <p><span className="font-semibold text-slate-500">DOB:</span> {card.student.dateOfBirth}</p>
            <p><span className="font-semibold text-slate-500">Father:</span> {card.student.fatherName}</p>
            <p><span className="font-semibold text-slate-500">Mother:</span> {card.student.motherName}</p>
          </div>
          <div className="w-16 h-20 rounded-md overflow-hidden border border-slate-300 bg-white flex items-center justify-center shrink-0">
            {card.student.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={card.student.photoUrl} alt="Student" className="w-full h-full object-cover" />
            ) : (
              <User className="w-6 h-6 text-slate-400" />
            )}
          </div>
        </div>

        <table className="w-full text-xs border-collapse border border-slate-300">
          <thead>
            <tr className="bg-[#06285B] text-white">
              <th className="border border-slate-300 px-3 py-2 text-left">Subject</th>
              <th className="border border-slate-300 px-3 py-2 text-center">Max Marks</th>
              <th className="border border-slate-300 px-3 py-2 text-center">Obtained</th>
              <th className="border border-slate-300 px-3 py-2 text-center">Grade</th>
            </tr>
          </thead>
          <tbody>
            {card.subjects.map((sub, i) => (
              <tr key={i} className="even:bg-slate-50">
                <td className="border border-slate-300 px-3 py-2 font-medium">{sub.subject}</td>
                <td className="border border-slate-300 px-3 py-2 text-center">{sub.maxMarks}</td>
                <td className="border border-slate-300 px-3 py-2 text-center font-semibold">{sub.marksObtained}</td>
                <td className="border border-slate-300 px-3 py-2 text-center font-bold text-[#06285B]">{sub.grade}</td>
              </tr>
            ))}
            <tr className="bg-slate-100 font-bold">
              <td className="border border-slate-300 px-3 py-2">TOTAL</td>
              <td className="border border-slate-300 px-3 py-2 text-center">{card.totalMarks}</td>
              <td className="border border-slate-300 px-3 py-2 text-center">{card.obtainedMarks}</td>
              <td className="border border-slate-300 px-3 py-2 text-center text-[#009B72]">
                {card.percentage}% ({card.overallGrade})
              </td>
            </tr>
          </tbody>
        </table>

        {card.coScholastic && card.coScholastic.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
            {card.coScholastic.map((co, i) => (
              <div key={i} className="flex justify-between px-3 py-1.5 rounded border border-slate-200 bg-slate-50">
                <span className="text-slate-600">{co.trait}</span>
                <span className="font-bold text-[#06285B]">{co.grade}</span>
              </div>
            ))}
          </div>
        )}

        <div className="text-xs bg-slate-50 border border-slate-200 rounded p-3 space-y-1">
          <p><span className="font-semibold text-slate-600">Attendance:</span> {card.attendanceDays} / {card.totalWorkingDays} days</p>
          <p><span className="font-semibold text-slate-600">Class Teacher&apos;s Remarks:</span> {card.teacherRemarks || 'Good progress. Keep it up!'}</p>
        </div>

        <div className="grid grid-cols-3 gap-6 pt-10 text-center text-xs font-semibold text-slate-600">
          <div className="border-t border-slate-400 pt-1">{sigLeft}</div>
          <div className="border-t border-slate-400 pt-1">{sigMiddle}</div>
          <div className="border-t border-slate-400 pt-1">{sigRight}</div>
        </div>
      </Card>
    </div>
  );
}
