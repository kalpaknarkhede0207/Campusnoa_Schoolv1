import { Prisma } from '@prisma/client';
import { prisma } from '../config/database';

export async function nextCounter(
  schoolId: string,
  counterKey: 'FEE_RECEIPT' | 'CERTIFICATE' | 'GATE_PASS' | 'VISITOR_PASS' | 'EXPENSE_VOUCHER' | 'TC' | 'ACCT_VOUCHER' | 'REQ',
  prefix: string,
  tx?: Prisma.TransactionClient
): Promise<string> {
  const db = tx || prisma;
  const row = await db.schoolCounter.upsert({
    where: { schoolId_counterKey: { schoolId, counterKey } },
    update: { lastValue: { increment: 1 } },
    create: { schoolId, counterKey, lastValue: 1 },
  });
  const year = new Date().getFullYear();
  return `${prefix}-${year}-${String(row.lastValue).padStart(4, '0')}`;
}
