'use client';

import React from 'react';
import Link from 'next/link';
import { X } from 'lucide-react';

export function Card({
  children,
  className = '',
  variant = 'default',
  style,
}: {
  children?: React.ReactNode;
  className?: string;
  variant?: 'default' | 'hero';
  style?: React.CSSProperties;
}) {
  const hasCustomBg = /\bbg-/.test(className);
  const surface =
    variant === 'hero'
      ? 'bg-gradient-to-br from-[#0B2545] via-[#0F3560] to-[#0A66C2] text-white border border-[#0B2545] shadow-sm'
      : `${hasCustomBg ? '' : 'bg-white '}border border-slate-200/90 shadow-[0_1px_2px_rgba(11,37,69,0.04)]`;

  return (
    <div style={style} className={`rounded-[14px] ${surface} ${className}`}>
      {children}
    </div>
  );
}

export function Badge({
  children,
  variant = 'default',
}: {
  children: React.ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'purple';
}) {
  const styles: Record<string, string> = {
    default: 'bg-slate-100 text-slate-700 border border-slate-200',
    success: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
    warning: 'bg-amber-50 text-amber-800 border border-amber-200',
    danger: 'bg-rose-50 text-rose-800 border border-rose-200',
    info: 'bg-blue-50 text-blue-800 border border-blue-200',
    purple: 'bg-violet-50 text-violet-800 border border-violet-200',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full md:rounded text-xs font-medium whitespace-nowrap shrink-0 ${styles[variant]}`}
    >
      {children}
    </span>
  );
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}) {
  const variants: Record<string, string> = {
    primary: 'bg-[#0B2545] text-white hover:bg-[#133663] border border-[#0B2545]',
    secondary: 'bg-[#00735F] text-white hover:bg-[#005E4E] border border-[#00735F]',
    outline: 'bg-white text-[#0B2545] border border-slate-300 hover:bg-slate-50',
    danger: 'bg-rose-600 text-white hover:bg-rose-700 border border-rose-600',
    ghost: 'bg-transparent text-[#52627A] hover:bg-slate-100 border border-transparent',
  };
  const sizes: Record<string, string> = {
    sm: 'px-3 py-2 text-xs min-h-[38px] md:min-h-[34px]',
    md: 'px-4 py-2.5 text-sm min-h-[44px]',
    lg: 'px-5 py-3 text-base min-h-[48px]',
  };

  return (
    <button
      className={`inline-flex items-center justify-center gap-1.5 rounded-[10px] font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

const ACCENT_STYLES: Record<
  'blue' | 'emerald' | 'amber' | 'indigo' | 'rose' | 'violet' | 'sky',
  { border: string; iconBox: string }
> = {
  blue: { border: 'border-t-2 border-t-blue-700', iconBox: 'bg-blue-50 text-blue-700 border-blue-200/80' },
  indigo: { border: 'border-t-2 border-t-indigo-600', iconBox: 'bg-indigo-50 text-indigo-700 border-indigo-200/80' },
  emerald: { border: 'border-t-2 border-t-emerald-600', iconBox: 'bg-emerald-50 text-emerald-700 border-emerald-200/80' },
  violet: { border: 'border-t-2 border-t-violet-600', iconBox: 'bg-violet-50 text-violet-700 border-violet-200/80' },
  amber: { border: 'border-t-2 border-t-amber-600', iconBox: 'bg-amber-50 text-amber-700 border-amber-200/80' },
  sky: { border: 'border-t-2 border-t-sky-600', iconBox: 'bg-sky-50 text-sky-700 border-sky-200/80' },
  rose: { border: 'border-t-2 border-t-rose-600', iconBox: 'bg-rose-50 text-rose-700 border-rose-200/80' },
};

export function StatCard({
  title,
  value,
  subtitle,
  icon,
  accent = 'blue',
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  accent?: 'blue' | 'emerald' | 'amber' | 'indigo' | 'rose' | 'violet' | 'sky';
}) {
  const style = ACCENT_STYLES[accent];
  return (
    <Card className={`p-3.5 sm:p-4 flex items-start justify-between gap-2 ${style.border}`}>
      <div className="min-w-0">
        <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-wide text-slate-500 leading-tight">
          {title}
        </p>
        <p className="mt-1 sm:mt-1.5 text-lg sm:text-2xl leading-tight font-bold sm:font-semibold text-slate-900 tabular-nums break-words">
          {value}
        </p>
        {subtitle && (
          <p className="mt-0.5 sm:mt-1 text-[11px] sm:text-sm text-slate-500 leading-snug line-clamp-2">
            {subtitle}
          </p>
        )}
      </div>
      <div className={`p-1.5 sm:p-2 rounded-xl md:rounded-lg border shrink-0 ${style.iconBox}`}>{icon}</div>
    </Card>
  );
}

export function RadialRing({
  percentage,
  color = '#059669',
  trackColor = '#E2E8F0',
  size = 76,
  strokeWidth = 7,
}: {
  percentage: number;
  color?: string;
  trackColor?: string;
  size?: number;
  strokeWidth?: number;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(percentage)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="absolute text-xs font-bold text-slate-900 tabular-nums">{clamped}%</span>
    </div>
  );
}

const TILE_TONES: Record<
  'indigo' | 'emerald' | 'violet' | 'amber' | 'sky' | 'rose',
  { iconBg: string; hoverBorder: string }
> = {
  indigo: { iconBg: 'bg-indigo-50 text-indigo-700 border-indigo-200/80', hoverBorder: 'hover:border-indigo-300' },
  emerald: { iconBg: 'bg-emerald-50 text-emerald-700 border-emerald-200/80', hoverBorder: 'hover:border-emerald-300' },
  violet: { iconBg: 'bg-violet-50 text-violet-700 border-violet-200/80', hoverBorder: 'hover:border-violet-300' },
  amber: { iconBg: 'bg-amber-50 text-amber-700 border-amber-200/80', hoverBorder: 'hover:border-amber-300' },
  sky: { iconBg: 'bg-sky-50 text-sky-700 border-sky-200/80', hoverBorder: 'hover:border-sky-300' },
  rose: { iconBg: 'bg-rose-50 text-rose-700 border-rose-200/80', hoverBorder: 'hover:border-rose-300' },
};

export function QuickTile({
  href,
  title,
  subtitle,
  icon,
  tone = 'indigo',
}: {
  href: string;
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  tone?: 'indigo' | 'emerald' | 'violet' | 'amber' | 'sky' | 'rose';
}) {
  const style = TILE_TONES[tone];
  return (
    <Link
      href={href}
      className={`group bg-white rounded-2xl md:rounded-lg border border-slate-200/90 p-3 sm:p-3.5 flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-3 transition-all active:scale-[0.98] hover:shadow-sm ${style.hoverBorder}`}
    >
      <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl md:rounded-lg border flex items-center justify-center shrink-0 ${style.iconBg}`}>
        {icon}
      </div>
      <div className="min-w-0 w-full">
        <p className="text-[13px] sm:text-sm font-semibold text-slate-900 group-hover:text-blue-800 leading-tight">
          {title}
        </p>
        {subtitle && (
          <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5 leading-snug">
            {subtitle}
          </p>
        )}
      </div>
    </Link>
  );
}

export function AttendanceCalendarGrid({
  attendances,
}: {
  attendances: { date: string; status: string }[];
}) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const monthName = now.toLocaleString('en-IN', { month: 'long', year: 'numeric' });
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOffset = (new Date(year, month, 1).getDay() + 6) % 7;

  const statusByDate = new Map<string, string>();
  for (const a of attendances) {
    statusByDate.set(a.date.slice(0, 10), a.status);
  }

  const cells: (number | null)[] = [
    ...Array.from({ length: firstDayOffset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const pad = (n: number) => String(n).padStart(2, '0');

  return (
    <Card className="p-4 mb-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h2 className="text-sm font-semibold text-slate-900">Monthly Attendance Calendar — {monthName}</h2>
        <div className="flex items-center gap-3 text-[11px] text-slate-600">
          <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 inline-block" /> Present</span>
          <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-rose-600 inline-block" /> Absent</span>
          <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-amber-500 inline-block" /> Leave</span>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] tabular-nums">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
          <div key={d} className="py-1 font-semibold text-slate-400 uppercase text-[10px]">
            {d}
          </div>
        ))}
        {cells.map((day, idx) => {
          if (!day) return <div key={`empty-${idx}`} className="h-9 rounded bg-slate-50/60" />;
          const key = `${year}-${pad(month + 1)}-${pad(day)}`;
          const status = statusByDate.get(key);
          const isToday = day === now.getDate();
          const style =
            status === 'PRESENT'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold'
              : status === 'ABSENT'
                ? 'bg-rose-50 border-rose-300 text-rose-900 font-semibold'
                : status === 'LEAVE' || status === 'HALF_DAY'
                  ? 'bg-amber-50 border-amber-300 text-amber-900 font-semibold'
                  : 'bg-white border-slate-200 text-slate-600';

          return (
            <div
              key={key}
              className={`h-9 rounded border flex flex-col items-center justify-center leading-tight ${style} ${
                isToday ? 'ring-1 ring-blue-700' : ''
              }`}
            >
              <span>{day}</span>
              {status && (
                <span className="text-[9px] uppercase">
                  {status === 'PRESENT' ? 'P' : status === 'ABSENT' ? 'A' : 'L'}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  maxWidth = 'max-w-xl',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 print:static print:inset-auto print:bg-white print:p-0">
      <div
        className={`bg-white rounded-lg shadow-lg border border-slate-200 w-full ${maxWidth} max-h-[90vh] flex flex-col print:shadow-none print:border-none print:max-h-none print:max-w-none`}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 print:hidden">
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          <button
            onClick={onClose}
            className="p-1 rounded text-slate-400 hover:text-slate-600 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto print:p-0 print:overflow-visible">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  loading = false,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  loading?: boolean;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-md">
      <div className="space-y-4">
        <p className="text-sm text-slate-600">{message}</p>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="button" variant="danger" onClick={onConfirm} disabled={loading}>
            {loading ? 'Processing...' : confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3 pb-3.5 mb-4 sm:pb-4 sm:mb-5 border-b border-slate-200/80">
      <div className="min-w-0">
        <h1 className="text-xl sm:text-2xl font-bold sm:font-semibold text-slate-900 tracking-tight leading-tight">
          {title}
        </h1>
        {description && <p className="mt-0.5 sm:mt-1 text-xs sm:text-sm text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
    </div>
  );
}

export function PaginationBar({
  page,
  totalPages,
  total,
  limit,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  onPageChange: (nextPage: number) => void;
}) {
  if (total <= 0) return null;
  const start = (page - 1) * limit + 1;
  const end = Math.min(total, page * limit);
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-4 py-3 border-t border-slate-200 bg-slate-50/70 text-sm text-slate-600">
      <span className="tabular-nums">
        Showing <strong className="text-slate-900">{start}</strong>–<strong className="text-slate-900">{end}</strong> of{' '}
        <strong className="text-slate-900">{total}</strong> records
      </span>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </Button>
        <span className="px-2 tabular-nums font-medium text-slate-700">
          Page {page} of {totalPages}
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
