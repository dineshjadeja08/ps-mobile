import { useQuery } from '@tanstack/react-query';
import { Redirect, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { SheetPanel } from '@/components/ui/sheet';
import { LoadingState, MessageState } from '@/components/ui/states';
import { api } from '@/lib/api';
import { dateLocale, formatDuration, formatSlot } from '@/lib/format';
import type { TimeSlot } from '@/types/api';
import { useBookingDraft } from '@/stores/booking';
import { tr } from '@/i18n';
import { colors, radius, spacing, typography } from '@/theme/tokens';

function isoDate(value: Date) { const year = value.getFullYear(); const month = String(value.getMonth() + 1).padStart(2, '0'); const day = String(value.getDate()).padStart(2, '0'); return `${year}-${month}-${day}`; }
function startOfDay(value = new Date()) { return new Date(value.getFullYear(), value.getMonth(), value.getDate()); }
const PERIODS = [
  { period: 'Morning', until: 12 },
  { period: 'Afternoon', until: 16 },
  { period: 'Evening', until: 24 },
] as const;
/** Slots in time order, grouped as on the website: Morning, Afternoon, Evening. */
function groupByPeriod(slots: TimeSlot[]) {
  const sorted = [...slots].sort((a, b) => a.start_time.localeCompare(b.start_time));
  return PERIODS.map(({ period, until }, index) => ({ period, items: sorted.filter((slot) => { const hour = Number(slot.start_time.slice(0, 2)); return hour < until && hour >= (index ? PERIODS[index - 1].until : 0); }) })).filter((group) => group.items.length);
}
const DAYS_AHEAD = 7;
export default function SlotScreen() {
  const service = useBookingDraft((state) => state.service); const option = useBookingDraft((state) => state.option); const address = useBookingDraft((state) => state.address); const chosen = useBookingDraft((state) => state.slot); const setSchedule = useBookingDraft((state) => state.setSchedule);
  const days = useMemo(() => { const today = startOfDay(); return Array.from({ length: DAYS_AHEAD }, (_, index) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + index)); }, []);
  const savedDate = useBookingDraft.getState().date;
  const [date, setDate] = useState(savedDate && days.some((day) => isoDate(day) === savedDate) ? savedDate : isoDate(days[0]));
  const slots = useQuery({ queryKey: ['slots', service?.id, address?.postal_code, date], queryFn: () => api.slots(service!.id, address!.postal_code, date), enabled: Boolean(service && address && date) });
  if (!service || !option || !address) return <Redirect href="/(tabs)/categories" />;
  const ready = Boolean(chosen && chosen.date === date);
  return <SheetPanel title={tr('When should your Purple Pro arrive?')} onClose={() => router.back()} footer={<Button disabled={!ready} onPress={() => router.replace('/book/review')}>{tr('Schedule and proceed')}</Button>}>
    <Text style={styles.hint}>{tr('Service will take approx {time}', { time: formatDuration(option.duration_minutes) })}</Text>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.days}>
      {days.map((day) => { const key = isoDate(day); const active = key === date; return <Pressable key={key} accessibilityRole="radio" accessibilityState={{ selected: active }} onPress={() => setDate(key)} style={[styles.day, active && styles.dayActive]}>
        <Text style={[styles.weekday, active && styles.activeText]}>{day.toLocaleDateString(dateLocale(), { weekday: 'short' }).toUpperCase()}</Text>
        <Text style={[styles.dayNumber, active && styles.activeText]}>{day.getDate()}</Text>
      </Pressable>; })}
    </ScrollView>
    <Text style={styles.sectionTitle}>{tr('Select time')}</Text>
    {slots.isLoading ? <LoadingState label={tr('Checking live availability…')} /> : slots.isError ? <MessageState title={tr('Couldn’t load slots')} message={slots.error.message} actionLabel={tr('Retry')} onAction={() => void slots.refetch()} /> : slots.data?.length ? <View style={styles.periods}>{groupByPeriod(slots.data).map(({ period, items }) => <View key={period} style={styles.period}>
      <Text style={styles.periodTitle}>{tr(period)}</Text>
      <View style={styles.slotGrid}>{items.map((slot) => { const active = chosen?.id === slot.id; const full = slot.available_capacity < 1; return <Pressable key={slot.id} disabled={full} accessibilityRole="radio" accessibilityState={{ selected: active, disabled: full }} onPress={() => setSchedule(date, slot)} style={[styles.slot, active && styles.slotActive, full && styles.slotFull]}>
        <Text style={[styles.slotTime, active && styles.activeText, full && styles.fullText]}>{formatSlot(slot.start_time, slot.end_time)}</Text>
        {full ? <Text style={styles.slotNote}>{tr('Full')}</Text> : slot.available_capacity <= 2 ? <Text style={styles.slotNote}>{tr('Only {count} left', { count: slot.available_capacity })}</Text> : null}
      </Pressable>; })}</View>
    </View>)}</View> : <Text style={styles.empty}>{tr('No slots on this date. Choose another day.')}</Text>}
  </SheetPanel>;
}
const styles = StyleSheet.create({
  hint: { marginTop: -spacing.sm, color: colors.body, fontFamily: typography.regular, fontSize: 14 },
  days: { gap: spacing.sm },
  day: { width: 68, height: 76, alignItems: 'center', justifyContent: 'center', gap: 2, borderRadius: radius.card, borderWidth: 1, borderColor: 'transparent' },
  dayActive: { borderWidth: 2.5, borderColor: colors.primary },
  weekday: { color: colors.body, fontFamily: typography.medium, fontSize: 12 },
  dayNumber: { color: colors.heading, fontFamily: typography.bold, fontSize: 22 },
  activeText: { color: colors.primary },
  sectionTitle: { color: colors.heading, fontFamily: typography.bold, fontSize: 17 },
  periods: { gap: spacing.lg },
  period: { gap: spacing.sm },
  periodTitle: { color: colors.body, fontFamily: typography.medium, fontSize: 13 },
  slotGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  slot: { minWidth: '31%', alignItems: 'center', paddingHorizontal: spacing.md, paddingVertical: spacing.md, borderRadius: radius.button, borderWidth: 1, borderColor: colors.border },
  slotActive: { borderWidth: 2, borderColor: colors.primary, backgroundColor: colors.primarySoft },
  slotFull: { backgroundColor: colors.tile },
  slotTime: { color: colors.heading, fontFamily: typography.medium, fontSize: 14 },
  fullText: { color: colors.muted, textDecorationLine: 'line-through' },
  slotNote: { marginTop: 2, color: colors.warning, fontFamily: typography.regular, fontSize: 10 },
  empty: { color: colors.body, fontFamily: typography.regular, fontSize: 14 },
});
