import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../lib/auth';
import { DrawerMenuButton } from '../../components/AppDrawer';
import { apiFetch } from '../../lib/api';
import { Avatar, Card } from '../../components/ui';
import { COLORS, RADIUS } from '../../theme';

interface TeacherOverview {
  staff?: {
    name: string;
    designation: string;
    photoUrl?: string | null;
    assignedClasses?: { className: string; section: string; subject: string }[];
  };
}

export function TeacherHomeScreen({
  navigation,
}: {
  navigation: { navigate: (n: string) => void; getState?: () => { routeNames: string[] } };
}) {
  const { activeSchool, brand } = useAuth();
  const safeNavigate = (name: string) => {
    const routes = navigation.getState?.()?.routeNames;
    navigation.navigate(!routes || routes.includes(name) ? name : 'More');
  };
  const [data, setData] = useState<TeacherOverview | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!activeSchool?.id) return;
    try {
      const res = await apiFetch<TeacherOverview>('/teacher/overview');
      setData(res);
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

  const classes = data?.staff?.assignedClasses || [];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.header}>
          <DrawerMenuButton />
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={[styles.eyebrow, { color: brand.teal }]}>MY CLASSES</Text>
            <Text style={styles.title} numberOfLines={1}>
              {data?.staff?.name || 'Teacher Home'}
            </Text>
          </View>
          <Avatar
            name={data?.staff?.name || 'T'}
            uri={data?.staff?.photoUrl}
            size={44}
            bg={COLORS.avatarGreen}
            textColor={brand.primary}
          />
        </View>

        <LinearGradient
          colors={[brand.primary, brand.teal]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}
        >
          <Text style={styles.heroKicker}>READY FOR CLASS</Text>
          <Text style={styles.heroTitle}>{classes.length} Assigned Classes</Text>
          <Text style={styles.heroSub}>Tap Attendance below to mark today in 30 seconds.</Text>
        </LinearGradient>

        <View style={styles.qaGrid}>
          {[
            { icon: 'calendar-outline' as const, label: 'Attendance', tab: 'Attendance', color: brand.teal },
            { icon: 'people-outline' as const, label: 'Students', tab: 'Students', color: brand.blue },
            { icon: 'camera-outline' as const, label: 'Event Photos', tab: 'Photos', color: brand.primary },
            { icon: 'person-outline' as const, label: 'My Profile', tab: 'More', color: COLORS.amber },
          ].map((q) => (
            <TouchableOpacity
              key={q.label}
              style={styles.qaCard}
              onPress={() => safeNavigate(q.tab)}
              activeOpacity={0.8}
            >
              <View style={[styles.qaIcon, { backgroundColor: `${q.color}18` }]}>
                <Ionicons name={q.icon} size={20} color={q.color} />
              </View>
              <Text style={styles.qaLabel}>{q.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.secLabel}>ASSIGNED CLASSES</Text>
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          {classes.length === 0 ? (
            <Text style={styles.empty}>No classes assigned yet. Contact your Principal.</Text>
          ) : (
            classes.map((c, idx) => (
              <View
                key={`${c.className}-${c.section}-${c.subject}-${idx}`}
                style={[styles.clsRow, idx > 0 && styles.borderTop]}
              >
                <View style={styles.clsBadge}>
                  <Text style={[styles.clsBadgeTxt, { color: brand.primary }]}>
                    {c.className}-{c.section}
                  </Text>
                </View>
                <Text style={styles.clsSub}>{c.subject}</Text>
              </View>
            ))
          )}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { padding: 18, paddingBottom: 28, gap: 14 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  eyebrow: { fontSize: 10.5, fontWeight: '700', letterSpacing: 0.4 },
  title: { fontSize: 24, fontWeight: '800', color: COLORS.textDark, marginTop: 1 },
  hero: { borderRadius: RADIUS.card, padding: 20 },
  heroKicker: { fontSize: 10.5, fontWeight: '700', color: '#A7F3D0', letterSpacing: 0.5 },
  heroTitle: { fontSize: 22, fontWeight: '800', color: COLORS.white, marginTop: 4 },
  heroSub: { fontSize: 12.5, color: '#E0F2FE', marginTop: 3 },
  qaGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  qaCard: {
    width: '48.3%',
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 10,
  },
  qaIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qaLabel: { fontSize: 13.5, fontWeight: '700', color: COLORS.textDark },
  secLabel: { fontSize: 11, fontWeight: '700', color: COLORS.textMuted, letterSpacing: 0.5 },
  empty: { padding: 18, fontSize: 13, color: COLORS.textMuted, textAlign: 'center' },
  clsRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  borderTop: { borderTopWidth: 1, borderTopColor: COLORS.border },
  clsBadge: {
    backgroundColor: COLORS.avatarBlue,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  clsBadgeTxt: { fontSize: 12, fontWeight: '700' },
  clsSub: { fontSize: 14, fontWeight: '600', color: COLORS.textDark },
});
