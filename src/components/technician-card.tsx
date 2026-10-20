import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { BUSINESS } from '@/content/legal';
import { tr } from '@/i18n';
import { colors, radius, spacing, typography } from '@/theme/tokens';
import type { BookingTechnician } from '@/types/api';

/** The technician assigned to a booking, with call buttons. */
export function TechnicianCard({ technician }: { technician: BookingTechnician }) {
  const rating = Number(technician.average_rating);
  const hasRating = Number.isFinite(rating) && rating > 0;
  const phone = technician.phone.replace(/[^\d+]/g, '');
  return <View style={styles.card}>
    <Text style={styles.heading}>{tr('Your technician')}</Text>
    <View style={styles.row}>
      {technician.photo_url ? <Image source={technician.photo_url} contentFit="cover" transition={150} style={styles.photo} accessibilityIgnoresInvertColors /> : <View style={[styles.photo, styles.initial]}><Text style={styles.initialText}>{(technician.name || '?').slice(0, 1).toUpperCase()}</Text></View>}
      <View style={styles.copy}>
        <View style={styles.nameRow}><Text numberOfLines={1} style={styles.name}>{technician.name}</Text>{technician.is_verified ? <View style={styles.badge}><Ionicons name="shield-checkmark" size={12} color={colors.success} /><Text style={styles.badgeText}>{tr('Verified')}</Text></View> : null}</View>
        <Text style={styles.meta}>{hasRating ? `★ ${rating.toFixed(1)}  ·  ` : ''}{tr('{count} jobs completed', { count: technician.completed_job_count })}</Text>
      </View>
    </View>
    {phone ? <Button onPress={() => void Linking.openURL(`tel:${phone}`)}>{tr('Call technician')}</Button> : null}
    <Button variant="secondary" onPress={() => void Linking.openURL(BUSINESS.phoneUri)}>{tr('Call support')}</Button>
  </View>;
}

const styles = StyleSheet.create({
  card: { gap: spacing.md, padding: spacing.lg, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  heading: { color: colors.muted, fontFamily: typography.bold, fontSize: 11, letterSpacing: 0.8, textTransform: 'uppercase' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  photo: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primarySoft },
  initial: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary },
  initialText: { color: colors.white, fontFamily: typography.extrabold, fontSize: 22 },
  copy: { flex: 1, minWidth: 0, gap: 4 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  name: { flexShrink: 1, color: colors.heading, fontFamily: typography.bold, fontSize: 17 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 7, paddingVertical: 3, borderRadius: radius.pill, backgroundColor: colors.successSoft },
  badgeText: { color: colors.success, fontFamily: typography.bold, fontSize: 10 },
  meta: { color: colors.body, fontFamily: typography.medium, fontSize: 13 },
});
