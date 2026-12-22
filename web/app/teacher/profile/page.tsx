'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Save, Upload, UserCircle } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { Badge, Button, Card, PageHeader } from '@/components/ui/Primitives';

interface TeacherProfile {
  id: string;
  employeeCode: string;
  name: string;
  fatherName?: string | null;
  qualification: string;
  designation: string;
  department: string;
  phone: string;
  email: string;
  dateOfBirth: string;
  dateOfJoining: string;
  address: string;
  photoUrl?: string | null;
  assignedClasses?: { className: string; section: string; subject?: string }[];
}

function compressPhoto(file: File, maxSide = 420): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas unavailable'));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export default function TeacherProfilePage() {
  const { activeSchool } = useAuth();
  const [profile, setProfile] = useState<TeacherProfile | null>(null);
  const [form, setForm] = useState({
    name: '',
    fatherName: '',
    qualification: '',
    phone: '',
    email: '',
    dateOfBirth: '',
    address: '',
    photoUrl: '',
  });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadProfile = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{ profile: TeacherProfile }>('/teacher/profile', {
      schoolId: activeSchool.id,
    });
    setProfile(res.profile);
    setForm({
      name: res.profile.name || '',
      fatherName: res.profile.fatherName || '',
      qualification: res.profile.qualification || '',
      phone: res.profile.phone || '',
      email: res.profile.email || '',
      dateOfBirth: res.profile.dateOfBirth || '',
      address: res.profile.address || '',
      photoUrl: res.profile.photoUrl || '',
    });
  }, [activeSchool?.id]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressPhoto(file);
      setForm((prev) => ({ ...prev, photoUrl: dataUrl }));
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Photo upload failed' });
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSchool?.id) return;
    setSaving(true);
    setMsg(null);
    try {
      const res = await apiFetch<{ profile: TeacherProfile }>('/teacher/profile', {
        method: 'PATCH',
        schoolId: activeSchool.id,
        body: JSON.stringify({
          ...form,
          fatherName: form.fatherName || undefined,
          photoUrl: form.photoUrl || null,
        }),
      });
      setProfile(res.profile);
      setMsg({
        type: 'ok',
        text: 'Profile updated! Your photo and contact details now appear on the Parent Dashboard emergency contact card.',
      });
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Update failed' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 max-w-3xl">
      <PageHeader
        title="My Profile"
        description="Keep your contact details and photo up to date so parents can reach you quickly in an emergency."
      />

      {msg && (
        <div
          className={`p-3 rounded-lg border text-xs font-medium ${
            msg.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {msg.text}
        </div>
      )}

      <Card className="p-6">
        <form onSubmit={handleSave} className="space-y-5">
          <div className="flex flex-wrap items-center gap-4 pb-5 border-b border-slate-200">
            <div className="w-20 h-20 rounded-2xl overflow-hidden bg-slate-100 border border-slate-300 flex items-center justify-center shrink-0">
              {form.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={form.photoUrl} alt="Teacher profile" className="w-full h-full object-cover" />
              ) : (
                <UserCircle className="w-10 h-10 text-slate-400" />
              )}
            </div>
            <div className="space-y-1.5">
              <h2 className="text-base font-bold text-slate-900">{profile?.name || 'Teacher'}</h2>
              <p className="text-xs text-slate-500">
                {profile?.designation} • Code: <span className="font-mono">{profile?.employeeCode}</span>
              </p>
              <div className="flex flex-wrap gap-1.5">
                {(profile?.assignedClasses || []).map((c, idx) => (
                  <Badge key={idx} variant="info">
                    {c.className}-{c.section}{c.subject ? ` (${c.subject})` : ''}
                  </Badge>
                ))}
              </div>
              <div className="flex items-center gap-2 pt-1">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  Upload Profile Photo
                  <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handlePhotoUpload} className="hidden" />
                </label>
                {form.photoUrl && (
                  <button
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, photoUrl: '' }))}
                    className="text-xs text-rose-600 font-medium hover:underline"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-700">Full Name *</span>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-700">Father / Spouse Name</span>
              <input
                value={form.fatherName}
                onChange={(e) => setForm({ ...form, fatherName: e.target.value })}
                className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-700">Emergency Contact Phone *</span>
              <input
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-700">Email *</span>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-700">Qualification *</span>
              <input
                required
                value={form.qualification}
                onChange={(e) => setForm({ ...form, qualification: e.target.value })}
                className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-700">Date of Birth</span>
              <input
                type="date"
                value={form.dateOfBirth}
                onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">Address</span>
            <textarea
              rows={2}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3 py-2 rounded-md border border-slate-300 text-xs"
            />
          </label>

          <div className="flex justify-end pt-2 border-t border-slate-100">
            <Button type="submit" disabled={saving}>
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Profile'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
