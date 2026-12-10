import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { BackHandler, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/button';
import { LoadingState, MessageState } from '@/components/ui/states';
import { api, money } from '@/lib/api';
import { formatDate, formatSlot } from '@/lib/format';
import { goToTab } from '@/lib/navigation';
import { awaitingStartOtp } from '@/lib/booking-progress';
import { ServiceOtpCard } from '@/components/service-otp-card';
import { tr } from '@/i18n';
import { colors, radius, spacing, typography } from '@/theme/tokens';

export default function BookingSuccessScreen() {
  // Back from a confirmed booking goes to Orders, never back into the finished booking steps.
  useFocusEffect(useCallback(() => { const subscription = BackHandler.addEventListener('hardwareBackPress', () => { goToTab('/(tabs)/bookings'); return true; }); return () => subscription.remove(); }, []));
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>(); const query = useQuery({ queryKey: ['booking', bookingId], queryFn: () => api.bookings.get(bookingId!), enabled: Boolean(bookingId) });
  if (query.isLoading) return <SafeAreaView style={styles.safe}><LoadingState /></SafeAreaView>;
  if (query.isError || !query.data) return <SafeAreaView style={styles.safe}><MessageState title={tr('Couldn’t confirm booking')} message={query.error?.message ?? tr('Please check My Bookings.')} actionLabel={tr('Open bookings')} onAction={() => goToTab('/(tabs)/bookings')} /></SafeAreaView>;
  const booking = query.data; return <SafeAreaView style={styles.safe}><ScrollView contentContainerStyle={styles.content}><View style={styles.icon}><Ionicons name="checkmark" size={62} color={colors.white} /></View><Text style={styles.title}>{tr('Booking confirmed')}</Text><Text style={styles.body}>{tr('Payment received. We’ll assign a verified technician and keep you updated.')}</Text><View style={styles.card}><Text style={styles.number}>{booking.booking_number}</Text><Text style={styles.service}>{booking.service.name}</Text>{booking.package ? <Text style={styles.detail}>{booking.package.name}</Text> : null}<Text style={styles.detail}>{formatDate(booking.service_date)} · {formatSlot(booking.time_slot.start_time, booking.time_slot.end_time)}</Text><Text style={styles.advance}>{tr('Advance paid: {amount}', { amount: money(booking.advance_paid) })}</Text></View>{awaitingStartOtp(booking) ? <View style={styles.otp}><ServiceOtpCard bookingId={booking.id} active={false} note={tr('You can also find this in your booking')} /></View> : null}</ScrollView><View style={styles.actions}><Button onPress={() => { goToTab('/(tabs)/bookings'); router.push({ pathname: '/booking/[id]', params: { id: booking.id } }); }}>{tr('View booking')}</Button><Button variant="secondary" onPress={() => goToTab('/(tabs)')}>{tr('Back to home')}</Button></View></SafeAreaView>;
}
const styles = StyleSheet.create({ safe: { flex: 1, padding: spacing.lg, backgroundColor: colors.background }, content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, paddingVertical: spacing.lg }, otp: { alignSelf: 'stretch' }, icon: { width: 112, height: 112, borderRadius: 56, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.success }, title: { color: colors.heading, fontFamily: typography.extrabold, fontSize: 30, textAlign: 'center' }, body: { color: colors.body, fontFamily: typography.regular, fontSize: 15, textAlign: 'center', lineHeight: 22 }, card: { alignSelf: 'stretch', alignItems: 'center', gap: spacing.sm, padding: spacing.xl, marginTop: spacing.lg, backgroundColor: colors.white, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border }, number: { color: colors.primary, fontFamily: typography.extrabold, fontSize: 12 }, service: { color: colors.heading, fontFamily: typography.bold, fontSize: 19, textAlign: 'center' }, detail: { color: colors.body, fontFamily: typography.medium, fontSize: 13 }, advance: { color: colors.success, fontFamily: typography.bold, fontSize: 14 }, actions: { gap: spacing.sm } });
