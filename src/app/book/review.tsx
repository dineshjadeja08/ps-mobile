import { Ionicons } from '@expo/vector-icons';
import { useMutation } from '@tanstack/react-query';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Button } from '@/components/ui/button';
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
      const body = { service_id: draft.service!.id, address_id: draft.address!.id, slot_id: draft.slot!.id, problem_description: problem.trim(), customer_notes: notes.trim(), contact_phone: draft.address!.phone, quantity: 1 };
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
  return <Screen title={tr('Review & Pay')} subtitle={tr('Almost there! Check your details before paying.')} bottom={<Button loading={create.isPending} onPress={() => create.mutate()}>{tr('Pay Securely · {amount}', { amount: money(draft.service.advance_amount) })}</Button>}>
    <DetailCard icon="location" label={tr('Selected Service Address')} value={`${draft.address.address_line_1}, ${draft.address.city} — ${draft.address.postal_code}`} /><DetailCard icon="calendar" label={tr('Selected Date & Slot')} value={`${new Date(`${draft.date}T12:00:00`).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short', year: 'numeric' })} · ${formatTime(draft.slot.start_time)}`} />
    <View style={styles.charges}><Text style={styles.chargesTitle}>{tr('Services & Charges')}</Text><View style={styles.underline} /><Text style={styles.serviceName}>{draft.service.name}</Text><Text style={styles.serviceDescription}>{draft.service.short_description}</Text><View style={styles.chargeRow}><Text style={styles.chargeLabel}>{tr('Service total')}</Text><Text style={styles.chargeValue}>{money(draft.service.effective_price)}</Text></View><View style={styles.totalRow}><Text style={styles.totalLabel}>{tr('Advance due now')}</Text><Text style={styles.totalValue}>{money(draft.service.advance_amount)}</Text></View></View>
    <View style={styles.form}><Text style={styles.label}>{tr('Describe the problem (optional)')}</Text><TextInput value={problem} onChangeText={setProblem} multiline placeholder={tr('For example: AC is not cooling')} placeholderTextColor="#8A8597" style={styles.textarea} /><Text style={styles.label}>{tr('Notes for the technician (optional)')}</Text><TextInput value={notes} onChangeText={setNotes} multiline placeholder={tr('Parking, gate instructions, preferred contact…')} placeholderTextColor="#8A8597" style={styles.textarea} /></View>
    <View style={styles.notice}><Text style={styles.noticeTitle}>{tr('Pay only the advance now')}</Text><Text style={styles.noticeText}>{tr('The remaining balance is paid after your service is completed.')}</Text></View>{create.error ? <Text style={styles.error}>{create.error.message}</Text> : null}
  </Screen>;
}
function DetailCard({ icon, label, value }: { icon: keyof typeof Ionicons.glyphMap; label: string; value: string }) { return <View style={styles.detailCard}><View style={styles.detailIcon}><Ionicons name={icon} size={24} color={colors.primary} /></View><View style={styles.detailCopy}><Text style={styles.detailLabel}>{label}</Text><Text style={styles.detailValue}>{value}</Text></View></View>; }
const styles = StyleSheet.create({ detailCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg, borderRadius: 22, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white }, detailIcon: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 23, backgroundColor: colors.primarySoft }, detailCopy: { flex: 1 }, detailLabel: { color: colors.body, fontFamily: typography.regular, fontSize: 11 }, detailValue: { marginTop: 4, color: colors.primary, fontFamily: typography.bold, fontSize: 14, lineHeight: 20 }, charges: { overflow: 'hidden', gap: spacing.sm, padding: spacing.lg, borderRadius: 22, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white }, chargesTitle: { color: colors.primary, fontFamily: typography.extrabold, fontSize: 21 }, underline: { width: 38, height: 3, marginBottom: spacing.sm, borderRadius: 2, backgroundColor: colors.primary }, serviceName: { color: colors.heading, fontFamily: typography.bold, fontSize: 17 }, serviceDescription: { color: colors.body, fontFamily: typography.regular, fontSize: 12, lineHeight: 18 }, chargeRow: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: spacing.md, borderTopWidth: 1, borderColor: colors.border }, chargeLabel: { color: colors.body, fontFamily: typography.medium, fontSize: 14 }, chargeValue: { color: colors.heading, fontFamily: typography.bold, fontSize: 14 }, totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginHorizontal: -spacing.lg, marginBottom: -spacing.lg, marginTop: spacing.md, padding: spacing.lg, backgroundColor: colors.primarySoft }, totalLabel: { color: colors.primary, fontFamily: typography.extrabold, fontSize: 16 }, totalValue: { color: colors.primary, fontFamily: typography.extrabold, fontSize: 17 }, form: { gap: spacing.sm }, label: { marginTop: spacing.sm, color: colors.heading, fontFamily: typography.semibold, fontSize: 14 }, textarea: { minHeight: 92, padding: spacing.md, borderWidth: 1, borderColor: colors.border, borderRadius: radius.button, backgroundColor: colors.white, color: colors.heading, fontFamily: typography.regular, fontSize: 16, textAlignVertical: 'top' }, notice: { gap: 5, padding: spacing.lg, backgroundColor: colors.successSoft, borderRadius: radius.card }, noticeTitle: { color: colors.success, fontFamily: typography.bold, fontSize: 14 }, noticeText: { color: colors.body, fontFamily: typography.regular, fontSize: 13, lineHeight: 20 }, error: { color: colors.danger, fontFamily: typography.semibold, fontSize: 13 } });
