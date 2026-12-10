import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Alert, Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Line } from '@/components/payment-summary';
import { BUSINESS } from '@/content/legal';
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
  const address = [booking.address_snapshot.label, booking.address_snapshot.address_line_1, booking.address_snapshot.city, booking.address_snapshot.postal_code].filter(Boolean).join(' · ');
  const askCancel = () => Alert.alert(tr('Cancel this booking?'), tr('Any refund will follow our cancellation policy.'), [{ text: tr('Keep booking'), style: 'cancel' }, { text: tr('Cancel booking'), style: 'destructive', onPress: () => cancel.mutate() }]);
  return <Screen refreshing={query.isRefetching} onRefresh={() => { void query.refetch(); void client.invalidateQueries({ queryKey: ['booking-otp', id] }); }}>
    <Stack.Screen options={{ title: booking.service.name }} />
    <View style={styles.itemRow}><View style={styles.itemCopy}><Text style={styles.itemName}>1.  {booking.service.name}{booking.quantity > 1 ? ` × ${booking.quantity}` : ''}</Text>{booking.package ? <Text style={styles.itemPackage}>{booking.package.name}</Text> : null}</View><Text style={styles.itemPrice}>{money(booking.total_amount)}</Text></View>
    <View style={styles.statusRow}><Text style={[styles.statusPill, ENDED.includes(booking.booking_status) && styles.statusEnded]}>{(progressLabel(booking) ?? bookingStatusLabel(booking.booking_status)).toUpperCase()}</Text><Text style={styles.payment}>{tr('Payment: {status}', { status: paymentStatusLabel(booking.payment_status) })}</Text></View>
    {awaitingStartOtp(booking) ? <ServiceOtpCard bookingId={booking.id} active /> : booking.booking_status === 'IN_PROGRESS' ? <ServiceStartedNotice /> : null}
    {booking.technician && !ENDED.includes(booking.booking_status) ? <TechnicianCard technician={booking.technician} /> : booking.booking_status === 'TECHNICIAN_ASSIGNED' ? <View style={styles.note}><Text style={styles.noteText}>{tr('A verified technician has been assigned to your booking. Call us if you need to reach them.')}</Text></View> : null}
    {!['PENDING_PAYMENT','PAYMENT_FAILED'].includes(booking.booking_status) ? <Timeline booking={booking} /> : null}

    <View style={styles.section}><Text style={styles.sectionTitle}>{tr('Booking Details')}</Text>
      <Detail text={`#${booking.booking_number}`} />
      <Detail text={bookingStatusLabel(booking.booking_status)} />
      <Detail text={booking.contact_phone} />
      <Detail text={address} />
      <Detail text={tr('Scheduled on {when}', { when: `${formatDate(booking.service_date)}, ${formatSlot(booking.time_slot.start_time, booking.time_slot.end_time)}` })} />
    </View>

    <View style={styles.section}><Text style={styles.sectionTitle}>{tr('Payment Summary')}</Text>
      <Line label={tr('Total')} value={money(booking.total_amount)} strong />
      <Line label={tr('Advance paid')} value={money(booking.advance_paid)} />
      <Line label={tr('Balance due')} value={money(booking.balance_due)} />
      {Number(booking.balance_due) > 0 && booking.payment_status !== 'UNPAID' ? <Text style={styles.small}>{tr('The remaining balance is collected after your service is completed.')}</Text> : null}
    </View>
    {payable ? <Button onPress={() => router.push({ pathname: '/book/pay/[bookingId]', params: { bookingId: booking.id } })}>{tr('Pay advance')}</Button> : null}

    <View style={styles.section}>
      <Pressable onPress={() => void Linking.openURL(BUSINESS.phoneUri)} style={styles.help}><Ionicons name="call-outline" size={18} color={colors.heading} /><Text style={styles.helpText}>{tr('Get Help')}</Text></Pressable>
      <Pressable onPress={() => void Linking.openURL('https://wa.me/917676076361')} style={styles.help}><Ionicons name="logo-whatsapp" size={18} color={colors.heading} /><Text style={styles.helpText}>{tr('Chat with us on WhatsApp')}</Text></Pressable>
    </View>

    <View style={styles.guide}><Text style={styles.guideTitle}>✓ {tr('Booking Safety Guide')}</Text><Text style={styles.guideText}>{tr('Follow a few simple steps to ensure service quality, support, and accountability.')}</Text></View>
    <View style={styles.section}><Text style={styles.sectionTitle}>{tr('Our Purple Pros work hard')}</Text><Text style={styles.small}>{tr('Your small gestures make a difference')}</Text>
      <Text style={styles.bullet}>• {tr('Greet them with a friendly smile')}</Text>
      <Text style={styles.bullet}>• {tr('Offer a refreshing glass of water')}</Text>
      <Text style={styles.bullet}>• {tr('Ensure they have access to washroom')}</Text>
    </View>

    {booking.booking_status === 'COMPLETED' ? <View style={styles.card}><Text style={styles.sectionTitle}>{tr('Rate your service')}</Text><View style={styles.stars}>{[1,2,3,4,5].map((value) => <Ionicons key={value} onPress={() => setRating(value)} name={value <= rating ? 'star' : 'star-outline'} size={32} color="#F5A524" />)}</View><TextInput value={comment} onChangeText={setComment} multiline placeholder={tr('Tell us what went well')} placeholderTextColor={colors.muted} style={styles.textarea} /><Button loading={review.isPending} disabled={!comment.trim()} onPress={() => review.mutate()}>{tr('Submit review')}</Button>{review.isSuccess ? <Text style={styles.success}>{tr('Thank you. Your review was submitted.')}</Text> : null}{review.error ? <Text style={styles.error}>{review.error.message}</Text> : null}</View> : null}

    {cancelStatus && !cancellable ? <Text style={styles.small}>{tr('Cancellation in the app is available for 1 hour after booking. Please contact support for help with this booking.')}</Text> : null}
    {cancellable ? <View style={styles.cancelBlock}><Pressable disabled={cancel.isPending} onPress={askCancel} style={styles.cancel}><Ionicons name="close" size={18} color={colors.heading} /><Text style={styles.cancelText}>{cancel.isPending ? tr('Cancelling…') : tr('Cancel the booking')}</Text></Pressable><Text style={styles.small}>{tr('You can cancel this booking until {time}.', { time: new Date(cancelDeadline).toLocaleTimeString(dateLocale(), { hour: 'numeric', minute: '2-digit' }) })}</Text></View> : null}
    {cancel.error ? <Text style={styles.error}>{cancel.error.message}</Text> : null}
  </Screen>;
}
const ENDED = ['CANCELLED', 'REFUND_PENDING', 'REFUNDED'];
/** "Thu 22 Oct, 10:12 AM", or just "10:12 AM" when on the same day as the step above. */
function stamp(iso: string | null | undefined, previous: string | null) {
  if (!iso) return '';
  const date = new Date(iso);
  const time = date.toLocaleTimeString(dateLocale(), { hour: 'numeric', minute: '2-digit' });
  if (previous && new Date(previous).toDateString() === date.toDateString()) return time;
  return `${date.toLocaleDateString(dateLocale(), { weekday: 'short', day: 'numeric', month: 'short' })}, ${time}`;
}
/** Vertical order timeline with the time of each step, like delivery-tracking apps. */
function Timeline({ booking }: { booking: Booking }) {
  const reached = (status: string) => booking.status_history.find((item) => item.to_status === status)?.created_at ?? null;
  const technician = booking.technician;
  if (ENDED.includes(booking.booking_status)) {
    const steps: TimelineStep[] = [
      { label: tr('Booked'), at: booking.confirmed_at ?? booking.created_at, state: 'done' },
      { label: tr('Cancelled'), at: booking.cancelled_at ?? reached('CANCELLED'), state: 'cancelled', note: booking.booking_status === 'REFUND_PENDING' ? tr('Refund in progress') : booking.booking_status === 'REFUNDED' ? tr('Refunded') : '' },
    ];
    return <TimelineList steps={steps} />;
  }
  const done = progressDone(booking);
  const times = [booking.confirmed_at ?? booking.created_at, reached('TECHNICIAN_ASSIGNED'), booking.accepted_at, reached('TECHNICIAN_EN_ROUTE'), booking.arrived_at, reached('IN_PROGRESS'), booking.completed_at ?? reached('COMPLETED')];
  const notes = [
    Number(booking.advance_paid) > 0 ? tr('Advance {amount} paid', { amount: money(booking.advance_paid) }) : '',
    technician ? [technician.name, Number(technician.average_rating) > 0 ? `★ ${Number(technician.average_rating).toFixed(1)}` : ''].filter(Boolean).join(' · ') : '',
    '',
    tr('Arriving for your {slot} slot', { slot: formatSlot(booking.time_slot.start_time, booking.time_slot.end_time) }),
    '',
    awaitingStartOtp(booking) ? tr('Share your service OTP when they arrive') : '',
    '',
  ];
  const current = done.findIndex((value) => !value);
  // Notes show on done and current steps; the OTP reminder also shows ahead of time.
  const steps: TimelineStep[] = PROGRESS_STEPS.map((label, index) => ({ label: tr(label), at: done[index] ? times[index] : null, note: done[index] || index === current || index === 5 ? notes[index] : '', state: done[index] ? 'done' : index === current ? 'current' : 'next' }));
  return <TimelineList steps={steps} />;
}
type TimelineStep = { label: string; at: string | null; note?: string; state: 'done' | 'current' | 'next' | 'cancelled' };
function TimelineList({ steps }: { steps: TimelineStep[] }) {
  // Each time is shown in full unless it is on the same day as the last step with a time.
  const times = steps.map((step, index) => stamp(step.at, steps.slice(0, index).reverse().find((item) => item.at)?.at ?? null));
  return <View style={styles.section}><Text style={styles.sectionTitle}>{tr('Order status')}</Text><View>{steps.map((step, index) => {
    const last = index === steps.length - 1; const time = times[index];
    const active = step.state !== 'next';
    return <View key={step.label} style={styles.tlRow}>
      <View style={styles.tlRail}>
        <View style={[styles.tlDot, step.state === 'done' && styles.tlDone, step.state === 'current' && styles.tlCurrent, step.state === 'cancelled' && styles.tlCancelled]}>{step.state === 'done' ? <Ionicons name="checkmark" size={10} color={colors.white} /> : step.state === 'cancelled' ? <Ionicons name="close" size={11} color={colors.white} /> : null}</View>
        {last ? null : <View style={[styles.tlLine, step.state === 'done' && styles.tlLineDone]} />}
      </View>
      <View style={styles.tlCopy}>
        <View style={styles.tlHead}><Text style={[styles.tlLabel, active && styles.tlLabelActive, step.state === 'cancelled' && styles.tlLabelCancelled]}>{step.label}</Text>{time ? <Text style={styles.tlTime}>{time}</Text> : null}</View>
        {step.note ? <Text style={styles.tlNote}>{step.note}</Text> : null}
      </View>
    </View>;
  })}</View></View>;
}
function Detail({ text }: { text: string }) { return <Text style={styles.detail}>•  {text}</Text>; }
const styles = StyleSheet.create({
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  itemCopy: { flex: 1, gap: 2 },
  itemPackage: { paddingLeft: 22, color: colors.body, fontFamily: typography.regular, fontSize: 14 },
  itemName: { color: colors.heading, fontFamily: typography.medium, fontSize: 16 },
  itemPrice: { color: colors.heading, fontFamily: typography.bold, fontSize: 16 },
  statusRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.sm },
  statusPill: { overflow: 'hidden', paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, color: colors.success, backgroundColor: colors.successSoft, fontFamily: typography.medium, fontSize: 11 },
  statusEnded: { color: colors.danger, backgroundColor: colors.dangerSoft },
  payment: { color: colors.body, fontFamily: typography.regular, fontSize: 13 },
  note: { padding: spacing.lg, borderRadius: radius.card, backgroundColor: colors.primarySoft },
  noteText: { color: colors.heading, fontFamily: typography.regular, fontSize: 13, lineHeight: 19 },
  card: { gap: spacing.md, padding: spacing.lg, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  section: { gap: spacing.md },
  sectionTitle: { color: colors.heading, fontFamily: typography.bold, fontSize: 18 },
  detail: { color: colors.body, fontFamily: typography.regular, fontSize: 14, lineHeight: 20 },
  small: { color: colors.body, fontFamily: typography.regular, fontSize: 13, lineHeight: 19 },
  help: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm },
  helpText: { color: colors.heading, fontFamily: typography.medium, fontSize: 15 },
  guide: { gap: 4, padding: spacing.lg, borderRadius: radius.card, backgroundColor: '#F2F6FA' },
  guideTitle: { color: colors.heading, fontFamily: typography.bold, fontSize: 16 },
  guideText: { color: colors.body, fontFamily: typography.regular, fontSize: 13, lineHeight: 19 },
  bullet: { color: colors.heading, fontFamily: typography.regular, fontSize: 14 },
  tlRow: { flexDirection: 'row', gap: spacing.md },
  tlRail: { width: 20, alignItems: 'center' },
  tlDot: { width: 16, height: 16, alignItems: 'center', justifyContent: 'center', borderRadius: 8, borderWidth: 2, borderColor: '#D6D3DE', backgroundColor: colors.white },
  tlDone: { borderColor: colors.primary, backgroundColor: colors.primary },
  tlCurrent: { width: 20, height: 20, borderRadius: 10, borderWidth: 5, borderColor: '#D9CCFB', backgroundColor: colors.primary },
  tlCancelled: { borderColor: colors.danger, backgroundColor: colors.danger },
  tlLine: { flex: 1, width: 2, minHeight: 18, marginVertical: 2, backgroundColor: '#E2DFEA' },
  tlLineDone: { backgroundColor: colors.primary },
  tlCopy: { flex: 1, paddingBottom: spacing.lg },
  tlHead: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  tlLabel: { flexShrink: 1, color: colors.muted, fontFamily: typography.regular, fontSize: 15 },
  tlLabelActive: { color: colors.heading, fontFamily: typography.medium },
  tlLabelCancelled: { color: colors.danger },
  tlTime: { color: colors.muted, fontFamily: typography.regular, fontSize: 12 },
  tlNote: { marginTop: 2, color: colors.body, fontFamily: typography.regular, fontSize: 13, lineHeight: 18 },
  stars: { flexDirection: 'row', gap: spacing.sm },
  textarea: { minHeight: 90, padding: spacing.md, borderWidth: 1, borderColor: colors.border, borderRadius: radius.button, color: colors.heading, fontFamily: typography.regular, fontSize: 15, textAlignVertical: 'top' },
  cancelBlock: { gap: 4 },
  cancel: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm },
  cancelText: { color: colors.heading, fontFamily: typography.medium, fontSize: 15 },
  error: { color: colors.danger, fontFamily: typography.medium, fontSize: 13 },
  success: { color: colors.success, fontFamily: typography.medium, fontSize: 13 },
});
