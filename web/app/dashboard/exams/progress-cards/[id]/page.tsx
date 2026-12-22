'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Printer } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { Badge, Button, Card, PageHeader } from '@/components/ui/Primitives';

interface ProgressCardDetail {
  id: string;
  examName: string;
  session: string;
  subjects: { subject: string; maxMarks: number; marksObtained: number; grade: string }[];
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
    firstName: string;
    lastName: string;
    scholarNo: string;
    admissionNo: string;
    className: string;
    section: string;
    fatherName: string;
    motherName: string;
    dateOfBirth: string;
  };
}

export default function ProgressCardDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { activeSchool } = useAuth();
  const [card, setCard] = useState<ProgressCardDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeSchool?.id || !id) return;
    setLoading(true);
    apiFetch<{ progressCard: ProgressCardDetail }>(`/exams/progress-cards/${id}`, {
      schoolId: activeSchool.id,
    })
      .then((res) => setCard(res.progressCard))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [activeSchool?.id, id]);

  if (loading) return <p className="text-xs text-slate-500">Loading report card...</p>;
  if (!card) return <p className="text-xs text-slate-500">Progress card not found.</p>;

  return (
    <div>
      <div className="mb-3">
        <Link
          href="/dashboard/exams/progress-cards"
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Progress Cards
        </Link>
      </div>

      <PageHeader
        title="Academic Progress Card"
        description={`${card.student.firstName} ${card.student.lastName} • ${card.examName}`}
        actions={
          <Button onClick={() => window.print()}>
            <Printer className="w-3.5 h-3.5" /> Print Report Card
          </Button>
        }
      />

      <Card className="p-6 max-w-3xl space-y-5">
        <div className="text-center border-b border-slate-200 pb-4">
          <h2 className="text-base font-bold text-slate-900 uppercase">{activeSchool?.name}</h2>
          <p className="text-xs text-slate-500">
            {activeSchool?.address}, {activeSchool?.city} • {card.examName} ({card.session})
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs bg-slate-50 border border-slate-200 p-3.5 rounded-md">
          <div><span className="text-slate-500">Student:</span> <strong>{card.student.firstName} {card.student.lastName}</strong></div>
          <div><span className="text-slate-500">Class:</span> <strong>{card.student.className} - {card.student.section}</strong></div>
          <div><span className="text-slate-500">Scholar No:</span> <strong className="tabular-nums">#{card.student.scholarNo}</strong></div>
          <div><span className="text-slate-500">Father:</span> <strong>{card.student.fatherName}</strong></div>
          <div><span className="text-slate-500">Mother:</span> <strong>{card.student.motherName}</strong></div>
          <div><span className="text-slate-500">DOB:</span> <strong className="tabular-nums">{card.student.dateOfBirth}</strong></div>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
            Part A — Scholastic Performance
          </h4>
          <table className="w-full text-xs border border-slate-200">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-3.5 py-2 text-left">Subject</th>
                <th className="px-3.5 py-2 text-right">Max Marks</th>
                <th className="px-3.5 py-2 text-right">Obtained</th>
                <th className="px-3.5 py-2 text-center">Grade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {card.subjects.map((sub) => (
                <tr key={sub.subject}>
                  <td className="px-3.5 py-2 font-medium text-slate-900">{sub.subject}</td>
                  <td className="px-3.5 py-2 text-right">{sub.maxMarks}</td>
                  <td className="px-3.5 py-2 text-right font-semibold">{sub.marksObtained}</td>
                  <td className="px-3.5 py-2 text-center"><Badge variant="success">{sub.grade}</Badge></td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-50 border-t border-slate-200 font-semibold tabular-nums">
              <tr>
                <td className="px-3.5 py-2">Grand Total</td>
                <td className="px-3.5 py-2 text-right">{card.totalMarks}</td>
                <td className="px-3.5 py-2 text-right">{card.obtainedMarks}</td>
                <td className="px-3.5 py-2 text-center">{card.overallGrade} ({card.percentage}%)</td>
              </tr>
            </tfoot>
          </table>
        </div>

        {card.coScholastic && card.coScholastic.length > 0 && (
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
              Part B — Habits &amp; Co-Scholastic Assessment
            </h4>
            <div className="grid grid-cols-2 gap-2">
              {card.coScholastic.map((item) => (
                <div
                  key={item.trait}
                  className="flex items-center justify-between px-3 py-2 rounded border border-slate-200 text-xs"
                >
                  <span className="text-slate-700">{item.trait}</span>
                  <Badge variant="info">{item.grade}</Badge>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 border border-slate-200 p-3 rounded-md tabular-nums">
          <p><strong>Attendance:</strong> {card.attendanceDays} / {card.totalWorkingDays} days</p>
          <p><strong>Class Teacher Remark:</strong> {card.teacherRemarks || '-'}</p>
        </div>

        <div className="flex justify-between pt-8 text-xs text-slate-500">
          <span className="border-t border-slate-400 pt-1 px-4">Class Teacher</span>
          <span className="border-t border-slate-400 pt-1 px-4">Principal</span>
        </div>
      </Card>
    </div>
  );
}
