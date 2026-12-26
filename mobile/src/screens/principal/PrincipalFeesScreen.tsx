import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../lib/auth';
import { apiFetch } from '../../lib/api';
import { Card, EmptyState } from '../../components/ui';
import { COLORS, RADIUS } from '../../theme';

interface PaymentItem {
  id: string;
  receiptNo: string;
  netPaidAmount: number;
  paymentMode: string;
  paymentDate: string;
  student: { firstName: string; lastName: string; className: string; section: string };
}

export function PrincipalFeesScreen() {
  const { activeSchool, brand } = useAuth();
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!activeSchool?.id) return;
    try {
      const res = await apiFetch<{ payments: PaymentItem[] }>('/fees/payments?limit=25');
      setPayments(res.payments || []);
    } catch (e) {
      console.warn(e);
    }
  }, [activeSchool?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <Text style={[styles.eyebrow, { color: brand.teal }]}>RECENT RECEIPTS</Text>
        <Text style={styles.title}>Fees &amp; Receipts</Text>

        {payments.length === 0 ? (
          <EmptyState icon="card-outline" title="No receipts recorded yet" />
        ) : (
          <Card style={{ padding: 0, overflow: 'hidden' }}>
            {payments.map((p, idx) => (
              <View key={p.id} style={[styles.row, idx > 0 && styles.borderTop]}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>
                    {p.student.firstName} {p.student.lastName}
                  </Text>
                  <Text style={styles.meta}>
                    {p.receiptNo} • {p.student.className}-{p.student.section} • {p.paymentDate}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.amt}>₹{p.netPaidAmount.toLocaleString('en-IN')}</Text>
                  <View style={styles.modePill}>
                    <Text style={styles.modeTxt}>{p.paymentMode}</Text>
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
  scroll: { padding: 18, paddingBottom: 28, gap: 12 },
  eyebrow: { fontSize: 10.5, fontWeight: '700', letterSpacing: 0.4 },
  title: { fontSize: 27, fontWeight: '800', color: COLORS.textDark, marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14 },
  borderTop: { borderTopWidth: 1, borderTopColor: COLORS.border },
  name: { fontSize: 14, fontWeight: '700', color: COLORS.textDark },
  meta: { fontSize: 11.5, color: COLORS.textMuted, marginTop: 2 },
  amt: { fontSize: 14.5, fontWeight: '800', color: COLORS.teal },
  modePill: {
    marginTop: 3,
    backgroundColor: COLORS.pillBg,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  modeTxt: { fontSize: 10, fontWeight: '700', color: COLORS.textMuted },
});
