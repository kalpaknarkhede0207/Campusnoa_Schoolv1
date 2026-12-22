'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, RotateCcw } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SCHOOL_CLASSES, SECTIONS } from '@/lib/constants';
import { Badge, Button, Card, PageHeader, PaginationBar } from '@/components/ui/Primitives';

interface StudentItem {
  id: string;
  scholarNo: string;
  firstName: string;
  lastName: string;
  className: string;
  section: string;
  fatherName: string;
}

export default function PromoteAndArchivePage() {
  const { activeSchool } = useAuth();
  const [tab, setTab] = useState<'promote' | 'deleted'>('promote');
  const [fromClass, setFromClass] = useState('Nursery');
  const [fromSection, setFromSection] = useState('A');
  const [targetClass, setTargetClass] = useState('LKG');
  const [targetSection, setTargetSection] = useState('A');
  const [markAsAlumni, setMarkAsAlumni] = useState(false);

  const [students, setStudents] = useState<StudentItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [deletedStudents, setDeletedStudents] = useState<StudentItem[]>([]);
  const [delPage, setDelPage] = useState(1);
  const [delPagination, setDelPagination] = useState({ page: 1, limit: 25, total: 0, totalPages: 1 });
  const [msg, setMsg] = useState('');

  const loadClass = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{ students: StudentItem[] }>(
      `/students?className=${encodeURIComponent(fromClass)}&section=${encodeURIComponent(fromSection)}&limit=100`,
      { schoolId: activeSchool.id }
    );
    setStudents(res.students);
    setSelectedIds(res.students.map((s) => s.id));
  }, [activeSchool?.id, fromClass, fromSection]);

  const loadDeleted = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{
      students: StudentItem[];
      pagination: typeof delPagination;
    }>(`/students/deleted?page=${delPage}&limit=25`, { schoolId: activeSchool.id });
    setDeletedStudents(res.students);
    setDelPagination(res.pagination);
  }, [activeSchool?.id, delPage]);

  useEffect(() => {
    loadClass();
  }, [loadClass]);

  useEffect(() => {
    loadDeleted();
  }, [loadDeleted]);

  const handlePromote = async () => {
    if (selectedIds.length === 0) return;
    setMsg('');
    const res = await apiFetch<{ promotedCount: number; alumniCount: number }>('/students/promote', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify({
        studentIds: selectedIds,
        targetClass,
        targetSection,
        markAsAlumni,
        session: activeSchool?.session || '2026-2027',
      }),
    });
    setMsg(
      res.alumniCount > 0
        ? `Graduated ${res.alumniCount} students to Alumni Directory.`
        : `Promoted ${res.promotedCount} students to ${targetClass}-${targetSection}.`
    );
    loadClass();
  };

  const handleRestore = async (id: string) => {
    await apiFetch(`/students/${id}/restore`, { method: 'PATCH', schoolId: activeSchool?.id });
    loadDeleted();
    loadClass();
  };

  return (
    <div>
      <div className="mb-3">
        <Link href="/dashboard/students" className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Student Directory
        </Link>
      </div>

      <PageHeader
        title="Bulk Class Promotion, Section Shift & Deleted Archive"
        description="Promote students across Nursery–10th, graduate 10th pass-outs to Alumni, or restore deactivated records."
      />

      <div className="flex gap-2 mb-5">
        <button onClick={() => setTab('promote')} className={`px-3 py-1.5 rounded-md text-xs font-medium ${tab === 'promote' ? 'bg-blue-700 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
          Bulk Class Promotion / Shift
        </button>
        <button onClick={() => setTab('deleted')} className={`px-3 py-1.5 rounded-md text-xs font-medium ${tab === 'deleted' ? 'bg-blue-700 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
          Deleted / Inactive Students ({delPagination.total})
        </button>
      </div>

      {tab === 'promote' ? (
        <Card className="p-5">
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 mb-4 text-xs items-end">
            <div>
              <label className="block font-medium text-slate-600 mb-1">From Class</label>
              <select value={fromClass} onChange={(e) => setFromClass(e.target.value)} className="w-full px-3 py-2 rounded border border-slate-300 bg-white">
                {SCHOOL_CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">From Section</label>
              <select value={fromSection} onChange={(e) => setFromSection(e.target.value)} className="w-full px-3 py-2 rounded border border-slate-300 bg-white">
                {SECTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">Target Class</label>
              <select disabled={markAsAlumni} value={targetClass} onChange={(e) => setTargetClass(e.target.value)} className="w-full px-3 py-2 rounded border border-slate-300 bg-white disabled:opacity-50">
                {SCHOOL_CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-600 mb-1">Target Section</label>
              <select disabled={markAsAlumni} value={targetSection} onChange={(e) => setTargetSection(e.target.value)} className="w-full px-3 py-2 rounded border border-slate-300 bg-white disabled:opacity-50">
                {SECTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <Button onClick={handlePromote} disabled={selectedIds.length === 0}>
              <ArrowUpRight className="w-3.5 h-3.5" /> Promote ({selectedIds.length})
            </Button>
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 mb-3 cursor-pointer">
            <input type="checkbox" checked={markAsAlumni} onChange={(e) => setMarkAsAlumni(e.target.checked)} />
            10th Pass-Out: Mark selected students as Alumni instead of promoting
          </label>
          {msg && <p className="mb-3 text-xs font-medium text-emerald-700">{msg}</p>}

          <div className="divide-y divide-slate-100 text-xs">
            {students.map((s) => {
              const checked = selectedIds.includes(s.id);
              return (
                <label key={s.id} className="py-2.5 flex items-center justify-between cursor-pointer hover:bg-slate-50 px-2 rounded">
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedIds((prev) =>
                          prev.includes(s.id) ? prev.filter((x) => x !== s.id) : [...prev, s.id]
                        )
                      }
                    />
                    <span className="font-mono text-slate-500">#{s.scholarNo}</span>
                    <span className="font-semibold text-slate-900">{s.firstName} {s.lastName}</span>
                    <span className="text-slate-500">S/o {s.fatherName}</span>
                  </div>
                  <Badge variant="info">{s.className}-{s.section}</Badge>
                </label>
              );
            })}
          </div>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="divide-y divide-slate-100 p-4 text-xs">
            {deletedStudents.length === 0 ? (
              <p className="text-slate-500 py-4 text-center">No deleted/deactivated students.</p>
            ) : (
              deletedStudents.map((s) => (
                <div key={s.id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-slate-900">{s.firstName} {s.lastName} (#{s.scholarNo})</p>
                    <p className="text-slate-500">Last Class: {s.className}-{s.section} • Father: {s.fatherName}</p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => handleRestore(s.id)}>
                    <RotateCcw className="w-3 h-3" /> Restore Student
                  </Button>
                </div>
              ))
            )}
          </div>
          <PaginationBar
            page={delPagination.page}
            totalPages={delPagination.totalPages}
            total={delPagination.total}
            limit={delPagination.limit}
            onPageChange={setDelPage}
          />
        </Card>
      )}
    </div>
  );
}
