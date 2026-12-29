import React, { useCallback, useEffect, useState } from 'react';
import {
  ImageBackground,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../lib/auth';
import { DrawerMenuButton } from '../../components/AppDrawer';
import { apiFetch } from '../../lib/api';
import { COLORS, RADIUS } from '../../theme';

interface OverviewResponse {
  kpis: {
    totalStudents: number;
    totalStaff: number;
    presentToday: number;
    absentToday: number;
    attendancePercentage: number;
    totalFeeCollected: number;
    totalFeePending: number;
    pendingRequestsCount: number;
    pendingLeaves: number;
    pendingGatePasses: number;
  };
}

interface MorningBrief {
  date: string;
  unmarkedClasses: string[];
  pendingStaffLeaves: number;
  pendingGatePasses: number;
}

export function PrincipalHomeScreen({
  navigation,
}: {
  navigation: { navigate: (name: string) => void; getState?: () => { routeNames: string[] } };
}) {
  const { activeSchool, brand, refreshSchool, isModuleEnabled } = useAuth();
  const safeNavigate = (name: string) => {
    const routes = navigation.getState?.()?.routeNames;
    if (!routes || routes.includes(name)) {
      navigation.navigate(name);
    } else {
      navigation.navigate('More');
    }
  };
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [brief, setBrief] = useState<MorningBrief | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!activeSchool?.id) return;
    try {
      const [ov, br] = await Promise.all([
        apiFetch<OverviewResponse>('/dashboard/overview'),
        apiFetch<MorningBrief>('/principal/morning-brief').catch(() => null),
      ]);
      setData(ov);
      setBrief(br);
    } catch (e) {
      console.warn(e);
    }
  }, [activeSchool?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refreshSchool(), load()]);
    setRefreshing(false);
  };

  const k = data?.kpis;
  const fmtMoney = (n?: number) => {
    if (!n) return '₹0';
    if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
    if (n >= 1000) return `₹${Math.round(n / 1000)}k`;
    return `₹${n}`;
  };

  const bannerUrl = activeSchool?.templateConfig?.welcomeBannerUrl;
  const welcomeSub =
    activeSchool?.templateConfig?.welcomeSubtitle ||
    activeSchool?.tagline ||
    'Nursery to 10th Standard';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Exact Figma Header */}
        <View style={styles.nav}>
          <DrawerMenuButton />
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={[styles.eyebrow, { color: brand.teal }]} numberOfLines={1}>
              {(activeSchool?.name || 'CAMPUSNOA PUBLIC SCHOOL').toUpperCase()}
            </Text>
            <Text style={styles.title}>Home</Text>
          </View>
          <TouchableOpacity
            style={styles.bellBtn}
            onPress={() => navigation.navigate('More')}
            activeOpacity={0.75}
          >
            <Ionicons name="notifications-outline" size={20} color={brand.primary} />
          </TouchableOpacity>
        </View>

        {/* Exact Figma Gradient Hero Banner (or Template Studio Banner) */}
        {bannerUrl ? (
          <ImageBackground
            source={{ uri: bannerUrl }}
            style={styles.banner}
            imageStyle={{ borderRadius: RADIUS.card }}
          >
            <LinearGradient
              colors={['rgba(6,40,91,0.2)', 'rgba(6,40,91,0.85)']}
              style={styles.bannerOverlay}
            >
              <Text style={styles.bannerKicker}>GOOD MORNING, PRINCIPAL</Text>
              <Text style={styles.bannerTitle}>Today&apos;s School Summary</Text>
              <Text style={styles.bannerSub}>{welcomeSub}</Text>
            </LinearGradient>
          </ImageBackground>
        ) : (
          <LinearGradient
            colors={[brand.primary, brand.teal]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0.9 }}
            style={[styles.banner, styles.bannerInner]}
          >
            <Text style={styles.bannerKicker}>GOOD MORNING, PRINCIPAL</Text>
            <Text style={styles.bannerTitle}>Today&apos;s School Summary</Text>
            <Text style={styles.bannerSub}>
              {brief?.date || 'Today'} • {welcomeSub}
            </Text>
          </LinearGradient>
        )}

        {/* Exact Figma 2x2 KPI Cards */}
        <View style={styles.kpiRow}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Students</Text>
            <Text style={[styles.kpiVal, { color: brand.primary }]}>{k?.totalStudents ?? '—'}</Text>
            <Text style={[styles.kpiSub, { color: brand.teal }]}>
              {k?.totalStaff ?? 0} Active Staff
            </Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Attendance</Text>
            <Text style={[styles.kpiVal, { color: brand.teal }]}>
              {k ? `${k.attendancePercentage}%` : '—'}
            </Text>
            <Text style={[styles.kpiSub, { color: brand.teal }]}>
              {k?.presentToday ?? 0} Present Today
            </Text>
          </View>
        </View>

        <View style={styles.kpiRow}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Fees Collected</Text>
            <Text style={[styles.kpiVal, { color: brand.blue }]}>
              {fmtMoney(k?.totalFeeCollected)}
            </Text>
            <Text style={[styles.kpiSub, { color: brand.teal }]}>
              {fmtMoney(k?.totalFeePending)} Pending
            </Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Approvals</Text>
            <Text style={[styles.kpiVal, { color: COLORS.amberText }]}>
              {k?.pendingRequestsCount ?? '—'}
            </Text>
            <Text style={[styles.kpiSub, { color: brand.teal }]}>
              {k?.pendingLeaves ?? 0} Leaves • {k?.pendingGatePasses ?? 0} Pass
            </Text>
          </View>
        </View>

        {/* Exact Figma Quick Actions Pills */}
        <Text style={styles.sectionLabel}>QUICK ACTIONS</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.qaRow}>
          <TouchableOpacity
            style={[styles.qaPill, { backgroundColor: brand.blue, borderColor: brand.blue }]}
            onPress={() => navigation.navigate('More')}
          >
            <Text style={[styles.qaText, { color: COLORS.white }]}>+ Notice</Text>
          </TouchableOpacity>
          {isModuleEnabled('attendance') && (
            <TouchableOpacity style={styles.qaPill} onPress={() => safeNavigate('Attendance')}>
              <Text style={[styles.qaText, { color: brand.primary }]}>Attendance</Text>
            </TouchableOpacity>
          )}
          {isModuleEnabled('students') && (
            <TouchableOpacity style={styles.qaPill} onPress={() => safeNavigate('Students')}>
              <Text style={[styles.qaText, { color: brand.primary }]}>Students</Text>
            </TouchableOpacity>
          )}
          {isModuleEnabled('fees') && (
            <TouchableOpacity style={styles.qaPill} onPress={() => safeNavigate('Fees')}>
              <Text style={[styles.qaText, { color: brand.primary }]}>Fees</Text>
            </TouchableOpacity>
          )}
        </ScrollView>

        {/* Exact Figma Attention Needed Today Alert Card */}
        <TouchableOpacity
          activeOpacity={0.85}
          style={styles.alertCard}
          onPress={() => safeNavigate('Attendance')}
        >
          <View style={styles.alertHead}>
            <Text style={styles.alertTitle}>Attention Needed Today</Text>
            <Ionicons name="chevron-forward" size={18} color={COLORS.amberText} />
          </View>
          <Text style={styles.alertItem}>
            • {brief?.unmarkedClasses?.length ?? 0} classes unmarked
            {brief?.unmarkedClasses?.length
              ? ` (${brief.unmarkedClasses.slice(0, 3).join(', ')})`
              : ''}
          </Text>
          <Text style={styles.alertItem}>
            • {brief?.pendingStaffLeaves ?? 0} teacher leave requests waiting
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { paddingHorizontal: 18, paddingTop: 10, paddingBottom: 24, gap: 13 },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  eyebrow: { fontSize: 10.5, fontWeight: '700', letterSpacing: 0.4 },
  title: { fontSize: 28, fontWeight: '800', color: COLORS.textDark, marginTop: 1 },
  bellBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  banner: { borderRadius: RADIUS.card, overflow: 'hidden' },
  bannerInner: { paddingVertical: 22, paddingHorizontal: 18 },
  bannerOverlay: { paddingVertical: 24, paddingHorizontal: 18 },
  bannerKicker: { fontSize: 10.5, fontWeight: '700', color: '#A7F3D0', letterSpacing: 0.5 },
  bannerTitle: { fontSize: 21, fontWeight: '800', color: COLORS.white, marginTop: 4 },
  bannerSub: { fontSize: 12.5, fontWeight: '500', color: '#E0F2FE', marginTop: 3 },
  kpiRow: { flexDirection: 'row', gap: 12 },
  kpiCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.cardSm,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 15,
    gap: 4,
  },
  kpiLabel: { fontSize: 12, fontWeight: '600', color: COLORS.textMuted },
  kpiVal: { fontSize: 25, fontWeight: '800' },
  kpiSub: { fontSize: 11, fontWeight: '600' },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
    letterSpacing: 0.5,
    marginTop: 2,
  },
  qaRow: { gap: 8 },
  qaPill: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.pill,
    paddingVertical: 9,
    paddingHorizontal: 14,
  },
  qaText: { fontSize: 12.5, fontWeight: '600' },
  alertCard: {
    backgroundColor: COLORS.amberBg,
    borderRadius: RADIUS.cardSm,
    borderWidth: 1,
    borderColor: COLORS.amberBorder,
    padding: 16,
    gap: 8,
  },
  alertHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  alertTitle: { fontSize: 14.5, fontWeight: '700', color: COLORS.amberText },
  alertItem: { fontSize: 13, fontWeight: '500', color: COLORS.textDark },
});
