import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../lib/auth';
import { apiFetch } from '../../lib/api';
import { Card, EmptyState } from '../../components/ui';
import { COLORS, RADIUS } from '../../theme';

interface EventPhoto {
  id: string;
  eventTitle: string;
  imageUrl: string;
  eventDate: string;
}

interface StudentRow {
  id: string;
  firstName: string;
  lastName: string;
}

export function TeacherPhotosScreen() {
  const { activeSchool, brand } = useAuth();
  const [photos, setPhotos] = useState<EventPhoto[]>([]);
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!activeSchool?.id) return;
    try {
      const [phRes, stRes] = await Promise.all([
        apiFetch<{ photos: EventPhoto[] }>('/teacher/event-photos'),
        apiFetch<{ students: StudentRow[] }>('/teacher/students'),
      ]);
      setPhotos(phRes.photos || []);
      setStudents(stRes.students || []);
    } catch (e) {
      console.warn(e);
    }
  }, [activeSchool?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const pickAndUpload = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission Needed', 'Please allow photo library access to upload event photos.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      base64: true,
      quality: 0.55,
    });
    if (result.canceled || !result.assets[0]?.base64) return;
    const targetIds = students.slice(0, 1).map((s) => s.id);
    if (targetIds.length === 0) {
      Alert.alert('No Assigned Students', 'Assign a class first to tag students in photos.');
      return;
    }
    try {
      const dataUrl = `data:image/jpeg;base64,${result.assets[0].base64}`;
      await apiFetch('/teacher/event-photos', {
        method: 'POST',
        body: JSON.stringify({
          eventTitle: 'School Activity',
          eventDate: new Date().toISOString().slice(0, 10),
          imageUrl: dataUrl,
          studentIds: targetIds,
        }),
      });
      Alert.alert('Uploaded!', 'Photo shared privately with the tagged child’s parents only.');
      load();
    } catch (err) {
      Alert.alert('Upload Failed', err instanceof Error ? err.message : 'Unable to upload photo');
    }
  };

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
        <Text style={[styles.eyebrow, { color: brand.teal }]}>PRIVATE CHILD-ONLY GALLERY</Text>
        <Text style={styles.title}>Event Photos</Text>

        <TouchableOpacity
          style={[styles.uploadBtn, { backgroundColor: brand.teal }]}
          onPress={pickAndUpload}
          activeOpacity={0.85}
        >
          <Ionicons name="camera" size={20} color={COLORS.white} />
          <Text style={styles.uploadTxt}>Upload Event Photo</Text>
        </TouchableOpacity>

        {photos.length === 0 ? (
          <EmptyState
            icon="images-outline"
            title="No event photos yet"
            subtitle="Only tagged children's parents can view each photo you upload."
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
  uploadBtn: {
    height: 50,
    borderRadius: RADIUS.button,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  uploadTxt: { fontSize: 15, fontWeight: '700', color: COLORS.white },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { width: '48.3%', padding: 8, borderRadius: 16 },
  img: { width: '100%', height: 110, borderRadius: 10, backgroundColor: COLORS.bg },
  pTitle: { fontSize: 12.5, fontWeight: '700', color: COLORS.textDark, marginTop: 6 },
  pDate: { fontSize: 11, color: COLORS.textMuted },
});
