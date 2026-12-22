'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Banknote, Building2, Check, FileSpreadsheet, Plus, Trash2, X } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { SectionTabs } from '@/components/layout/SectionTabs';
import { Badge, Button, Card, PageHeader, PaginationBar } from '@/components/ui/Primitives';
import { FEE_TABS } from '../_tabs';

interface BankAccount {
  id: string;
  accountName: string;
  accountNo: string;
  ifscCode?: string;
  accountType: string;
  openingBalance: number;
  currentBalance: number;
}

interface AccountHead {
  id: string;
  name: string;
  groupType: string;
}

interface VendorParty {
  id: string;
  name: string;
  phone?: string;
  gstin?: string;
  openingBalance: number;
}

interface VoucherItem {
  id: string;
  voucherNo: string;
  voucherType: string;
  date: string;
  headName: string;
  partyName?: string;
  amount: number;
  paymentMode: string;
  narration?: string;
}

interface CashVerif {
  id: string;
  date: string;
  physicalTotal: number;
  systemTotal: number;
  difference: number;
  verifiedBy: string;
}

interface Requisition {
  id: string;
  requisitionNo: string;
  requestedBy: string;
  department: string;
  headName: string;
  purpose: string;
  amount: number;
  status: string;
  voucherNo?: string;
}

