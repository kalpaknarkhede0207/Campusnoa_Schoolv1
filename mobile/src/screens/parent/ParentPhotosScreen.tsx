import React, { useCallback, useEffect, useState } from 'react';
import { Image, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../lib/auth';
import { apiFetch } from '../../lib/api';
import { Card, EmptyState } from '../../components/ui';
import { COLORS } from '../../theme';

interface ChildPhoto {
  id: string;
  eventTitle: string;
  eventDate: string;
  imageUrl: string;
}

export function ParentPhotosScreen() {
  const { activeSchool, activeStudentId, brand } = useAuth();
  const [photos, setPhotos] = useState<ChildPhoto[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!activeSchool?.id) return;
    const qp = activeStudentId ? `?studentId=${activeStudentId}` : '';
    try {
      const res = await apiFetch<{ photos: ChildPhoto[] }>(`/parent-portal/photos${qp}`);
      setPhotos(res.photos || []);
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
        <Text style={[styles.eyebrow, { color: brand.teal }]}>PRIVATE — YOUR CHILD ONLY</Text>
        <Text style={styles.title}>Child Photos</Text>

        {photos.length === 0 ? (
          <EmptyState
            icon="images-outline"
            title="No photos uploaded yet"
            subtitle="Only photos tagged specifically to your child by their teacher appear here."
          />
        ) : (
          <View style={styles.grid}>
            {photos.map((p) => (
              <Card key={p.id} style={styles.tile}>
                <Image source={{ uri: p.imageUrl }} style={styles.img} />
                <Text style={styles.pTitle} numberOfLines={1}>{p.eventTitle}</Text>
                <Text style={styles.pDate}>{p.eventDate}</Text>
              </Card>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { padding: 18, paddingBottom: 28, gap: 14 },
  eyebrow: { fontSize: 10.5, fontWeight: '700', letterSpacing: 0.4 },
  title: { fontSize: 27, fontWeight: '800', color: COLORS.textDark },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { width: '48.3%', padding: 8, borderRadius: 16 },
  img: { width: '100%', height: 120, borderRadius: 10, backgroundColor: COLORS.bg },
  pTitle: { fontSize: 12.5, fontWeight: '700', color: COLORS.textDark, marginTop: 6 },
  pDate: { fontSize: 11, color: COLORS.textMuted },
});
