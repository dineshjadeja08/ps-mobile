import { Ionicons } from '@expo/vector-icons';
import { useMutation } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { APPLIANCE_PHOTOS } from '@/components/category-art';
import { LegalConsent } from '@/components/legal-consent';
import { Button } from '@/components/ui/button';
import { requestFirebaseOtp } from '@/lib/firebase-phone-auth';
import { useKeyboardHeight } from '@/lib/keyboard';
import { tr } from '@/i18n';
import { colors, radius, spacing, typography } from '@/theme/tokens';

const ICONS = ['ac', 'washing-machine', 'refrigerator', 'tv'] as const;

/** Indian flag drawn in three stripes, shown before +91. */
export function IndiaFlag() {
  return <View style={styles.flag}><View style={[styles.stripe, { backgroundColor: '#FF9933' }]} /><View style={[styles.stripe, { backgroundColor: colors.white }]} /><View style={[styles.stripe, { backgroundColor: '#138808' }]} /></View>;
}

/**
 * Sign in and create account share one screen: a purple header, then a single mobile
 * number field. The header tucks away while the keyboard is open.
 */
export function PhoneAuthScreen({ mode }: { mode: 'login' | 'register' }) {
  const params = useLocalSearchParams<{ returnTo?: string }>();
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardHeight();
  const [phone, setPhone] = useState('');
  const [focused, setFocused] = useState(false);
  const [error, setError] = useState('');
  const valid = /^[6-9]\d{9}$/.test(phone);
  const send = useMutation({
    mutationFn: () => requestFirebaseOtp(`+91${phone}`),
    onSuccess: () => router.push({ pathname: '/verify-otp', params: { phone, returnTo: params.returnTo } }),
    onError: (failure: Error) => setError(failure.message),
  });
  const submit = () => { if (!valid) { setError(tr('Enter a valid 10-digit mobile number')); return; } setError(''); send.mutate(); };
  const register = mode === 'register';
  const back = router.canGoBack() ? () => router.back() : undefined;

  return <View style={styles.root}>
    {keyboard ? <SafeAreaView edges={['top']} style={styles.bar}>{back ? <Pressable accessibilityLabel={tr('Go back')} hitSlop={12} onPress={back}><Ionicons name="arrow-back" size={24} color={colors.heading} /></Pressable> : null}</SafeAreaView>
      : <View style={[styles.hero, { paddingTop: insets.top + spacing.md }]}>
        <View style={styles.heroTop}>
          {back ? <Pressable accessibilityLabel={tr('Go back')} hitSlop={12} onPress={back}><Ionicons name="arrow-back" size={24} color={colors.white} /></Pressable> : null}
          <Image source={require('../../assets/images/splash-icon.png')} contentFit="contain" style={styles.logo} />
        </View>
        <Text accessibilityRole="header" style={styles.heroTitle}>{register ? tr('Create your account') : tr('Home appliance experts\nat your doorstep')}</Text>
        <Text style={styles.heroText}>{register ? tr('Book trusted home services in a minute') : tr('AC, washing machine, fridge, TV and more')}</Text>
        {register ? null : <View style={styles.icons}>{ICONS.map((key) => <Image key={key} source={APPLIANCE_PHOTOS[key]} contentFit="contain" style={styles.icon} />)}</View>}
      </View>}
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.body, { paddingBottom: (keyboard || insets.bottom) + spacing.lg }]}>
      <Text style={styles.title}>{register ? tr('Sign up with your mobile number') : tr('Log in or sign up')}</Text>
      <Text style={styles.text}>{tr('We’ll send a 6-digit code to verify your number.')}</Text>
      <Text style={styles.label}>{tr('Mobile number')}</Text>
      <View style={[styles.input, focused && styles.inputFocused, Boolean(error) && styles.inputError]}>
        <View style={styles.prefix}><IndiaFlag /><Text style={styles.prefixText}>+91</Text></View>
        <TextInput value={phone} onChangeText={(value) => { setPhone(value.replace(/\D/g, '').slice(0, 10)); setError(''); }} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} onSubmitEditing={submit}
          keyboardType="phone-pad" textContentType="telephoneNumber" autoComplete="tel" maxLength={10} placeholder={tr('Enter mobile number')} placeholderTextColor={colors.muted} accessibilityLabel={tr('Mobile number')} style={styles.field} />
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Button disabled={!valid} loading={send.isPending} onPress={submit} style={styles.button}>{register ? tr('Create account') : tr('Continue')}</Button>
      {register || keyboard ? null : <View style={styles.trust}>
        <Trust icon="shield-checkmark-outline" label={tr('Verified pros')} />
        <Trust icon="pricetag-outline" label={tr('Clear prices')} />
        <Trust icon="time-outline" label={tr('On-time')} />
      </View>}
      <LegalConsent />
      {keyboard ? null : <Text style={styles.switch} onPress={() => (register ? router.replace({ pathname: '/login', params: { returnTo: params.returnTo } }) : router.replace({ pathname: '/register', params: { returnTo: params.returnTo } }))}>
        {register ? tr('Already have an account?') : tr('New to Purple Squad?')} <Text style={styles.switchAction}>{register ? tr('Log in') : tr('Create account')}</Text>
      </Text>}
    </ScrollView>
  </View>;
}

