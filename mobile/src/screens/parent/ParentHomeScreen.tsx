import React, { useCallback, useEffect, useState } from 'react';
import {
  Image,
  Linking,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../lib/auth';
import { DrawerMenuButton } from '../../components/AppDrawer';
import { apiFetch } from '../../lib/api';
import { Avatar } from '../../components/ui';
import { COLORS, RADIUS } from '../../theme';

interface ParentOverview {
  student?: {
    id: string;
    scholarNo: string;
    firstName: string;
    lastName: string;
    className: string;
    section: string;
    photoUrl?: string | null;
  };
  siblings?: { id: string; firstName: string; className: string; section: string }[];
  classTeacher?: {
    name: string;
    qualification?: string | null;
    phone?: string | null;
    email?: string | null;
    photoUrl?: string | null;
  } | null;
  pendingFees?: number;
  homework?: { id: string; title: string }[];
  todayAttendance?: string;
}

interface ChildPhoto {
  id: string;
  eventTitle: string;
  imageUrl: string;
}

export function ParentHomeScreen({
  navigation,
}: {
  navigation: { navigate: (n: string) => void; getState?: () => { routeNames: string[] } };
}) {
  const { activeSchool, activeStudentId, selectStudent, brand, getLabel } = useAuth();
  const safeNavigate = (name: string) => {
    const routes = navigation.getState?.()?.routeNames;
    navigation.navigate(!routes || routes.includes(name) ? name : 'More');
  };
  const idLabel = getLabel('scholarNoLabel', 'Roll No.');
  const [data, setData] = useState<ParentOverview | null>(null);
  const [photos, setPhotos] = useState<ChildPhoto[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!activeSchool?.id) return;
    const qp = activeStudentId ? `?studentId=${activeStudentId}` : '';
    try {
      const [ov, ph] = await Promise.all([
        apiFetch<ParentOverview>(`/parent-portal/overview${qp}`),
        apiFetch<{ photos: ChildPhoto[] }>(`/parent-portal/photos${qp}`).catch(() => ({ photos: [] })),
      ]);
      setData(ov);
      setPhotos((ph.photos || []).slice(0, 3));
    } catch (e) {
      console.warn(e);
    }
  }, [activeSchool?.id, activeStudentId]);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const st = data?.student;
  const ct = data?.classTeacher;
  const siblings = data?.siblings || [];

  const cycleSibling = async () => {
    if (siblings.length < 2 || !st) return;
    const idx = siblings.findIndex((s) => s.id === st.id);
    const next = siblings[(idx + 1) % siblings.length];
    await selectStudent(next.id);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Exact Figma Header */}
        <View style={styles.nav}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <DrawerMenuButton />
            <Text style={styles.title}>My Child</Text>
          </View>
          {st ? (
            <TouchableOpacity style={styles.swPill} onPress={cycleSibling} activeOpacity={0.75}>
              <Text style={[styles.swTxt, { color: brand.primary }]}>
                {st.firstName} {st.className}-{st.section} ▾
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Exact Figma Child Identity Card */}
        <View style={styles.idCard}>
          <View style={styles.idTop}>
            <Avatar
              name={st ? `${st.firstName} ${st.lastName}` : 'Student'}
              uri={st?.photoUrl}
              size={58}
              bg={COLORS.avatarBlue}
              textColor={brand.primary}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.stuName}>
                {st ? `${st.firstName} ${st.lastName}` : 'Loading...'}
              </Text>
              <Text style={styles.stuMeta}>
                {idLabel} {st?.scholarNo || '—'} • Class {st?.className || '—'}-{st?.section || ''}
              </Text>
            </View>
          </View>

          <View style={styles.chipRow}>
            <View style={styles.presentPill}>
              <Ionicons name="checkmark" size={14} color={COLORS.teal} />
              <Text style={styles.presentTxt}>
                {data?.todayAttendance === 'ABSENT' ? 'Absent Today' : 'Present Today'}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.idBtn}
              onPress={() => safeNavigate('More')}
              activeOpacity={0.75}
            >
              <Text style={[styles.idBtnTxt, { color: brand.primary }]}>View ID Card</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Exact Figma Class Teacher Emergency Contact Card */}
        <View style={[styles.tcCard, { borderColor: 'rgba(0,155,114,0.35)' }]}>
          <Text style={[styles.tcEyebrow, { color: brand.teal }]}>
            CLASS TEACHER (EMERGENCY CONTACT)
          </Text>
          <View style={styles.tcRow}>
            <Avatar
              name={ct?.name || 'Teacher'}
              uri={ct?.photoUrl}
              size={42}
              bg={COLORS.avatarGreen}
              textColor={brand.primary}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.tcName}>{ct?.name || 'Assigned soon'}</Text>
              <Text style={styles.tcSub}>
                {ct?.qualification ? `${ct.qualification} • ` : ''}
                {ct?.phone || 'Contact via school office'}
              </Text>
            </View>
          </View>
          <View style={styles.btnRow}>
            <TouchableOpacity
              style={[styles.callBtn, { backgroundColor: brand.teal }]}
              onPress={() => ct?.phone && Linking.openURL(`tel:${ct.phone.replace(/\s+/g, '')}`)}
              activeOpacity={0.8}
            >
              <Ionicons name="call" size={15} color={COLORS.white} />
              <Text style={styles.callTxt}>Call</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.mailBtn}
              onPress={() => ct?.email && Linking.openURL(`mailto:${ct.email}`)}
              activeOpacity={0.8}
            >
              <Ionicons name="mail-outline" size={15} color={brand.primary} />
              <Text style={[styles.mailTxt, { color: brand.primary }]}>Email</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Exact Figma 2-Column Summary Cards */}
        <View style={styles.sumRow}>
          <TouchableOpacity
            style={styles.sumCard}
            onPress={() => safeNavigate('Fees')}
            activeOpacity={0.8}
          >
            <Text style={styles.sumLabel}>Fees Due</Text>
            <Text style={styles.sumValRose}>
              ₹{(data?.pendingFees ?? 0).toLocaleString('en-IN')}
            </Text>
            <Text style={[styles.sumLink, { color: brand.blue }]}>Pay Now ›</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.sumCard}
            onPress={() => safeNavigate('Updates')}
            activeOpacity={0.8}
          >
            <Text style={styles.sumLabel}>Homework</Text>
            <Text style={[styles.sumValNavy, { color: brand.primary }]}>
              {data?.homework?.length ?? 0} Due
            </Text>
            <Text style={[styles.sumLink, { color: brand.teal }]}>View Updates ›</Text>
          </TouchableOpacity>
        </View>

        {/* Exact Figma Latest Child Photos (Private) 3-Tile Strip */}
        <TouchableOpacity
          style={styles.phCard}
          onPress={() => safeNavigate('Photos')}
          activeOpacity={0.85}
        >
          <View style={styles.phHead}>
            <Text style={styles.phTitle}>Latest Child Photos (Private)</Text>
            <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
          </View>
          <View style={styles.strip}>
            {photos.length > 0
              ? photos.map((p) => (
                  <Image key={p.id} source={{ uri: p.imageUrl }} style={styles.phImg} />
                ))
              : [
                  { bg: COLORS.avatarBlue, label: 'Annual Day' },
                  { bg: COLORS.avatarGreen, label: 'Sports' },
                  { bg: COLORS.avatarYellow, label: 'Art Fair' },
                ].map((t) => (
                  <View key={t.label} style={[styles.phTile, { backgroundColor: t.bg }]}>
                    <Text style={[styles.phTileTxt, { color: brand.primary }]}>{t.label}</Text>
                  </View>
                ))}
          </View>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { paddingHorizontal: 18, paddingTop: 10, paddingBottom: 24, gap: 13 },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 27, fontWeight: '800', color: COLORS.textDark },
  swPill: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  swTxt: { fontSize: 12, fontWeight: '600' },
  idCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.cardLg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
    gap: 13,
  },
  idTop: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  stuName: { fontSize: 18, fontWeight: '800', color: COLORS.textDark },
  stuMeta: { fontSize: 12.5, fontWeight: '500', color: COLORS.textMuted, marginTop: 2 },
  chipRow: { flexDirection: 'row', gap: 8 },
  presentPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.emeraldBg,
    borderRadius: RADIUS.pill,
    paddingVertical: 7,
    paddingHorizontal: 12,
  },
  presentTxt: { fontSize: 12, fontWeight: '700', color: COLORS.teal },
  idBtn: {
    backgroundColor: COLORS.pillBg,
    borderRadius: RADIUS.pill,
    paddingVertical: 7,
    paddingHorizontal: 12,
  },
  idBtnTxt: { fontSize: 12, fontWeight: '600' },
  tcCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.card,
    borderWidth: 1.2,
    padding: 15,
    gap: 12,
  },
  tcEyebrow: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  tcRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tcName: { fontSize: 15, fontWeight: '700', color: COLORS.textDark },
  tcSub: { fontSize: 11.5, color: COLORS.textMuted, marginTop: 2 },
  btnRow: { flexDirection: 'row', gap: 10 },
  callBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 12,
    paddingVertical: 11,
  },
  callTxt: { fontSize: 13.5, fontWeight: '700', color: COLORS.white },
  mailBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 12,
    paddingVertical: 11,
    backgroundColor: COLORS.pillBg,
  },
  mailTxt: { fontSize: 13.5, fontWeight: '600' },
  sumRow: { flexDirection: 'row', gap: 12 },
  sumCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.cardSm,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 4,
  },
  sumLabel: { fontSize: 12, fontWeight: '600', color: COLORS.textMuted },
  sumValRose: { fontSize: 21, fontWeight: '800', color: COLORS.rose },
  sumValNavy: { fontSize: 21, fontWeight: '800' },
  sumLink: { fontSize: 12, fontWeight: '700', marginTop: 1 },
  phCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.cardSm,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 15,
    gap: 10,
  },
  phHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  phTitle: { fontSize: 13.5, fontWeight: '700', color: COLORS.textDark },
  strip: { flexDirection: 'row', gap: 8 },
  phTile: {
    flex: 1,
    height: 74,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  phTileTxt: { fontSize: 10.5, fontWeight: '700' },
  phImg: { flex: 1, height: 74, borderRadius: 12, backgroundColor: COLORS.bg },
});
