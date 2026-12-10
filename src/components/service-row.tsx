import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CartControl, ChooseButton } from '@/components/cart-control';
import { serviceImage, serviceImageFit } from '@/components/service-card';
import { tr } from '@/i18n';
import { money } from '@/lib/api';
import { hasSizes, rupees } from '@/lib/catalogue';
import { formatDuration, listItems } from '@/lib/format';
import { colors, radius, spacing, typography } from '@/theme/tokens';
import type { Service } from '@/types/api';

/**
 * Design's service row: name, price and two included items on the left; picture with Add on the right.
 * With several packages it shows "Starts at" and Add opens the service to pick one.
 */
export function ServiceRow({ service }: { service: Service }) {
  const from = hasSizes(service);
  const included = listItems(service.whats_included).slice(0, 2);
  const open = () => router.push({ pathname: '/service/[slug]', params: { slug: service.slug } });
  return <Pressable accessibilityRole="button" onPress={open} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
    <View style={styles.copy}>
      <Text numberOfLines={2} style={styles.title}>{service.name}</Text>
      <Text style={styles.meta}><Text style={styles.price}>{from ? `${tr('Starts at')} ` : ''}{money(rupees(service.starting_price_paise))}</Text>{from ? null : `  ·  ${formatDuration(service.packages[0].duration_minutes)}`}</Text>
      {included.length ? <View style={styles.divider} /> : null}
      {included.map((item) => <View key={item} style={styles.bullet}><View style={styles.dot} /><Text numberOfLines={2} style={styles.bulletText}>{item}</Text></View>)}
      <Text style={styles.details}>{tr('View details')}</Text>
    </View>
    <View style={styles.side}>
      <Image source={serviceImage(service)} contentFit={serviceImageFit(service)} transition={150} style={styles.image} />
      {from ? <><ChooseButton onPress={open} style={styles.add} /><Text style={styles.options}>{tr('{count} options', { count: service.packages.length })}</Text></> : <CartControl service={service} option={service.packages[0]} style={styles.add} />}
    </View>
  </Pressable>;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.lg, paddingVertical: spacing.xl, borderBottomWidth: 1, borderColor: colors.border },
  pressed: { opacity: 0.75 },
  copy: { flex: 1, minWidth: 0, gap: 6 },
  title: { color: colors.heading, fontFamily: typography.medium, fontSize: 16, lineHeight: 22 },
  meta: { color: colors.body, fontFamily: typography.regular, fontSize: 13 },
  price: { color: colors.heading, fontFamily: typography.medium },
  divider: { height: 0, marginVertical: 4, borderTopWidth: 1, borderStyle: 'dashed', borderColor: colors.border },
  bullet: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  dot: { width: 4, height: 4, marginTop: 8, borderRadius: 2, backgroundColor: colors.body },
  bulletText: { flex: 1, color: colors.body, fontFamily: typography.regular, fontSize: 13, lineHeight: 19 },
  details: { marginTop: 2, color: colors.primary, fontFamily: typography.medium, fontSize: 13 },
  side: { width: 104, alignItems: 'center' },
  image: { width: 104, height: 104, borderRadius: radius.card, backgroundColor: colors.tile },
  add: { marginTop: -18 },
  options: { marginTop: 4, color: colors.muted, fontFamily: typography.regular, fontSize: 11 },
});
