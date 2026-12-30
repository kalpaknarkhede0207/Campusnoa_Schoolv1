'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Calendar, LayoutGrid, List, Pencil, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { ALL_SCHOOL_SUBJECTS, SCHOOL_CLASSES, SECTIONS } from '@/lib/constants';
import { Badge, Button, Card, Modal } from '@/components/ui/Primitives';

export interface TimetableSlot {
  id: string;
  className: string;
  section: string;
  day: 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY';
  periodNumber: number;
  startTime: string;
  endTime: string;
  subject: string;
  teacherName: string;
  room?: string | null;
}

const DAYS: Array<{ key: TimetableSlot['day']; short: string; label: string }> = [
  { key: 'MONDAY', short: 'Mon', label: 'Monday' },
  { key: 'TUESDAY', short: 'Tue', label: 'Tuesday' },
  { key: 'WEDNESDAY', short: 'Wed', label: 'Wednesday' },
  { key: 'THURSDAY', short: 'Thu', label: 'Thursday' },
  { key: 'FRIDAY', short: 'Fri', label: 'Friday' },
  { key: 'SATURDAY', short: 'Sat', label: 'Saturday' },
];

const PERIOD_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8];

function defaultTimesForPeriod(periodNumber: number): { startTime: string; endTime: string } {
  const baseMinutes = 8 * 60 + (periodNumber - 1) * 40;
  const fmt = (mins: number) =>
    `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
  return { startTime: fmt(baseMinutes), endTime: fmt(baseMinutes + 40) };
}

export function TimetableBuilder({ mode }: { mode: 'principal' | 'teacher' }) {
  const { activeSchool, user } = useAuth();
  const [allSlots, setAllSlots] = useState<TimetableSlot[]>([]);
  const [teacherClasses, setTeacherClasses] = useState<{ className: string; section: string }[]>([]);
  const [selectedClass, setSelectedClass] = useState<string>(SCHOOL_CLASSES[0]);
  const [selectedSection, setSelectedSection] = useState<string>(SECTIONS[0]);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSlot, setEditingSlot] = useState<TimetableSlot | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    day: 'MONDAY' as TimetableSlot['day'],
    periodNumber: 1,
    startTime: '08:00',
    endTime: '08:40',
    subject: 'Mathematics',
    teacherName: '',
    room: '',
  });

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    setLoading(true);
    setError('');
    try {
      const slotsRes = await apiFetch<{ slots: TimetableSlot[] }>('/exams/timetable', {
        schoolId: activeSchool.id,
      });
      setAllSlots(slotsRes.slots || []);

      if (mode === 'teacher') {
        const ov = await apiFetch<{
          staff?: { name?: string };
          assignedClasses: { className: string; section: string }[];
        }>('/teacher/overview', { schoolId: activeSchool.id });
        const assigned = ov.assignedClasses || [];
        setTeacherClasses(assigned);
        if (assigned.length > 0) {
          setSelectedClass((prev) =>
            assigned.some((c) => c.className === prev) ? prev : assigned[0].className
          );
          setSelectedSection((prev) =>
            assigned.some((c) => c.section === prev) ? prev : assigned[0].section
          );
        }
        if (ov.staff?.name) {
          setForm((prev) => ({ ...prev, teacherName: prev.teacherName || ov.staff!.name! }));
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load timetable.');
    } finally {
      setLoading(false);
    }
  }, [activeSchool?.id, mode]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const classSlots = useMemo(
    () =>
      allSlots.filter(
        (s) => s.className === selectedClass && s.section === selectedSection
      ),
    [allSlots, selectedClass, selectedSection]
  );

  const slotMap = useMemo(() => {
    const map = new Map<string, TimetableSlot>();
    for (const s of classSlots) {
      map.set(`${s.day}-${s.periodNumber}`, s);
    }
    return map;
  }, [classSlots]);

  // Live conflict check: same teacher teaching another class at the same day & period
  const teacherConflict = useMemo(() => {
    const tName = form.teacherName.trim().toLowerCase();
    if (!tName) return null;
    return (
      allSlots.find(
        (s) =>
          s.id !== editingSlot?.id &&
          s.day === form.day &&
          s.periodNumber === Number(form.periodNumber) &&
          s.teacherName.trim().toLowerCase() === tName &&
          !(s.className === selectedClass && s.section === selectedSection)
      ) || null
    );
  }, [allSlots, editingSlot?.id, form.day, form.periodNumber, form.teacherName, selectedClass, selectedSection]);

  const openAddModal = (day: TimetableSlot['day'] = 'MONDAY', periodNumber = 1) => {
    const times = defaultTimesForPeriod(periodNumber);
    setEditingSlot(null);
    setError('');
    setForm({
      day,
      periodNumber,
      startTime: times.startTime,
      endTime: times.endTime,
      subject: 'Mathematics',
      teacherName: mode === 'teacher' ? user?.fullName || '' : '',
      room: '',
    });
    setModalOpen(true);
  };

  const openEditModal = (slot: TimetableSlot) => {
    setEditingSlot(slot);
    setError('');
    setForm({
      day: slot.day,
      periodNumber: slot.periodNumber,
      startTime: slot.startTime,
      endTime: slot.endTime,
      subject: slot.subject,
      teacherName: slot.teacherName,
      room: slot.room || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSchool?.id) return;
    setSaving(true);
    setError('');
    setSavedMsg('');
    try {
      const payload = {
        className: selectedClass,
        section: selectedSection,
        day: form.day,
        periodNumber: Number(form.periodNumber),
        startTime: form.startTime.trim(),
        endTime: form.endTime.trim(),
        subject: form.subject.trim(),
        teacherName: form.teacherName.trim(),
        room: form.room.trim() || undefined,
      };

      if (editingSlot) {
        await apiFetch(`/exams/timetable/${editingSlot.id}`, {
          method: 'PUT',
          schoolId: activeSchool.id,
          body: JSON.stringify(payload),
        });
        setSavedMsg(`Updated ${payload.day} Period ${payload.periodNumber} for ${selectedClass}-${selectedSection}.`);
      } else {
        await apiFetch('/exams/timetable', {
          method: 'POST',
          schoolId: activeSchool.id,
          body: JSON.stringify(payload),
        });
        setSavedMsg(`Added ${payload.subject} to ${selectedClass}-${selectedSection} (${payload.day} Period ${payload.periodNumber}).`);
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save timetable slot.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (slot: TimetableSlot) => {
    if (!activeSchool?.id) return;
    setError('');
    setSavedMsg('');
    try {
      await apiFetch(`/exams/timetable/${slot.id}`, {
        method: 'DELETE',
        schoolId: activeSchool.id,
      });
      setSavedMsg(`Removed ${slot.subject} (${slot.day} Period ${slot.periodNumber}).`);
      setModalOpen(false);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete slot.');
    }
  };

  const classOptions =
    mode === 'teacher' && teacherClasses.length > 0
      ? teacherClasses.map((c) => `${c.className}|${c.section}`)
      : null;

  return (
    <div className="space-y-4">
      <Card className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {classOptions ? (
            <select
              value={`${selectedClass}|${selectedSection}`}
              onChange={(e) => {
                const [c, s] = e.target.value.split('|');
                setSelectedClass(c);
                setSelectedSection(s);
              }}
              className="px-3 py-2 rounded-[10px] border border-slate-300 bg-white text-xs font-semibold text-[#0B2545]"
            >
              {classOptions.map((opt) => {
                const [c, s] = opt.split('|');
                return (
                  <option key={opt} value={opt}>
                    Class {c}-{s}
                  </option>
                );
              })}
            </select>
          ) : (
            <>
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="px-3 py-2 rounded-[10px] border border-slate-300 bg-white text-xs font-semibold text-[#0B2545]"
              >
                {SCHOOL_CLASSES.map((c) => (
                  <option key={c} value={c}>Class {c}</option>
                ))}
              </select>
              <select
                value={selectedSection}
                onChange={(e) => setSelectedSection(e.target.value)}
                className="px-3 py-2 rounded-[10px] border border-slate-300 bg-white text-xs font-semibold text-[#0B2545]"
              >
                {SECTIONS.map((s) => (
                  <option key={s} value={s}>Sec {s}</option>
                ))}
              </select>
            </>
          )}
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#F2F6F9] text-[#52627A]">
            {classSlots.length} periods scheduled
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex rounded-[8px] border border-slate-200 bg-[#F2F6F9] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[6px] text-xs font-semibold ${
                viewMode === 'grid' ? 'bg-white text-[#0B2545] shadow-sm' : 'text-[#52627A]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Grid
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[6px] text-xs font-semibold ${
                viewMode === 'list' ? 'bg-white text-[#0B2545] shadow-sm' : 'text-[#52627A]'
              }`}
            >
              <List className="w-3.5 h-3.5" /> List
            </button>
          </div>
          <Button onClick={() => openAddModal('MONDAY', 1)}>
            <Plus className="w-3.5 h-3.5" /> Add Period
          </Button>
        </div>
      </Card>

      {savedMsg && (
        <div className="px-4 py-2.5 rounded-[10px] bg-[#DDF2ED] border border-[#00735F]/20 text-xs font-semibold text-[#00735F]">
          {savedMsg}
        </div>
      )}
      {error && !modalOpen && (
        <div className="px-4 py-2.5 rounded-[10px] bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <Card className="p-8 text-center text-xs text-[#52627A]">Loading class timetable…</Card>
      ) : viewMode === 'grid' ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs min-w-[780px]">
              <thead>
                <tr className="bg-[#0B2545] text-white">
                  <th className="px-3 py-3 text-left font-semibold w-24">Day</th>
                  {PERIOD_NUMBERS.map((p) => (
                    <th key={p} className="px-2.5 py-3 text-left font-semibold">
                      Period {p}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {DAYS.map((day) => (
                  <tr key={day.key} className="align-top">
                    <td className="px-3 py-3 font-bold text-[#0B2545] bg-[#F2F6F9]/70 border-r border-slate-200">
                      {day.short}
                    </td>
                    {PERIOD_NUMBERS.map((p) => {
                      const slot = slotMap.get(`${day.key}-${p}`);
                      return (
                        <td key={p} className="p-1.5 border-r border-slate-100 last:border-r-0 min-w-[112px]">
                          {slot ? (
                            <button
                              type="button"
                              onClick={() => openEditModal(slot)}
                              className="w-full text-left p-2 rounded-[10px] bg-[#DDF2ED]/55 border border-[#00735F]/20 hover:bg-[#DDF2ED] transition-colors group"
                            >
                              <div className="flex items-start justify-between gap-1">
                                <p className="font-bold text-[#0B2545] leading-tight truncate">
                                  {slot.subject}
                                </p>
                                <Pencil className="w-3 h-3 text-[#00735F] opacity-0 group-hover:opacity-100 shrink-0" />
                              </div>
                              <p className="text-[10px] text-[#52627A] truncate mt-0.5">
                                {slot.teacherName}
                              </p>
                              <p className="text-[10px] text-[#00735F] tabular-nums mt-0.5">
                                {slot.startTime}–{slot.endTime}
                              </p>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openAddModal(day.key, p)}
                              className="w-full min-h-[60px] rounded-[10px] border border-dashed border-slate-200 text-[11px] font-medium text-slate-400 hover:border-[#0A66C2] hover:text-[#0A66C2] hover:bg-blue-50/40 transition-colors flex items-center justify-center gap-1"
                            >
                              <Plus className="w-3 h-3" /> Add
                            </button>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          {classSlots.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <Calendar className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-[#0B2545]">No timetable set for {selectedClass}-{selectedSection}</p>
              <p className="text-xs text-[#52627A]">Tap &ldquo;Add Period&rdquo; to start building the weekly schedule.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {classSlots.map((s) => (
                <div key={s.id} className="p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="info">{s.day.slice(0, 3)} • P{s.periodNumber}</Badge>
                      <span className="text-xs font-bold text-[#0B2545]">{s.subject}</span>
                    </div>
                    <p className="text-[11px] text-[#52627A] mt-0.5 tabular-nums">
                      {s.startTime} – {s.endTime} · {s.teacherName}{s.room ? ` · Room ${s.room}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(s)}
                      className="p-2 rounded-[8px] text-[#0A66C2] hover:bg-blue-50"
                      aria-label="Edit slot"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(s)}
                      className="p-2 rounded-[8px] text-rose-600 hover:bg-rose-50"
                      aria-label="Delete slot"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editingSlot
            ? `Edit Period — Class ${selectedClass}-${selectedSection}`
            : `Add Period — Class ${selectedClass}-${selectedSection}`
        }
      >
        <form onSubmit={handleSave} className="space-y-3">
          {error && (
            <div className="p-2.5 rounded-[8px] bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
              {error}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs font-medium text-[#0B2545]">
              Day
              <select
                value={form.day}
                onChange={(e) => setForm({ ...form, day: e.target.value as TimetableSlot['day'] })}
                className="mt-1 w-full px-3 py-2 rounded-[10px] border border-slate-300 bg-white text-xs"
              >
                {DAYS.map((d) => (
                  <option key={d.key} value={d.key}>{d.label}</option>
                ))}
              </select>
            </label>
            <label className="text-xs font-medium text-[#0B2545]">
              Period #
              <select
                value={form.periodNumber}
                onChange={(e) => {
                  const p = Number(e.target.value);
                  const times = defaultTimesForPeriod(p);
                  setForm({ ...form, periodNumber: p, startTime: times.startTime, endTime: times.endTime });
                }}
                className="mt-1 w-full px-3 py-2 rounded-[10px] border border-slate-300 bg-white text-xs"
              >
                {PERIOD_NUMBERS.map((p) => (
                  <option key={p} value={p}>Period {p}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs font-medium text-[#0B2545]">
              Start Time
              <input
                required
                type="time"
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-[10px] border border-slate-300 text-xs"
              />
            </label>
            <label className="text-xs font-medium text-[#0B2545]">
              End Time
              <input
                required
                type="time"
                value={form.endTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-[10px] border border-slate-300 text-xs"
              />
            </label>
          </div>
          <label className="block text-xs font-medium text-[#0B2545]">
            Subject
            <select
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-[10px] border border-slate-300 bg-white text-xs"
            >
              {ALL_SCHOOL_SUBJECTS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs font-medium text-[#0B2545]">
              Teacher Name *
              <input
                required
                value={form.teacherName}
                onChange={(e) => setForm({ ...form, teacherName: e.target.value })}
                placeholder="e.g., Meenakshi Verma"
                className="mt-1 w-full px-3 py-2 rounded-[10px] border border-slate-300 text-xs"
              />
            </label>
            <label className="text-xs font-medium text-[#0B2545]">
              Room (Optional)
              <input
                value={form.room}
                onChange={(e) => setForm({ ...form, room: e.target.value })}
                placeholder="e.g., 204"
                className="mt-1 w-full px-3 py-2 rounded-[10px] border border-slate-300 text-xs"
              />
            </label>
          </div>

          {teacherConflict && (
            <div className="flex items-start gap-2 p-2.5 rounded-[10px] bg-amber-50 border border-amber-200 text-[11px] text-[#9A4B00]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                <strong>Schedule conflict:</strong> {form.teacherName} is already teaching{' '}
                <strong>{teacherConflict.subject}</strong> in{' '}
                <strong>{teacherConflict.className}-{teacherConflict.section}</strong> on{' '}
                {teacherConflict.day} Period {teacherConflict.periodNumber}.
              </span>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-2">
            {editingSlot ? (
              <button
                type="button"
                onClick={() => handleDelete(editingSlot)}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-[10px] text-xs font-semibold text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving…' : editingSlot ? 'Save Changes' : 'Add Period'}
              </Button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
