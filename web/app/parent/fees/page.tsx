'use client';

import React, { useCallback, useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  AlertCircle,
  Clock,
  CreditCard,
  ExternalLink,
  Printer,
  QrCode,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiFetch } from '@/lib/api';
import { Badge, Button, Card, Modal, PageHeader } from '@/components/ui/Primitives';
import { OfficialFeeReceipt } from '@/components/fees/OfficialFeeReceipt';

interface FeePaymentRow {
  id: string;
  receiptNo: string;
  installment: string;
  amount?: number;
  lateFee?: number;
  gstAmount?: number;
  netPaidAmount: number;
  paymentMode: string;
  paymentDate: string;
  status: string;
  transactionId?: string | null;
  collectedBy?: string | null;
  remarks?: string | null;
}

interface ParentFeesData {
  student: {
    firstName: string;
    lastName: string;
    className: string;
    section: string;
    scholarNo: string;
    admissionNo?: string | null;
    rollNo?: string | null;
    fatherName?: string | null;
    fatherMobile?: string | null;
    photoUrl?: string | null;
    school: {
      name: string;
      address?: string | null;
      city?: string | null;
      state?: string | null;
      pincode?: string | null;
      contactNumber?: string | null;
      email?: string | null;
      board?: string | null;
      affiliationNo?: string | null;
      logoUrl?: string | null;
      stampUrl?: string | null;
      principalSignatureUrl?: string | null;
      templateConfig?: {
        upiId?: string;
        upiPayeeName?: string;
      } | null;
    };
  };
  kpis: { totalFee: number; paidAmount: number; balance: number };
  feePayments: FeePaymentRow[];
}

type UpiAppKey = 'PHONEPE' | 'GPAY' | 'PAYTM' | 'BHIM';

const UPI_APPS: Array<{ key: UpiAppKey; label: string; color: string; bg: string }> = [
  { key: 'PHONEPE', label: 'PhonePe', color: 'text-[#5F259F]', bg: 'bg-[#5F259F]/10 border-[#5F259F]/30' },
  { key: 'GPAY', label: 'Google Pay', color: 'text-[#1A73E8]', bg: 'bg-[#1A73E8]/10 border-[#1A73E8]/30' },
  { key: 'PAYTM', label: 'Paytm', color: 'text-[#00BAF2]', bg: 'bg-[#00BAF2]/10 border-[#00BAF2]/30' },
  { key: 'BHIM', label: 'BHIM / UPI', color: 'text-[#009B72]', bg: 'bg-[#009B72]/10 border-[#009B72]/30' },
];

const QR_TTL_SECONDS = 120;

