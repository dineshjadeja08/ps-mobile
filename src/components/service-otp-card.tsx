import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { tr } from '@/i18n';
import { api } from '@/lib/api';
import { colors, radius, spacing, typography } from '@/theme/tokens';

/**
 * The 4-digit code the customer reads to the technician on arrival; the technician enters
 * it in the partner app to start the job. Refreshes every 30 seconds while `active`.
 */
export function ServiceOtpCard({ bookingId, active, note }: { bookingId: string; active: boolean; note?: string }) {
  const otp = useQuery({ queryKey: ['booking-otp', bookingId], queryFn: () => api.bookings.startOtp(bookingId), enabled: Boolean(bookingId), refetchInterval: active ? 30_000 : false });
  if (otp.data?.verified) return <ServiceStartedNotice />;
  return <View accessibilityLabel={tr('Your service OTP')} style={styles.card}>
    <View style={styles.heading}><Ionicons name="key-outline" size={18} color={colors.primary} /><Text style={styles.title}>{tr('Your service OTP')}</Text></View>
    {otp.isLoading ? <ActivityIndicator color={colors.primary} /> : otp.isError || !otp.data ? <Text style={styles.error}>{tr('Couldn’t load your OTP. Pull down to refresh.')}</Text>
      : <View accessible accessibilityLabel={otp.data.otp.split('').join(' ')} style={styles.digits}>{otp.data.otp.split('').map((digit, index) => <View key={index} style={styles.digitBox}><Text style={styles.digit}>{digit}</Text></View>)}</View>}
    <View style={styles.warning}><Ionicons name="shield-checkmark-outline" size={16} color={colors.warning} /><Text style={styles.warningText}>{tr('Share this code with the technician only when they arrive. Never share it on a call.')}</Text></View>
    {note ? <Text style={styles.note}>{note}</Text> : null}
  </View>;
}

export function ServiceStartedNotice() {
  return <View style={styles.started}><Ionicons name="checkmark-circle" size={22} color={colors.success} /><Text style={styles.startedText}>{tr('OTP verified, service started')}</Text></View>;
}

const styles = StyleSheet.create({
  card: { gap: spacing.md, padding: spacing.lg, borderRadius: radius.card, borderWidth: 1.5, borderColor: colors.primary, backgroundColor: colors.primarySoft },
  heading: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { color: colors.primary, fontFamily: typography.extrabold, fontSize: 16 },
  digits: { flexDirection: 'row', justifyContent: 'center', gap: spacing.md },
  digitBox: { width: 56, height: 64, alignItems: 'center', justifyContent: 'center', borderRadius: radius.button, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  digit: { color: colors.heading, fontFamily: typography.extrabold, fontSize: 32, letterSpacing: 1 },
  warning: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, padding: spacing.md, borderRadius: radius.button, backgroundColor: colors.warningSoft },
  warningText: { flex: 1, color: colors.heading, fontFamily: typography.medium, fontSize: 12.5, lineHeight: 18 },
  note: { color: colors.body, fontFamily: typography.medium, fontSize: 12, textAlign: 'center' },
  error: { color: colors.danger, fontFamily: typography.medium, fontSize: 13, textAlign: 'center' },
  started: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.lg, borderRadius: radius.card, backgroundColor: colors.successSoft },
  startedText: { flex: 1, color: colors.success, fontFamily: typography.bold, fontSize: 15 },
});
