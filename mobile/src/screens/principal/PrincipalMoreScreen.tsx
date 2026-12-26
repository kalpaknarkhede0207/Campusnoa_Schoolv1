import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../lib/auth';
import { Avatar, Card } from '../../components/ui';
import { COLORS, RADIUS } from '../../theme';

export function PrincipalMoreScreen() {
  const { user, activeSchool, brand, logout } = useAuth();

  const items = [
    { icon: 'school-outline' as const, label: 'School', value: activeSchool?.name || '—' },
    { icon: 'ribbon-outline' as const, label: 'Plan', value: activeSchool?.templateConfig?.planName || 'Full Campus ERP' },
    { icon: 'calendar-outline' as const, label: 'Session', value: activeSchool?.session || '2026-2027' },
    { icon: 'location-outline' as const, label: 'City', value: `${activeSchool?.city || ''}, ${activeSchool?.state || ''}` },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>More</Text>

        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Avatar name={user?.fullName || 'Principal'} size={52} bg={COLORS.avatarBlue} textColor={brand.primary} />
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{user?.fullName}</Text>
            <Text style={styles.role}>{user?.role.replace('_', ' ')}</Text>
            <Text style={styles.email}>{user?.email}</Text>
          </View>
        </Card>

        <Card style={{ padding: 0, overflow: 'hidden' }}>
          {items.map((it, idx) => (
            <View key={it.label} style={[styles.row, idx > 0 && styles.borderTop]}>
              <Ionicons name={it.icon} size={18} color={brand.blue} />
              <Text style={styles.rowLabel}>{it.label}</Text>
              <Text style={styles.rowVal} numberOfLines={1}>{it.value}</Text>
            </View>
          ))}
        </Card>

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
  scroll: { padding: 18, paddingBottom: 28, gap: 14 },
  title: { fontSize: 27, fontWeight: '800', color: COLORS.textDark },
  name: { fontSize: 16, fontWeight: '700', color: COLORS.textDark },
  role: { fontSize: 11.5, fontWeight: '700', color: COLORS.teal, marginTop: 1 },
  email: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14 },
  borderTop: { borderTopWidth: 1, borderTopColor: COLORS.border },
  rowLabel: { fontSize: 13.5, fontWeight: '600', color: COLORS.textDark, flex: 1 },
  rowVal: { fontSize: 13, color: COLORS.textMuted, maxWidth: '52%' },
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
