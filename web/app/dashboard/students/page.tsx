'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Plus, Search, Phone, Eye, Bus, ChevronRight } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { PRIMARY_CLASSES, SECTIONS } from '@/lib/constants';
import { Badge, Card, PageHeader, PaginationBar } from '@/components/ui/Primitives';

interface StudentRow {
  id: string;
  scholarNo: string;
  admissionNo: string;
  rollNo?: string;
  firstName: string;
  lastName: string;
  className: string;
  section: string;
  medium: string;
  fatherName: string;
  fatherMobile: string;
  rfidCardNo?: string;
  transportOpted: boolean;
  busStopName?: string;
  photoUrl?: string | null;
  busRoute?: { routeNumber: string; routeName: string; busNumber: string };
}

export default function StudentsPage() {
  const { activeSchool, isFeatureEnabled } = useAuth();
  const showRfid = isFeatureEnabled('attendance', 'tab_att_rfid', true);
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [classFilter, setClassFilter] = useState('All');
  const [sectionFilter, setSectionFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, limit: 25, total: 0, totalPages: 1 });

  const loadStudents = useCallback(async () => {
    if (!activeSchool?.id) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '25' });
      if (classFilter !== 'All') params.set('className', classFilter);
      if (sectionFilter !== 'All') params.set('section', sectionFilter);
      if (search.trim()) params.set('search', search.trim());
      const res = await apiFetch<{
        students: StudentRow[];
        pagination?: { page: number; limit: number; total: number; totalPages: number };
      }>(
        `/students?${params.toString()}`,
        { schoolId: activeSchool.id }
      );
      setStudents(res.students);
      if (res.pagination) setPagination(res.pagination);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [activeSchool?.id, classFilter, sectionFilter, search, page]);

  useEffect(() => {
    setPage(1);
  }, [classFilter, sectionFilter, search]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  return (
    <div>
      <PageHeader
        title="Students & Admissions"
        description="Student register for Nursery to 10th Standard."
        actions={
          <div className="flex gap-2">
            <Link
              href="/dashboard/students/promote"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium"
            >
              Promote &amp; Archive
            </Link>
            <Link
              href="/dashboard/students/id-cards"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium"
            >
              Bulk ID Cards
            </Link>
            <Link
              href="/dashboard/students/new"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium"
            >
              <Plus className="w-3.5 h-3.5" /> New Admission
            </Link>
          </div>
        }
      />

      <Card className="p-3 sm:p-3.5 mb-4 sm:mb-5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
          <div className="col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, roll no, admission no, or mobile..."
              className="w-full pl-9 pr-3 py-2 rounded-xl md:rounded-md border border-slate-300 text-xs focus:outline-none focus:ring-1 focus:ring-blue-700"
            />
          </div>
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="px-2.5 sm:px-3 py-2 rounded-xl md:rounded-md border border-slate-300 text-xs bg-white"
          >
            <option value="All">All Classes</option>
            {PRIMARY_CLASSES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            value={sectionFilter}
            onChange={(e) => setSectionFilter(e.target.value)}
            className="px-2.5 sm:px-3 py-2 rounded-xl md:rounded-md border border-slate-300 text-xs bg-white"
          >
            <option value="All">All Sections</option>
            {SECTIONS.map((s) => (
              <option key={s} value={s}>Section {s}</option>
            ))}
          </select>
        </div>
      </Card>

      <Card className="overflow-hidden">
        {/* Mobile Inset Card List */}
        <div className="md:hidden divide-y divide-slate-100">
          {loading ? (
            <p className="px-4 py-8 text-center text-xs text-slate-500">Loading records...</p>
          ) : students.length === 0 ? (
            <p className="px-4 py-8 text-center text-xs text-slate-500">
              No students found for the selected criteria.
            </p>
          ) : (
            students.map((s) => (
              <div key={s.id} className="p-3.5 flex items-center gap-3 active:bg-slate-50">
                <Link
                  href={`/dashboard/students/${s.id}`}
                  className="flex items-center gap-3 min-w-0 flex-1"
                >
                  <div className="w-11 h-11 rounded-2xl overflow-hidden bg-blue-50 border border-blue-200/80 text-blue-800 text-xs font-bold flex items-center justify-center shrink-0">
                    {s.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={s.photoUrl}
                        alt={`${s.firstName} ${s.lastName}`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      `${s.firstName[0] || ''}${s.lastName[0] || ''}`.toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 leading-snug">
                      {s.firstName} {s.lastName}
                    </p>
                    <div className="flex items-center flex-wrap gap-1.5 mt-1">
                      <Badge variant="info">
                        {s.className} - {s.section}
                      </Badge>
                      <span className="text-[11px] text-slate-500 tabular-nums">
                        Roll {s.scholarNo}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1 truncate">
                      {s.fatherName}
                      {s.transportOpted && s.busRoute ? ` • Bus ${s.busRoute.routeNumber}` : ''}
                    </p>
                  </div>
                </Link>
                <div className="flex items-center gap-1 shrink-0">
                  {s.fatherMobile && (
                    <a
                      href={`tel:${s.fatherMobile}`}
                      aria-label={`Call ${s.fatherName}`}
                      className="w-9 h-9 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center active:bg-emerald-100"
                    >
                      <Phone className="w-4 h-4" />
                    </a>
                  )}
                  <Link
                    href={`/dashboard/students/${s.id}`}
                    aria-label="View profile"
                    className="w-7 h-9 flex items-center justify-center text-slate-400"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3">Student &amp; Roll No.</th>
                <th className="px-4 py-3">Class / Sec</th>
                <th className="px-4 py-3">Father &amp; Mobile</th>
                <th className="px-4 py-3">{showRfid ? 'RFID / Transport' : 'Transport'}</th>
                <th className="px-4 py-3 text-right">Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    Loading records...
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    No students found for the selected criteria.
                  </td>
                </tr>
              ) : (
                students.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-lg overflow-hidden bg-blue-50 border border-blue-200 text-blue-800 text-[11px] font-bold flex items-center justify-center shrink-0">
                          {s.photoUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={s.photoUrl}
                              alt={`${s.firstName} ${s.lastName}`}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            `${s.firstName[0] || ''}${s.lastName[0] || ''}`.toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 truncate">
                            {s.firstName} {s.lastName}
                          </p>
                          <p className="text-[11px] text-slate-500 tabular-nums">
                            Roll No. {s.scholarNo} • Adm {s.admissionNo}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="info">
                        {s.className} - {s.section}
                      </Badge>
                      <span className="block text-[11px] text-slate-500 mt-0.5 tabular-nums">
                        Roll {s.rollNo || '-'} • {s.medium}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-800">{s.fatherName}</p>
                      <a
                        href={`tel:${s.fatherMobile}`}
                        className="inline-flex items-center gap-1 text-[11px] text-blue-700 hover:underline mt-0.5 tabular-nums"
                      >
                        <Phone className="w-3 h-3" /> {s.fatherMobile}
                      </a>
                    </td>
                    <td className="px-4 py-3">
                      {showRfid && (
                        <Badge variant={s.rfidCardNo ? 'success' : 'default'}>
                          {s.rfidCardNo || 'Unassigned'}
                        </Badge>
                      )}
                      {s.transportOpted && s.busRoute ? (
                        <p className={`text-[11px] text-slate-500 flex items-center gap-1 ${showRfid ? 'mt-1' : ''}`}>
                          <Bus className="w-3 h-3 text-slate-400" />
                          {s.busRoute.routeNumber} ({s.busStopName})
                        </p>
                      ) : !showRfid ? (
                        <span className="text-[11px] text-slate-400">Self / Parent drop</span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/dashboard/students/${s.id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 font-medium"
                      >
                        <Eye className="w-3.5 h-3.5" /> View Profile
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <PaginationBar
          page={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          limit={pagination.limit}
          onPageChange={setPage}
        />
      </Card>
    </div>
  );
}
