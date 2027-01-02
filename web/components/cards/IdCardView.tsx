'use client';

import React from 'react';
import { SchoolTenant } from '@/lib/auth-context';

export interface IdCardField {
  label: string;
  value: string;
  mono?: boolean;
}

interface IdCardViewProps {
  variant: 'student' | 'staff';
  school: SchoolTenant | null;
  orientation: 'PORTRAIT' | 'LANDSCAPE';
  showLogo?: boolean;
  fullName: string;
  subtitle: string;
  codeLabel: string;
  codeValue: string;
  photoUrl?: string | null;
  fields: IdCardField[];
}

export function IdCardView({
  variant,
  school,
  orientation,
  showLogo = true,
  fullName,
  subtitle,
  codeLabel,
  codeValue,
  photoUrl,
  fields,
}: IdCardViewProps) {
  const primary = school?.primaryColor || '#0B2545';
  const secondary = school?.secondaryColor || '#00735F';
  const initials = fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const schoolLocation = [school?.address, school?.city, school?.pincode].filter(Boolean).join(', ');
  const isPortrait = orientation === 'PORTRAIT';

  return (
    <div
      className={`rounded-[14px] overflow-hidden border border-slate-300 bg-white shadow-sm print:shadow-none print:break-inside-avoid flex flex-col justify-between ${
        isPortrait ? 'min-h-[340px]' : 'min-h-[225px]'
      }`}
    >
      {/* Header Band */}
      <div>
        <div
          style={{ backgroundColor: primary }}
          className="text-white px-3.5 py-2.5 flex items-center gap-2.5"
        >
          {showLogo && school?.logoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={school.logoUrl}
              alt={school.name}
              className="w-9 h-9 rounded-md bg-white object-contain p-0.5 shrink-0"
            />
          )}
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-bold leading-tight truncate uppercase tracking-wide">
              {school?.name || 'School Name'}
            </p>
            <p className="text-[9px] text-white/85 truncate mt-0.5">
              {schoolLocation || school?.board || ''}
            </p>
          </div>
          {school?.session && (
            <span className="text-[9px] font-semibold bg-white/15 px-1.5 py-0.5 rounded shrink-0 tabular-nums">
              {school.session}
            </span>
          )}
        </div>

        {/* Role Accent Bar */}
        <div
          style={{ backgroundColor: secondary }}
          className="text-white text-[9px] font-bold uppercase tracking-[0.12em] px-3.5 py-1 flex items-center justify-between"
        >
          <span>{variant === 'student' ? 'Student Identity Card' : 'Staff Identity Card'}</span>
          <span className="font-mono tracking-normal">
            {codeLabel}: {codeValue}
          </span>
        </div>
      </div>

      {/* Body */}
      <div
        className={`px-3.5 py-3 flex-1 ${
          isPortrait ? 'flex flex-col items-center text-center gap-2.5' : 'flex items-start gap-3.5'
        }`}
      >
        <div
          className={`${
            isPortrait ? 'w-20 h-24' : 'w-20 h-24'
          } rounded-[10px] overflow-hidden border-2 border-slate-200 bg-[#F2F6F9] flex items-center justify-center shrink-0 shadow-inner`}
        >
          {photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photoUrl} alt={fullName} className="w-full h-full object-cover" />
          ) : (
            <span className="text-lg font-bold text-[#0B2545]">{initials || '?'}</span>
          )}
        </div>

        <div className={`min-w-0 flex-1 ${isPortrait ? 'w-full' : ''}`}>
          <p className="text-sm font-bold text-[#0B2545] leading-snug truncate">{fullName}</p>
          <p
            style={{ color: secondary }}
            className="text-[11px] font-semibold mt-0.5 truncate"
          >
            {subtitle}
          </p>

          <div
            className={`mt-2 space-y-1 text-[10px] tabular-nums ${
              isPortrait ? 'text-left bg-[#F2F6F9]/70 rounded-[8px] px-2.5 py-2 border border-slate-100' : ''
            }`}
          >
            {fields
              .filter((f) => Boolean(f.value))
              .map((f) => (
                <div key={f.label} className="flex items-start justify-between gap-2">
                  <span className="text-[#52627A] shrink-0">{f.label}:</span>
                  <span
                    className={`font-semibold text-[#0B2545] text-right truncate ${
                      f.mono ? 'font-mono' : ''
                    }`}
                  >
                    {f.value}
                  </span>
                </div>
              ))}
          </div>
        </div>
      </div>

      {/* Footer with School Stamp & Principal Signature */}
      <div className="px-3.5 py-2 border-t border-slate-200 bg-[#F2F6F9]/60 flex items-end justify-between gap-2">
        <div className="text-[9px] text-[#52627A] leading-tight min-w-0">
          {school?.contactNumber && (
            <p className="font-semibold text-[#0B2545] tabular-nums">Ph: {school.contactNumber}</p>
          )}
          <p className="truncate">If found, please return to school office.</p>
        </div>

        <div className="flex items-end gap-2 shrink-0">
          {school?.stampUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={school.stampUrl}
              alt="School Stamp"
              className="w-10 h-10 object-contain opacity-85 -mr-2"
            />
          )}
          <div className="text-center min-w-[78px]">
            {school?.principalSignatureUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={school.principalSignatureUrl}
                alt="Principal Signature"
                className="h-7 max-w-[78px] object-contain mx-auto"
              />
            ) : (
              <div className="h-5" />
            )}
            <p className="text-[8.5px] font-semibold text-[#0B2545] border-t border-slate-400 pt-0.5 leading-none">
              Principal Sign
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
