import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../lib/auth';
import { apiFetch } from '../../lib/api';
import { Card, EmptyState } from '../../components/ui';
import { COLORS, RADIUS } from '../../theme';

interface ReceiptItem {
  id: string;
  receiptNo: string;
  netPaidAmount: number;
  paymentDate: string;
  paymentMode: string;
}

export function ParentFeesScreen() {
  const { activeSchool, activeStudentId, brand } = useAuth();
  const [balance, setBalance] = useState(0);
  const [receipts, setReceipts] = useState<ReceiptItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!activeSchool?.id) return;
    const qp = activeStudentId ? `?studentId=${activeStudentId}` : '';
    try {
      const ov = await apiFetch<{ pendingFees?: number; payments?: ReceiptItem[] }>(
        `/parent-portal/overview${qp}`
      );
      setBalance(ov.pendingFees ?? 0);
      setReceipts(ov.payments || []);
    } catch (e) {
      console.warn(e);
    }
  }, [activeSchool?.id, activeStudentId]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
          />
        }
      >
        <Text style={[styles.eyebrow, { color: brand.teal }]}>FEES &amp; RECEIPTS</Text>
        <Text style={styles.title}>Fees</Text>

        <Card style={{ gap: 4 }}>
          <Text style={styles.balLabel}>Pending Balance</Text>
          <Text style={[styles.balVal, { color: balance > 0 ? COLORS.rose : COLORS.teal }]}>
            ₹{balance.toLocaleString('en-IN')}
          </Text>
          <Text style={styles.balSub}>
            {balance > 0 ? 'Please contact the school fee counter or pay online.' : 'All dues cleared!'}
          </Text>
        </Card>

        {receipts.length === 0 ? (
          <EmptyState icon="receipt-outline" title="No receipts yet" />
        ) : (
          <Card style={{ padding: 0, overflow: 'hidden' }}>
            {receipts.map((r, idx) => (
              <View key={r.id} style={[styles.row, idx > 0 && styles.borderTop]}>
                <View>
                  <Text style={styles.recNo}>{r.receiptNo}</Text>
                  <Text style={styles.date}>{r.paymentDate}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.amt}>₹{r.netPaidAmount.toLocaleString('en-IN')}</Text>
                  <View style={styles.pill}>
                    <Text style={styles.pillTxt}>{r.paymentMode}</Text>
                  </View>
                </View>
              </View>
            ))}
          </Card>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { padding: 18, paddingBottom: 28, gap: 13 },
  eyebrow: { fontSize: 10.5, fontWeight: '700', letterSpacing: 0.4 },
  title: { fontSize: 27, fontWeight: '800', color: COLORS.textDark },
  balLabel: { fontSize: 12.5, fontWeight: '600', color: COLORS.textMuted },
  balVal: { fontSize: 28, fontWeight: '800' },
  balSub: { fontSize: 12, color: COLORS.textMuted },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14 },
  borderTop: { borderTopWidth: 1, borderTopColor: COLORS.border },
  recNo: { fontSize: 14, fontWeight: '700', color: COLORS.textDark },
  date: { fontSize: 11.5, color: COLORS.textMuted, marginTop: 1 },
  amt: { fontSize: 14.5, fontWeight: '800', color: COLORS.teal },
  pill: { marginTop: 2, backgroundColor: COLORS.pillBg, borderRadius: RADIUS.pill, paddingHorizontal: 8, paddingVertical: 2 },
  pillTxt: { fontSize: 10, fontWeight: '700', color: COLORS.textMuted },
});
