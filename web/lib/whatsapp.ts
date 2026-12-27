export const DEFAULT_FEE_REMINDER_TEMPLATE =
  'Dear Parent, gentle reminder from {schoolName}. Fee balance of ₹{amount} for {studentName} (Class {className}) is pending. Please pay easily via UPI in the Parent Portal: {portalUrl} — Thank you!';

export const DEFAULT_PAYMENT_ACK_TEMPLATE =
  'Dear Parent, thank you! We have verified and received your fee payment of ₹{amount} for {studentName} (Receipt #{receiptNo}) on {date}. View/print your official receipt in {schoolName} Parent Portal. — {schoolName}';

export function formatIndianPhone(mobile?: string | null): string {
  if (!mobile) return '';
  const digits = mobile.replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return digits;
  return digits;
}

export function buildWhatsAppUrl(mobile?: string | null, message = ''): string {
  const phone = formatIndianPhone(mobile);
  if (!phone) return '';
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

export function renderFeeReminderMessage(
  template: string | undefined,
  vars: {
    studentName: string;
    className: string;
    amount: number;
    schoolName: string;
    dueDate?: string;
    portalUrl?: string;
  }
): string {
  const base = template?.trim() || DEFAULT_FEE_REMINDER_TEMPLATE;
  const portalUrl =
    vars.portalUrl ||
    (typeof window !== 'undefined' ? `${window.location.origin}/parent/fees` : '');
  return base
    .replaceAll('{studentName}', vars.studentName)
    .replaceAll('{className}', vars.className)
    .replaceAll('{amount}', vars.amount.toLocaleString('en-IN'))
    .replaceAll('{dueDate}', vars.dueDate || 'Due Soon')
    .replaceAll('{schoolName}', vars.schoolName)
    .replaceAll('{portalUrl}', portalUrl);
}

export function renderPaymentAckMessage(
  template: string | undefined,
  vars: {
    studentName: string;
    amount: number;
    receiptNo: string;
    date: string;
    schoolName: string;
  }
): string {
  const base = template?.trim() || DEFAULT_PAYMENT_ACK_TEMPLATE;
  return base
    .replaceAll('{studentName}', vars.studentName)
    .replaceAll('{amount}', vars.amount.toLocaleString('en-IN'))
    .replaceAll('{receiptNo}', vars.receiptNo)
    .replaceAll('{date}', vars.date)
    .replaceAll('{schoolName}', vars.schoolName);
}
