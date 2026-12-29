import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../lib/auth';
import { ModuleEntry } from '../navigation/moduleRegistry';
import { COLORS, RADIUS } from '../theme';

const DRAWER_WIDTH = Math.min(312, Dimensions.get('window').width * 0.84);

interface DrawerContextValue {
  openDrawer: () => void;
  closeDrawer: () => void;
  visibleModules: ModuleEntry[];
  onSelectModule: (entry: ModuleEntry) => void;
}

const DrawerContext = createContext<DrawerContextValue | null>(null);

export function useDrawer() {
  const ctx = useContext(DrawerContext);
  if (!ctx) throw new Error('useDrawer must be used inside DrawerProvider');
  return ctx;
}

export function DrawerMenuButton({ light = false }: { light?: boolean }) {
  const { openDrawer } = useDrawer();
  return (
    <TouchableOpacity
      onPress={openDrawer}
      activeOpacity={0.75}
      accessibilityLabel="Open menu"
      style={[
        styles.menuBtn,
        light ? styles.menuBtnLight : styles.menuBtnDark,
      ]}
    >
      <Ionicons
        name="menu"
        size={22}
        color={light ? COLORS.white : COLORS.navy}
      />
    </TouchableOpacity>
  );
}

export function DrawerProvider({
  modules,
  onNavigateModule,
  roleLabel,
  children,
}: {
  modules: ModuleEntry[];
  onNavigateModule: (entry: ModuleEntry) => void;
  roleLabel: string;
  children: React.ReactNode;
}) {
  const { user, activeSchool, brand, logout, isModuleEnabled, isFeatureEnabled } = useAuth();
  const [visible, setVisible] = useState(false);
  const slideAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;

  const visibleModules = useMemo(
    () =>
      modules.filter((m) => {
        if (m.moduleKey && !isModuleEnabled(m.moduleKey, user?.role)) return false;
        if (m.moduleKey && m.subFeatureKey && !isFeatureEnabled(m.moduleKey, m.subFeatureKey, true)) {
          return false;
        }
        return true;
      }),
    [modules, isModuleEnabled, isFeatureEnabled, user?.role]
  );

  const grouped = useMemo(() => {
    const map = new Map<string, ModuleEntry[]>();
    for (const m of visibleModules) {
      const list = map.get(m.section) || [];
      list.push(m);
      map.set(m.section, list);
    }
    return Array.from(map.entries());
  }, [visibleModules]);

  const openDrawer = useCallback(() => {
    setVisible(true);
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 210,
      useNativeDriver: true,
    }).start();
  }, [slideAnim]);

  const closeDrawer = useCallback(() => {
    Animated.timing(slideAnim, {
      toValue: -DRAWER_WIDTH,
      duration: 180,
      useNativeDriver: true,
    }).start(() => setVisible(false));
  }, [slideAnim]);

  const onSelectModule = useCallback(
    (entry: ModuleEntry) => {
      closeDrawer();
      setTimeout(() => onNavigateModule(entry), 120);
    },
    [closeDrawer, onNavigateModule]
  );

  return (
    <DrawerContext.Provider value={{ openDrawer, closeDrawer, visibleModules, onSelectModule }}>
      {children}
      <Modal
        visible={visible}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={closeDrawer}
      >
        <View style={styles.overlayWrap}>
          <Pressable style={styles.backdrop} onPress={closeDrawer} />
          <Animated.View
            style={[styles.drawer, { backgroundColor: brand.primary, transform: [{ translateX: slideAnim }] }]}
          >
            <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
              {/* Header */}
              <View style={styles.header}>
                <View style={styles.logoCard}>
                  <Image
                    source={require('../../assets/campusnoa-logo.png')}
                    style={styles.logo}
                    resizeMode="contain"
                  />
                </View>
                <TouchableOpacity onPress={closeDrawer} style={styles.closeBtn} hitSlop={10}>
                  <Ionicons name="close" size={22} color={COLORS.white} />
                </TouchableOpacity>
              </View>

              <View style={styles.schoolMeta}>
                <Text style={styles.schoolName} numberOfLines={1}>
                  {activeSchool?.name || 'CampusNoa School'}
                </Text>
                <Text style={styles.roleMeta} numberOfLines={1}>
                  {roleLabel} • {user?.fullName || ''} • {activeSchool?.session || '2026-2027'}
                </Text>
              </View>

              <ScrollView
                style={styles.scroll}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
              >
                {grouped.map(([section, items]) => (
                  <View key={section} style={styles.sectionBlock}>
                    <Text style={styles.sectionTitle}>{section.toUpperCase()}</Text>
                    {items.map((item) => (
                      <TouchableOpacity
                        key={item.key}
                        activeOpacity={0.75}
                        onPress={() => onSelectModule(item)}
                        style={styles.itemRow}
                      >
                        <View style={styles.iconBox}>
                          <Ionicons name={item.icon} size={18} color={COLORS.white} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.itemLabel} numberOfLines={1}>
                            {item.label}
                          </Text>
                          <Text style={styles.itemSub} numberOfLines={1}>
                            {item.subtitle}
                          </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.45)" />
                      </TouchableOpacity>
                    ))}
                  </View>
                ))}
              </ScrollView>

              <View style={styles.footer}>
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => {
                    closeDrawer();
                    logout();
                  }}
                  style={styles.logoutBtn}
                >
                  <Ionicons name="log-out-outline" size={18} color="#FECACA" />
                  <Text style={styles.logoutText}>Sign Out</Text>
                </TouchableOpacity>
              </View>
            </SafeAreaView>
          </Animated.View>
        </View>
      </Modal>
    </DrawerContext.Provider>
  );
}

const styles = StyleSheet.create({
  menuBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuBtnLight: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  menuBtnDark: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  overlayWrap: { flex: 1, flexDirection: 'row' },
  backdrop: {
    ...StyleSheet.flatten(StyleSheet.absoluteFill),
    backgroundColor: 'rgba(11, 37, 69, 0.45)',
  },
  drawer: {
    width: DRAWER_WIDTH,
    height: '100%',
    shadowColor: '#000',
    shadowOpacity: 0.28,
    shadowRadius: 16,
    elevation: 18,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
  },
  logoCard: {
    backgroundColor: COLORS.white,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  logo: { width: 122, height: 28 },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  schoolMeta: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.12)',
  },
  schoolName: { color: COLORS.white, fontSize: 14.5, fontWeight: '700' },
  roleMeta: { color: '#CBD5E1', fontSize: 11.5, marginTop: 2 },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 12, paddingVertical: 12, gap: 14 },
  sectionBlock: { gap: 4 },
  sectionTitle: {
    color: 'rgba(203,213,225,0.75)',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    paddingHorizontal: 8,
    marginBottom: 4,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: RADIUS.search,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemLabel: { color: COLORS.white, fontSize: 13.5, fontWeight: '600' },
  itemSub: { color: 'rgba(203,213,225,0.8)', fontSize: 11, marginTop: 1 },
  footer: {
    padding: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.12)',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: RADIUS.search,
    backgroundColor: 'rgba(220,38,38,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(254,202,202,0.3)',
  },
  logoutText: { color: '#FEE2E2', fontSize: 14, fontWeight: '700' },
});
