import { Ionicons } from '@expo/vector-icons';
import { useMutation } from '@tanstack/react-query';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { EstimateNotes, PaymentSummary } from '@/components/payment-summary';
import { Screen } from '@/components/ui/screen';
import { api, isIdempotencyError, makeIdempotencyKey, money } from '@/lib/api';
import { useBookingDraft } from '@/stores/booking';
import { dateLocale, formatTime, hashText } from '@/lib/format';
import { tr } from '@/i18n';
import { colors, radius, spacing, typography } from '@/theme/tokens';

export default function ReviewScreen() {
  const draft = useBookingDraft(); const [problem, setProblem] = useState(draft.problemDescription); const [notes, setNotes] = useState(draft.customerNotes);
  const create = useMutation({
    mutationFn: async () => {
      const body = { service_id: draft.service!.id, address_id: draft.address!.id, slot_id: draft.slot!.id, problem_description: problem.trim(), customer_notes: notes.trim(), contact_phone: draft.address!.phone, quantity: draft.quantity };
      // The same request always sends the same key (safe retries); a changed request gets a new one.
      const key = `${draft.bookingKey}-${hashText(JSON.stringify(body))}`;
      try { return await api.bookings.create(body, key); } catch (error) {
        if (!isIdempotencyError(error)) throw error;
        return api.bookings.create(body, makeIdempotencyKey('booking'));
      }
    },
    onSuccess: (booking) => { draft.renewKey(); router.replace({ pathname: '/book/pay/[bookingId]', params: { bookingId: booking.id } }); },
  });
  if (!draft.service || !draft.address || !draft.slot) return <Redirect href="/(tabs)/categories" />;
  const { service, address, slot, quantity } = draft;
  const itemTotal = Number(service.effective_price) * quantity;
  const trainingFee = Number(service.training_fee) * (service.training_fee_per_unit ? quantity : 1);
  const total = itemTotal + trainingFee;
  const advance = service.advance_payment_type === 'PERCENTAGE' ? (total * Number(service.advance_payment_value)) / 100 : Math.min(Number(service.advance_amount), total);
  const when = `${new Date(`${draft.date}T12:00:00`).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' })}, ${formatTime(slot.start_time)}`;
  return <Screen bottom={<View style={styles.bottom}>
    <View style={styles.summaryLine}><Ionicons name="home-outline" size={15} color={colors.heading} /><Text numberOfLines={1} style={styles.summaryText}>{(address.label || tr('Home')).toUpperCase()} · {address.address_line_1}, {address.city} – {address.postal_code}</Text></View>
    <View style={styles.summaryLine}><Ionicons name="calendar-outline" size={15} color={colors.heading} /><Text style={styles.summaryText}>{tr('Scheduled on {when}', { when })}</Text></View>
    {create.error ? <Text style={styles.error}>{create.error.message}</Text> : null}
    <Button loading={create.isPending} onPress={() => create.mutate()}>{tr('Proceed to Book')}</Button>
  </View>}>
    <Text accessibilityRole="header" style={styles.title}>{service.name}</Text>
    <View style={styles.item}><Text style={styles.itemName}>{service.name}</Text><Text style={styles.itemQty}>× {quantity}</Text><Text style={styles.itemPrice}>{money(itemTotal)}</Text></View>
    <PaymentSummary itemTotal={itemTotal} trainingFee={trainingFee} total={total} advance={advance} />
    <EstimateNotes lines={[tr('Approximate estimate'), tr('Final estimation after inspection'), tr('Pay only the advance now; the balance after the service.')]} />
    <View style={styles.form}><Text style={styles.label}>{tr('Describe the problem (optional)')}</Text><TextInput value={problem} onChangeText={setProblem} multiline placeholder={tr('For example: AC is not cooling')} placeholderTextColor={colors.muted} style={styles.textarea} /><Text style={styles.label}>{tr('Notes for the technician (optional)')}</Text><TextInput value={notes} onChangeText={setNotes} multiline placeholder={tr('Parking, gate instructions, preferred contact…')} placeholderTextColor={colors.muted} style={styles.textarea} /></View>
  </Screen>;
}
const styles = StyleSheet.create({
  title: { color: colors.heading, fontFamily: typography.bold, fontSize: 22 },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  itemName: { flex: 1, color: colors.heading, fontFamily: typography.regular, fontSize: 15 },
  itemQty: { color: colors.body, fontFamily: typography.medium, fontSize: 14 },
  itemPrice: { color: colors.heading, fontFamily: typography.bold, fontSize: 15 },
  form: { gap: spacing.sm },
  label: { marginTop: spacing.sm, color: colors.heading, fontFamily: typography.medium, fontSize: 14 },
  textarea: { minHeight: 84, padding: spacing.md, borderWidth: 1, borderColor: colors.border, borderRadius: radius.button, backgroundColor: colors.white, color: colors.heading, fontFamily: typography.regular, fontSize: 15, textAlignVertical: 'top' },
  bottom: { gap: spacing.sm },
  summaryLine: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  summaryText: { flex: 1, color: colors.heading, fontFamily: typography.medium, fontSize: 13 },
  error: { color: colors.danger, fontFamily: typography.medium, fontSize: 13 },
});