function formatTimer(secs: number) {
  const m = String(Math.floor(secs / 60)).padStart(2, '0');
  const s = String(secs % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export default function ParentFeesPage() {
  const { activeSchool, activeStudentId, getLabel } = useAuth();
  const idLabel = getLabel('scholarNoLabel', 'Roll No.');
  const [data, setData] = useState<ParentFeesData | null>(null);
  const [installment, setInstallment] = useState('Term 2 Fee');
  const [amount, setAmount] = useState(5500);
  const [paymentMode, setPaymentMode] = useState<'UPI' | 'ONLINE'>('UPI');
  const [selectedUpiApp, setSelectedUpiApp] = useState<UpiAppKey | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [upiDeepLink, setUpiDeepLink] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [qrNonce, setQrNonce] = useState(0);
  const [utr, setUtr] = useState('');
  const [formError, setFormError] = useState('');
  const [paying, setPaying] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState<FeePaymentRow | null>(null);

  const loadData = useCallback(async () => {
    if (!activeSchool?.id) return;
    const res = await apiFetch<ParentFeesData>('/parent-portal/overview', {
      schoolId: activeSchool.id,
      studentId: activeStudentId || undefined,
    });
    setData(res);
    if (res.kpis.balance > 0) {
      setAmount(Math.min(res.kpis.balance, 5500));
    }
  }, [activeSchool?.id, activeStudentId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const schoolUpiId = data?.student?.school?.templateConfig?.upiId?.trim() || '';
  const schoolPayeeName =
    data?.student?.school?.templateConfig?.upiPayeeName?.trim() ||
    data?.student?.school?.name ||
    'School Fee';

  // Generate dynamic amount-locked UPI QR when an app is selected
  useEffect(() => {
    let cancelled = false;
    if (paymentMode !== 'UPI' || !selectedUpiApp || !schoolUpiId || !data || Number(amount) <= 0) {
      setQrDataUrl('');
      setUpiDeepLink('');
      return;
    }

    const note = `${installment} - ${data.student.firstName} ${data.student.className}-${data.student.section}`;
    const uri = `upi://pay?pa=${encodeURIComponent(schoolUpiId)}&pn=${encodeURIComponent(
      schoolPayeeName
    )}&am=${Number(amount).toFixed(2)}&cu=INR&tn=${encodeURIComponent(note)}`;

    setUpiDeepLink(uri);
    QRCode.toDataURL(uri, {
      width: 260,
      margin: 2,
      color: { dark: '#06285B', light: '#FFFFFF' },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });

    return () => {
      cancelled = true;
    };
  }, [paymentMode, selectedUpiApp, schoolUpiId, schoolPayeeName, amount, installment, data, qrNonce]);

  // 2-minute countdown timer
  useEffect(() => {
    if (!selectedUpiApp || secondsLeft <= 0) return;
    const t = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [selectedUpiApp, secondsLeft]);

  const handleSelectUpiApp = (app: UpiAppKey) => {
    setFormError('');
    if (Number(amount) <= 0) {
      setFormError('Please enter a valid payment amount first.');
      return;
    }
    setSelectedUpiApp(app);
    setSecondsLeft(QR_TTL_SECONDS);
    setQrNonce((n) => n + 1);
  };

  const handleRegenerateQr = () => {
    setSecondsLeft(QR_TTL_SECONDS);
    setQrNonce((n) => n + 1);
  };

  const isQrExpired = Boolean(selectedUpiApp && secondsLeft === 0);

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSchool?.id || Number(amount) <= 0) return;
    setFormError('');

    if (paymentMode === 'UPI') {
      if (!selectedUpiApp) {
        setFormError('Please choose PhonePe, Google Pay, Paytm, or BHIM to generate the QR code.');
        return;
      }
      if (isQrExpired) {
        setFormError('This QR code has expired. Tap "Generate New QR" or submit the UTR if you already paid.');
      }
      if (utr.trim().length < 6) {
        setFormError('Please enter the 12-digit UTR / Reference Number from your UPI app.');
        return;
      }
    }

    setPaying(true);
    try {
      const res = await apiFetch<{ payment: FeePaymentRow }>('/parent-portal/fees/pay', {
        method: 'POST',
        schoolId: activeSchool.id,
        studentId: activeStudentId || undefined,
        body: JSON.stringify({
          installment,
          amount: Number(amount),
          paymentMode,
          ...(paymentMode === 'UPI'
            ? { upiApp: selectedUpiApp, transactionId: utr.trim() }
            : {}),
        }),
      });
      setUtr('');
      setSelectedUpiApp(null);
      setSecondsLeft(0);
      await loadData();
      setSelectedReceipt(res.payment);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Payment submission failed');
    } finally {
      setPaying(false);
    }
  };

  return (
    <div>
      <div className="print:hidden">
        <PageHeader
          title="Fees & Online Payment"
          description={
            data
              ? `${data.student.firstName} ${data.student.lastName} • Class ${data.student.className}-${data.student.section} (${idLabel} ${data.student.scholarNo})`
              : 'View pending fee balance, pay via UPI QR, and download official fee receipts.'
          }
        />

        {data && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* LEFT: Pay Fee Card */}
            <Card className="p-4 sm:p-5 lg:col-span-5">
              <h2 className="text-sm font-bold text-[#06285B] mb-3 flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-[#009B72]" /> Pay School Fee
              </h2>

              <div className="p-3 rounded-xl bg-[#F4F7FA] border border-slate-200 text-xs tabular-nums mb-4 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-600">Annual Total:</span>
                  <span className="font-semibold text-slate-900">
                    ₹{data.kpis.totalFee.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Verified Paid:</span>
                  <span className="font-semibold text-emerald-700">
                    ₹{data.kpis.paidAmount.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-1.5">
                  <span className="text-slate-700 font-medium">Pending Balance:</span>
                  <span
                    className={`font-bold ${
                      data.kpis.balance === 0 ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    ₹{data.kpis.balance.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <form onSubmit={handlePay} className="space-y-3.5 text-xs">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Installment / Fee Head
                  </label>
                  <input
                    required
                    value={installment}
                    onChange={(e) => setInstallment(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Amount (₹)
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      value={amount}
                      onChange={(e) => {
                        setAmount(Number(e.target.value));
                        if (selectedUpiApp) {
                          setSecondsLeft(QR_TTL_SECONDS);
                          setQrNonce((n) => n + 1);
                        }
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 tabular-nums text-xs font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Payment Mode
                    </label>
                    <select
                      value={paymentMode}
                      onChange={(e) => {
                        const mode = e.target.value as 'UPI' | 'ONLINE';
                        setPaymentMode(mode);
                        setFormError('');
                        if (mode !== 'UPI') {
                          setSelectedUpiApp(null);
                          setSecondsLeft(0);
                        }
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                    >
                      <option value="UPI">UPI (QR Code)</option>
                      <option value="ONLINE">Online Demo</option>
                    </select>
                  </div>
                </div>

                {/* UPI App Selector + Dynamic 2-min QR */}
                {paymentMode === 'UPI' && (
                  <div className="space-y-3 pt-1">
                    {!schoolUpiId ? (
                      <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-2 text-[11px]">
                        <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <span>
                          School UPI ID is not configured yet. Please contact the school office or ask
                          the Principal to add it in <strong>Template Studio → UPI &amp; Payments</strong>.
                        </span>
                      </div>
                    ) : (
                      <>
                        <div>
                          <p className="text-[11px] font-semibold text-slate-700 mb-2">
                            Select Your UPI App to Generate QR Code:
                          </p>
                          <div className="grid grid-cols-2 gap-2">
                            {UPI_APPS.map((app) => {
                              const active = selectedUpiApp === app.key;
                              return (
                                <button
                                  key={app.key}
                                  type="button"
                                  onClick={() => handleSelectUpiApp(app.key)}
                                  className={`px-3 py-2.5 rounded-xl border text-left font-bold text-xs transition-all flex items-center justify-between ${
                                    active
                                      ? `${app.bg} ${app.color} ring-2 ring-offset-1 ring-[#0066CC]/40`
                                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                                  }`}
                                >
                                  <span>{app.label}</span>
                                  <QrCode className="w-3.5 h-3.5 opacity-80" />
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {selectedUpiApp && (
                          <div className="rounded-2xl border-2 border-[#06285B]/15 bg-white p-4 space-y-3 shadow-sm">
                            {/* Timer Header */}
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-bold text-[#06285B]">
                                {UPI_APPS.find((a) => a.key === selectedUpiApp)?.label} • ₹
                                {Number(amount).toLocaleString('en-IN')}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold ${
                                  isQrExpired
                                    ? 'bg-rose-100 text-rose-700'
                                    : secondsLeft <= 30
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                <Clock className="w-3 h-3" />
                                {isQrExpired ? 'EXPIRED' : formatTimer(secondsLeft)}
                              </span>
                            </div>

                            {/* QR Box with Expired Overlay */}
                            <div className="relative mx-auto w-56 h-56 rounded-xl border border-slate-200 bg-white flex items-center justify-center overflow-hidden">
                              {qrDataUrl && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={qrDataUrl}
                                  alt="Dynamic UPI Payment QR"
                                  className={`w-52 h-52 object-contain transition-all ${
                                    isQrExpired ? 'blur-md opacity-30' : ''
                                  }`}
                                />
                              )}
                              {isQrExpired && (
                                <div className="absolute inset-0 bg-white/85 flex flex-col items-center justify-center p-4 text-center space-y-2.5">
                                  <p className="text-xs font-extrabold text-rose-700">
                                    QR Code Expired
                                  </p>
                                  <p className="text-[11px] text-slate-600">
                                    2-minute payment timer ended. Generate a fresh QR code to pay.
                                  </p>
                                  <Button type="button" size="sm" onClick={handleRegenerateQr}>
                                    <RefreshCw className="w-3.5 h-3.5" /> Generate New QR
                                  </Button>
                                </div>
                              )}
                            </div>

                            <div className="text-center space-y-0.5">
                              <p className="text-[11px] font-semibold text-slate-800">
                                Pay to: {schoolPayeeName}
                              </p>
                              <p className="text-[11px] font-mono text-slate-500">{schoolUpiId}</p>
                            </div>

                            {!isQrExpired && upiDeepLink && (
                              <a
                                href={upiDeepLink}
                                className="w-full py-2 rounded-lg bg-[#06285B] hover:bg-[#0B387A] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                Open in {UPI_APPS.find((a) => a.key === selectedUpiApp)?.label}
                              </a>
                            )}

                            {/* UTR Submission */}
                            <div className="pt-2 border-t border-slate-200 space-y-2">
                              <label className="block text-[11px] font-bold text-slate-700">
                                After paying, enter 12-digit UTR / Ref No.:
                              </label>
                              <input
                                type="text"
                                value={utr}
                                onChange={(e) => setUtr(e.target.value)}
                                placeholder="e.g. 436128492017"
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-[#0066CC]/30"
                              />
                              <p className="text-[10px] text-slate-500 flex items-center gap-1">
                                <ShieldCheck className="w-3 h-3 text-[#009B72] shrink-0" />
                                Principal verifies your UTR before marking receipt as VERIFIED PAID.
                              </p>
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}

                {formError && (
                  <p className="text-[11px] font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                    {formError}
                  </p>
                )}

                <Button
                  type="submit"
                  disabled={paying || (paymentMode === 'UPI' && (!schoolUpiId || !selectedUpiApp))}
                  className="w-full"
                >
                  {paying
                    ? 'Submitting...'
                    : paymentMode === 'UPI'
                      ? `Submit UTR & Get Receipt (₹${Number(amount).toLocaleString('en-IN')})`
                      : `Pay ₹${Number(amount).toLocaleString('en-IN')} Now`}
                </Button>
              </form>
            </Card>

            {/* RIGHT: Payment Receipts */}
            <Card className="p-4 sm:p-5 lg:col-span-7 overflow-hidden">
              <h2 className="text-sm font-bold text-[#06285B] mb-3">Payment Receipts</h2>

              {/* Mobile Receipts List */}
              <div className="md:hidden divide-y divide-slate-100 tabular-nums -mx-1">
                {data.feePayments.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500">No fee receipts yet.</p>
                ) : (
                  data.feePayments.map((p) => (
                    <div key={p.id} className="py-3 px-1 flex items-center justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {p.installment}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {p.receiptNo} • {p.paymentDate}
                        </p>
                        <Badge
                          variant={
                            p.status === 'SUCCESS'
                              ? 'success'
                              : p.status === 'PENDING'
                                ? 'warning'
                                : 'danger'
                          }
                        >
                          {p.status === 'SUCCESS'
                            ? 'VERIFIED PAID'
                            : p.status === 'PENDING'
                              ? 'PENDING'
                              : 'REJECTED'}
                        </Badge>
                      </div>
                      <div className="text-right shrink-0 flex flex-col items-end gap-1.5">
                        <p className="text-sm font-bold text-emerald-700">
                          ₹{p.netPaidAmount.toLocaleString('en-IN')}
                        </p>
                        <button
                          type="button"
                          onClick={() => setSelectedReceipt(p)}
                          className="text-[11px] text-[#0066CC] font-semibold inline-flex items-center gap-1"
                        >
                          <Printer className="w-3 h-3" /> View / Print
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Desktop Receipts Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs tabular-nums">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] uppercase text-slate-500">
                      <th className="py-2 pr-2">Receipt #</th>
                      <th className="py-2 pr-2">Installment</th>
                      <th className="py-2 pr-2">Date</th>
                      <th className="py-2 pr-2">Status</th>
                      <th className="py-2 pr-2 text-right">Amount</th>
                      <th className="py-2 text-right">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.feePayments.map((p) => (
                      <tr key={p.id}>
                        <td className="py-2.5 pr-2 font-mono font-medium">{p.receiptNo}</td>
                        <td className="py-2.5 pr-2">{p.installment}</td>
                        <td className="py-2.5 pr-2 text-slate-500">{p.paymentDate}</td>
                        <td className="py-2.5 pr-2">
                          <Badge
                            variant={
                              p.status === 'SUCCESS'
                                ? 'success'
                                : p.status === 'PENDING'
                                  ? 'warning'
                                  : 'danger'
                            }
                          >
                            {p.status === 'SUCCESS'
                              ? 'PAID'
                              : p.status === 'PENDING'
                                ? 'PENDING'
                                : 'REJECTED'}
                          </Badge>
                        </td>
                        <td className="py-2.5 pr-2 text-right font-semibold text-emerald-700">
                          ₹{p.netPaidAmount.toLocaleString('en-IN')}
                        </td>
                        <td className="py-2.5 text-right">
                          <button
                            onClick={() => setSelectedReceipt(p)}
                            className="text-[#0066CC] font-semibold hover:underline inline-flex items-center gap-1 whitespace-nowrap"
                          >
                            <Printer className="w-3 h-3" /> Print / PDF
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        )}
      </div>

      {/* Shared Official Fee Receipt Modal (Print / Save as PDF) */}
      <Modal
        open={Boolean(selectedReceipt)}
        onClose={() => setSelectedReceipt(null)}
        title="Official Fee Receipt"
        maxWidth="max-w-2xl"
      >
        {selectedReceipt && data && (
          <div className="space-y-4">
            <OfficialFeeReceipt
              school={data.student.school}
              student={data.student}
              payment={selectedReceipt}
              idLabel={idLabel}
            />
            <div className="flex justify-end gap-2 print:hidden">
              <Button variant="outline" onClick={() => setSelectedReceipt(null)}>
                Close
              </Button>
              <Button onClick={() => window.print()}>
                <Printer className="w-3.5 h-3.5" /> Print / Save as PDF
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
