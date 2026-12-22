'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Search, X, Check } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { SCHOOL_CLASSES } from '@/lib/constants';

export interface StudentLookupItem {
  id: string;
  scholarNo: string;
  firstName: string;
  lastName: string;
  className: string;
  section: string;
  fatherName: string;
  fatherMobile: string;
}

export function StudentPicker({
  value,
  onSelect,
  placeholder = 'Search student by name, scholar no., or father mobile...',
  classFilterDefault = 'All',
  showClassFilter = true,
  label,
}: {
  value: string;
  onSelect: (studentId: string, student?: StudentLookupItem) => void;
  placeholder?: string;
  classFilterDefault?: string;
  showClassFilter?: boolean;
  label?: string;
}) {
  const { activeSchool } = useAuth();
  const [className, setClassName] = useState(classFilterDefault);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<StudentLookupItem[]>([]);
  const [selected, setSelected] = useState<StudentLookupItem | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (!value) {
      setSelected(null);
    }
  }, [value]);

  useEffect(() => {
    if (!activeSchool?.id || !open) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ limit: '20' });
        if (query.trim()) params.set('q', query.trim());
        if (className !== 'All') params.set('className', className);
        const res = await apiFetch<{ students: StudentLookupItem[] }>(
          `/students/lookup?${params.toString()}`,
          { schoolId: activeSchool.id, signal: controller.signal }
        );
        setResults(res.students);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setResults([]);
        }
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [activeSchool?.id, open, query, className]);

  const handleChoose = (item: StudentLookupItem) => {
    setSelected(item);
    setOpen(false);
    setQuery('');
    onSelect(item.id, item);
  };

  const handleClear = () => {
    setSelected(null);
    setQuery('');
    onSelect('');
  };

  return (
    <div ref={containerRef} className="relative">
      {label && <label className="block text-sm font-medium text-slate-700 mb-1.5">{label}</label>}

      {selected ? (
        <div className="flex items-center justify-between gap-2 px-3 py-2 bg-blue-50/70 border border-blue-200 rounded-md">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 truncate">
              {selected.firstName} {selected.lastName}{' '}
              <span className="font-normal text-slate-600">({selected.scholarNo})</span>
            </p>
            <p className="text-xs text-slate-600 truncate">
              Class {selected.className} - {selected.section} | Father: {selected.fatherName} ({selected.fatherMobile})
            </p>
          </div>
          <button
            type="button"
            onClick={handleClear}
            className="p-1 text-slate-500 hover:text-slate-800 rounded hover:bg-white"
            title="Change student"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="flex gap-2">
          {showClassFilter && (
            <select
              value={className}
              onChange={(e) => {
                setClassName(e.target.value);
                setOpen(true);
              }}
              className="px-2.5 py-2 border border-slate-300 rounded-md text-sm bg-white shrink-0"
            >
              <option value="All">All Classes</option>
              {SCHOOL_CLASSES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          )}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onFocus={() => setOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setOpen(true);
              }}
              placeholder={placeholder}
              className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-md text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            />
          </div>
        </div>
      )}

      {open && !selected && (
        <div className="absolute z-40 mt-1 w-full bg-white border border-slate-200 rounded-md shadow-lg max-h-64 overflow-y-auto">
          {loading ? (
            <div className="px-3 py-3 text-sm text-slate-500">Searching students...</div>
          ) : results.length === 0 ? (
            <div className="px-3 py-3 text-sm text-slate-500">
              No matching students found. Try scholar no., name, or mobile.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {results.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => handleChoose(s)}
                    className="w-full text-left px-3 py-2 hover:bg-blue-50/70 flex items-center justify-between gap-2 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {s.firstName} {s.lastName}{' '}
                        <span className="text-xs font-mono text-slate-500">({s.scholarNo})</span>
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {s.className}-{s.section} | S/o {s.fatherName} | {s.fatherMobile}
                      </p>
                    </div>
                    {value === s.id && <Check className="w-4 h-4 text-blue-600 shrink-0" />}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
