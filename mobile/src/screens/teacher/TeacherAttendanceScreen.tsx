import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../lib/auth';
import { apiFetch } from '../../lib/api';
import { Avatar, EmptyState } from '../../components/ui';
import { COLORS, RADIUS } from '../../theme';

type AttStatus = 'PRESENT' | 'ABSENT' | 'LEAVE';

interface StudentRow {
  id: string;
  scholarNo: string;
  firstName: string;
  lastName: string;
  className: string;
  section: string;
  photoUrl?: string | null;
}

export function TeacherAttendanceScreen() {
  const { activeSchool, brand, getLabel } = useAuth();
  const idLabel = getLabel('scholarNoLabel', 'Roll No.');
  const today = new Date().toISOString().slice(0, 10);

  const [students, setStudents] = useState<StudentRow[]>([]);
  const [statuses, setStatuses] = useState<Record<string, AttStatus>>({});
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!activeSchool?.id) return;
    try {
      const res = await apiFetch<{ students: StudentRow[] }>('/teacher/students');
      setStudents(res.students || []);
      const initial: Record<string, AttStatus> = {};
      for (const s of res.students || []) initial[s.id] = 'PRESENT';
      setStatuses(initial);
    } catch (e) {
      console.warn(e);
    }
  }, [activeSchool?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        `${s.firstName} ${s.lastName}`.toLowerCase().includes(q) ||
        s.scholarNo.toLowerCase().includes(q)
    );
  }, [students, search]);

  const counts = useMemo(() => {
    let p = 0;
    let a = 0;
    let l = 0;
    for (const s of students) {
      const st = statuses[s.id] || 'PRESENT';
      if (st === 'PRESENT') p++;
      else if (st === 'ABSENT') a++;
      else l++;
    }
    return { p, a, l };
  }, [students, statuses]);

  const activeClassLabel = students[0]
    ? `${students[0].className}-${students[0].section}`
    : 'My Class';

  const handleSave = async () => {
    if (students.length === 0) return;
    setSaving(true);
    try {
      await apiFetch('/teacher/attendance', {
        method: 'POST',
        body: JSON.stringify({
          date: today,
          entries: students.map((s) => ({
            studentId: s.id,
            status: statuses[s.id] || 'PRESENT',
          })),
        }),
      });
      Alert.alert('Saved!', `Attendance saved for ${students.length} students (${counts.p} P, ${counts.a} A, ${counts.l} L).`);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Unable to save attendance');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Exact Figma Header */}
      <View style={styles.header}>
        <View style={styles.nav}>
          <View>
            <Text style={[styles.eyebrow, { color: brand.teal }]}>
              {today} • {counts.p} P • {counts.a} A
            </Text>
            <Text style={styles.title}>Daily Attendance</Text>
          </View>
          <View style={styles.clsPill}>
            <Text style={[styles.clsPillTxt, { color: brand.blue }]}>{activeClassLabel} ▾</Text>
          </View>
        </View>

        <View style={styles.searchBar}>
          <Ionicons name="search" size={16} color={COLORS.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={`Search ${idLabel} or student name...`}
            placeholderTextColor={COLORS.textMuted}
            style={styles.searchInput}
          />
        </View>
      </View>

      {/* Inset Grouped Student Roster */}
      <FlatList
        data={filtered}
        keyExtractor={(s) => s.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <EmptyState
            icon="calendar-outline"
            title="No assigned students"
            subtitle="Ask your Principal to assign classes to your teacher profile."
          />
        }
        renderItem={({ item, index }) => {
          const cur = statuses[item.id] || 'PRESENT';
          return (
            <View
              style={[
                styles.row,
                index === 0 && styles.rowFirst,
                index === filtered.length - 1 && styles.rowLast,
                index > 0 && styles.rowBorder,
              ]}
            >
              <Avatar
                name={`${item.firstName} ${item.lastName}`}
                uri={item.photoUrl}
                size={36}
                bg={index % 2 === 0 ? COLORS.avatarBlue : COLORS.avatarGreen}
                textColor={brand.primary}
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.name} numberOfLines={1}>
                  {item.firstName} {item.lastName}
                </Text>
                <Text style={styles.roll}>
                  {idLabel} {item.scholarNo}
                </Text>
              </View>

              {/* Exact Figma P / A / L Thumb Pills */}
              <View style={styles.pills}>
                {([
                  { code: 'P', val: 'PRESENT' as AttStatus, activeBg: COLORS.teal },
                  { code: 'A', val: 'ABSENT' as AttStatus, activeBg: COLORS.rose },
                  { code: 'L', val: 'LEAVE' as AttStatus, activeBg: COLORS.amber },
                ]).map((opt) => {
                  const sel = cur === opt.val;
                  return (
                    <TouchableOpacity
                      key={opt.code}
                      activeOpacity={0.75}
                      onPress={() => setStatuses((prev) => ({ ...prev, [item.id]: opt.val }))}
                      style={[
                        styles.pill,
                        { backgroundColor: sel ? opt.activeBg : COLORS.pillBg },
                      ]}
                    >
                      <Text style={[styles.pillTxt, { color: sel ? COLORS.white : COLORS.textMuted }]}>
                        {opt.code}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          );
        }}
        ListFooterComponent={
          students.length > 0 ? (
            <View style={{ marginTop: 12, gap: 12 }}>
              <View style={styles.tipBox}>
                <Text style={styles.tipTxt}>
                  Tip: Everyone starts Present — tap only A or L.
                </Text>
              </View>

              {/* Exact Figma Sticky Navy Save CTA */}
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleSave}
                disabled={saving}
                style={[styles.cta, { backgroundColor: brand.primary }]}
              >
                {saving ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <>
                    <Ionicons name="checkmark" size={20} color={COLORS.white} />
                    <Text style={styles.ctaTxt}>Save Attendance ({students.length})</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          ) : undefined
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  header: { paddingHorizontal: 18, paddingTop: 10, paddingBottom: 12, gap: 12 },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  eyebrow: { fontSize: 11, fontWeight: '700' },
  title: { fontSize: 25, fontWeight: '800', color: COLORS.textDark, marginTop: 1 },
  clsPill: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: 'rgba(0,102,204,0.35)',
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  clsPillTxt: { fontSize: 12, fontWeight: '700' },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.searchBg,
    borderRadius: RADIUS.search,
    paddingHorizontal: 12,
    height: 40,
  },
  searchInput: { flex: 1, fontSize: 13, color: COLORS.textDark },
  list: { paddingHorizontal: 18, paddingBottom: 26 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.white,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: COLORS.border,
  },
  rowFirst: { borderTopWidth: 1, borderTopLeftRadius: RADIUS.card, borderTopRightRadius: RADIUS.card },
  rowLast: { borderBottomWidth: 1, borderBottomLeftRadius: RADIUS.card, borderBottomRightRadius: RADIUS.card },
  rowBorder: { borderTopWidth: 1, borderTopColor: COLORS.border },
  name: { fontSize: 13.5, fontWeight: '600', color: COLORS.textDark },
  roll: { fontSize: 11, color: COLORS.textMuted, marginTop: 1 },
  pills: { flexDirection: 'row', gap: 5 },
  pill: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillTxt: { fontSize: 12, fontWeight: '700' },
  tipBox: {
    backgroundColor: COLORS.emeraldBg,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  tipTxt: { fontSize: 11.5, fontWeight: '600', color: COLORS.teal },
  cta: {
    height: 52,
    borderRadius: RADIUS.button,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaTxt: { fontSize: 15, fontWeight: '700', color: COLORS.white },
});
