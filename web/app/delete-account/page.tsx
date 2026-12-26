import React from 'react';
import Link from 'next/link';
import { CampusNoaLogo } from '@/components/ui/CampusNoaLogo';

export const metadata = {
  title: 'Account & Data Deletion — CampusNoa School',
  description: 'How to request deletion of your CampusNoa School account and associated data.',
};

export default function DeleteAccountPage() {
  return (
    <div className="min-h-screen bg-[#F2F2F7] py-10 px-4">
      <div className="max-w-2xl mx-auto bg-white rounded-[22px] border border-slate-200 p-6 sm:p-10 space-y-6 shadow-sm">
        <div className="flex items-center justify-between flex-wrap gap-3 border-b border-slate-200 pb-5">
          <CampusNoaLogo variant="light" compact />
          <Link href="/login" className="text-xs font-semibold text-[#0066CC] hover:underline">
            ← Back to Sign In
          </Link>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#009B72]">
            Google Play &amp; DPDP Compliance
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#06285B]">
            Account &amp; Data Deletion Request
          </h1>
          <p className="text-sm text-slate-600">
            Users and school administrators can request deletion of a CampusNoa account and associated personal data
            at any time.
          </p>
        </div>

        <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
          <h2 className="text-base font-bold text-[#06285B]">How to Request Deletion</h2>
          <ol className="list-decimal pl-5 space-y-1.5">
            <li>
              <strong>Option 1 (Fastest):</strong> Ask your school&apos;s Principal / School Administrator to deactivate
              your login inside <em>Users, Import &amp; Setup</em>.
            </li>
            <li>
              <strong>Option 2 (Direct Email):</strong> Email{' '}
              <a href="mailto:support@kalviontech.com?subject=CampusNoa%20Account%20Deletion%20Request" className="text-[#0066CC] font-semibold hover:underline">
                support@kalviontech.com
              </a>{' '}
              from your registered email address with the subject <strong>&ldquo;CampusNoa Account Deletion Request&rdquo;</strong>,
              including your School Name, Full Name, and Registered Email / Phone.
            </li>
          </ol>
        </section>

        <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
          <h2 className="text-base font-bold text-[#06285B]">What Gets Deleted vs. Retained</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li><strong>Deleted within 7 business days:</strong> Login account, password hash, personal contact details, and profile/event photos uploaded under the user&apos;s profile (subject to school consent).</li>
            <li><strong>Retained by the School if legally required:</strong> Official fee receipts, accounting ledger entries, and academic/Transfer Certificate registers required under Indian education and tax laws.</li>
          </ul>
        </section>

        <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>Kalvion Technologies Pvt. Ltd. · www.kalviontech.com</span>
          <Link href="/privacy" className="font-semibold text-[#0066CC] hover:underline">
            View Privacy Policy
          </Link>
        </div>
      </div>
    </div>
  );
}
