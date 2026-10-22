import { StyleSheet, Text, View } from 'react-native';
import { tr } from '@/i18n';
import { money } from '@/lib/api';
import { colors, radius, spacing, typography } from '@/theme/tokens';

/** Design's "Payment Summary": item total, training fee, total and the advance paid now. */
export function PaymentSummary({ itemTotal, trainingFee, total, advance, title = 'Payment Summary' }: { itemTotal: number | string; trainingFee: number | string; total: number | string; advance: number | string; title?: string }) {
  return <View style={styles.wrap}>
    <Text style={styles.title}>{tr(title)}</Text>
    <Line label={tr('Item total')} value={money(itemTotal)} />
    {Number(trainingFee) > 0 ? <Line label={tr('Training Fee')} value={money(trainingFee)} accent /> : null}
    <View style={styles.rule} />
    <Line label={tr('Total')} value={money(total)} strong />
    <View style={styles.rule} />
    <Line label={tr('Advance Payment')} value={money(advance)} />
  </View>;
}

/** The lavender "Notes" box under the summary. */
export function EstimateNotes({ lines }: { lines?: string[] }) {
  const items = lines ?? [tr('The provided cost is an approximate estimate.'), tr('Final estimation will be provided after inspection.')];
  return <View style={styles.notes}><Text style={styles.notesTitle}>{tr('Notes')}</Text>{items.map((line) => <Text key={line} style={styles.notesText}>• {line}</Text>)}</View>;
}

export function Line({ label, value, strong, accent }: { label: string; value: string; strong?: boolean; accent?: boolean }) {
  return <View style={styles.line}><Text style={[styles.label, strong && styles.strong, accent && styles.accent]}>{label}</Text><Text style={[styles.value, strong && styles.strong]}>{value}</Text></View>;
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.lg },
  title: { color: colors.heading, fontFamily: typography.bold, fontSize: 20 },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.lg },
  label: { flex: 1, color: colors.heading, fontFamily: typography.regular, fontSize: 15 },
  value: { color: colors.heading, fontFamily: typography.regular, fontSize: 15 },
  strong: { fontFamily: typography.bold, fontSize: 16 },
  accent: { color: colors.primary },
  rule: { height: 1, backgroundColor: colors.border },
  notes: { gap: 4, padding: spacing.lg, paddingBottom: spacing.xl, borderRadius: radius.card, backgroundColor: colors.primarySoft },
  notesTitle: { marginBottom: 2, color: colors.heading, fontFamily: typography.bold, fontSize: 15 },
  notesText: { color: colors.heading, fontFamily: typography.regular, fontSize: 13, lineHeight: 19 },
});
