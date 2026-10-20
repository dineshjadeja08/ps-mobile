import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Alert, Linking, StyleSheet, Text, TextInput, View } from 'react-native';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { LoadingState, MessageState } from '@/components/ui/states';
import { api, money } from '@/lib/api';
import { maybeAskForStoreRating } from '@/lib/store-rating';
import { awaitingStartOtp, progressDone, progressLabel, PROGRESS_STEPS } from '@/lib/booking-progress';
import { ServiceOtpCard, ServiceStartedNotice } from '@/components/service-otp-card';
import { TechnicianCard } from '@/components/technician-card';
import { dateLocale, bookingStatusLabel, formatDate, formatSlot, paymentStatusLabel } from '@/lib/format';
import { tr } from '@/i18n';
import { colors, radius, spacing, typography } from '@/theme/tokens';
import type { Booking } from '@/types/api';

/** Customers can cancel in the app only during the first hour after booking. */
const CANCEL_WINDOW_MS = 60 * 60 * 1000;
/** Statuses where the job is still moving, so the screen keeps itself up to date. */
const LIVE_STATUSES = ['CONFIRMED', 'TECHNICIAN_ASSIGNED', 'TECHNICIAN_EN_ROUTE', 'IN_PROGRESS'];
export default function BookingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(); const client = useQueryClient(); const [rating, setRating] = useState(5); const [comment, setComment] = useState('');
  // Re-check the cancellation window every 30 seconds while the screen is open.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 30_000); return () => clearInterval(timer); }, []);
  const query = useQuery({ queryKey: ['booking', id], queryFn: () => api.bookings.get(id!), enabled: Boolean(id), refetchInterval: (current) => (current.state.data && LIVE_STATUSES.includes(current.state.data.booking_status) ? 30_000 : false) });
  const cancel = useMutation({ mutationFn: () => api.bookings.cancel(id!), onSuccess: (value) => { client.setQueryData(['booking', id], value); void client.invalidateQueries({ queryKey: ['bookings'] }); } });
  const review = useMutation({ mutationFn: () => api.reviews.create(id!, rating, comment.trim()), onSuccess: () => { setComment(''); void maybeAskForStoreRating(rating); } });
  if (query.isLoading) return <Screen><LoadingState label={tr('Loading booking…')} /></Screen>;
  if (query.isError || !query.data) return <Screen><MessageState title={tr('Couldn’t load booking')} message={query.error?.message ?? tr('Booking not found.')} actionLabel={tr('Retry')} onAction={() => void query.refetch()} /></Screen>;
  const booking = query.data; const cancelDeadline = new Date(booking.created_at).getTime() + CANCEL_WINDOW_MS; const cancelStatus = ['PENDING_PAYMENT','CONFIRMED','TECHNICIAN_ASSIGNED'].includes(booking.booking_status); const cancellable = cancelStatus && now < cancelDeadline; const payable = booking.booking_status === 'PENDING_PAYMENT' && booking.payment_status === 'UNPAID';
  return <Screen title={booking.service.name} subtitle={booking.booking_number} refreshing={query.isRefetching} onRefresh={() => { void query.refetch(); void client.invalidateQueries({ queryKey: ['booking-otp', id] }); }}>
    <View style={styles.statusCard}><Text style={styles.status}>{progressLabel(booking) ?? bookingStatusLabel(booking.booking_status)}</Text><Text style={styles.payment}>{tr('Payment: {status}', { status: paymentStatusLabel(booking.payment_status) })}</Text></View>
    {!['PENDING_PAYMENT','PAYMENT_FAILED','CANCELLED','REFUND_PENDING','REFUNDED'].includes(booking.booking_status) ? <Stepper booking={booking} /> : null}
    {awaitingStartOtp(booking) ? <ServiceOtpCard bookingId={booking.id} active /> : booking.booking_status === 'IN_PROGRESS' ? <ServiceStartedNotice /> : null}
    {booking.technician ? <TechnicianCard technician={booking.technician} /> : null}
    <View style={styles.card}><Row label={tr('Date')} value={formatDate(booking.service_date)} /><Row label={tr('Time')} value={formatSlot(booking.time_slot.start_time, booking.time_slot.end_time)} /><Row label={tr('Address')} value={`${booking.address_snapshot.address_line_1 ?? ''}, ${booking.address_snapshot.city ?? ''} — ${booking.address_snapshot.postal_code ?? ''}`} /><Row label={tr('Contact')} value={booking.contact_phone} /></View>
    <View style={styles.card}><Row label={tr('Total')} value={money(booking.total_amount)} /><Row label={tr('Advance paid')} value={money(booking.advance_paid)} /><Row label={tr('Balance due')} value={money(booking.balance_due)} /></View>
    {payable ? <Button onPress={() => router.push({ pathname: '/book/pay/[bookingId]', params: { bookingId: booking.id } })}>{tr('Pay advance')}</Button> : null}
    {Number(booking.balance_due) > 0 && booking.payment_status !== 'UNPAID' ? <View style={styles.info}><Text style={styles.infoTitle}>{tr('Balance payment')}</Text><Text style={styles.infoBody}>{tr('The remaining balance is collected after your service is completed.')}</Text></View> : null}
    {booking.booking_status === 'TECHNICIAN_ASSIGNED' && !booking.technician ? <View style={styles.info}><Text style={styles.infoTitle}>{tr('Technician assigned')}</Text><Text style={styles.infoBody}>{tr('A verified technician has been assigned to your booking. Call us if you need to reach them.')}</Text><Button variant="secondary" onPress={() => void Linking.openURL('tel:+917676076361')}>{tr('Call support')}</Button></View> : null}
    {cancellable ? <Text style={styles.cancelNote}>{tr('You can cancel this booking until {time}.', { time: new Date(cancelDeadline).toLocaleTimeString(dateLocale(), { hour: 'numeric', minute: '2-digit' }) })}</Text> : null}
    {cancelStatus && !cancellable ? <View style={styles.info}><Text style={styles.infoTitle}>{tr('Need to cancel?')}</Text><Text style={styles.infoBody}>{tr('Cancellation in the app is available for 1 hour after booking. Please contact support for help with this booking.')}</Text><Button variant="secondary" onPress={() => void Linking.openURL('tel:+917676076361')}>{tr('Call support')}</Button></View> : null}
    {cancellable ? <Button variant="danger" loading={cancel.isPending} onPress={() => Alert.alert(tr('Cancel this booking?'), tr('Any refund will follow our cancellation policy.'), [{ text: tr('Keep booking'), style: 'cancel' }, { text: tr('Cancel booking'), style: 'destructive', onPress: () => cancel.mutate() }])}>{tr('Cancel booking')}</Button> : null}
    {cancel.error ? <Text style={styles.error}>{cancel.error.message}</Text> : null}
    {booking.booking_status === 'COMPLETED' ? <View style={styles.card}><Text style={styles.sectionTitle}>{tr('Rate your service')}</Text><View style={styles.stars}>{[1,2,3,4,5].map((value) => <Ionicons key={value} onPress={() => setRating(value)} name={value <= rating ? 'star' : 'star-outline'} size={32} color="#D97706" />)}</View><TextInput value={comment} onChangeText={setComment} multiline placeholder={tr('Tell us what went well')} placeholderTextColor="#8A8597" style={styles.textarea} /><Button loading={review.isPending} disabled={!comment.trim()} onPress={() => review.mutate()}>{tr('Submit review')}</Button>{review.isSuccess ? <Text style={styles.success}>{tr('Thank you. Your review was submitted.')}</Text> : null}{review.error ? <Text style={styles.error}>{review.error.message}</Text> : null}</View> : null}
  </Screen>;
}
function Stepper({ booking }: { booking: Booking }) {
  const done = progressDone(booking);
  return <View style={styles.card}>{PROGRESS_STEPS.map((step, index) => <View key={step} style={styles.step}><View style={[styles.dot, done[index] && styles.dotDone]}>{done[index] ? <Ionicons name="checkmark" size={10} color={colors.white} /> : null}</View><Text style={[styles.stepText, done[index] && styles.stepDone]}>{tr(step)}</Text></View>)}</View>;
}
function Row({ label, value }: { label: string; value: string }) { return <View style={styles.row}><Text style={styles.label}>{label}</Text><Text style={styles.value}>{value}</Text></View>; }
const styles = StyleSheet.create({ cancelNote: { color: colors.body, fontFamily: typography.medium, fontSize: 12, textAlign: 'center' }, statusCard: { padding: spacing.lg, gap: spacing.xs, borderRadius: radius.card, backgroundColor: colors.primary }, status: { color: colors.white, fontFamily: typography.extrabold, fontSize: 18 }, payment: { color: '#EDE9FE', fontFamily: typography.medium, fontSize: 12 }, card: { gap: spacing.md, padding: spacing.lg, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white }, row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.lg }, label: { color: colors.body, fontFamily: typography.medium, fontSize: 12 }, value: { flex: 1, color: colors.heading, fontFamily: typography.semibold, fontSize: 13, lineHeight: 19, textAlign: 'right' }, step: { minHeight: 34, flexDirection: 'row', alignItems: 'center', gap: spacing.md }, dot: { width: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.border }, dotDone: { backgroundColor: colors.primary }, stepText: { color: colors.body, fontFamily: typography.medium, fontSize: 12 }, stepDone: { color: colors.heading, fontFamily: typography.bold }, info: { gap: spacing.sm, padding: spacing.lg, borderRadius: radius.card, backgroundColor: colors.warningSoft }, infoTitle: { color: colors.heading, fontFamily: typography.bold, fontSize: 15 }, infoBody: { color: colors.body, fontFamily: typography.regular, fontSize: 13, lineHeight: 20 }, sectionTitle: { color: colors.heading, fontFamily: typography.bold, fontSize: 18 }, stars: { flexDirection: 'row', gap: spacing.sm }, textarea: { minHeight: 90, padding: spacing.md, borderWidth: 1, borderColor: colors.border, borderRadius: radius.button, color: colors.heading, fontFamily: typography.regular, fontSize: 16, textAlignVertical: 'top' }, error: { color: colors.danger, fontFamily: typography.semibold, fontSize: 13 }, success: { color: colors.success, fontFamily: typography.semibold, fontSize: 13 } });
