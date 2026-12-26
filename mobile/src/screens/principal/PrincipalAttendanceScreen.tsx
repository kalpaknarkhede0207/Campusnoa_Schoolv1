import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../lib/auth';
import { apiFetch } from '../../lib/api';
import { Card, EmptyState } from '../../components/ui';
import { COLORS, RADIUS } from '../../theme';

interface ClassSummary {
  className: string;
  section: string;
  present: number;
  absent: number;
  leave: number;
  markedByName?: string | null;
}

export function PrincipalAttendanceScreen() {
  const { activeSchool, brand } = useAuth();
  const today = new Date().toISOString().slice(0, 10);
  const [summaries, setSummaries] = useState<ClassSummary[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!activeSchool?.id) return;
    try {
      const res = await apiFetch<{ classSummary?: ClassSummary[] }>(`/attendance?date=${today}`);
      setSummaries(res.classSummary || []);
    } catch (e) {
      console.warn(e);
    }
  }, [activeSchool?.id, today]);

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
        <Text style={[styles.eyebrow, { color: brand.teal }]}>{today} • VIEW ONLY</Text>
        <Text style={styles.title}>Attendance Tracker</Text>

        {summaries.length === 0 ? (
          <EmptyState
            icon="calendar-outline"
            title="No attendance marked yet today"
            subtitle="Once teachers mark their classes, live status & teacher names appear here."
          />
        ) : (
          <Card style={{ padding: 0, overflow: 'hidden' }}>
            {summaries.map((c, idx) => (
              <View
                key={`${c.className}-${c.section}`}
                style={[styles.row, idx > 0 && styles.borderTop]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.cls}>
                    Class {c.className}-{c.section}
                  </Text>
                  <Text style={styles.by}>
                    {c.markedByName ? `Marked by ${c.markedByName}` : 'Pending teacher submission'}
                  </Text>
                </View>
                <View style={styles.badges}>
                  <View style={[styles.badge, { backgroundColor: COLORS.emeraldBg }]}>
                    <Text style={[styles.badgeTxt, { color: COLORS.teal }]}>{c.present} P</Text>
                  </View>
                  <View style={[styles.badge, { backgroundColor: COLORS.roseBg }]}>
                    <Text style={[styles.badgeTxt, { color: COLORS.rose }]}>{c.absent} A</Text>
                  </View>
                </View>
              </View>
            ))}
          </Card>
        )}

        <View style={styles.infoBox}>
          <Ionicons name="shield-checkmark-outline" size={16} color={brand.blue} />
          <Text style={styles.infoTxt}>
            Staff-managed school mode: teachers mark daily attendance; Principal tracks submissions here.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { padding: 18, paddingBottom: 28, gap: 12 },
  eyebrow: { fontSize: 10.5, fontWeight: '700', letterSpacing: 0.4 },
  title: { fontSize: 27, fontWeight: '800', color: COLORS.textDark, marginBottom: 4 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
  },
  borderTop: { borderTopWidth: 1, borderTopColor: COLORS.border },
  cls: { fontSize: 14.5, fontWeight: '700', color: COLORS.textDark },
  by: { fontSize: 11.5, color: COLORS.textMuted, marginTop: 2 },
  badges: { flexDirection: 'row', gap: 6 },
  badge: { paddingVertical: 5, paddingHorizontal: 9, borderRadius: RADIUS.pill },
  badgeTxt: { fontSize: 11.5, fontWeight: '700' },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#EFF6FF',
    borderRadius: 14,
    padding: 12,
  },
  infoTxt: { flex: 1, fontSize: 12, color: COLORS.navy, fontWeight: '500' },
});
