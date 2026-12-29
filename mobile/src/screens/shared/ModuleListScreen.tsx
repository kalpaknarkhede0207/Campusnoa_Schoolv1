import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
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
import { ModuleEntry } from '../../navigation/moduleRegistry';
import { COLORS, RADIUS } from '../../theme';

type AnyRecord = Record<string, unknown>;

function readField(item: AnyRecord, field?: string): string {
  if (!field) return '';
  const val = item[field];
  if (val === null || val === undefined) return '';
  if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
    return String(val);
  }
  if (typeof val === 'object') {
    const obj = val as AnyRecord;
    if (obj.firstName || obj.lastName) {
      return `${obj.firstName || ''} ${obj.lastName || ''}`.trim();
    }
    if (obj.name) return String(obj.name);
  }
  return '';
}

function formatKey(key: string): string {
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/[_-]+/g, ' ')
    .replace(/^./, (c) => c.toUpperCase())
    .trim();
}

export function ModuleListScreen({
  route,
  navigation,
}: {
  route: { params: { module: ModuleEntry } };
  navigation: { goBack: () => void };
}) {
  const { module } = route.params;
  const { activeSchool, activeStudentId, brand } = useAuth();
  const [items, setItems] = useState<AnyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<AnyRecord | null>(null);

  const load = useCallback(async () => {
    if (!module.endpoint || !activeSchool?.id) {
      setLoading(false);
      return;
    }
    try {
      setError('');
      const sep = module.endpoint.includes('?') ? '&' : '?';
      const url = activeStudentId ? `${module.endpoint}${sep}studentId=${activeStudentId}` : module.endpoint;
      const res = await apiFetch<AnyRecord>(url, {
        schoolId: activeSchool.id,
      });
      const candidate =
        (module.listKey && Array.isArray(res[module.listKey]) && (res[module.listKey] as AnyRecord[])) ||
        (Object.values(res).find((v) => Array.isArray(v)) as AnyRecord[] | undefined) ||
        [];
      setItems(candidate);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load records.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [module.endpoint, module.listKey, activeSchool?.id, activeStudentId]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    if (!search.trim()) return items;
    const q = search.trim().toLowerCase();
    return items.filter((it) =>
      JSON.stringify(it).toLowerCase().includes(q)
    );
  }, [items, search]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Top Bar */}
      <View style={[styles.topBar, { backgroundColor: brand.primary }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={21} color={COLORS.white} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.topTitle} numberOfLines={1}>{module.label}</Text>
          <Text style={styles.topSub} numberOfLines={1}>{module.subtitle}</Text>
        </View>
        <TouchableOpacity
          onPress={() => {
            setRefreshing(true);
            load();
          }}
          style={styles.backBtn}
          accessibilityLabel="Refresh"
        >
          <Ionicons name="refresh" size={19} color={COLORS.white} />
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View style={styles.searchWrap}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={17} color={COLORS.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={`Search ${module.label.toLowerCase()}...`}
            placeholderTextColor={COLORS.tabInactive}
            style={styles.searchInput}
          />
          {search ? (
            <TouchableOpacity onPress={() => setSearch('')} hitSlop={8}>
              <Ionicons name="close-circle" size={17} color={COLORS.tabInactive} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={brand.primary} />
          <Text style={styles.muted}>Loading {module.label}...</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Ionicons name="alert-circle-outline" size={34} color={COLORS.rose} />
          <Text style={styles.errTxt}>{error}</Text>
          <TouchableOpacity style={[styles.retryBtn, { backgroundColor: brand.primary }]} onPress={load}>
            <Text style={styles.retryTxt}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                load();
              }}
            />
          }
        >
          <Text style={styles.countTxt}>
            {filtered.length} {filtered.length === 1 ? 'record' : 'records'}
          </Text>

          {filtered.length === 0 ? (
            <View style={styles.emptyCard}>
              <Ionicons name={module.icon} size={30} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>No records found</Text>
              <Text style={styles.muted}>Data added on web or app will appear here live.</Text>
            </View>
          ) : (
            filtered.map((item, idx) => {
              const title = readField(item, module.titleField) || readField(item, 'title') || readField(item, 'name') || `Record #${idx + 1}`;
              const subtitle = readField(item, module.subtitleField);
              const badge = readField(item, module.badgeField);
              const secondary = readField(item, module.secondaryField);
              return (
                <TouchableOpacity
                  key={String(item.id || idx)}
                  activeOpacity={0.78}
                  onPress={() => setSelected(item)}
                  style={styles.card}
                >
                  <View style={styles.cardRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cardTitle} numberOfLines={2}>{title}</Text>
                      {subtitle ? <Text style={styles.cardSub} numberOfLines={2}>{subtitle}</Text> : null}
                      {secondary ? <Text style={styles.cardMeta}>{secondary}</Text> : null}
                    </View>
                    {badge ? (
                      <View style={styles.badge}>
                        <Text style={styles.badgeTxt}>{badge}</Text>
                      </View>
                    ) : null}
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>
      )}

      {/* Record Detail Modal */}
      <Modal visible={Boolean(selected)} transparent animationType="slide" onRequestClose={() => setSelected(null)}>
        <View style={styles.modalWrap}>
          <Pressable style={styles.modalBackdrop} onPress={() => setSelected(null)} />
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle} numberOfLines={1}>{module.label} Details</Text>
              <TouchableOpacity onPress={() => setSelected(null)} hitSlop={10}>
                <Ionicons name="close" size={22} color={COLORS.navy} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 420 }} contentContainerStyle={{ gap: 10, paddingBottom: 16 }}>
              {selected &&
                Object.entries(selected)
                  .filter(([k, v]) => k !== 'schoolId' && k !== 'imageData' && v !== null && v !== undefined && typeof v !== 'object')
                  .map(([k, v]) => (
                    <View key={k} style={styles.detailRow}>
                      <Text style={styles.detailKey}>{formatKey(k)}</Text>
                      <Text style={styles.detailVal}>{String(v)}</Text>
                    </View>
                  ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: { color: COLORS.white, fontSize: 16.5, fontWeight: '700' },
  topSub: { color: '#CBD5E1', fontSize: 11.5, marginTop: 1 },
  searchWrap: { paddingHorizontal: 14, paddingTop: 12, paddingBottom: 4 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.search,
    paddingHorizontal: 12,
    height: 44,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.textDark },
  list: { padding: 14, paddingBottom: 30, gap: 10 },
  countTxt: { fontSize: 11.5, fontWeight: '600', color: COLORS.textMuted, marginLeft: 2 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
  },
  cardRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  cardTitle: { fontSize: 14.5, fontWeight: '700', color: COLORS.textDark },
  cardSub: { fontSize: 12.5, color: COLORS.textMuted, marginTop: 3 },
  cardMeta: { fontSize: 11.5, color: COLORS.teal, fontWeight: '600', marginTop: 5 },
  badge: {
    backgroundColor: COLORS.emeraldBg,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeTxt: { color: COLORS.teal, fontSize: 11, fontWeight: '700' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 10 },
  muted: { fontSize: 13, color: COLORS.textMuted, textAlign: 'center' },
  errTxt: { fontSize: 13.5, color: COLORS.rose, textAlign: 'center', fontWeight: '600' },
  retryBtn: { paddingHorizontal: 22, paddingVertical: 11, borderRadius: 10, marginTop: 4 },
  retryTxt: { color: COLORS.white, fontWeight: '700', fontSize: 13.5 },
  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 28,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: COLORS.textDark, marginTop: 4 },
  modalWrap: { flex: 1, justifyContent: 'flex-end' },
  modalBackdrop: { ...StyleSheet.flatten(StyleSheet.absoluteFill), backgroundColor: 'rgba(11,37,69,0.45)' },
  modalCard: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 18,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    marginBottom: 12,
  },
  modalTitle: { fontSize: 16.5, fontWeight: '700', color: COLORS.navy, flex: 1 },
  detailRow: {
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  detailKey: { fontSize: 11, fontWeight: '700', color: COLORS.textMuted, textTransform: 'uppercase' },
  detailVal: { fontSize: 14, color: COLORS.textDark, marginTop: 2 },
});
