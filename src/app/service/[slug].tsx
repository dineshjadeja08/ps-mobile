import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { CartControl, useCartItem } from '@/components/cart-control';
import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { LoadingState, MessageState } from '@/components/ui/states';
import { serviceImage } from '@/components/service-card';
import { api, money } from '@/lib/api';
import { familyOf, formatDuration, listItems, type ServiceFamily } from '@/lib/families';
import type { Service } from '@/types/api';
import { useAuth } from '@/stores/auth';
import { useBookingDraft } from '@/stores/booking';
import { tr } from '@/i18n';
import { colors, radius, spacing, typography } from '@/theme/tokens';

export default function ServiceDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>(); const user = useAuth((state) => state.user); const setService = useBookingDraft((state) => state.setService);
  const query = useQuery({ queryKey: ['service', slug], queryFn: () => api.catalogue.service(slug!), enabled: Boolean(slug) });
  // Same list as the Services tab (cached), used to find this service's other options.
  const all = useQuery({ queryKey: ['services', ''], queryFn: () => api.catalogue.services({ page_size: 100 }) });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const family = useMemo(() => (query.data ? familyOf(query.data, all.data?.results ?? []) : null), [query.data, all.data]);
  const service = family?.options.find((option) => option.id === selectedId) ?? (query.data ? family?.options.find((option) => option.id === query.data.id) ?? query.data : undefined);
  if (query.isLoading) return <Screen><LoadingState label={tr('Loading service…')} /></Screen>;
  if (query.isError || !query.data || !service || !family) return <Screen><MessageState title={tr('Service unavailable')} message={query.error?.message ?? tr('This service could not be found.')} actionLabel={tr('Try again')} onAction={() => void query.refetch()} /></Screen>;
  const startBooking = (quantity: number) => { setService(service, quantity); if (!user) router.push({ pathname: '/login', params: { returnTo: '/book/address' } }); else router.push('/book/address'); };
  return <Detail service={service} family={family} onSelect={setSelectedId} onBook={startBooking} />;
}

function Detail({ service, family, onSelect, onBook }: { service: Service; family: ServiceFamily; onSelect: (id: string) => void; onBook: (quantity: number) => void }) {
  const insets = useSafeAreaInsets();
  const cartItem = useCartItem(service);
  const hasOptions = family.options.length > 1;
  const uploaded = service.popup_cover_image || service.cover_image || service.list_image; const image = uploaded || serviceImage(service);
  // One step per line of the description; a single paragraph stays one step.
  const steps = (service.description || service.short_description || '').split(/\r?\n/).map((line) => line.replace(/^\s*(\d+[.)]|[-*•])\s*/, '').trim()).filter(Boolean);
  const included = listItems(service.whats_included); const excluded = listItems(service.whats_excluded);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));
  return <SafeAreaView edges={['top']} style={styles.safe}>
    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: 110 + insets.bottom }]}>
      <View style={[styles.hero, !uploaded && styles.heroPlain]}>
        <Image source={image} contentFit={uploaded ? 'cover' : 'contain'} style={styles.heroImage} transition={200} />
        <Pressable accessibilityLabel={tr('Close')} hitSlop={8} onPress={close} style={styles.close}><Ionicons name="close" size={22} color={colors.heading} /></Pressable>
      </View>
      <View style={styles.body}>
        <View style={styles.titleRow}>
          <View style={styles.titleCopy}>
            <Text accessibilityRole="header" style={styles.title}>{family.title}</Text>
            <Text style={styles.meta}><Text style={styles.price}>{money(service.effective_price)}</Text>{Number(service.base_price) > Number(service.effective_price) ? <Text style={styles.oldPrice}>{`  ${money(service.base_price)}`}</Text> : null}{'  ·  '}{formatDuration(service.estimated_duration_minutes)}</Text>
          </View>
          <CartControl service={service} />
        </View>
        {cartItem.error ? <Text style={styles.error}>{cartItem.error.message}</Text> : null}

        {hasOptions ? <View style={styles.section}><Text style={styles.sectionTitle}>{tr('Select an option')}</Text><View style={styles.optionGrid}>{family.options.map((option) => { const active = option.id === service.id; return <Pressable key={option.id} accessibilityRole="radio" accessibilityState={{ selected: active }} onPress={() => onSelect(option.id)} style={[styles.option, active && styles.optionActive]}>
          <Text numberOfLines={3} style={styles.optionLabel}>{option.optionLabel || option.name}</Text>
          <Text style={styles.optionPrice}>{money(option.effective_price)}</Text>
        </Pressable>; })}</View></View> : null}

        {steps.length ? <View style={styles.section}><Text style={styles.sectionTitle}>{tr('Process')}</Text>{steps.map((step, index) => <View key={step} style={styles.step}><Text style={styles.stepTitle}>{steps.length > 1 ? `${index + 1}. ` : ''}{step}</Text></View>)}</View> : null}
        {included.length ? <View style={styles.section}><Text style={styles.sectionTitle}>{tr('Included')}</Text>{included.map((item) => <Bullet key={item} text={item} />)}</View> : null}
        {excluded.length ? <View style={styles.section}><Text style={styles.sectionTitle}>{tr('Not Included')}</Text>{excluded.map((item) => <Bullet key={item} text={item} />)}</View> : null}
        {service.important_notes ? <View style={styles.notes}><Text style={styles.notesTitle}>{tr('Notes')}</Text><Text style={styles.notesText}>{service.important_notes}</Text></View> : null}
        <View style={styles.advance}><Text style={styles.advanceText}>{tr('Advance due at booking')}</Text><Text style={styles.advanceValue}>{money(service.advance_amount)}</Text></View>
        {service.popup_content_image ? <NaturalImage uri={service.popup_content_image} /> : null}
      </View>
    </ScrollView>
    <View style={[styles.bottom, { paddingBottom: insets.bottom + spacing.md }]}>
      {cartItem.quantity ? <Button variant="secondary" style={styles.flex} onPress={() => router.push('/cart')}>{tr('View cart')}</Button> : null}
      <Button style={styles.flex} onPress={() => onBook(cartItem.quantity || 1)}>{tr('Book now')}</Button>
    </View>
  </SafeAreaView>;
}

