import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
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
    <Text style={styles.heading}>{tr('Purple Pro assigned')}</Text>
    <View style={styles.row}>
      {technician.photo_url ? <Image source={technician.photo_url} contentFit="cover" transition={150} style={styles.photo} accessibilityIgnoresInvertColors /> : <View style={[styles.photo, styles.initial]}><Text style={styles.initialText}>{(technician.name || '?').slice(0, 1).toUpperCase()}</Text></View>}
      <View style={styles.copy}>
        <Text numberOfLines={1} style={styles.name}>{technician.name}</Text>
        <Text style={styles.meta}>{hasRating ? `★ ${rating.toFixed(1)}` : ''}{hasRating && technician.is_verified ? '  ·  ' : ''}{technician.is_verified ? tr('Verified') : ''}</Text>
        <Text style={styles.meta}>{tr('{count} jobs completed', { count: technician.completed_job_count })}</Text>
      </View>
      {phone ? <Pressable accessibilityLabel={tr('Call technician')} onPress={() => void Linking.openURL(`tel:${phone}`)} style={[styles.round, styles.roundPrimary]}><Ionicons name="call" size={18} color={colors.white} /></Pressable> : null}
      <Pressable accessibilityLabel={tr('Call support')} onPress={() => void Linking.openURL(BUSINESS.phoneUri)} style={styles.round}><Ionicons name="headset-outline" size={18} color={colors.heading} /></Pressable>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  heading: { color: colors.heading, fontFamily: typography.bold, fontSize: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  photo: { width: 72, height: 72, borderRadius: radius.card, backgroundColor: colors.primarySoft },
  initial: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#F1DCDC' },
  initialText: { color: colors.heading, fontFamily: typography.bold, fontSize: 24 },
  copy: { flex: 1, minWidth: 0, gap: 3 },
  name: { color: colors.heading, fontFamily: typography.bold, fontSize: 17 },
  meta: { color: colors.body, fontFamily: typography.regular, fontSize: 13 },
  round: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 21, backgroundColor: colors.tile },
  roundPrimary: { backgroundColor: colors.primary },
});
