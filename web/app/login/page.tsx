'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { getHomePathForRole, useAuth } from '@/lib/auth-context';
import { CampusNoaLogo } from '@/components/ui/CampusNoaLogo';
import { InstallAppBanner } from '@/components/ui/InstallAppBanner';

const SHOW_DEMO =
  process.env.NODE_ENV !== 'production' || process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

const ROLE_TEST_ACCOUNTS = [
  { role: 'Principal', subtitle: 'Campusnoa School', email: 'admin.bhopal@campusnoa.edu.in', pass: 'admin123' },
  { role: 'Teacher', subtitle: '4th, 9th & 10th', email: 'diksha.teacher@campusnoa.edu.in', pass: 'teacher123' },
  { role: 'Parent', subtitle: 'Ram & Deepa', email: 'devendra.parent@campusnoa.edu.in', pass: 'parent123' },
];

const PORTAL_BADGES = [
  { label: 'Principal & Admin', bg: 'bg-slate-100 text-[#06285B]' },
  { label: 'Teacher Portal', bg: 'bg-slate-100 text-[#06285B]' },
  { label: 'Parent Portal', bg: 'bg-slate-100 text-[#06285B]' },
];

const CAPABILITIES = [
  { value: '5,000+', label: 'Students Ready' },
  { value: 'Multi-Branch', label: '& Multi-Wing' },
  { value: 'Live Reports', label: '& Analytics' },
  { value: 'Bulk Import', label: 'CSV & Photos' },
  { value: '7-Day Setup', label: 'Go-Live Ready' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [identifier, setIdentifier] = useState(SHOW_DEMO ? 'admin.bhopal@campusnoa.edu.in' : '');
  const [password, setPassword] = useState(SHOW_DEMO ? 'admin123' : '');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const loggedUser = await login(identifier, password);
      router.replace(getHomePathForRole(loggedUser.role));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 bg-white">
      {/* LEFT PANEL — Campus Brochure Showcase */}
      <section className="hidden lg:flex lg:col-span-7 flex-col justify-between bg-white border-r border-slate-200 overflow-hidden">
        {/* Top Copy & Logo */}
        <div className="px-10 xl:px-14 pt-8 pb-6 space-y-4">
          <CampusNoaLogo variant="light" />

          <div className="flex items-center gap-3 pt-1">
            <span className="inline-flex items-center px-3 py-1 rounded-md bg-[#06285B] text-white text-[11px] font-bold tracking-wider uppercase">
              Nursery to 10th Standard
            </span>
            <span className="text-[11px] font-bold tracking-[0.16em] uppercase text-[#009B72]">
              School ERP Platform
            </span>
          </div>

          <h1 className="text-3xl xl:text-[40px] leading-[1.15] font-extrabold text-[#06285B] tracking-tight max-w-2xl">
            One Connected Platform for Every School Operation
          </h1>

          <p className="text-sm xl:text-[15px] text-slate-600 max-w-xl leading-relaxed">
            A smarter way to manage academics, finance, attendance, communication, and campus
            administration.
          </p>

          <div className="grid grid-cols-3 gap-2.5 pt-1 max-w-2xl">
            {PORTAL_BADGES.map((badge) => (
              <div
                key={badge.label}
                className={`px-3 py-2.5 rounded-lg text-center text-xs font-semibold ${badge.bg}`}
              >
                {badge.label}
              </div>
            ))}
          </div>
        </div>

        {/* Bright Sunny School Campus Photo */}
        <div className="relative flex-1 min-h-[280px] w-full overflow-hidden">
          <Image
            src="/login-campus.jpg"
            alt="Modern school campus building"
            fill
            priority
            unoptimized
            className="object-cover object-center"
          />
        </div>

        {/* Bottom Deep Navy Capabilities Strip */}
        <div className="bg-[#06285B] px-8 xl:px-12 py-4 grid grid-cols-5 gap-4 text-white">
          {CAPABILITIES.map((cap) => (
            <div key={cap.value} className="min-w-0">
              <p className="text-xs xl:text-sm font-bold text-[#34D399] truncate">{cap.value}</p>
              <p className="text-[11px] text-slate-200 truncate">{cap.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* RIGHT PANEL — Clean Sign-In Form */}
      <section className="lg:col-span-5 flex flex-col justify-between bg-[#F2F6F9] px-5 sm:px-8 py-8 lg:px-10">
        {/* Compact mobile campus header */}
        <div className="lg:hidden mb-6 rounded-xl overflow-hidden border border-slate-200 bg-white shadow-sm">
          <div className="relative h-32 w-full">
            <Image
              src="/login-campus.jpg"
              alt="Modern school campus building"
              fill
              priority
              unoptimized
              className="object-cover object-center"
            />
          </div>
          <div className="px-4 py-3 flex items-center justify-between">
            <CampusNoaLogo variant="light" compact />
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded bg-[#06285B] text-white">
              K–10 ERP
            </span>
          </div>
        </div>

        <div className="flex-1 flex items-center justify-center">
          <div className="w-full max-w-[440px] bg-white border border-slate-200 rounded-[14px] p-7 sm:p-8 shadow-sm border-t-4 border-t-[#00735F]">
            <InstallAppBanner />
            <div className="space-y-1">
              <h2 className="text-2xl font-bold text-[#0B2545] tracking-tight">
                Welcome back
              </h2>
              <p className="text-xs text-[#52627A]">
                Sign in with your mobile number, school email, or Staff ID. Your role is detected automatically.
              </p>
            </div>

            {error && (
              <div className="mt-4 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email, Roll No., or Staff ID
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-300 bg-slate-50/60 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0066CC]/25 focus:border-[#0066CC]"
                    placeholder="name@campusnoa.edu.in or Roll No."
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-9 pr-10 py-2.5 rounded-lg border border-slate-300 bg-slate-50/60 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0066CC]/25 focus:border-[#0066CC]"
                    placeholder="Enter password"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-3 text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-lg bg-[#06285B] hover:bg-[#0B387A] text-white font-semibold text-sm transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2 shadow-sm"
              >
                {submitting ? 'Signing in...' : 'Sign In to CampusNoa'}
                {!submitting && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>

            {SHOW_DEMO && (
              <div className="mt-6 pt-5 border-t border-slate-200">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                  Quick Demo Accounts
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {ROLE_TEST_ACCOUNTS.map((acc) => {
                    const selected = identifier === acc.email;
                    return (
                      <button
                        key={acc.email}
                        type="button"
                        onClick={() => {
                          setIdentifier(acc.email);
                          setPassword(acc.pass);
                        }}
                        className={`text-left px-3 py-2 rounded-lg border transition-colors ${
                          selected
                            ? 'border-[#0066CC] bg-blue-50/70'
                            : 'border-slate-200 bg-slate-50/60 hover:bg-white hover:border-slate-300'
                        }`}
                      >
                        <p className="text-xs font-bold text-[#06285B] truncate">{acc.role}</p>
                        <p className="text-[11px] text-slate-500 truncate">{acc.subtitle}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        <footer className="mt-6 text-center text-[11px] text-slate-500 space-y-1">
          <p>
            © 2026 Kalvion Technologies Pvt. Ltd. ·{' '}
            <a
              href="https://www.kalviontech.com"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-[#06285B] hover:underline"
            >
              www.kalviontech.com
            </a>
          </p>
          <p className="flex items-center justify-center gap-3">
            <a href="/privacy" className="hover:text-[#06285B] hover:underline">
              Privacy Policy
            </a>
            <span>·</span>
            <a href="/delete-account" className="hover:text-[#06285B] hover:underline">
              Account Deletion
            </a>
          </p>
        </footer>
      </section>
    </div>
  );
}
