import React from 'react';
import Link from 'next/link';
import { CampusNoaLogo } from '@/components/ui/CampusNoaLogo';

export const metadata = {
  title: 'Privacy Policy — CampusNoa School',
  description: 'How Kalvion Technologies Pvt. Ltd. protects student, parent, and school data in CampusNoa.',
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#F2F2F7] py-10 px-4">
      <div className="max-w-3xl mx-auto bg-white rounded-[22px] border border-slate-200 p-6 sm:p-10 space-y-6 shadow-sm">
        <div className="flex items-center justify-between flex-wrap gap-3 border-b border-slate-200 pb-5">
          <CampusNoaLogo variant="light" compact />
          <Link href="/login" className="text-xs font-semibold text-[#0066CC] hover:underline">
            ← Back to Sign In
          </Link>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#009B72]">
            Effective Date: December 2026
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#06285B]">Privacy Policy</h1>
          <p className="text-sm text-slate-600">
            CampusNoa School is developed and operated by <strong>Kalvion Technologies Pvt. Ltd.</strong>
            We are committed to protecting the privacy of students, parents, teachers, and school administrators
            in accordance with India&apos;s Digital Personal Data Protection (DPDP) Act, 2023.
          </p>
        </div>

        <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
          <h2 className="text-base font-bold text-[#06285B]">1. Information We Process</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li><strong>Account Details:</strong> Name, email, phone number, role (Principal, Teacher, Parent), and hashed login credentials.</li>
            <li><strong>School Records:</strong> Student profiles (Roll No., class, section, attendance, marks, fee receipts, transport details) entered by authorized school staff.</li>
            <li><strong>Photos &amp; Media:</strong> Profile photos and school event photos uploaded by teachers. Event photos are strictly tagged per child so parents see only photos of their own child.</li>
            <li><strong>Device Permissions:</strong> Camera and photo library access are used solely when a teacher or staff member chooses to take or upload a student or event photo.</li>
          </ul>
        </section>

        <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
          <h2 className="text-base font-bold text-[#06285B]">2. How We Use Information</h2>
          <p>
            Data is used exclusively to provide school administration, attendance tracking, fee management, report cards,
            and parent-teacher communication services on behalf of your school. We do <strong>not</strong> sell personal data
            and do <strong>not</strong> display third-party advertisements.
          </p>
        </section>

        <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
          <h2 className="text-base font-bold text-[#06285B]">3. Security &amp; Multi-School Isolation</h2>
          <p>
            Every school&apos;s data is isolated by tenant ID on the server. Traffic is encrypted over HTTPS, passwords are
            hashed with bcrypt, and access is strictly controlled by role and school-assigned licensing permissions.
          </p>
        </section>

        <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
          <h2 className="text-base font-bold text-[#06285B]">4. Data Retention &amp; Deletion</h2>
          <p>
            Schools control their records and may export backups at any time. Parents or staff may request account or data
            deletion through their school administrator or by visiting our{' '}
            <Link href="/delete-account" className="text-[#0066CC] font-semibold hover:underline">
              Account &amp; Data Deletion page
            </Link>.
          </p>
        </section>

        <section className="pt-4 border-t border-slate-200 text-sm text-slate-700 space-y-1">
          <h2 className="text-base font-bold text-[#06285B]">5. Contact Us</h2>
          <p><strong>Kalvion Technologies Pvt. Ltd.</strong></p>
          <p>Email: <a href="mailto:support@kalviontech.com" className="text-[#0066CC] hover:underline">support@kalviontech.com</a></p>
          <p>Phone / WhatsApp: +91 9730264256</p>
          <p>Address: EON Zone 1st Floor, Sainath Colony, Shewalwadi, Pune, Maharashtra, 412307</p>
        </section>
      </div>
    </div>
  );
}
