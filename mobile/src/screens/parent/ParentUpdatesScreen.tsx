import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../lib/auth';
import { apiFetch } from '../../lib/api';
import { Card, EmptyState } from '../../components/ui';
import { COLORS } from '../../theme';

interface HomeworkItem {
  id: string;
  subject: string;
  title: string;
  dueDate: string;
}

export function ParentUpdatesScreen() {
  const { activeSchool, activeStudentId, brand } = useAuth();
  const [homework, setHomework] = useState<HomeworkItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!activeSchool?.id) return;
    const qp = activeStudentId ? `?studentId=${activeStudentId}` : '';
    try {
      const ov = await apiFetch<{ homework?: HomeworkItem[] }>(`/parent-portal/overview${qp}`);
      setHomework(ov.homework || []);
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
        <Text style={[styles.eyebrow, { color: brand.teal }]}>HOMEWORK &amp; DAILY UPDATES</Text>
        <Text style={styles.title}>Updates</Text>

        {homework.length === 0 ? (
          <EmptyState icon="book-outline" title="All caught up!" subtitle="No pending homework right now." />
        ) : (
          <Card style={{ padding: 0, overflow: 'hidden' }}>
            {homework.map((h, idx) => (
              <View key={h.id} style={[styles.row, idx > 0 && styles.borderTop]}>
                <Text style={[styles.sub, { color: brand.teal }]}>{h.subject}</Text>
                <Text style={styles.hwTitle}>{h.title}</Text>
                <Text style={styles.due}>Due: {h.dueDate}</Text>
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
  row: { padding: 14, gap: 3 },
  borderTop: { borderTopWidth: 1, borderTopColor: COLORS.border },
  sub: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
  hwTitle: { fontSize: 14.5, fontWeight: '700', color: COLORS.textDark },
  due: { fontSize: 12, color: COLORS.textMuted },
});
