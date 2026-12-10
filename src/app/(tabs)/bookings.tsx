import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { MessageState } from '@/components/ui/states';
import { EmptyState } from '@/components/ui/empty-state';
import { RowSkeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';
import { ApplianceArt } from '@/components/category-art';
import { artKey } from '@/lib/catalogue';
import { useAuth } from '@/stores/auth';
import { bookingStatusLabel, formatDate, formatSlot } from '@/lib/format';
import { tr } from '@/i18n';
import { progressLabel } from '@/lib/booking-progress';
import type { Booking } from '@/types/api';
import { colors, radius, spacing, typography } from '@/theme/tokens';

export default function BookingsScreen() {
  const user = useAuth((state) => state.user);
  const bookings = useQuery({ queryKey: ['bookings'], queryFn: api.bookings.list, enabled: Boolean(user) });
  if (!user) return <Screen title={tr('My Orders')} subtitle={tr('Sign in to see upcoming visits, status updates and receipts.')}><Button onPress={() => router.push({ pathname: '/login', params: { returnTo: '/(tabs)/bookings' } })}>{tr('Sign in')}</Button></Screen>;
  return <Screen title={tr('My Orders')} refreshing={bookings.isRefetching} onRefresh={() => void bookings.refetch()}>
    {bookings.isLoading ? <RowSkeleton /> : bookings.isError ? <MessageState title={tr('Couldn’t load bookings')} message={bookings.error.message} actionLabel={tr('Retry')} onAction={() => void bookings.refetch()} /> : bookings.data?.results.length ? bookings.data.results.map((booking) => <OrderCard key={booking.id} booking={booking} />) : <EmptyState icon="cube" appliances={['tv', 'washing-machine']} title={tr('No bookings yet')} message={tr('Your upcoming and past services will show here.')} actionLabel={tr('Book a service')} onAction={() => router.push('/(tabs)')} />}
  </Screen>;
}

const CLOSED = ['COMPLETED', 'CLOSED', 'CANCELLED', 'REFUNDED', 'REFUND_PENDING', 'PAYMENT_FAILED'];
function OrderCard({ booking }: { booking: Booking }) {
  const closed = CLOSED.includes(booking.booking_status);
  const key = artKey(booking.service.category);
  return <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/booking/[id]', params: { id: booking.id } })} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
    <ApplianceArt appliance={key} size={28} style={styles.art} />
    <View style={styles.copy}>
      <Text numberOfLines={1} style={[styles.status, closed ? styles.statusClosed : styles.statusOpen]}>{(progressLabel(booking) ?? bookingStatusLabel(booking.booking_status)).toUpperCase()}</Text>
      <Text numberOfLines={1} style={styles.service}>{booking.service.name}</Text>
      {booking.package ? <Text numberOfLines={1} style={styles.metaText}>{booking.package.name}</Text> : null}
      <View style={styles.meta}><Ionicons name="person-outline" size={13} color={colors.body} /><Text numberOfLines={1} style={styles.metaText}>{booking.technician?.name || tr('Not yet assigned')}</Text></View>
      <View style={styles.meta}><Ionicons name="calendar-outline" size={13} color={colors.body} /><Text style={styles.metaText}>{formatDate(booking.service_date)} · {formatSlot(booking.time_slot.start_time, booking.time_slot.end_time)}</Text></View>
    </View>
    <Ionicons name="chevron-forward" size={20} color={colors.heading} />
  </Pressable>;
}
const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  pressed: { opacity: 0.7 },
  art: { width: 76, height: 76, borderRadius: radius.card, backgroundColor: colors.tile },
  copy: { flex: 1, minWidth: 0, gap: 4 },
  status: { alignSelf: 'flex-start', maxWidth: '100%', overflow: 'hidden', paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, fontFamily: typography.medium, fontSize: 11, letterSpacing: 0.3 },
  statusOpen: { color: colors.success, backgroundColor: colors.successSoft },
  statusClosed: { color: colors.primary, backgroundColor: colors.primarySoft },
  service: { color: colors.heading, fontFamily: typography.bold, fontSize: 16 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metaText: { flex: 1, color: colors.body, fontFamily: typography.regular, fontSize: 12 },
});
