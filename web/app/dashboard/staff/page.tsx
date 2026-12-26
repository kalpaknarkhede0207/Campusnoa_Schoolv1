'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Phone, BookOpen, Trash2 } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import {
  SCHOOL_CLASSES,
  SECTIONS,
  ALL_SCHOOL_SUBJECTS,
  getWingForClass,
} from '@/lib/constants';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Button, Card, Modal, PageHeader } from '@/components/ui/Primitives';
import { STAFF_TABS } from './_tabs';

interface AssignedClassItem {
  className: string;
  section: string;
  subject: string;
}

interface StaffMember {
  id: string;
  employeeCode: string;
  name: string;
  qualification: string;
  designation: string;
  department: string;
  category: string;
  phone: string;
  email: string;
  assignedClasses?: AssignedClassItem[];
}

export default function StaffDirectoryPage() {
  const { activeSchool } = useAuth();
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [roleFilter, setRoleFilter] = useState('All');
  const [openAdd, setOpenAdd] = useState(false);
  const [assignTarget, setAssignTarget] = useState<StaffMember | null>(null);
  const [draftAssignments, setDraftAssignments] = useState<AssignedClassItem[]>([]);
  const [newAlloc, setNewAlloc] = useState<AssignedClassItem>({
    className: 'Nursery',
    section: 'A',
    subject: 'English',
  });
  const [savingAlloc, setSavingAlloc] = useState(false);

  const [form, setForm] = useState({
    employeeCode: '',
    name: '',
    qualification: 'M.A. / B.Ed',
    designation: 'Teacher',
    department: 'ACADEMIC',
    category: 'TEACHER',
    phone: '',
    email: '',
    dateOfBirth: '1992-01-01',
    dateOfJoining: '2026-06-01',
    address: '',
  });

  const loadStaff = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{ staff: StaffMember[] }>('/staff', { schoolId: activeSchool.id });
    setStaff(res.staff);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadStaff();
  }, [loadStaff]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/staff', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify(form),
    });
    setOpenAdd(false);
    loadStaff();
  };

  const openAssignModal = (member: StaffMember) => {
    setAssignTarget(member);
    setDraftAssignments(Array.isArray(member.assignedClasses) ? [...member.assignedClasses] : []);
  };

  const handleAddAllocRow = () => {
    const duplicate = draftAssignments.some(
      (a) =>
        a.className === newAlloc.className &&
        a.section === newAlloc.section &&
        a.subject === newAlloc.subject
    );
    if (!duplicate) {
      setDraftAssignments((prev) => [...prev, { ...newAlloc }]);
    }
  };

  const handleSaveAllocations = async () => {
    if (!assignTarget || !activeSchool?.id) return;
    setSavingAlloc(true);
    try {
      await apiFetch(`/staff/${assignTarget.id}`, {
        method: 'PATCH',
        schoolId: activeSchool.id,
        body: JSON.stringify({ assignedClasses: draftAssignments }),
      });
      setAssignTarget(null);
      await loadStaff();
    } finally {
      setSavingAlloc(false);
    }
  };

  const facultyByClass = SCHOOL_CLASSES.map((cls) => {
    const entries: { teacher: string; employeeCode: string; section: string; subject: string }[] = [];
    for (const member of staff) {
      for (const ac of member.assignedClasses || []) {
        if (ac.className === cls) {
          entries.push({
            teacher: member.name,
            employeeCode: member.employeeCode,
            section: ac.section,
            subject: ac.subject,
          });
        }
      }
    }
    return {
      className: cls,
      wing: getWingForClass(cls),
      entries,
    };
  });

  const visibleStaff = staff.filter(
    (m) => roleFilter === 'All' || m.category.toUpperCase() === roleFilter
  );

  return (
    <div>
      <PageHeader
        title="Staff, Faculty Allocation & HR"
        description="Assign teachers to classes/subjects and view standard-wise faculty coverage from Nursery to 10th."
        actions={
          <div className="flex items-center gap-2">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-3 py-1.5 rounded-md border border-slate-300 text-xs bg-white"
            >
              <option value="All">All Roles ({staff.length})</option>
              <option value="TEACHER">Teachers</option>
              <option value="ACCOUNTANT">Accountants</option>
              <option value="STAFF">Staff</option>
              <option value="SCHOOL_ADMIN">School Admins</option>
            </select>
            <Button onClick={() => setOpenAdd(true)}>
              <Plus className="w-3.5 h-3.5" /> Add Staff
            </Button>
          </div>
        }
      />

      <SectionTabs tabs={STAFF_TABS} />

      <Card className="overflow-hidden mb-5">
        {/* Mobile Inset Card List */}
        <div className="md:hidden divide-y divide-slate-100">
          {visibleStaff.length === 0 ? (
            <p className="px-4 py-8 text-center text-xs text-slate-500">No staff members found.</p>
          ) : (
            visibleStaff.map((m) => (
              <div key={m.id} className="p-3.5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold text-slate-900 truncate">{m.name}</p>
                      <Badge variant={m.category === 'TEACHER' ? 'success' : 'default'}>
                        {m.category}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                      {m.employeeCode} • {m.designation} • {m.qualification}
                    </p>
                  </div>
                </div>
                {m.assignedClasses && m.assignedClasses.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {m.assignedClasses.map((ac, idx) => (
                      <Badge key={idx} variant="info">
                        {ac.className}-{ac.section} • {ac.subject}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400">No classes assigned</p>
                )}
                <div className="flex items-center gap-2 pt-0.5">
                  {m.phone && (
                    <a
                      href={`tel:${m.phone}`}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold"
                    >
                      <Phone className="w-3.5 h-3.5" /> Call
                    </a>
                  )}
                  <Button size="sm" variant="outline" className="flex-1" onClick={() => openAssignModal(m)}>
                    <BookOpen className="w-3.5 h-3.5" /> Assign Classes
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3">Emp Code</th>
                <th className="px-4 py-3">Name &amp; Designation</th>
                <th className="px-4 py-3">Assigned Classes &amp; Subjects</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3 text-right">Allocation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleStaff.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono font-medium text-slate-700">{m.employeeCode}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-slate-900">{m.name}</p>
                      <Badge variant={m.category === 'TEACHER' ? 'success' : 'default'}>
                        {m.category}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {m.designation} • {m.qualification}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    {m.assignedClasses && m.assignedClasses.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {m.assignedClasses.map((ac, idx) => (
                          <Badge key={idx} variant="info">
                            {ac.className}-{ac.section} • {ac.subject}
                          </Badge>
                        ))}
                      </div>
                    ) : (
                      <span className="text-[11px] text-slate-400">Unassigned</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <a href={`tel:${m.phone}`} className="inline-flex items-center gap-1 text-blue-700 hover:underline">
                      <Phone className="w-3 h-3" /> {m.phone}
                    </a>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button size="sm" variant="outline" onClick={() => openAssignModal(m)}>
                      <BookOpen className="w-3 h-3" /> Assign Classes
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Standard → Faculty Allocation Matrix (Nursery to 10th)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Principal visibility into which teacher and subject is assigned to each standard.
            </p>
          </div>
          <Badge variant="purple">Principal Governance</Badge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {facultyByClass.map((row) => (
            <div key={row.className} className="p-3 rounded-lg border border-slate-200 bg-slate-50/70">
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold text-slate-900">Standard {row.className}</span>
                <Badge
                  variant={
                    row.wing === 'PRE_PRIMARY'
                      ? 'warning'
                      : row.wing === 'PRIMARY'
                        ? 'info'
                        : 'purple'
                  }
                >
                  {row.wing.replace('_', ' ')}
                </Badge>
              </div>
              {row.entries.length === 0 ? (
                <p className="text-[11px] text-slate-400">No faculty assigned yet</p>
              ) : (
                <div className="space-y-1.5">
                  {row.entries.map((e, i) => (
                    <div key={i} className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded border border-slate-200/80">
                      <span className="font-medium text-slate-800">
                        {e.teacher} <span className="text-[10px] text-slate-400">({e.section})</span>
                      </span>
                      <span className="text-[11px] text-indigo-700 font-medium">{e.subject}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </Card>

      <Modal
        open={Boolean(assignTarget)}
        onClose={() => setAssignTarget(null)}
        title={`Assign Classes & Subjects — ${assignTarget?.name || ''}`}
      >
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-end bg-slate-50 p-3 rounded-md border border-slate-200">
            <div>
              <label className="text-[11px] font-medium text-slate-600">Standard</label>
              <select
                value={newAlloc.className}
                onChange={(e) => setNewAlloc({ ...newAlloc, className: e.target.value })}
                className="mt-1 w-full px-2.5 py-1.5 rounded border border-slate-300 bg-white"
              >
                {SCHOOL_CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-medium text-slate-600">Section</label>
              <select
                value={newAlloc.section}
                onChange={(e) => setNewAlloc({ ...newAlloc, section: e.target.value })}
                className="mt-1 w-full px-2.5 py-1.5 rounded border border-slate-300 bg-white"
              >
                {SECTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-medium text-slate-600">Subject</label>
              <select
                value={newAlloc.subject}
                onChange={(e) => setNewAlloc({ ...newAlloc, subject: e.target.value })}
                className="mt-1 w-full px-2.5 py-1.5 rounded border border-slate-300 bg-white"
              >
                {ALL_SCHOOL_SUBJECTS.map((sub) => <option key={sub} value={sub}>{sub}</option>)}
              </select>
            </div>
            <Button type="button" size="sm" onClick={handleAddAllocRow}>
              <Plus className="w-3.5 h-3.5" /> Add
            </Button>
          </div>

          <div className="divide-y divide-slate-100 border border-slate-200 rounded-md">
            {draftAssignments.length === 0 ? (
              <p className="p-4 text-center text-slate-500">No classes assigned to this teacher yet.</p>
            ) : (
              draftAssignments.map((a, idx) => (
                <div key={idx} className="px-3 py-2 flex items-center justify-between">
                  <span className="font-medium text-slate-800">
                    Class {a.className}-{a.section} • <span className="text-indigo-700">{a.subject}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setDraftAssignments((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-slate-400 hover:text-rose-600 p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setAssignTarget(null)}>Cancel</Button>
            <Button type="button" onClick={handleSaveAllocations} disabled={savingAlloc}>
              {savingAlloc ? 'Saving...' : 'Save Allocations'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title="Add Staff Member">
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            required
            placeholder="Employee Code (EMP-109)"
            value={form.employeeCode}
            onChange={(e) => setForm({ ...form, employeeCode: e.target.value })}
            className="px-3 py-2 rounded-md border border-slate-300 text-xs"
          />
          <input
            required
            placeholder="Full Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="px-3 py-2 rounded-md border border-slate-300 text-xs"
          />
          <input
            required
            placeholder="Designation"
            value={form.designation}
            onChange={(e) => setForm({ ...form, designation: e.target.value })}
            className="px-3 py-2 rounded-md border border-slate-300 text-xs"
          />
          <select
            value={form.department}
            onChange={(e) => setForm({ ...form, department: e.target.value })}
            className="px-3 py-2 rounded-md border border-slate-300 text-xs bg-white"
          >
            <option value="ACADEMIC">ACADEMIC</option>
            <option value="ADMIN">ADMIN</option>
            <option value="SPORTS">SPORTS</option>
            <option value="TRANSPORT">TRANSPORT</option>
          </select>
          <input
            required
            placeholder="Qualification"
            value={form.qualification}
            onChange={(e) => setForm({ ...form, qualification: e.target.value })}
            className="px-3 py-2 rounded-md border border-slate-300 text-xs"
          />
          <input
            required
            placeholder="Phone"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="px-3 py-2 rounded-md border border-slate-300 text-xs"
          />
          <input
            required
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="px-3 py-2 rounded-md border border-slate-300 text-xs sm:col-span-2"
          />
          <input
            required
            placeholder="Address"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="px-3 py-2 rounded-md border border-slate-300 text-xs sm:col-span-2"
          />
          <div className="sm:col-span-2 flex justify-end gap-2 mt-2">
            <Button type="button" variant="outline" onClick={() => setOpenAdd(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Staff</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