function Bullet({ text }: { text: string }) { return <View style={styles.bullet}><Text style={styles.bulletDot}>•</Text><Text style={styles.bulletText}>{text}</Text></View>; }

/** Shows an uploaded detail image at its own proportions (no cropping or stretching). */
function NaturalImage({ uri }: { uri: string }) {
  const [ratio, setRatio] = useState(1);
  return <Image source={uri} contentFit="contain" transition={200} onLoad={(event) => { const { width, height } = event.source; if (width && height) setRatio(width / height); }} style={[styles.natural, { aspectRatio: ratio }]} />;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  content: { flexGrow: 1 },
  hero: { height: 260, backgroundColor: colors.primarySoft },
  heroPlain: { backgroundColor: '#F5F5F5' },
  heroImage: { width: '100%', height: '100%' },
  close: { position: 'absolute', top: spacing.md, left: spacing.md, width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 20, backgroundColor: colors.white },
  body: { gap: spacing.xl, padding: spacing.lg, paddingTop: spacing.xl },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  titleCopy: { flex: 1, gap: 6 },
  title: { color: colors.heading, fontFamily: typography.bold, fontSize: 24, lineHeight: 30 },
  meta: { color: colors.body, fontFamily: typography.regular, fontSize: 15 },
  price: { color: colors.heading, fontFamily: typography.bold },
  oldPrice: { color: colors.muted, textDecorationLine: 'line-through' },
  error: { color: colors.danger, fontFamily: typography.medium, fontSize: 13 },
  section: { gap: spacing.md },
  sectionTitle: { color: colors.heading, fontFamily: typography.bold, fontSize: 18 },
  optionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  option: { width: '31.8%', minHeight: 96, justifyContent: 'space-between', gap: 6, padding: spacing.md, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  optionActive: { borderWidth: 2, borderColor: colors.primary, backgroundColor: colors.primarySoft },
  optionLabel: { color: colors.heading, fontFamily: typography.regular, fontSize: 13, lineHeight: 17 },
  optionPrice: { color: colors.heading, fontFamily: typography.bold, fontSize: 15 },
  step: { gap: 2 },
  stepTitle: { color: colors.heading, fontFamily: typography.regular, fontSize: 15, lineHeight: 22 },
  bullet: { flexDirection: 'row', gap: spacing.sm },
  bulletDot: { color: colors.body, fontSize: 15, lineHeight: 22 },
  bulletText: { flex: 1, color: colors.body, fontFamily: typography.regular, fontSize: 15, lineHeight: 22 },
  notes: { gap: 6, padding: spacing.lg, borderRadius: radius.card, backgroundColor: colors.primarySoft },
  notesTitle: { color: colors.heading, fontFamily: typography.bold, fontSize: 15 },
  notesText: { color: colors.heading, fontFamily: typography.regular, fontSize: 14, lineHeight: 20 },
  advance: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.md, borderTopWidth: 1, borderColor: colors.border },
  advanceText: { color: colors.body, fontFamily: typography.regular, fontSize: 14 },
  advanceValue: { color: colors.heading, fontFamily: typography.medium, fontSize: 14 },
  natural: { width: '100%', borderRadius: radius.card, backgroundColor: colors.tile },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.md, backgroundColor: colors.white, borderTopWidth: 1, borderColor: colors.border },
  flex: { flex: 1 },
});
