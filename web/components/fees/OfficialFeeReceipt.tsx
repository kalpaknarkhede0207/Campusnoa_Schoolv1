'use client';

import React from 'react';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';

export interface ReceiptSchoolInfo {
  name: string;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  contactNumber?: string | null;
  email?: string | null;
  board?: string | null;
  affiliationNo?: string | null;
  logoUrl?: string | null;
  stampUrl?: string | null;
  principalSignatureUrl?: string | null;
}

export interface ReceiptStudentInfo {
  firstName: string;
  lastName: string;
  scholarNo: string;
  admissionNo?: string | null;
  rollNo?: string | null;
  className: string;
  section: string;
  fatherName?: string | null;
  fatherMobile?: string | null;
  photoUrl?: string | null;
}

export interface ReceiptPaymentInfo {
  receiptNo: string;
  installment: string;
  amount?: number;
  lateFee?: number;
  gstAmount?: number;
  netPaidAmount: number;
  paymentMode: string;
  transactionId?: string | null;
  paymentDate: string;
  status?: string;
  collectedBy?: string | null;
  remarks?: string | null;
}

function formatDayAndDate(isoDate: string): string {
  const parsed = new Date(`${isoDate.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

export function OfficialFeeReceipt({
  school,
  student,
  payment,
  idLabel = 'Roll No.',
}: {
  school: ReceiptSchoolInfo;
  student: ReceiptStudentInfo;
  payment: ReceiptPaymentInfo;
  idLabel?: string;
}) {
  const status = payment.status || 'SUCCESS';
  const baseAmount = payment.amount ?? payment.netPaidAmount;
  const lateFee = payment.lateFee ?? 0;
  const gstAmount = payment.gstAmount ?? 0;
  const initials = `${student.firstName?.[0] || ''}${student.lastName?.[0] || ''}`.toUpperCase() || 'ST';
  const addressLine = [school.address, school.city, school.state, school.pincode]
    .filter(Boolean)
    .join(', ');

  return (
    <div className="bg-white border border-slate-300 rounded-xl overflow-hidden shadow-sm print:shadow-none print:rounded-none print:border-slate-400 text-slate-900">
      {/* Top Accent Bar */}
      <div className="h-2 bg-gradient-to-r from-[#06285B] via-[#0066CC] to-[#009B72]" />

      <div className="p-5 sm:p-6 space-y-5">
        {/* School Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-14 h-14 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
              {school.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={school.logoUrl}
                  alt={school.name}
                  className="w-full h-full object-contain bg-white p-1"
                />
              ) : (
                <span className="text-sm font-extrabold text-[#06285B]">
                  {school.name.slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold text-[#06285B] uppercase tracking-tight leading-tight">
                {school.name}
              </h2>
              {addressLine && (
                <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">{addressLine}</p>
              )}
              <p className="text-[11px] text-slate-500 mt-0.5">
                {[
                  school.contactNumber ? `Ph: ${school.contactNumber}` : null,
                  school.email || null,
                  school.board
                    ? `${school.board}${school.affiliationNo ? ` • Aff. #${school.affiliationNo}` : ''}`
                    : null,
                ]
                  .filter(Boolean)
                  .join('  |  ')}
              </p>
            </div>
          </div>

          <div className="sm:text-right shrink-0 space-y-1.5">
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
              Official Fee Receipt
            </p>
            <p className="text-sm font-mono font-bold text-[#06285B]">{payment.receiptNo}</p>
            <div>
              {status === 'SUCCESS' ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5" /> VERIFIED PAID
                </span>
              ) : status === 'PENDING' ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                  <Clock className="w-3.5 h-3.5" /> PENDING VERIFICATION
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-800 border border-rose-200">
                  <XCircle className="w-3.5 h-3.5" /> {status === 'FAILED' ? 'REJECTED' : status}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Day & Date Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F4F7FA] border border-slate-200/80 rounded-lg px-3.5 py-2 text-xs tabular-nums">
          <span>
            <span className="text-slate-500 font-medium">Day &amp; Date:</span>{' '}
            <strong className="text-slate-900">{formatDayAndDate(payment.paymentDate)}</strong>
          </span>
          <span>
            <span className="text-slate-500 font-medium">Mode:</span>{' '}
            <strong className="text-slate-900">{payment.paymentMode}</strong>
          </span>
        </div>

        {/* Student Profile with Photo */}
        <div className="flex items-start gap-4 border border-slate-200 rounded-lg p-3.5">
          <div className="w-16 h-20 sm:w-[72px] sm:h-[88px] rounded-lg overflow-hidden border border-slate-200 bg-blue-50 text-[#06285B] font-extrabold text-lg flex items-center justify-center shrink-0">
            {student.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={student.photoUrl}
                alt={`${student.firstName} ${student.lastName}`}
                className="w-full h-full object-cover"
              />
            ) : (
              initials
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs flex-1 min-w-0 tabular-nums">
            <p className="sm:col-span-2 text-sm font-bold text-slate-900">
              {student.firstName} {student.lastName}
            </p>
            <p>
              <span className="text-slate-500">Class / Section:</span>{' '}
              <strong>{student.className}-{student.section}</strong>
            </p>
            <p>
              <span className="text-slate-500">{idLabel}:</span>{' '}
              <strong>{student.scholarNo}</strong>
            </p>
            {student.admissionNo && (
              <p>
                <span className="text-slate-500">Admission No.:</span>{' '}
                <strong>{student.admissionNo}</strong>
              </p>
            )}
            {student.fatherName && (
              <p>
                <span className="text-slate-500">Father Name:</span>{' '}
                <strong>{student.fatherName}</strong>
              </p>
            )}
            {student.fatherMobile && (
              <p>
                <span className="text-slate-500">Mobile:</span>{' '}
                <strong>{student.fatherMobile}</strong>
              </p>
            )}
          </div>
        </div>

        {/* Fee Breakdown Table */}
        <div className="border border-slate-200 rounded-lg overflow-hidden">
          <table className="w-full text-xs tabular-nums">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-2.5 text-left">Description</th>
                <th className="px-4 py-2.5 text-right">Amount (INR)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="px-4 py-2.5 font-medium text-slate-800">{payment.installment}</td>
                <td className="px-4 py-2.5 text-right font-semibold">
                  ₹{baseAmount.toLocaleString('en-IN')}
                </td>
              </tr>
              {lateFee > 0 && (
                <tr>
                  <td className="px-4 py-2.5 text-slate-700">Late Fee</td>
                  <td className="px-4 py-2.5 text-right font-medium">
                    ₹{lateFee.toLocaleString('en-IN')}
                  </td>
                </tr>
              )}
              {gstAmount > 0 && (
                <tr>
                  <td className="px-4 py-2.5 text-slate-700">GST</td>
                  <td className="px-4 py-2.5 text-right font-medium">
                    ₹{gstAmount.toLocaleString('en-IN')}
                  </td>
                </tr>
              )}
              <tr className="bg-emerald-50/70 font-bold text-sm">
                <td className="px-4 py-3 text-[#06285B]">
                  {status === 'SUCCESS' ? 'Total Amount Paid' : 'Submitted Amount'}
                </td>
                <td className="px-4 py-3 text-right text-emerald-700">
                  ₹{payment.netPaidAmount.toLocaleString('en-IN')}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Transaction Reference / Notes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] bg-slate-50 border border-slate-200/80 rounded-lg px-3.5 py-2.5">
          <p className="font-mono text-slate-700 break-all">
            <span className="font-sans font-semibold text-slate-500">UTR / Ref ID: </span>
            {payment.transactionId || '—'}
          </p>
          <p className="text-slate-700 sm:text-right">
            <span className="font-semibold text-slate-500">Verified / Collected By: </span>
            {payment.collectedBy || (status === 'PENDING' ? 'Awaiting Principal Approval' : 'School Office')}
          </p>
          {payment.remarks && (
            <p className="sm:col-span-2 text-slate-600 border-t border-slate-200/70 pt-1.5 mt-0.5">
              {payment.remarks}
            </p>
          )}
        </div>

        {/* Stamp & Principal Signature Footer */}
        <div className="pt-4 border-t border-slate-200 flex items-end justify-between gap-4">
          <p className="text-[10px] text-slate-500 max-w-xs leading-relaxed">
            This is a computer-generated official fee receipt issued by {school.name}.
            {status === 'PENDING' && ' Subject to bank verification by the school office.'}
          </p>
          <div className="flex items-end gap-5 shrink-0">
            {school.stampUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={school.stampUrl}
                alt="School Stamp"
                className="h-14 w-14 object-contain opacity-90"
              />
            )}
            <div className="text-center">
              {school.principalSignatureUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={school.principalSignatureUrl}
                  alt="Authorized Signature"
                  className="h-10 mx-auto object-contain mb-1"
                />
              ) : (
                <div className="h-8 border-b border-dashed border-slate-300 w-32 mb-1" />
              )}
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
                Authorized Signatory
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
