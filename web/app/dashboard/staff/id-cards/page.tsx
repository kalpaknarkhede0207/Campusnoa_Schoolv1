'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Printer } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Button, Card, PageHeader } from '@/components/ui/Primitives';
import { STAFF_TABS } from '../_tabs';

interface StaffRow {
  id: string;
  employeeCode: string;
  name: string;
  designation: string;
  department: string;
  phone: string;
  email: string;
}

export default function StaffIdCardsPage() {
  const { activeSchool } = useAuth();
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [dept, setDept] = useState('ALL');

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<{ staff: StaffRow[] }>('/staff', { schoolId: activeSchool.id });
    setStaff(res.staff);
  }, [activeSchool?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const visible = dept === 'ALL' ? staff : staff.filter((s) => s.department === dept);

  return (
    <div>
      <PageHeader
        title="Staff & Teacher Identity Cards"
        description="Print employee identity cards scoped by department."
        actions={
          <div className="flex items-center gap-2 print:hidden">
            <select value={dept} onChange={(e) => setDept(e.target.value)} className="px-3 py-1.5 rounded border border-slate-300 text-xs bg-white">
              <option value="ALL">All Departments</option>
              <option value="ACADEMIC">ACADEMIC</option>
              <option value="ACCOUNTS">ACCOUNTS</option>
              <option value="TRANSPORT">TRANSPORT</option>
              <option value="ADMIN">ADMIN</option>
            </select>
            <Button onClick={() => window.print()}>
              <Printer className="w-3.5 h-3.5" /> Print ({visible.length})
            </Button>
          </div>
        }
      />
      <div className="print:hidden">
        <SectionTabs tabs={STAFF_TABS} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {visible.map((st) => (
          <Card key={st.id} className="overflow-hidden border-slate-300 break-inside-avoid">
            <div className="bg-slate-900 text-white px-4 py-2.5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold">{activeSchool?.name}</p>
                <p className="text-[10px] text-blue-200">Staff Identity Card</p>
              </div>
              <span className="text-[10px] font-mono bg-white/15 px-1.5 py-0.5 rounded">{st.employeeCode}</span>
            </div>
            <div className="p-4 text-xs space-y-1.5">
              <p className="text-sm font-bold text-slate-900">{st.name}</p>
              <p className="text-slate-600">{st.designation} • <Badge variant="info">{st.department}</Badge></p>
              <p className="text-slate-500">Phone: {st.phone}</p>
              <p className="text-slate-500 truncate">Email: {st.email}</p>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
