import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../lib/auth';
import { COLORS, RADIUS } from '../theme';

const SHOW_DEMO = __DEV__ || process.env.EXPO_PUBLIC_DEMO_MODE === 'true';

const DEMO_ACCOUNTS = [
  { label: 'Principal', email: 'admin.bhopal@campusnoa.edu.in', pass: 'admin123', color: COLORS.navy },
  { label: 'Teacher', email: 'diksha.teacher@campusnoa.edu.in', pass: 'teacher123', color: COLORS.teal },
  { label: 'Parent', email: 'devendra.parent@campusnoa.edu.in', pass: 'parent123', color: COLORS.blue },
];

export function LoginScreen() {
  const { login } = useAuth();
  const [identifier, setIdentifier] = useState(SHOW_DEMO ? 'admin.bhopal@campusnoa.edu.in' : '');
  const [password, setPassword] = useState(SHOW_DEMO ? 'admin123' : '');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSignIn = async () => {
    if (!identifier.trim() || !password) {
      setError('Please enter your Email / Roll No. and password.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await login(identifier, password);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign in failed';
      setError(msg);
      Alert.alert('Sign In Error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Native Hero Brand Header */}
          <LinearGradient
            colors={[COLORS.navy, COLORS.teal]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.hero}
          >
            <View style={styles.logoWrap}>
              <Image
                source={require('../../assets/campusnoa-logo.png')}
                style={styles.logo}
                resizeMode="contain"
              />
            </View>
            <Text style={styles.heroTitle}>One Connected School App</Text>
            <Text style={styles.heroSub}>
              Principals, Teachers &amp; Parents — attendance, fees, report cards, and private child photos.
            </Text>
          </LinearGradient>

          {/* Login Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Welcome back</Text>
            <Text style={styles.cardSub}>Sign in with your school email, Roll No., or Staff ID.</Text>

            {error ? (
              <View style={styles.errBox}>
                <Ionicons name="alert-circle" size={16} color={COLORS.rose} />
                <Text style={styles.errText}>{error}</Text>
              </View>
            ) : null}

            <Text style={styles.label}>Email, Roll No., or Staff ID</Text>
            <View style={styles.inputRow}>
              <Ionicons name="mail-outline" size={18} color={COLORS.textMuted} />
              <TextInput
                value={identifier}
                onChangeText={setIdentifier}
                autoCapitalize="none"
                keyboardType="email-address"
                placeholder="name@campusnoa.edu.in"
                placeholderTextColor={COLORS.tabInactive}
                style={styles.input}
              />
            </View>

            <Text style={[styles.label, { marginTop: 14 }]}>Password</Text>
            <View style={styles.inputRow}>
              <Ionicons name="lock-closed-outline" size={18} color={COLORS.textMuted} />
              <TextInput
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPass}
                placeholder="Enter password"
                placeholderTextColor={COLORS.tabInactive}
                style={styles.input}
              />
              <TouchableOpacity onPress={() => setShowPass((v) => !v)} hitSlop={8}>
                <Ionicons
                  name={showPass ? 'eye-off-outline' : 'eye-outline'}
                  size={19}
                  color={COLORS.textMuted}
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleSignIn}
              disabled={submitting}
              style={styles.cta}
            >
              {submitting ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <>
                  <Text style={styles.ctaText}>Sign In to CampusNoa</Text>
                  <Ionicons name="arrow-forward" size={18} color={COLORS.white} />
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* Quick Demo Switcher (Dev / Demo Mode Only) */}
          {SHOW_DEMO && (
            <View style={styles.demoCard}>
              <Text style={styles.demoTitle}>QUICK DEMO ACCOUNTS</Text>
              <View style={styles.demoRow}>
                {DEMO_ACCOUNTS.map((d) => (
                  <TouchableOpacity
                    key={d.label}
                    activeOpacity={0.75}
                    onPress={() => {
                      setIdentifier(d.email);
                      setPassword(d.pass);
                      setError('');
                    }}
                    style={[styles.demoPill, { borderColor: d.color }]}
                  >
                    <View style={[styles.demoDot, { backgroundColor: d.color }]} />
                    <Text style={[styles.demoPillText, { color: d.color }]}>{d.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          <Text style={styles.footer}>© 2026 Kalvion Technologies Pvt. Ltd.</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { padding: 18, paddingBottom: 32 },
  hero: {
    borderRadius: 24,
    padding: 22,
    marginBottom: 16,
  },
  logoWrap: {
    backgroundColor: COLORS.white,
    alignSelf: 'flex-start',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 16,
  },
  logo: { width: 140, height: 34 },
  heroTitle: { fontSize: 24, fontWeight: '800', color: COLORS.white, letterSpacing: -0.4 },
  heroSub: { fontSize: 13, color: '#E0F2FE', marginTop: 6, lineHeight: 19 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.cardLg,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardTitle: { fontSize: 21, fontWeight: '800', color: COLORS.textDark },
  cardSub: { fontSize: 13, color: COLORS.textMuted, marginTop: 4, marginBottom: 16 },
  errBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.roseBg,
    borderRadius: 12,
    padding: 11,
    marginBottom: 14,
  },
  errText: { flex: 1, fontSize: 12.5, color: COLORS.rose, fontWeight: '600' },
  label: { fontSize: 12.5, fontWeight: '600', color: COLORS.textDark, marginBottom: 6 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.bg,
    borderRadius: 13,
    paddingHorizontal: 13,
    height: 48,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  input: { flex: 1, fontSize: 14.5, color: COLORS.textDark },
  cta: {
    marginTop: 20,
    backgroundColor: COLORS.navy,
    height: 50,
    borderRadius: RADIUS.button,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaText: { color: COLORS.white, fontSize: 15, fontWeight: '700' },
  demoCard: {
    marginTop: 16,
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  demoTitle: {
    fontSize: 10.5,
    fontWeight: '700',
    color: COLORS.textMuted,
    letterSpacing: 0.6,
    marginBottom: 10,
  },
  demoRow: { flexDirection: 'row', gap: 8 },
  demoPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: RADIUS.pill,
    borderWidth: 1.2,
    backgroundColor: COLORS.white,
  },
  demoDot: { width: 7, height: 7, borderRadius: 4 },
  demoPillText: { fontSize: 12.5, fontWeight: '700' },
  footer: {
    textAlign: 'center',
    marginTop: 20,
    fontSize: 11.5,
    color: COLORS.tabInactive,
  },
});
