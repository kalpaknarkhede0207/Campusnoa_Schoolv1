'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Plus, BookOpen, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { Badge, Button, Card, Modal, PageHeader } from '@/components/ui/Primitives';
import { StudentPicker } from '@/components/ui/StudentPicker';

interface BookItem {
  id: string;
  accessionNo: string;
  title: string;
  author: string;
  category: string;
  totalCopies: number;
  availableCopies: number;
}

interface IssueItem {
  id: string;
  bookId: string;
  studentId: string;
  issueDate: string;
  dueDate: string;
  returnDate?: string;
  status: string;
}

export default function LibraryPage() {
  const { activeSchool } = useAuth();
  const [books, setBooks] = useState<BookItem[]>([]);
  const [issues, setIssues] = useState<IssueItem[]>([]);
  const [openAdd, setOpenAdd] = useState(false);
  const [bookForm, setBookForm] = useState({ accessionNo: '', title: '', author: '', category: 'Textbooks', totalCopies: 5 });
  const [issueForm, setIssueForm] = useState({ bookId: '', studentId: '', dueDate: new Date(Date.now() + 86400000 * 7).toISOString().slice(0, 10) });

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const libRes = await apiFetch<{ books: BookItem[]; issues: IssueItem[] }>('/principal/library', { schoolId: activeSchool.id });
    setBooks(libRes.books);
    setIssues(libRes.issues);
    if (libRes.books[0] && !issueForm.bookId) {
      setIssueForm((prev) => ({ ...prev, bookId: libRes.books[0].id }));
    }
  }, [activeSchool?.id, issueForm.bookId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAddBook = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/principal/library/books', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify({ ...bookForm, totalCopies: Number(bookForm.totalCopies) }),
    });
    setOpenAdd(false);
    setBookForm({ accessionNo: '', title: '', author: '', category: 'Textbooks', totalCopies: 5 });
    loadData();
  };

  const handleIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueForm.bookId || !issueForm.studentId) return;
    await apiFetch('/principal/library/issue', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify(issueForm),
    });
    loadData();
  };

  const handleReturn = async (id: string) => {
    await apiFetch(`/principal/library/issues/${id}/return`, {
      method: 'PATCH',
      schoolId: activeSchool?.id,
      body: JSON.stringify({}),
    });
    loadData();
  };

  const bookTitle = (id: string) => books.find((b) => b.id === id)?.title || id;

  return (
    <div>
      <PageHeader
        title="School Library (Optional Add-On)"
        description="Book accession catalog and student circulation issue/return register."
        actions={
          <Button onClick={() => setOpenAdd(true)}>
            <Plus className="w-3.5 h-3.5" /> Add Book
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 text-indigo-700" /> Book Catalog
          </h2>
          <div className="divide-y divide-slate-100 tabular-nums">
            {books.map((b) => (
              <div key={b.id} className="py-2.5 flex justify-between items-center">
                <div>
                  <p className="font-semibold text-slate-900">{b.title}</p>
                  <p className="text-slate-500">{b.accessionNo} • {b.author} • {b.category}</p>
                </div>
                <Badge variant={b.availableCopies > 0 ? 'success' : 'danger'}>
                  {b.availableCopies}/{b.totalCopies} avail
                </Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">Issue &amp; Return</h2>
          <form onSubmit={handleIssue} className="space-y-2.5 mb-4">
            <div className="flex gap-2">
              <select
                value={issueForm.bookId}
                onChange={(e) => setIssueForm({ ...issueForm, bookId: e.target.value })}
                className="flex-1 px-2.5 py-2 rounded border border-slate-300 bg-white text-sm"
              >
                {books.map((b) => <option key={b.id} value={b.id}>{b.title}</option>)}
              </select>
              <Button type="submit" size="sm">Issue Book</Button>
            </div>
            <StudentPicker
              value={issueForm.studentId}
              showClassFilter={false}
              placeholder="Search student to issue book..."
              onSelect={(id) => setIssueForm({ ...issueForm, studentId: id })}
            />
          </form>

          <div className="divide-y divide-slate-100 tabular-nums">
            {issues.map((iss) => (
              <div key={iss.id} className="py-2.5 flex justify-between items-center">
                <div>
                  <p className="font-semibold text-slate-900">{bookTitle(iss.bookId)}</p>
                  <p className="text-slate-500">Student ID: {iss.studentId.slice(0, 8)} • Due {iss.dueDate}</p>
                </div>
                {iss.status === 'ISSUED' ? (
                  <Button size="sm" variant="outline" onClick={() => handleReturn(iss.id)}>
                    <CheckCircle2 className="w-3 h-3" /> Return
                  </Button>
                ) : (
                  <Badge variant="success">RETURNED</Badge>
                )}
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title="Add Library Book">
        <form onSubmit={handleAddBook} className="space-y-3 text-xs">
          <input
            required
            placeholder="Accession No (e.g. LIB-1003) *"
            value={bookForm.accessionNo}
            onChange={(e) => setBookForm({ ...bookForm, accessionNo: e.target.value })}
            className="w-full px-3 py-2 rounded border border-slate-300"
          />
          <input
            required
            placeholder="Book Title *"
            value={bookForm.title}
            onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })}
            className="w-full px-3 py-2 rounded border border-slate-300"
          />
          <input
            required
            placeholder="Author *"
            value={bookForm.author}
            onChange={(e) => setBookForm({ ...bookForm, author: e.target.value })}
            className="w-full px-3 py-2 rounded border border-slate-300"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              value={bookForm.category}
              onChange={(e) => setBookForm({ ...bookForm, category: e.target.value })}
              className="px-3 py-2 rounded border border-slate-300"
            />
            <input
              type="number"
              min={1}
              value={bookForm.totalCopies}
              onChange={(e) => setBookForm({ ...bookForm, totalCopies: Number(e.target.value) })}
              className="px-3 py-2 rounded border border-slate-300"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpenAdd(false)}>Cancel</Button>
            <Button type="submit">Add Book</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
