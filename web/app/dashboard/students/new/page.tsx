'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { PRIMARY_CLASSES, SECTIONS } from '@/lib/constants';
import { Button, Card, PageHeader } from '@/components/ui/Primitives';

export default function NewStudentAdmissionPage() {
  const { activeSchool } = useAuth();
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanText, setScanText] = useState('');
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    scholarNo: '',
    admissionNo: '',
    rollNo: '',
    firstName: '',
    lastName: '',
    dateOfBirth: '2020-05-10',
    gender: 'MALE' as 'MALE' | 'FEMALE' | 'OTHER',
    bloodGroup: 'O+',
    house: 'Blue House',
    className: 'Nursery',
    section: 'A',
    medium: 'English',
    fatherName: '',
    fatherMobile: '',
    motherName: '',
    motherMobile: '',
    address: '',
    rfidCardNo: '',
    medicalAlert: '',
    apaarId: '',
    penNo: '',
    quotaType: 'GENERAL' as 'GENERAL' | 'RTE' | 'SIBLING' | 'STAFF_WARD',
    dpdpConsentStatus: 'GRANTED' as 'GRANTED' | 'PENDING' | 'WITHDRAWN',
  });

  const handleScanAdmission = async () => {
    if (!scanText.trim() || !activeSchool?.id) return;
    setScanning(true);
    try {
      const res = await apiFetch<{
        preview?: Partial<typeof form>;
      }>('/ai/scan-admission', {
        method: 'POST',
        schoolId: activeSchool.id,
        body: JSON.stringify({ rawText: scanText }),
      });
      if (res.preview) {
        setForm((prev) => ({ ...prev, ...res.preview }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Scan failed');
    } finally {
      setScanning(false);
    }
  };

  const handleAdmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await apiFetch<{ student: { id: string } }>('/students', {
        method: 'POST',
        schoolId: activeSchool?.id,
        body: JSON.stringify(form),
      });
      router.push(`/dashboard/students/${res.student.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to admit student');
    } finally {
      setSaving(false);
    }
  };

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
        title="New Student Admission"
        description="Admit a student to Nursery through 10th Standard."
      />

      <Card className="p-4 max-w-3xl mb-4">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
            <Sparkles className="w-3.5 h-3.5 text-blue-700" />
            Scan Birth Certificate / Admission Form Text
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleScanAdmission}
            disabled={scanning || !scanText.trim()}
          >
            {scanning ? 'Extracting...' : 'Auto-Fill Fields'}
          </Button>
        </div>
        <textarea
          rows={2}
          value={scanText}
          onChange={(e) => setScanText(e.target.value)}
          placeholder="Paste OCR text from birth certificate or admission form (e.g. Name: Aarav Sharma, DOB: 2016-04-12, Father: Rajesh Sharma 9826012345, Class: 5th)..."
          className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
        />
      </Card>

      <Card className="p-6 max-w-3xl">
        {error && (
          <div className="mb-4 p-3 rounded-md bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}
        <form onSubmit={handleAdmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium text-slate-700">Scholar No *</label>
            <input
              required
              value={form.scholarNo}
              onChange={(e) => setForm({ ...form, scholarNo: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-md border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-700">Admission No *</label>
            <input
              required
              value={form.admissionNo}
              onChange={(e) => setForm({ ...form, admissionNo: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-md border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-700">First Name *</label>
            <input
              required
              value={form.firstName}
              onChange={(e) => setForm({ ...form, firstName: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-md border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-700">Last Name</label>
            <input
              value={form.lastName}
              onChange={(e) => setForm({ ...form, lastName: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-md border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-700">Class *</label>
            <select
              value={form.className}
              onChange={(e) => setForm({ ...form, className: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-md border border-slate-300 text-sm bg-white"
            >
              {PRIMARY_CLASSES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-700">Section *</label>
            <select
              value={form.section}
              onChange={(e) => setForm({ ...form, section: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-md border border-slate-300 text-sm bg-white"
            >
              {SECTIONS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-700">Date of Birth *</label>
            <input
              type="date"
              required
              value={form.dateOfBirth}
              onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-md border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-700">Gender</label>
            <select
              value={form.gender}
              onChange={(e) =>
                setForm({ ...form, gender: e.target.value as 'MALE' | 'FEMALE' | 'OTHER' })
              }
              className="mt-1 w-full px-3 py-2 rounded-md border border-slate-300 text-sm bg-white"
            >
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-700">Father Name *</label>
            <input
              required
              value={form.fatherName}
              onChange={(e) => setForm({ ...form, fatherName: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-md border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-700">Father Mobile *</label>
            <input
              required
              value={form.fatherMobile}
              onChange={(e) => setForm({ ...form, fatherMobile: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-md border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-700">Mother Name *</label>
            <input
              required
              value={form.motherName}
              onChange={(e) => setForm({ ...form, motherName: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-md border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-700">RFID Card Number</label>
            <input
              value={form.rfidCardNo}
              onChange={(e) => setForm({ ...form, rfidCardNo: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-md border border-slate-300 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-slate-700">Medical / Allergy Alert</label>
            <input
              placeholder="Optional: Peanut allergy, Asthma inhaler, etc."
              value={form.medicalAlert}
              onChange={(e) => setForm({ ...form, medicalAlert: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-md border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-700">12-Digit APAAR ID</label>
            <input
              placeholder="Optional: 12-digit APAAR"
              value={form.apaarId}
              onChange={(e) => setForm({ ...form, apaarId: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-md border border-slate-300 text-sm font-mono"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-700">UDISE+ PEN &amp; Seat Quota</label>
            <div className="mt-1 flex gap-2">
              <input
                placeholder="PEN"
                value={form.penNo}
                onChange={(e) => setForm({ ...form, penNo: e.target.value })}
                className="flex-1 px-3 py-2 rounded-md border border-slate-300 text-sm font-mono"
              />
              <select
                value={form.quotaType}
                onChange={(e) => setForm({ ...form, quotaType: e.target.value as typeof form.quotaType })}
                className="px-2.5 py-2 rounded-md border border-slate-300 text-sm bg-white"
              >
                <option value="GENERAL">General</option>
                <option value="RTE">RTE Quota</option>
                <option value="SIBLING">Sibling</option>
                <option value="STAFF_WARD">Staff Ward</option>
              </select>
            </div>
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-slate-700">Residential Address *</label>
            <input
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-md border border-slate-300 text-sm"
            />
          </div>

          <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-slate-200">
            <Link
              href="/dashboard/students"
              className="px-3.5 py-2 rounded-md border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </Link>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Complete Admission'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
