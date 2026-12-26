import React from 'react';
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS } from '../theme';

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Avatar({
  name,
  uri,
  size = 42,
  bg = COLORS.avatarBlue,
  textColor = COLORS.navy,
}: {
  name: string;
  uri?: string | null;
  size?: number;
  bg?: string;
  textColor?: string;
}) {
  const parts = (name || 'S').trim().split(/\s+/);
  const initials = ((parts[0]?.[0] || '') + (parts[1]?.[0] || parts[0]?.[1] || '')).toUpperCase();

  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: bg,
        }}
      />
    );
  }

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ fontSize: size * 0.34, fontWeight: '700', color: textColor }}>{initials}</Text>
    </View>
  );
}

export function PillButton({
  label,
  onPress,
  bg = COLORS.blue,
  color = COLORS.white,
  borderColor,
  icon,
  style,
}: {
  label: string;
  onPress: () => void;
  bg?: string;
  color?: string;
  borderColor?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  style?: ViewStyle;
}) {
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      style={[
        styles.pillBtn,
        {
          backgroundColor: bg,
          borderColor: borderColor || (bg === COLORS.white ? COLORS.border : 'transparent'),
          borderWidth: borderColor || bg === COLORS.white ? 1 : 0,
        },
        style,
      ]}
    >
      {icon && <Ionicons name={icon} size={14} color={color} style={{ marginRight: 5 }} />}
      <Text style={{ fontSize: 12, fontWeight: '600', color }}>{label}</Text>
    </TouchableOpacity>
  );
}

export function LoadingScreen({ text = 'Loading CampusNoa...' }: { text?: string }) {
  return (
    <View style={styles.loading}>
      <ActivityIndicator size="large" color={COLORS.navy} />
      <Text style={styles.loadingText}>{text}</Text>
    </View>
  );
}

export function EmptyState({
  icon = 'document-text-outline',
  title,
  subtitle,
}: {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
}) {
  return (
    <Card style={{ alignItems: 'center', paddingVertical: 28, paddingHorizontal: 18 }}>
      <Ionicons name={icon} size={32} color={COLORS.tabInactive} />
      <Text style={{ fontSize: 15, fontWeight: '700', color: COLORS.textDark, marginTop: 10 }}>
        {title}
      </Text>
      {subtitle ? (
        <Text
          style={{
            fontSize: 12.5,
            color: COLORS.textMuted,
            textAlign: 'center',
            marginTop: 4,
          }}
        >
          {subtitle}
        </Text>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
  },
  pillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    paddingHorizontal: 13,
    borderRadius: RADIUS.pill,
  },
  loading: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
});
