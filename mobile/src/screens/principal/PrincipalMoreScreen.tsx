import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../lib/auth';
import { DrawerMenuButton, useDrawer } from '../../components/AppDrawer';
import { Avatar, Card } from '../../components/ui';
import { ModuleEntry } from '../../navigation/moduleRegistry';
import { COLORS, RADIUS } from '../../theme';

export function PrincipalMoreScreen() {
  const { user, activeSchool, brand, logout } = useAuth();
  const { visibleModules, onSelectModule } = useDrawer();

  const grouped = useMemo(() => {
    const map = new Map<string, ModuleEntry[]>();
    for (const m of visibleModules) {
      const list = map.get(m.section) || [];
      list.push(m);
      map.set(m.section, list);
    }
    return Array.from(map.entries());
  }, [visibleModules]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.headerRow}>
          <DrawerMenuButton />
          <Text style={styles.title}>All Modules</Text>
        </View>

        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Avatar name={user?.fullName || 'Principal'} size={48} bg={COLORS.avatarBlue} textColor={brand.primary} />
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{user?.fullName}</Text>
            <Text style={styles.role}>{user?.role.replace('_', ' ')} • {activeSchool?.name}</Text>
            <Text style={styles.email}>{user?.email}</Text>
          </View>
        </Card>

        {grouped.map(([section, items]) => (
          <View key={section} style={{ gap: 6 }}>
            <Text style={styles.sectionTitle}>{section.toUpperCase()}</Text>
            <Card style={{ padding: 0, overflow: 'hidden' }}>
              {items.map((it, idx) => (
                <TouchableOpacity
                  key={it.key}
                  activeOpacity={0.75}
                  onPress={() => onSelectModule(it)}
                  style={[styles.row, idx > 0 && styles.borderTop]}
                >
                  <View style={styles.iconBox}>
                    <Ionicons name={it.icon} size={18} color={brand.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowLabel}>{it.label}</Text>
                    <Text style={styles.rowSub} numberOfLines={1}>{it.subtitle}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={COLORS.tabInactive} />
                </TouchableOpacity>
              ))}
            </Card>
          </View>
        ))}

        <TouchableOpacity style={styles.signOut} onPress={logout} activeOpacity={0.8}>
          <Ionicons name="log-out-outline" size={18} color={COLORS.rose} />
          <Text style={styles.signOutTxt}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { padding: 16, paddingBottom: 32, gap: 14 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { fontSize: 24, fontWeight: '800', color: COLORS.textDark },
  name: { fontSize: 15.5, fontWeight: '700', color: COLORS.textDark },
  role: { fontSize: 11.5, fontWeight: '700', color: COLORS.teal, marginTop: 1 },
  email: { fontSize: 11.5, color: COLORS.textMuted, marginTop: 2 },
  sectionTitle: { fontSize: 10.5, fontWeight: '700', color: COLORS.textMuted, letterSpacing: 0.7, marginLeft: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 14, paddingVertical: 12 },
  borderTop: { borderTopWidth: 1, borderTopColor: COLORS.border },
  iconBox: { width: 34, height: 34, borderRadius: 10, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
  rowLabel: { fontSize: 14, fontWeight: '600', color: COLORS.textDark },
  rowSub: { fontSize: 11.5, color: COLORS.textMuted, marginTop: 1 },
  signOut: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: RADIUS.button,
    paddingVertical: 14,
  },
  signOutTxt: { fontSize: 14.5, fontWeight: '700', color: COLORS.rose },
});
