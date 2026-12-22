'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Download, Plus, Trash2, Upload, UserPlus } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { Badge, Button, Card, PageHeader, PaginationBar } from '@/components/ui/Primitives';

interface GenericMaster {
  id: string;
  masterType: string;
  name: string;
  code?: string;
}

interface HolidayItem {
  id: string;
  date: string;
  title: string;
  type: string;
}

interface AuditLogItem {
  id: string;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId?: string;
  createdAt: string;
}

interface UserItem {
  id: string;
  email: string;
  phone?: string;
  fullName: string;
  role: string;
  isActive: boolean;
}

const MASTER_TYPES = [
  'RELIGION',
  'CASTE',
  'CATEGORY',
  'BLOOD_GROUP',
  'HOUSE',
  'MEDIUM',
  'PAYMENT_MODE',
  'DOCUMENT_TYPE',
  'OCCUPATION',
  'MESSAGE_TEMPLATE',
];

const SAMPLE_CSV: Record<'STUDENTS' | 'STAFF' | 'FEE_RECEIPTS' | 'ENQUIRIES' | 'DUE_FEES' | 'FEE_DISCOUNTS', string> = {
  STUDENTS:
    'scholarNo,admissionNo,firstName,lastName,className,section,fatherName,fatherMobile\n901,ADM-901,Kabir,Verma,5th,A,Anil Verma,+91 9826011122',
  STAFF:
    'employeeCode,name,designation,department,phone,email\nEMP-110,Sunita Rao,TGT Science,ACADEMIC,+91 9826055511,sunita.rao@campusnoa.edu.in',
  FEE_RECEIPTS:
    'scholarNo,installment,amount,paymentMode,paymentDate\n240,Term 2 Tuition,4500,UPI,2026-12-06',
  ENQUIRIES:
    'childName,targetClass,parentName,parentPhone,source\nAarohi Joshi,Nursery,Prakash Joshi,+91 9826099988,Walk-in',
  DUE_FEES:
    'className,installmentName,feeType,totalFee,dueDate\n5th,Opening Balance,Tuition Due,2500,2026-12-15',
  FEE_DISCOUNTS:
    'scholarNo,headName,amount,reason\n240,Tuition Fee,1000,Sibling Concession',
};

