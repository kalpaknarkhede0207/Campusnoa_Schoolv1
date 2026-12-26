import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../lib/auth';
import { apiFetch } from '../../lib/api';
import { Avatar, EmptyState } from '../../components/ui';
import { COLORS, RADIUS } from '../../theme';

interface StudentRow {
  id: string;
  scholarNo: string;
  firstName: string;
  lastName: string;
  className: string;
  section: string;
  fatherName: string;
  fatherMobile: string;
  photoUrl?: string | null;
}

export function TeacherStudentsScreen() {
  const { activeSchool, brand, getLabel } = useAuth();
  const idLabel = getLabel('scholarNoLabel', 'Roll No.');
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!activeSchool?.id) return;
    try {
      const res = await apiFetch<{ students: StudentRow[] }>('/teacher/students?scope=all');
      setStudents(res.students || []);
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
      <View style={styles.header}>
        <Text style={[styles.eyebrow, { color: brand.teal }]}>STUDENT DIRECTORY</Text>
        <Text style={styles.title}>Students</Text>
      </View>
      <FlatList
        data={students}
        keyExtractor={(s) => s.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={<EmptyState icon="people-outline" title="No students yet" />}
        renderItem={({ item, index }) => (
          <View style={styles.card}>
            <Avatar
              name={`${item.firstName} ${item.lastName}`}
              uri={item.photoUrl}
              size={42}
              bg={index % 2 === 0 ? COLORS.avatarBlue : COLORS.avatarGreen}
              textColor={brand.primary}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>
                {item.firstName} {item.lastName}
              </Text>
              <Text style={styles.sub}>
                {idLabel} {item.scholarNo} • Class {item.className}-{item.section}
              </Text>
              <Text style={styles.meta}>
                {item.fatherName} • {item.fatherMobile}
              </Text>
            </View>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  header: { paddingHorizontal: 18, paddingTop: 10, paddingBottom: 10 },
  eyebrow: { fontSize: 10.5, fontWeight: '700', letterSpacing: 0.4 },
  title: { fontSize: 27, fontWeight: '800', color: COLORS.textDark },
  list: { paddingHorizontal: 18, paddingBottom: 24, gap: 10 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.cardSm,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 13,
  },
  name: { fontSize: 14.5, fontWeight: '700', color: COLORS.textDark },
  sub: { fontSize: 12, fontWeight: '600', color: COLORS.teal, marginTop: 2 },
  meta: { fontSize: 11.5, color: COLORS.textMuted, marginTop: 1 },
});
