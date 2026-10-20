import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { serviceImage, serviceImageFit } from '@/components/service-card';
import { tr } from '@/i18n';
import { money } from '@/lib/api';
import { formatDuration, listItems, type ServiceFamily } from '@/lib/families';
import { colors, radius, spacing, typography } from '@/theme/tokens';

/** Website-style list row: name, "Starts at" price and duration, two included items, picture and Add. */
export function FamilyCard({ family }: { family: ServiceFamily }) {
  const service = family.cheapest;
  const included = listItems(service.whats_included).slice(0, 2);
  const open = () => router.push({ pathname: '/service/[slug]', params: { slug: service.slug } });
  const many = family.options.length > 1;
  return <Pressable accessibilityRole="button" onPress={open} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
    <View style={styles.row}>
      <View style={styles.copy}>
        <Text numberOfLines={2} style={styles.title}>{family.title}</Text>
        <Text style={styles.meta}>{many ? tr('Starts at') : ''}{many ? ' ' : ''}<Text style={styles.price}>{money(service.effective_price)}</Text>{'  ·  '}{formatDuration(service.estimated_duration_minutes)}</Text>
        {included.length ? <View style={styles.divider} /> : null}
        {included.map((item) => <View key={item} style={styles.bullet}><View style={styles.dot} /><Text numberOfLines={1} style={styles.bulletText}>{item}</Text></View>)}
      </View>
      <View style={styles.side}>
        <Image source={serviceImage(service)} contentFit={serviceImageFit(service)} transition={150} style={styles.image} />
        <Pressable accessibilityRole="button" onPress={open} style={styles.add}><Text style={styles.addText}>{tr('Add')}</Text></Pressable>
        {many ? <Text style={styles.options}>{tr('{count} options', { count: family.options.length })}</Text> : null}
      </View>
    </View>
    <Pressable onPress={open} hitSlop={8} style={styles.more}><Text style={styles.moreText}>{tr('Show more')}</Text><Ionicons name="chevron-forward" size={14} color={colors.primary} /></Pressable>
  </Pressable>;
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm, paddingVertical: spacing.lg, borderBottomWidth: 1, borderColor: colors.border },
  pressed: { opacity: 0.75 },
  row: { flexDirection: 'row', gap: spacing.md },
  copy: { flex: 1, minWidth: 0, gap: 6 },
  title: { color: colors.heading, fontFamily: typography.bold, fontSize: 17, lineHeight: 23 },
  meta: { color: colors.body, fontFamily: typography.regular, fontSize: 13 },
  price: { color: colors.heading, fontFamily: typography.bold },
  divider: { height: 1, marginVertical: 4, borderStyle: 'dashed', borderTopWidth: 1, borderColor: colors.border },
  bullet: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.muted },
  bulletText: { flex: 1, color: colors.body, fontFamily: typography.regular, fontSize: 13 },
  side: { width: 104, alignItems: 'center' },
  image: { width: 104, height: 104, borderRadius: radius.button, backgroundColor: '#F5F5F5' },
  add: { marginTop: -16, minWidth: 84, paddingVertical: 8, alignItems: 'center', borderRadius: radius.small, borderWidth: 1, borderColor: colors.primary, backgroundColor: colors.white, elevation: 2, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
  addText: { color: colors.primary, fontFamily: typography.bold, fontSize: 14 },
  options: { marginTop: 4, color: colors.muted, fontFamily: typography.medium, fontSize: 11 },
  more: { flexDirection: 'row', alignItems: 'center', gap: 2, alignSelf: 'flex-start' },
  moreText: { color: colors.primary, fontFamily: typography.bold, fontSize: 13 },
});