export default function AccountingHubPage() {
  const { activeSchool } = useAuth();
  const [subTab, setSubTab] = useState<'vouchers' | 'masters' | 'cash' | 'requisitions'>('vouchers');
  const [banks, setBanks] = useState<BankAccount[]>([]);
  const [heads, setHeads] = useState<AccountHead[]>([]);
  const [vendors, setVendors] = useState<VendorParty[]>([]);
  const [vouchers, setVouchers] = useState<VoucherItem[]>([]);
  const [vPage, setVPage] = useState(1);
  const [vPagination, setVPagination] = useState({ page: 1, limit: 25, total: 0, totalPages: 1 });
  const [verifications, setVerifications] = useState<CashVerif[]>([]);
  const [requisitions, setRequisitions] = useState<Requisition[]>([]);

  const [vForm, setVForm] = useState({
    voucherType: 'PAYMENT' as 'PAYMENT' | 'RECEIPT' | 'CONTRA' | 'JOURNAL' | 'VENDOR_BILL',
    date: new Date().toISOString().slice(0, 10),
    headName: 'Electricity & Utilities',
    partyName: '',
    bankAccountId: '',
    toBankId: '',
    amount: 2500,
    paymentMode: 'CASH' as 'CASH' | 'BANK' | 'UPI' | 'CHEQUE' | 'TRANSFER',
    narration: '',
  });

  const [bankForm, setBankForm] = useState({ accountName: '', accountNo: '', ifscCode: '', accountType: 'BANK' as 'BANK' | 'PETTY_CASH', openingBalance: 0 });
  const [headForm, setHeadForm] = useState({ name: '', groupType: 'EXPENSE' as 'INCOME' | 'EXPENSE' | 'ASSET' | 'LIABILITY' });
  const [vendorForm, setVendorForm] = useState({ name: '', phone: '', gstin: '', openingBalance: 0 });
  const [denom, setDenom] = useState({ n500: 10, n200: 5, n100: 10, n50: 4, n20: 5, n10: 10, coins: 0 });
  const [reqForm, setReqForm] = useState({ requestedBy: '', department: 'ACADEMIC', headName: 'Lab & Science Supplies', purpose: '', amount: 5000 });

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const [bRes, hRes, venRes, vouRes, cRes, rRes] = await Promise.all([
      apiFetch<{ banks: BankAccount[] }>('/accounting/banks', { schoolId: activeSchool.id }),
      apiFetch<{ heads: AccountHead[] }>('/accounting/heads', { schoolId: activeSchool.id }),
      apiFetch<{ vendors: VendorParty[] }>('/accounting/vendors', { schoolId: activeSchool.id }),
      apiFetch<{ vouchers: VoucherItem[]; pagination: typeof vPagination }>(`/accounting/vouchers?page=${vPage}&limit=25`, { schoolId: activeSchool.id }),
      apiFetch<{ verifications: CashVerif[] }>('/accounting/cash-verification', { schoolId: activeSchool.id }),
      apiFetch<{ requisitions: Requisition[] }>('/accounting/requisitions', { schoolId: activeSchool.id }),
    ]);
    setBanks(bRes.banks);
    setHeads(hRes.heads);
    setVendors(venRes.vendors);
    setVouchers(vouRes.vouchers);
    setVPagination(vouRes.pagination);
    setVerifications(cRes.verifications);
    setRequisitions(rRes.requisitions);
  }, [activeSchool?.id, vPage]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/accounting/vouchers', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify({
        ...vForm,
        amount: Number(vForm.amount),
        bankAccountId: vForm.bankAccountId || undefined,
        toBankId: vForm.toBankId || undefined,
        partyName: vForm.partyName || undefined,
      }),
    });
    setVForm({ ...vForm, narration: '' });
    loadData();
  };

  const handleCreateBank = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/accounting/banks', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify({ ...bankForm, openingBalance: Number(bankForm.openingBalance) }),
    });
    setBankForm({ accountName: '', accountNo: '', ifscCode: '', accountType: 'BANK', openingBalance: 0 });
    loadData();
  };

  const handleCreateHead = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/accounting/heads', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify(headForm),
    });
    setHeadForm({ ...headForm, name: '' });
    loadData();
  };

  const handleCreateVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/accounting/vendors', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify({ ...vendorForm, openingBalance: Number(vendorForm.openingBalance) }),
    });
    setVendorForm({ name: '', phone: '', gstin: '', openingBalance: 0 });
    loadData();
  };

  const handleVerifyCash = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/accounting/cash-verification', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify({ denominations: denom }),
    });
    loadData();
  };

  const handleCreateReq = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/accounting/requisitions', {
      method: 'POST',
      schoolId: activeSchool?.id,
      body: JSON.stringify({ ...reqForm, amount: Number(reqForm.amount) }),
    });
    setReqForm({ ...reqForm, purpose: '' });
    loadData();
  };

  const handleReqAction = async (id: string, status: 'APPROVED' | 'REJECTED' | 'PAID') => {
    await apiFetch(`/accounting/requisitions/${id}`, {
      method: 'PATCH',
      schoolId: activeSchool?.id,
      body: JSON.stringify({ status }),
    });
    loadData();
  };

  const physicalCashPreview =
    denom.n500 * 500 + denom.n200 * 200 + denom.n100 * 100 + denom.n50 * 50 + denom.n20 * 20 + denom.n10 * 10 + Number(denom.coins);

  return (
    <div>
      <PageHeader
        title="School Accounting, Vouchers & Fund Requisitions"
        description="Double-entry vouchers (Payment, Non-Fee Receipt, Contra, JV, Vendor Bills), Bank & Party Masters, Cash Verification & Approvals."
      />
      <SectionTabs tabs={FEE_TABS} />

      <div className="flex flex-wrap gap-2 mb-5">
        {[
          { key: 'vouchers', label: 'Vouchers (Payment / Contra / JV)' },
          { key: 'masters', label: 'Account Masters (Banks / Heads / Vendors)' },
          { key: 'cash', label: 'Daily Cash Denomination Check' },
          { key: 'requisitions', label: `Fund Requisitions (${requisitions.filter((r) => r.status === 'PENDING').length})` },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setSubTab(t.key as typeof subTab)}
            className={`px-3.5 py-2 rounded-md text-sm font-medium ${
              subTab === t.key ? 'bg-blue-700 text-white' : 'bg-white border border-slate-200 text-slate-600'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'vouchers' && (
        <div className="space-y-5">
          <Card className="p-5">
            <h2 className="text-base font-semibold text-slate-900 mb-3 flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-blue-700" /> Record Accounting Voucher
            </h2>
            <form onSubmit={handleCreateVoucher} className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-sm">
              <select value={vForm.voucherType} onChange={(e) => setVForm({ ...vForm, voucherType: e.target.value as typeof vForm.voucherType })} className="px-3 py-2 rounded border border-slate-300 bg-white">
                <option value="PAYMENT">Payment Voucher</option>
                <option value="RECEIPT">Non-Fee Receipt</option>
                <option value="CONTRA">Contra (Deposit / Withdraw / Transfer)</option>
                <option value="VENDOR_BILL">Vendor Credit Bill</option>
                <option value="JOURNAL">Journal Voucher (JV)</option>
              </select>
              <input type="date" value={vForm.date} onChange={(e) => setVForm({ ...vForm, date: e.target.value })} className="px-3 py-2 rounded border border-slate-300" />
              <input required placeholder="Account Head *" value={vForm.headName} onChange={(e) => setVForm({ ...vForm, headName: e.target.value })} list="acct-heads" className="px-3 py-2 rounded border border-slate-300" />
              <datalist id="acct-heads">
                {heads.map((h) => <option key={h.id} value={h.name} />)}
              </datalist>
              <input type="number" required min={1} placeholder="Amount ₹ *" value={vForm.amount} onChange={(e) => setVForm({ ...vForm, amount: Number(e.target.value) })} className="px-3 py-2 rounded border border-slate-300" />
              <input placeholder="Party / Vendor Name" value={vForm.partyName} onChange={(e) => setVForm({ ...vForm, partyName: e.target.value })} list="acct-vendors" className="px-3 py-2 rounded border border-slate-300" />
              <datalist id="acct-vendors">
                {vendors.map((v) => <option key={v.id} value={v.name} />)}
              </datalist>
              <select value={vForm.bankAccountId} onChange={(e) => setVForm({ ...vForm, bankAccountId: e.target.value })} className="px-3 py-2 rounded border border-slate-300 bg-white">
                <option value="">Source Cash / Bank (Optional)</option>
                {banks.map((b) => <option key={b.id} value={b.id}>{b.accountName} (₹{b.currentBalance.toLocaleString('en-IN')})</option>)}
              </select>
              {vForm.voucherType === 'CONTRA' ? (
                <select value={vForm.toBankId} onChange={(e) => setVForm({ ...vForm, toBankId: e.target.value })} className="px-3 py-2 rounded border border-slate-300 bg-white">
                  <option value="">Destination Bank / Cash</option>
                  {banks.map((b) => <option key={b.id} value={b.id}>{b.accountName}</option>)}
                </select>
              ) : (
                <select value={vForm.paymentMode} onChange={(e) => setVForm({ ...vForm, paymentMode: e.target.value as typeof vForm.paymentMode })} className="px-3 py-2 rounded border border-slate-300 bg-white">
                  <option value="CASH">Cash</option>
                  <option value="BANK">Bank / NEFT</option>
                  <option value="UPI">UPI</option>
                  <option value="CHEQUE">Cheque</option>
                  <option value="TRANSFER">Transfer</option>
                </select>
              )}
              <div className="flex gap-2">
                <input placeholder="Narration / Bill No." value={vForm.narration} onChange={(e) => setVForm({ ...vForm, narration: e.target.value })} className="flex-1 px-3 py-2 rounded border border-slate-300" />
                <Button type="submit"><Plus className="w-3.5 h-3.5" /> Save</Button>
              </div>
            </form>
          </Card>

          <Card className="overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 uppercase text-slate-500">
                  <th className="px-4 py-3">Voucher #</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Head / Party</th>
                  <th className="px-4 py-3">Mode</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {vouchers.map((v) => (
                  <tr key={v.id}>
                    <td className="px-4 py-3 font-mono font-medium text-blue-700">{v.voucherNo}</td>
                    <td className="px-4 py-3"><Badge variant={v.voucherType === 'RECEIPT' ? 'success' : v.voucherType === 'CONTRA' ? 'info' : 'warning'}>{v.voucherType}</Badge></td>
                    <td className="px-4 py-3">{v.date}</td>
                    <td className="px-4 py-3">
                      <span className="font-semibold text-slate-900">{v.headName}</span>
                      {v.partyName && <span className="text-slate-500 ml-1.5">• {v.partyName}</span>}
                    </td>
                    <td className="px-4 py-3">{v.paymentMode}</td>
                    <td className="px-4 py-3 text-right font-semibold">₹{v.amount.toLocaleString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <PaginationBar page={vPagination.page} totalPages={vPagination.totalPages} total={vPagination.total} limit={vPagination.limit} onPageChange={setVPage} />
          </Card>
        </div>
      )}

      {subTab === 'masters' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Card className="p-5">
            <h3 className="text-base font-semibold text-slate-900 mb-3 flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-blue-700" /> Bank &amp; Petty Cash Accounts
            </h3>
            <form onSubmit={handleCreateBank} className="space-y-2.5 mb-4 text-sm">
              <input required placeholder="Account Name *" value={bankForm.accountName} onChange={(e) => setBankForm({ ...bankForm, accountName: e.target.value })} className="w-full px-3 py-2 rounded border border-slate-300" />
              <div className="grid grid-cols-2 gap-2">
                <input required placeholder="Account No *" value={bankForm.accountNo} onChange={(e) => setBankForm({ ...bankForm, accountNo: e.target.value })} className="px-3 py-2 rounded border border-slate-300" />
                <input placeholder="IFSC" value={bankForm.ifscCode} onChange={(e) => setBankForm({ ...bankForm, ifscCode: e.target.value })} className="px-3 py-2 rounded border border-slate-300" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select value={bankForm.accountType} onChange={(e) => setBankForm({ ...bankForm, accountType: e.target.value as 'BANK' | 'PETTY_CASH' })} className="px-3 py-2 rounded border border-slate-300 bg-white">
                  <option value="BANK">Bank Account</option>
                  <option value="PETTY_CASH">Petty Cash</option>
                </select>
                <input type="number" placeholder="Opening ₹" value={bankForm.openingBalance} onChange={(e) => setBankForm({ ...bankForm, openingBalance: Number(e.target.value) })} className="px-3 py-2 rounded border border-slate-300" />
              </div>
              <Button type="submit" size="sm" className="w-full">Save Account</Button>
            </form>
            <div className="divide-y divide-slate-100 text-sm tabular-nums">
              {banks.map((b) => (
                <div key={b.id} className="py-2 flex justify-between items-center">
                  <div>
                    <p className="font-semibold text-slate-900">{b.accountName}</p>
                    <p className="text-xs text-slate-500">{b.accountNo} • {b.accountType}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-emerald-700">₹{b.currentBalance.toLocaleString('en-IN')}</span>
                    <button onClick={async () => { await apiFetch(`/accounting/banks/${b.id}`, { method: 'DELETE', schoolId: activeSchool?.id }); loadData(); }} className="text-slate-400 hover:text-rose-600">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="text-base font-semibold text-slate-900 mb-3">Chart of Accounts (Heads)</h3>
            <form onSubmit={handleCreateHead} className="space-y-2.5 mb-4 text-sm">
              <input required placeholder="Head Name (e.g. Diesel Expense) *" value={headForm.name} onChange={(e) => setHeadForm({ ...headForm, name: e.target.value })} className="w-full px-3 py-2 rounded border border-slate-300" />
              <div className="flex gap-2">
                <select value={headForm.groupType} onChange={(e) => setHeadForm({ ...headForm, groupType: e.target.value as typeof headForm.groupType })} className="flex-1 px-3 py-2 rounded border border-slate-300 bg-white">
                  <option value="EXPENSE">EXPENSE</option>
                  <option value="INCOME">INCOME</option>
                  <option value="ASSET">ASSET</option>
                  <option value="LIABILITY">LIABILITY</option>
                </select>
                <Button type="submit" size="sm">Add Head</Button>
              </div>
            </form>
            <div className="divide-y divide-slate-100 text-sm">
              {heads.map((h) => (
                <div key={h.id} className="py-2 flex justify-between items-center">
                  <span className="font-medium text-slate-800">{h.name}</span>
                  <div className="flex items-center gap-2">
                    <Badge variant="default">{h.groupType}</Badge>
                    <button onClick={async () => { await apiFetch(`/accounting/heads/${h.id}`, { method: 'DELETE', schoolId: activeSchool?.id }); loadData(); }} className="text-slate-400 hover:text-rose-600">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="text-base font-semibold text-slate-900 mb-3">Party / Vendor Master</h3>
            <form onSubmit={handleCreateVendor} className="space-y-2.5 mb-4 text-sm">
              <input required placeholder="Vendor / Party Name *" value={vendorForm.name} onChange={(e) => setVendorForm({ ...vendorForm, name: e.target.value })} className="w-full px-3 py-2 rounded border border-slate-300" />
              <div className="grid grid-cols-2 gap-2">
                <input placeholder="Phone" value={vendorForm.phone} onChange={(e) => setVendorForm({ ...vendorForm, phone: e.target.value })} className="px-3 py-2 rounded border border-slate-300" />
                <input placeholder="GSTIN" value={vendorForm.gstin} onChange={(e) => setVendorForm({ ...vendorForm, gstin: e.target.value })} className="px-3 py-2 rounded border border-slate-300" />
              </div>
              <Button type="submit" size="sm" className="w-full">Save Vendor</Button>
            </form>
            <div className="divide-y divide-slate-100 text-sm">
              {vendors.map((v) => (
                <div key={v.id} className="py-2">
                  <p className="font-semibold text-slate-900">{v.name}</p>
                  <p className="text-xs text-slate-500">{v.phone || '-'} {v.gstin ? `• GSTIN: ${v.gstin}` : ''}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {subTab === 'cash' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card className="p-5">
            <h3 className="text-base font-semibold text-slate-900 mb-3 flex items-center gap-1.5">
              <Banknote className="w-4 h-4 text-emerald-700" /> Daily Physical Cash Denomination Counter
            </h3>
            <form onSubmit={handleVerifyCash} className="space-y-3 text-sm">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {([
                  ['n500', '₹500 Notes'],
                  ['n200', '₹200 Notes'],
                  ['n100', '₹100 Notes'],
                  ['n50', '₹50 Notes'],
                  ['n20', '₹20 Notes'],
                  ['n10', '₹10 Notes'],
                  ['coins', 'Coins (₹)'],
                ] as const).map(([key, label]) => (
                  <div key={key}>
                    <label className="block text-xs text-slate-500 mb-1">{label}</label>
                    <input
                      type="number"
                      min={0}
                      value={denom[key]}
                      onChange={(e) => setDenom({ ...denom, [key]: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded border border-slate-300 tabular-nums"
                    />
                  </div>
                ))}
              </div>
              <div className="p-3 rounded bg-slate-50 border border-slate-200 flex items-center justify-between tabular-nums">
                <span className="font-medium text-slate-700">Physical Cash Counted:</span>
                <strong className="text-lg text-slate-900">₹{physicalCashPreview.toLocaleString('en-IN')}</strong>
              </div>
              <Button type="submit">Verify Against Today&apos;s System Cashbook</Button>
            </form>
          </Card>

          <Card className="p-5">
            <h3 className="text-base font-semibold text-slate-900 mb-3">Verification History</h3>
            <div className="divide-y divide-slate-100 text-sm tabular-nums">
              {verifications.map((v) => (
                <div key={v.id} className="py-2.5 flex justify-between items-center">
                  <div>
                    <p className="font-semibold text-slate-900">{v.date} • By {v.verifiedBy}</p>
                    <p className="text-xs text-slate-500">Physical ₹{v.physicalTotal.toLocaleString('en-IN')} vs System ₹{v.systemTotal.toLocaleString('en-IN')}</p>
                  </div>
                  <Badge variant={v.difference === 0 ? 'success' : 'warning'}>
                    Diff: ₹{v.difference.toLocaleString('en-IN')}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {subTab === 'requisitions' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Card className="p-5">
            <h3 className="text-base font-semibold text-slate-900 mb-3">New Fund / Cheque Requisition</h3>
            <form onSubmit={handleCreateReq} className="space-y-3 text-sm">
              <input required placeholder="Requested By (Staff Name) *" value={reqForm.requestedBy} onChange={(e) => setReqForm({ ...reqForm, requestedBy: e.target.value })} className="w-full px-3 py-2 rounded border border-slate-300" />
              <input required placeholder="Department *" value={reqForm.department} onChange={(e) => setReqForm({ ...reqForm, department: e.target.value })} className="w-full px-3 py-2 rounded border border-slate-300" />
              <input required placeholder="Expense Head *" value={reqForm.headName} onChange={(e) => setReqForm({ ...reqForm, headName: e.target.value })} className="w-full px-3 py-2 rounded border border-slate-300" />
              <input type="number" required min={1} placeholder="Amount ₹ *" value={reqForm.amount} onChange={(e) => setReqForm({ ...reqForm, amount: Number(e.target.value) })} className="w-full px-3 py-2 rounded border border-slate-300" />
              <input required placeholder="Purpose *" value={reqForm.purpose} onChange={(e) => setReqForm({ ...reqForm, purpose: e.target.value })} className="w-full px-3 py-2 rounded border border-slate-300" />
              <Button type="submit" className="w-full">Submit Requisition</Button>
            </form>
          </Card>

          <Card className="p-5 lg:col-span-2">
            <h3 className="text-base font-semibold text-slate-900 mb-3">Requisition Approval Queue</h3>
            <div className="divide-y divide-slate-100 text-sm tabular-nums">
              {requisitions.map((r) => (
                <div key={r.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-slate-900">
                      <span className="font-mono text-blue-700">{r.requisitionNo}</span> • {r.requestedBy} ({r.department})
                    </p>
                    <p className="text-xs text-slate-500">{r.headName} — {r.purpose} {r.voucherNo ? `• Paid via ${r.voucherNo}` : ''}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">₹{r.amount.toLocaleString('en-IN')}</span>
                    <Badge variant={r.status === 'PAID' || r.status === 'APPROVED' ? 'success' : r.status === 'REJECTED' ? 'danger' : 'warning'}>{r.status}</Badge>
                    {r.status === 'PENDING' && (
                      <>
                        <Button size="sm" variant="outline" onClick={() => handleReqAction(r.id, 'APPROVED')}><Check className="w-3.5 h-3.5" /></Button>
                        <Button size="sm" variant="danger" onClick={() => handleReqAction(r.id, 'REJECTED')}><X className="w-3.5 h-3.5" /></Button>
                      </>
                    )}
                    {r.status === 'APPROVED' && (
                      <Button size="sm" onClick={() => handleReqAction(r.id, 'PAID')}>Pay &amp; Create Voucher</Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
