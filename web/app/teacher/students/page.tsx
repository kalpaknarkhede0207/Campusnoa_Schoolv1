'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Edit2, Phone, Plus, Search, Upload, User } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { Badge, Button, Card, Modal, PageHeader } from '@/components/ui/Primitives';

interface AssignedClass {
  className: string;
  section: string;
  subject?: string;
}

interface StudentRow {
  id: string;
  scholarNo: string;
  admissionNo: string;
  rollNo?: string | null;
  firstName: string;
  lastName: string;
  className: string;
  section: string;
  dateOfBirth: string;
  gender: 'MALE' | 'FEMALE' | 'OTHER';
  bloodGroup?: string | null;
  fatherName: string;
  fatherMobile: string;
  fatherOccupation?: string | null;
  motherName: string;
  motherMobile?: string | null;
  motherOccupation?: string | null;
  address: string;
  medicalAlert?: string | null;
  aadhaarNo?: string | null;
  apaarId?: string | null;
  photoUrl?: string | null;
  canEdit?: boolean;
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

const EMPTY_FORM = {
  scholarNo: '',
  rollNo: '',
  firstName: '',
  lastName: '',
  className: '',
  section: 'A',
  dateOfBirth: '2015-01-01',
  gender: 'MALE' as 'MALE' | 'FEMALE' | 'OTHER',
  bloodGroup: '',
  fatherName: '',
  fatherMobile: '',
  fatherOccupation: '',
  motherName: '',
  motherMobile: '',
  motherOccupation: '',
  address: '',
  medicalAlert: '',
  aadhaarNo: '',
  apaarId: '',
  photoUrl: '',
};

export default function TeacherStudentsPage() {
  const { activeSchool, getLabel } = useAuth();
  const idLabel = getLabel('scholarNoLabel', 'Roll No.');
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [assignedClasses, setAssignedClasses] = useState<AssignedClass[]>([]);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('All');
  const [scope, setScope] = useState<'assigned' | 'all'>('assigned');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StudentRow | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    setLoading(true);
    try {
      const [stuRes, ovRes] = await Promise.all([
        apiFetch<{ students: StudentRow[] }>(`/teacher/students?scope=${scope}`, { schoolId: activeSchool.id }),
        apiFetch<{ assignedClasses: AssignedClass[] }>('/teacher/overview', { schoolId: activeSchool.id }),
      ]);
      setStudents(stuRes.students);
      setAssignedClasses(ovRes.assignedClasses || []);
    } finally {
      setLoading(false);
    }
  }, [activeSchool?.id, scope]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const uniqueClasses = Array.from(
    new Map(assignedClasses.map((a) => [`${a.className}-${a.section}`, a])).values()
  );

  const openAdd = () => {
    setEditing(null);
    const first = uniqueClasses[0];
    setForm({
      ...EMPTY_FORM,
      className: first?.className || '1st',
      section: first?.section || 'A',
    });
    setMsg(null);
    setModalOpen(true);
  };

