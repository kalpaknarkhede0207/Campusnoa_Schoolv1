'use client';

import React, { useState } from 'react';
import { Building2, Plus, MapPin, Check } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { Badge, Button, Card, Modal, PageHeader } from '@/components/ui/Primitives';

export default function SchoolsPage() {
  const { user, schools, activeSchool, selectSchool, refreshSchools } = useAuth();
  const [openModal, setOpenModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    name: '',
    code: '',
    address: '',
    city: '',
    state: 'Madhya Pradesh',
    pincode: '',
    contactNumber: '',
    email: '',
    board: 'CBSE',
    session: '2026-2027',
    geoFenceRadiusMeters: 150,
    adminName: '',
    adminEmail: '',
    adminPassword: '',
  });

  const handleCreateSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await apiFetch<{ school: { id: string } }>('/schools', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      await refreshSchools();
      selectSchool(res.school.id);
      setOpenModal(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create branch');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="School Branches"
        description="Manage school campuses, academic sessions, and branch admin access."
        actions={
          user?.role === 'SUPER_ADMIN' && (
            <Button onClick={() => setOpenModal(true)}>
              <Plus className="w-3.5 h-3.5" /> Add Branch
            </Button>
          )
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {schools.map((school) => {
          const isCurrent = activeSchool?.id === school.id;
          return (
            <Card
              key={school.id}
              className={`p-5 ${isCurrent ? 'border-blue-700 ring-1 ring-blue-700' : ''}`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-md bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">{school.name}</h3>
                    <p className="text-xs text-slate-500">
                      {school.code} • {school.board} • Session {school.session}
                    </p>
                  </div>
                </div>
                <Badge variant={isCurrent ? 'success' : 'default'}>
                  {isCurrent ? 'Active' : 'Inactive'}
                </Badge>
              </div>

              <div className="mt-3 text-xs text-slate-600 flex items-start gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                <span>
                  {school.address}, {school.city}, {school.state} - {school.pincode}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 bg-slate-50 border border-slate-200 rounded-md p-2.5 text-center tabular-nums">
                <div>
                  <span className="text-[11px] text-slate-500 block">Students</span>
                  <span className="text-sm font-semibold text-slate-900">
                    {school._count?.students ?? 0}
                  </span>
                </div>
                <div className="border-x border-slate-200">
                  <span className="text-[11px] text-slate-500 block">Staff</span>
                  <span className="text-sm font-semibold text-slate-900">
                    {school._count?.staff ?? 0}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block">Buses</span>
                  <span className="text-sm font-semibold text-slate-900">
                    {school._count?.busRoutes ?? 0}
                  </span>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between">
                <span className="text-xs text-slate-500 tabular-nums">
                  Geofence: {school.geoFenceRadiusMeters}m
                </span>
                {isCurrent ? (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                    <Check className="w-3.5 h-3.5" /> Current Branch
                  </span>
                ) : (
                  <Button size="sm" variant="outline" onClick={() => selectSchool(school.id)}>
                    Switch Branch
                  </Button>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      <Modal
        open={openModal}
        onClose={() => setOpenModal(false)}
        title="Add School Branch"
        maxWidth="max-w-2xl"
      >
        {error && (
          <div className="mb-3 p-2.5 rounded bg-rose-50 text-xs text-rose-700 border border-rose-200">
            {error}
          </div>
        )}
        <form onSubmit={handleCreateSchool} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-slate-700">School Name *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-md border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-700">Branch Code *</label>
            <input
              required
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-md border border-slate-300 text-sm uppercase"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-700">Board</label>
            <select
              value={form.board}
              onChange={(e) => setForm({ ...form, board: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-md border border-slate-300 text-sm bg-white"
            >
              <option value="CBSE">CBSE</option>
              <option value="ICSE">ICSE</option>
              <option value="State Board">State Board</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-slate-700">Address *</label>
            <input
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-md border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-700">City *</label>
            <input
              required
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-md border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-700">Pincode *</label>
            <input
              required
              value={form.pincode}
              onChange={(e) => setForm({ ...form, pincode: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-md border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-700">Phone *</label>
            <input
              required
              value={form.contactNumber}
              onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-md border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-700">Official Email *</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-md border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-700">Branch Admin Name</label>
            <input
              value={form.adminName}
              onChange={(e) => setForm({ ...form, adminName: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-md border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-700">Branch Admin Email</label>
            <input
              type="email"
              value={form.adminEmail}
              onChange={(e) => setForm({ ...form, adminEmail: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-md border border-slate-300 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-slate-700">Branch Admin Password</label>
            <input
              type="password"
              value={form.adminPassword}
              onChange={(e) => setForm({ ...form, adminPassword: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-md border border-slate-300 text-sm"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 mt-2">
            <Button type="button" variant="outline" onClick={() => setOpenModal(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Create Branch'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
