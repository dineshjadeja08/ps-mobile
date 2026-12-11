import { useMutation } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { useKeyboardHeight } from '@/lib/keyboard';
import { finishAuth } from '@/lib/navigation';
import { clearFirebaseOtpState, confirmFirebaseOtp, requestFirebaseOtp } from '@/lib/firebase-phone-auth';
import { useAuth } from '@/stores/auth';
import { tr } from '@/i18n';
import { colors, radius, spacing, typography } from '@/theme/tokens';

export default function VerifyOtpScreen() {
  const params = useLocalSearchParams<{ phone: string; name?: string; returnTo?: string }>(); const acceptLogin = useAuth((state) => state.acceptLogin); const updateProfile = useAuth((state) => state.updateProfile); const [otp, setOtp] = useState(''); const [seconds, setSeconds] = useState(116); const input = useRef<TextInputInstance>(null); const navigation = useNavigation(); const keyboard = useKeyboardHeight();
  useEffect(() => { const timer = setInterval(() => setSeconds((value) => Math.max(0, value - 1)), 1000); return () => clearInterval(timer); }, []);
  const verify = useMutation({ mutationFn: async (code: string) => api.auth.firebase(await confirmFirebaseOtp(code)), onSuccess: async (response) => { clearFirebaseOtpState(); await acceptLogin(response); if (params.name) await updateProfile({ display_name: params.name, first_name: params.name.split(' ')[0] }); finishAuth(navigation.getState()?.routes ?? [], params.returnTo); } });
  const resend = useMutation({ mutationFn: () => requestFirebaseOtp(`+91${params.phone}`), onSuccess: () => setSeconds(116) });
  const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  return <SafeAreaView style={styles.safe}><View style={[styles.flex, { paddingBottom: keyboard || spacing.lg }]}>
    <Pressable accessibilityLabel={tr('Go back')} hitSlop={12} onPress={() => router.back()} style={styles.back}><Ionicons name="arrow-back" size={24} color={colors.heading} /></Pressable>
    <View style={styles.badge}><Ionicons name="chatbubble-ellipses-outline" size={26} color={colors.primary} /></View>
    <Text accessibilityRole="header" style={styles.title}>{tr('Enter verification code')}</Text>
    <Text style={styles.subtitle}>{tr('Sent by SMS to')} <Text style={styles.phone}>+91 {params.phone}</Text> · <Text onPress={() => router.back()} style={styles.edit}>{tr('Edit')}</Text></Text>
    <Pressable onPress={() => input.current?.focus()} style={styles.otpRow}>{[0,1,2,3,4,5].map((index) => <View key={index} style={[styles.cell, otp.length > index && styles.cellFilled, otp.length === index && styles.cellActive, Boolean(verify.error) && styles.cellError]}><Text style={styles.digit}>{otp[index] ?? ''}</Text></View>)}</Pressable>
    <TextInput ref={input} autoFocus value={otp} onChangeText={(value) => { const code = value.replace(/\D/g, '').slice(0, 6); setOtp(code); if (code.length === 6 && !verify.isPending) verify.mutate(code); }} keyboardType="number-pad" textContentType="oneTimeCode" autoComplete="sms-otp" style={styles.hidden} />
    {verify.error ? <Text style={styles.error}>{verify.error.message}</Text> : null}{resend.error ? <Text style={styles.error}>{resend.error.message}</Text> : null}
    <Pressable disabled={seconds > 0 || resend.isPending} onPress={() => resend.mutate()}><Text style={styles.resend}>{seconds ? <>{tr('Didn’t get it? Resend in')} <Text style={styles.timer}>{time}</Text></> : <Text style={styles.resendAction}>{tr('Resend code')}</Text>}</Text></Pressable>
    <Button loading={verify.isPending} disabled={otp.length !== 6} onPress={() => verify.mutate(otp)} style={styles.button}>{tr('Verify')}</Button>
    {keyboard ? null : <View style={styles.tip}><Ionicons name="lock-closed-outline" size={15} color={colors.body} /><Text style={styles.tipText}>{tr('The code is read automatically from SMS on most phones.')}</Text></View>}
  </View></SafeAreaView>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  flex: { flex: 1, paddingHorizontal: spacing.xl, paddingTop: spacing.md },
  back: { alignSelf: 'flex-start', paddingVertical: spacing.sm },
  badge: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center', marginTop: spacing.md, borderRadius: 16, backgroundColor: colors.primarySoft },
  title: { marginTop: spacing.lg, color: colors.heading, fontFamily: typography.bold, fontSize: 24 },
  subtitle: { marginTop: 6, color: colors.body, fontFamily: typography.regular, fontSize: 14, lineHeight: 20 },
  phone: { color: colors.heading, fontFamily: typography.bold },
  edit: { color: colors.primary, fontFamily: typography.medium },
  otpRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xl },
  cell: { flex: 1, height: 56, alignItems: 'center', justifyContent: 'center', borderRadius: radius.button, borderWidth: 1.5, borderColor: '#DCDCE0', backgroundColor: colors.white },
  cellFilled: { borderColor: colors.heading },
  cellActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  cellError: { borderColor: colors.danger },
  digit: { color: colors.heading, fontFamily: typography.bold, fontSize: 22 },
  hidden: { position: 'absolute', width: 1, height: 1, opacity: 0 },
  resend: { marginTop: spacing.lg, color: colors.muted, fontFamily: typography.regular, fontSize: 14 },
  timer: { color: colors.heading, fontFamily: typography.bold },
  resendAction: { color: colors.primary, fontFamily: typography.medium },
  error: { marginTop: spacing.md, color: colors.danger, fontFamily: typography.medium, fontSize: 13 },
  button: { marginTop: spacing.xl },
  tip: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: 'auto', padding: spacing.md, borderRadius: radius.button, backgroundColor: colors.primarySoft },
  tipText: { flex: 1, color: colors.body, fontFamily: typography.regular, fontSize: 12, lineHeight: 17 },
});