function Trust({ icon, label }: { icon: keyof typeof Ionicons.glyphMap; label: string }) {
  return <View style={styles.trustItem}><Ionicons name={icon} size={14} color={colors.primary} /><Text style={styles.trustText}>{label}</Text></View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  bar: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xs },
  hero: { paddingHorizontal: spacing.xl, paddingBottom: spacing.xl, borderBottomLeftRadius: 26, borderBottomRightRadius: 26, backgroundColor: colors.primary },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  logo: { width: 52, height: 52 },
  heroTitle: { marginTop: spacing.md, color: colors.white, fontFamily: typography.bold, fontSize: 25, lineHeight: 31 },
  heroText: { marginTop: 6, color: 'rgba(255,255,255,0.85)', fontFamily: typography.regular, fontSize: 14 },
  icons: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
  icon: { width: 52, height: 52, padding: 4, borderRadius: radius.button, backgroundColor: colors.white },
  body: { flexGrow: 1, paddingHorizontal: spacing.xl, paddingTop: spacing.xl },
  title: { color: colors.heading, fontFamily: typography.bold, fontSize: 24 },
  text: { marginTop: 4, color: colors.body, fontFamily: typography.regular, fontSize: 14, lineHeight: 20 },
  label: { marginTop: spacing.xl, marginBottom: spacing.sm, color: colors.heading, fontFamily: typography.medium, fontSize: 13 },
  input: { minHeight: 54, flexDirection: 'row', alignItems: 'center', borderRadius: radius.button, borderWidth: 1.5, borderColor: '#DCDCE0', backgroundColor: colors.white },
  inputFocused: { borderColor: colors.primary },
  inputError: { borderColor: colors.danger },
  prefix: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: spacing.md, borderRightWidth: 1, borderColor: colors.border },
  prefixText: { color: colors.heading, fontFamily: typography.medium, fontSize: 16 },
  flag: { width: 20, height: 14, overflow: 'hidden', borderRadius: 2, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  stripe: { flex: 1 },
  field: { flex: 1, paddingHorizontal: spacing.md, color: colors.heading, fontFamily: typography.regular, fontSize: 17, letterSpacing: 0.5 },
  error: { marginTop: spacing.sm, color: colors.danger, fontFamily: typography.medium, fontSize: 13 },
  button: { marginTop: spacing.xl, marginBottom: spacing.md },
  trust: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.md },
  trustItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  trustText: { color: colors.body, fontFamily: typography.regular, fontSize: 12 },
  switch: { marginTop: 'auto', paddingTop: spacing.xl, color: colors.body, fontFamily: typography.regular, fontSize: 14, textAlign: 'center' },
  switchAction: { color: colors.primary, fontFamily: typography.medium },
});