  const openEdit = (st: StudentRow) => {
    setEditing(st);
    setForm({
      scholarNo: st.scholarNo,
      rollNo: st.rollNo || '',
      firstName: st.firstName,
      lastName: st.lastName,
      className: st.className,
      section: st.section,
      dateOfBirth: st.dateOfBirth,
      gender: st.gender,
      bloodGroup: st.bloodGroup || '',
      fatherName: st.fatherName,
      fatherMobile: st.fatherMobile,
      fatherOccupation: st.fatherOccupation || '',
      motherName: st.motherName,
      motherMobile: st.motherMobile || '',
      motherOccupation: st.motherOccupation || '',
      address: st.address,
      medicalAlert: st.medicalAlert || '',
      aadhaarNo: st.aadhaarNo || '',
      apaarId: st.apaarId || '',
      photoUrl: st.photoUrl || '',
    });
    setMsg(null);
    setModalOpen(true);
  };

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
      const payload = {
        ...form,
        rollNo: form.rollNo || undefined,
        bloodGroup: form.bloodGroup || undefined,
        fatherOccupation: form.fatherOccupation || undefined,
        motherMobile: form.motherMobile || undefined,
        motherOccupation: form.motherOccupation || undefined,
        medicalAlert: form.medicalAlert || undefined,
        aadhaarNo: form.aadhaarNo || undefined,
        apaarId: form.apaarId || undefined,
        photoUrl: form.photoUrl || null,
      };
      if (editing) {
        await apiFetch(`/teacher/students/${editing.id}`, {
          method: 'PATCH',
          schoolId: activeSchool.id,
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/teacher/students', {
          method: 'POST',
          schoolId: activeSchool.id,
          body: JSON.stringify(payload),
        });
      }
      setModalOpen(false);
      await loadData();
      setMsg({
        type: 'ok',
        text: editing
          ? 'Student details & photo saved! Synced to ID Cards and Parent Portal.'
          : 'New student added to your class!',
      });
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Save failed' });
    } finally {
      setSaving(false);
    }
  };

  const filtered = students.filter((st) => {
    if (classFilter !== 'All' && `${st.className}-${st.section}` !== classFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      `${st.firstName} ${st.lastName}`.toLowerCase().includes(q) ||
      st.scholarNo.toLowerCase().includes(q) ||
      st.fatherName.toLowerCase().includes(q) ||
      st.fatherMobile.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title="My Class Students"
        description="Fill and update complete student details and profile photos. Photos appear automatically on ID Cards and the Parent Portal."
        actions={
          <Button onClick={openAdd} disabled={uniqueClasses.length === 0}>
            <Plus className="w-4 h-4" /> Add Student
          </Button>
        }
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

      {uniqueClasses.length === 0 && !loading && (
        <Card className="p-5 bg-amber-50 border-amber-200 text-xs text-amber-800">
          No classes are assigned to your profile yet. Please ask the School Admin to assign classes under <strong>Staff, Leaves &amp; Payroll</strong>.
        </Card>
      )}

      <Card className="p-3.5 flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-md border border-slate-300 overflow-hidden shrink-0">
          <button
            type="button"
            onClick={() => { setScope('assigned'); setClassFilter('All'); }}
            className={`px-3 py-2 text-xs font-semibold ${
              scope === 'assigned' ? 'bg-[#06285B] text-white' : 'bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            My Classes (Editable)
          </button>
          <button
            type="button"
            onClick={() => { setScope('all'); setClassFilter('All'); }}
            className={`px-3 py-2 text-xs font-semibold border-l border-slate-300 ${
              scope === 'all' ? 'bg-[#06285B] text-white' : 'bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            All School (View Only)
          </button>
        </div>
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student, scholar no, parent name or mobile..."
            className="w-full pl-9 pr-3 py-2 rounded-md border border-slate-300 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
        <select
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          className="px-3 py-2 rounded-md border border-slate-300 text-xs bg-white"
        >
          <option value="All">
            {scope === 'all' ? `All Classes (${students.length})` : `All Assigned Classes (${students.length})`}
          </option>
          {Array.from(new Set(students.map((st) => `${st.className}-${st.section}`))).sort().map((key) => (
            <option key={key} value={key}>
              Class {key}
            </option>
          ))}
        </select>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {filtered.map((st) => (
          <Card key={st.id} className="p-4 flex flex-col gap-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-14 h-14 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
                  {st.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={st.photoUrl}
                      alt={`${st.firstName} ${st.lastName}`}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-6 h-6 text-slate-400" />
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 truncate">
                    {st.firstName} {st.lastName}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Class {st.className}-{st.section} • {idLabel} {st.scholarNo}
                  </p>
                  {st.bloodGroup && (
                    <Badge variant="info">{st.bloodGroup}</Badge>
                  )}
                </div>
              </div>
              {st.canEdit !== false ? (
                <Button size="sm" variant="outline" onClick={() => openEdit(st)}>
                  <Edit2 className="w-3.5 h-3.5" /> Edit
                </Button>
              ) : (
                <Badge variant="default">View Only</Badge>
              )}
            </div>

            <div className="text-xs text-slate-600 space-y-1 border-t border-slate-100 pt-2.5">
              <p>
                <span className="font-semibold text-slate-700">Father:</span> {st.fatherName}
              </p>
              <p>
                <span className="font-semibold text-slate-700">Mother:</span> {st.motherName}
              </p>
              <p className="flex items-center gap-1.5">
                <Phone className="w-3 h-3 text-slate-400" />
                <a href={`tel:${st.fatherMobile}`} className="font-medium text-blue-700 hover:underline">
                  {st.fatherMobile}
                </a>
              </p>
              <p className="text-[11px] text-slate-500 truncate">{st.address}</p>
            </div>
          </Card>
        ))}
        {!loading && filtered.length === 0 && (
          <Card className="p-8 text-center text-xs text-slate-500 md:col-span-2 xl:col-span-3">
            No students found in your assigned classes.
          </Card>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Student — ${editing.firstName} ${editing.lastName}` : 'Add New Student'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {msg?.type === 'err' && (
            <div className="p-2.5 rounded bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {msg.text}
            </div>
          )}

          {/* Photo Uploader */}
          <div className="flex items-center gap-4 p-3 rounded-lg bg-slate-50 border border-slate-200">
            <div className="w-16 h-16 rounded-xl overflow-hidden bg-white border border-slate-300 flex items-center justify-center shrink-0">
              {form.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={form.photoUrl} alt="Student preview" className="w-full h-full object-cover" />
              ) : (
                <User className="w-7 h-7 text-slate-400" />
              )}
            </div>
            <div className="space-y-1">
              <p className="text-xs font-semibold text-slate-800">Student Profile Photo</p>
              <p className="text-[11px] text-slate-500">
                Appears on printed ID Cards and the Parent Dashboard.
              </p>
              <div className="flex items-center gap-2 pt-0.5">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  Upload Photo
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-700">{idLabel} *</span>
              <input
                required
                value={form.scholarNo}
                onChange={(e) => setForm({ ...form, scholarNo: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-700">First Name *</span>
              <input
                required
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-700">Last Name *</span>
              <input
                required
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-700">Assigned Class *</span>
              <select
                value={`${form.className}-${form.section}`}
                onChange={(e) => {
                  const [c, s] = e.target.value.split('-');
                  setForm({ ...form, className: c, section: s });
                }}
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
              >
                {uniqueClasses.map((c) => (
                  <option key={`${c.className}-${c.section}`} value={`${c.className}-${c.section}`}>
                    {c.className}-{c.section}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-700">Date of Birth *</span>
              <input
                type="date"
                required
                value={form.dateOfBirth}
                onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-700">Gender *</span>
              <select
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value as 'MALE' | 'FEMALE' | 'OTHER' })}
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
              >
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
                <option value="OTHER">Other</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-700">Roll No</span>
              <input
                value={form.rollNo}
                onChange={(e) => setForm({ ...form, rollNo: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-700">Blood Group</span>
              <input
                value={form.bloodGroup}
                onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
                placeholder="e.g. O+"
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-700">Medical Alert</span>
              <input
                value={form.medicalAlert}
                onChange={(e) => setForm({ ...form, medicalAlert: e.target.value })}
                placeholder="Optional"
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-700">Father Name *</span>
              <input
                required
                value={form.fatherName}
                onChange={(e) => setForm({ ...form, fatherName: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-700">Father Mobile *</span>
              <input
                required
                value={form.fatherMobile}
                onChange={(e) => setForm({ ...form, fatherMobile: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-700">Father Occupation</span>
              <input
                value={form.fatherOccupation}
                onChange={(e) => setForm({ ...form, fatherOccupation: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-700">Mother Name *</span>
              <input
                required
                value={form.motherName}
                onChange={(e) => setForm({ ...form, motherName: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-700">Mother Mobile</span>
              <input
                value={form.motherMobile}
                onChange={(e) => setForm({ ...form, motherMobile: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-700">APAAR ID</span>
              <input
                value={form.apaarId}
                onChange={(e) => setForm({ ...form, apaarId: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-slate-700">Residential Address *</span>
            <textarea
              required
              rows={2}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
            />
          </label>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Student Changes' : 'Add Student'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