export default function SettingsHubPage() {
  const { activeSchool } = useAuth();
  const [tab, setTab] = useState<'masters' | 'import' | 'users' | 'holidays' | 'backup'>('masters');
  const [masterType, setMasterType] = useState('RELIGION');
  const [masters, setMasters] = useState<GenericMaster[]>([]);
  const [newName, setNewName] = useState('');
  const [newCode, setNewCode] = useState('');

  const [importType, setImportType] = useState<'STUDENTS' | 'STAFF' | 'FEE_RECEIPTS' | 'ENQUIRIES' | 'DUE_FEES' | 'FEE_DISCOUNTS'>('STUDENTS');
  const [csvText, setCsvText] = useState(SAMPLE_CSV.STUDENTS);
  const [importMsg, setImportMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [users, setUsers] = useState<UserItem[]>([]);
  const [userRoleFilter, setUserRoleFilter] = useState('ALL');
  const [userSearch, setUserSearch] = useState('');
  const [userPage, setUserPage] = useState(1);
  const [userPagination, setUserPagination] = useState({ page: 1, limit: 25, total: 0, totalPages: 1 });
  const [userForm, setUserForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    role: 'TEACHER' as 'SCHOOL_ADMIN' | 'TEACHER' | 'ACCOUNTANT' | 'STAFF',
    password: 'campus123',
  });

  const [holidays, setHolidays] = useState<HolidayItem[]>([]);
  const [hForm, setHForm] = useState({ date: new Date().toISOString().slice(0, 10), title: '', type: 'PUBLIC' });
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    try {
      const userParams = new URLSearchParams({ page: String(userPage), limit: '25' });
      if (userRoleFilter !== 'ALL') userParams.set('role', userRoleFilter);
      if (userSearch.trim()) userParams.set('search', userSearch.trim());
      const [mRes, hRes, aRes, uRes] = await Promise.all([
        apiFetch<{ masters: GenericMaster[] }>(`/masters?masterType=${masterType}`, { schoolId: activeSchool.id }),
        apiFetch<{ holidays: HolidayItem[] }>('/masters/holidays', { schoolId: activeSchool.id }),
        apiFetch<{ logs: AuditLogItem[] }>('/masters/audit-logs', { schoolId: activeSchool.id }),
        apiFetch<{
          users: UserItem[];
          pagination?: { page: number; limit: number; total: number; totalPages: number };
        }>(`/masters/users?${userParams.toString()}`, { schoolId: activeSchool.id }),
      ]);
      setMasters(mRes.masters);
      setHolidays(hRes.holidays);
      setAuditLogs(aRes.logs);
      setUsers(uRes.users);
      if (uRes.pagination) setUserPagination(uRes.pagination);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load settings');
    }
  }, [activeSchool?.id, masterType, userPage, userRoleFilter, userSearch]);

  useEffect(() => {
    setUserPage(1);
  }, [userRoleFilter, userSearch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAddMaster = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !activeSchool?.id) return;
    setErrorMsg('');
    try {
      await apiFetch('/masters', {
        method: 'POST',
        schoolId: activeSchool.id,
        body: JSON.stringify({ masterType, name: newName.trim(), code: newCode.trim() || undefined }),
      });
      setNewName('');
      setNewCode('');
      await loadData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save master item');
    }
  };

  const handleDeleteMaster = async (id: string) => {
    setErrorMsg('');
    try {
      await apiFetch(`/masters/${id}`, { method: 'DELETE', schoolId: activeSchool?.id });
      await loadData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete master item');
    }
  };

  const handleCsvImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSchool?.id) return;
    setErrorMsg('');
    setImportMsg('');
    try {
      const lines = csvText
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length < 2) {
        setErrorMsg('CSV must contain a header row and at least one data row.');
        return;
      }
      const headers = lines[0].split(',').map((h) => h.trim());
      const rows = lines.slice(1).map((line) => {
        const vals = line.split(',').map((v) => v.trim());
        const obj: Record<string, string> = {};
        headers.forEach((h, idx) => {
          obj[h] = vals[idx] || '';
        });
        return obj;
      });
      const res = await apiFetch<{ createdCount: number; updatedCount: number; skippedCount: number }>(
        '/masters/import-csv',
        {
          method: 'POST',
          schoolId: activeSchool.id,
          body: JSON.stringify({ importType, rows }),
        }
      );
      setImportMsg(
        `CSV processed (${importType}): ${res.createdCount} created, ${res.updatedCount} updated, ${res.skippedCount} skipped.`
      );
      await loadData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'CSV import failed');
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      await apiFetch('/masters/users', {
        method: 'POST',
        schoolId: activeSchool?.id,
        body: JSON.stringify(userForm),
      });
      setUserForm({ fullName: '', email: '', phone: '', role: 'TEACHER', password: 'campus123' });
      await loadData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to create user');
    }
  };

  const handleToggleUser = async (id: string) => {
    setErrorMsg('');
    try {
      await apiFetch(`/masters/users/${id}/toggle`, {
        method: 'PATCH',
        schoolId: activeSchool?.id,
        body: JSON.stringify({}),
      });
      await loadData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update user status');
    }
  };

  const handleAddHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      await apiFetch('/masters/holidays', {
        method: 'POST',
        schoolId: activeSchool?.id,
        body: JSON.stringify(hForm),
      });
      setHForm({ ...hForm, title: '' });
      await loadData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save holiday');
    }
  };

  const handleDownloadBackup = async () => {
    if (!activeSchool?.id) return;
    setErrorMsg('');
    try {
      const backup = await apiFetch<Record<string, unknown>>('/masters/backup-export', {
        schoolId: activeSchool.id,
      });
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `campusnoa-backup-${activeSchool.code}-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Backup export failed');
    }
  };

  return (
    <div>
      <PageHeader
        title="Settings, Generic Masters, Users & Bulk Import"
        description="Consolidated setup hub replacing 20 master screens, 13 import scripts, User Master, and 25 setting pages."
      />

      {errorMsg && (
        <Card className="p-3 mb-4 bg-rose-50 border-rose-200 text-xs font-medium text-rose-800 flex justify-between items-center">
          <span>{errorMsg}</span>
          <button onClick={() => setErrorMsg('')} className="underline text-[11px]">Dismiss</button>
        </Card>
      )}

      <div className="flex flex-wrap gap-1.5 mb-5 border-b border-slate-200 pb-2">
        {[
          { key: 'masters', label: 'Generic Masters & Templates' },
          { key: 'import', label: 'Unified CSV Import Wizard' },
          { key: 'users', label: 'Users & Roles' },
          { key: 'holidays', label: 'Holiday Calendar' },
          { key: 'backup', label: 'Audit Log & Backup Export' },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key as typeof tab)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium ${
              tab === t.key ? 'bg-blue-700 text-white' : 'bg-white border border-slate-200 text-slate-600'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'masters' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
          <Card className="p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">Select Master Category</h2>
            <select
              value={masterType}
              onChange={(e) => setMasterType(e.target.value)}
              className="w-full px-3 py-2 rounded border border-slate-300 bg-white mb-4"
            >
              {MASTER_TYPES.map((t) => (
                <option key={t} value={t}>{t.replace('_', ' ')}</option>
              ))}
            </select>
            <form onSubmit={handleAddMaster} className="space-y-2.5">
              <input
                required
                placeholder="Item Name or Template Title *"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full px-3 py-2 rounded border border-slate-300"
              />
              <input
                placeholder="Short Code / Template Body (optional)"
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                className="w-full px-3 py-2 rounded border border-slate-300"
              />
              <Button type="submit" size="sm" className="w-full">
                <Plus className="w-3.5 h-3.5" /> Save to {masterType.replace('_', ' ')}
              </Button>
            </form>
          </Card>

          <Card className="p-5 lg:col-span-2">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">
              {masterType.replace('_', ' ')} Entries ({masters.length})
            </h2>
            <div className="divide-y divide-slate-100">
              {masters.map((m) => (
                <div key={m.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900">{m.name}</span>
                    {m.code && <Badge variant="default">{m.code}</Badge>}
                  </div>
                  <button onClick={() => handleDeleteMaster(m.id)} className="text-slate-400 hover:text-rose-600 p-1">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === 'import' && (
        <Card className="p-5 text-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
              <Upload className="w-4 h-4 text-blue-700" /> Unified CSV Bulk Import Wizard (Idempotent Upsert)
            </h2>
            <select
              value={importType}
              onChange={(e) => {
                const next = e.target.value as typeof importType;
                setImportType(next);
                setCsvText(SAMPLE_CSV[next]);
                setImportMsg('');
              }}
              className="px-3 py-1.5 rounded border border-slate-300 bg-white"
            >
              <option value="STUDENTS">Students Bulk Import</option>
              <option value="STAFF">Staff / Teachers Bulk Import</option>
              <option value="FEE_RECEIPTS">Fee Receipts Bulk Upload</option>
              <option value="ENQUIRIES">Admission Enquiries Bulk Import</option>
              <option value="DUE_FEES">Opening Due Fees Bulk Import</option>
              <option value="FEE_DISCOUNTS">Fee Discounts / Concessions Bulk Import</option>
            </select>
          </div>
          {importMsg && (
            <div className="p-2.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 font-medium">
              {importMsg}
            </div>
          )}
          <form onSubmit={handleCsvImport} className="space-y-3">
            <textarea
              rows={6}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              className="w-full px-3 py-2 rounded border border-slate-300 font-mono text-[11px]"
            />
            <Button type="submit">Run CSV Import</Button>
          </form>
        </Card>
      )}

      {tab === 'users' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
          <Card className="p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-1.5">
              <UserPlus className="w-4 h-4 text-blue-700" /> Create ERP User
            </h2>
            <form onSubmit={handleCreateUser} className="space-y-2.5">
              <input
                required
                placeholder="Full Name *"
                value={userForm.fullName}
                onChange={(e) => setUserForm({ ...userForm, fullName: e.target.value })}
                className="w-full px-3 py-2 rounded border border-slate-300"
              />
              <input
                required
                type="email"
                placeholder="Email *"
                value={userForm.email}
                onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                className="w-full px-3 py-2 rounded border border-slate-300"
              />
              <select
                value={userForm.role}
                onChange={(e) => setUserForm({ ...userForm, role: e.target.value as typeof userForm.role })}
                className="w-full px-3 py-2 rounded border border-slate-300 bg-white"
              >
                <option value="TEACHER">TEACHER</option>
                <option value="ACCOUNTANT">ACCOUNTANT</option>
                <option value="SCHOOL_ADMIN">SCHOOL_ADMIN</option>
                <option value="STAFF">STAFF</option>
              </select>
              <input
                required
                type="password"
                placeholder="Password *"
                value={userForm.password}
                onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                className="w-full px-3 py-2 rounded border border-slate-300"
              />
              <Button type="submit" size="sm" className="w-full">Create User</Button>
            </form>
          </Card>

          <Card className="p-5 lg:col-span-2 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h2 className="text-sm font-semibold text-slate-900">
                  School User Accounts ({userPagination.total || users.length})
                </h2>
                <div className="flex items-center gap-2">
                  <input
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search name, email, phone..."
                    className="px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
                  />
                  <select
                    value={userRoleFilter}
                    onChange={(e) => setUserRoleFilter(e.target.value)}
                    className="px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
                  >
                    <option value="ALL">All Roles</option>
                    <option value="SCHOOL_ADMIN">SCHOOL_ADMIN</option>
                    <option value="TEACHER">TEACHER</option>
                    <option value="ACCOUNTANT">ACCOUNTANT</option>
                    <option value="STAFF">STAFF</option>
                  </select>
                </div>
              </div>
              <div className="divide-y divide-slate-100">
                {users.map((u) => (
                  <div key={u.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-slate-900">{u.fullName}</p>
                      <p className="text-slate-500">{u.email} • <span className="font-mono">{u.role}</span></p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={u.isActive ? 'success' : 'danger'}>{u.isActive ? 'ACTIVE' : 'DISABLED'}</Badge>
                      <Button size="sm" variant="outline" onClick={() => handleToggleUser(u.id)}>
                        {u.isActive ? 'Disable' : 'Enable'}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="-mx-5 -mb-5 mt-3">
              <PaginationBar
                page={userPagination.page}
                totalPages={userPagination.totalPages}
                total={userPagination.total}
                limit={userPagination.limit}
                onPageChange={setUserPage}
              />
            </div>
          </Card>
        </div>
      )}

      {tab === 'holidays' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          <Card className="p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">Add School Holiday</h2>
            <form onSubmit={handleAddHoliday} className="space-y-3">
              <input
                type="date"
                required
                value={hForm.date}
                onChange={(e) => setHForm({ ...hForm, date: e.target.value })}
                className="w-full px-3 py-2 rounded border border-slate-300"
              />
              <input
                required
                placeholder="Holiday Title *"
                value={hForm.title}
                onChange={(e) => setHForm({ ...hForm, title: e.target.value })}
                className="w-full px-3 py-2 rounded border border-slate-300"
              />
              <Button type="submit">Add Holiday</Button>
            </form>
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">Declared Holidays</h2>
            <div className="divide-y divide-slate-100 tabular-nums">
              {holidays.map((h) => (
                <div key={h.id} className="py-2 flex justify-between">
                  <span className="font-semibold text-slate-900">{h.title}</span>
                  <Badge variant="info">{h.date}</Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === 'backup' && (
        <div className="space-y-4 text-xs">
          <Card className="p-5 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Full School Backup Export (JSON)</h2>
              <p className="text-slate-500 mt-0.5">
                Download complete branch records (Students, Staff, Fee Receipts, Circulars).
              </p>
            </div>
            <Button onClick={handleDownloadBackup}>
              <Download className="w-3.5 h-3.5" /> Export Backup JSON
            </Button>
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">System Audit Log</h2>
            <div className="divide-y divide-slate-100 tabular-nums">
              {auditLogs.length === 0 ? (
                <p className="text-slate-500">No audit events recorded yet.</p>
              ) : (
                auditLogs.map((log) => (
                  <div key={log.id} className="py-2 flex justify-between">
                    <span>
                      <span className="font-semibold text-slate-900">{log.actorName}</span> ({log.actorRole}) —{' '}
                      <span className="font-mono text-blue-700">{log.action}</span>
                    </span>
                    <span className="text-slate-400">{new Date(log.createdAt).toLocaleString('en-IN')}</span>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
