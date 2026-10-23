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
import { Line } from '@/components/payment-summary';
import { dateLocale } from '@/lib/format';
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

function Detail({ service: listed, family, onSelect, onBook }: { service: Service; family: ServiceFamily; onSelect: (id: string) => void; onBook: (quantity: number) => void }) {
  const insets = useSafeAreaInsets();
  // The services list leaves out the long texts, so always load the selected option's full details.
  const full = useQuery({ queryKey: ['service', listed.slug], queryFn: () => api.catalogue.service(listed.slug) });
  const service: Service = full.data?.id === listed.id ? { ...listed, ...full.data } : listed;
  const faqs = useQuery({ queryKey: ['faqs', 'service', service.id, service.category.id], queryFn: async () => { const own = await api.faqs({ service_id: service.id }); return own.length ? own : api.faqs({ category_id: service.category.id }); } });
  const reviews = useQuery({ queryKey: ['service-reviews', service.id], queryFn: () => api.serviceReviews(service.id) });
  const cartItem = useCartItem(service);
  const [openFaq, setOpenFaq] = useState<string | null>(null);
  const hasOptions = family.options.length > 1;
  const uploaded = service.popup_cover_image || service.cover_image || service.list_image; const image = uploaded || serviceImage(service);
  // A description written one step per line is shown as numbered Process steps; otherwise as "About this service".
  const lines = (service.description || '').split(/\r?\n/).map((line) => line.replace(/^\s*(\d+[.)]|[-*•])\s*/, '').trim()).filter(Boolean);
  const included = listItems(service.whats_included); const excluded = listItems(service.whats_excluded);
  const notes = (service.important_notes || '').split(/\r?\n/).map((line) => line.replace(/^\s*[-*•]\s*/, '').trim()).filter(Boolean);
  const price = Number(service.effective_price); const fee = Number(service.training_fee);
  const advance = service.advance_payment_type === 'PERCENTAGE' ? ((price + fee) * Number(service.advance_payment_value)) / 100 : Math.min(Number(service.advance_amount), price + fee);
  const reviewList = reviews.data?.results ?? [];
  const average = reviewList.length ? reviewList.reduce((sum, item) => sum + item.rating, 0) / reviewList.length : 0;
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
            <Text style={styles.category}>{service.category.name}</Text>
            <Text accessibilityRole="header" style={styles.title}>{hasOptions ? family.title : service.name}</Text>
            {reviewList.length ? <Text style={styles.meta}>★ {average.toFixed(1)} ({reviewList.length === 1 ? tr('1 review') : tr('{count} reviews', { count: reviewList.length })})</Text> : null}
            <Text style={styles.meta}><Text style={styles.price}>{money(service.effective_price)}</Text>{Number(service.base_price) > price ? <Text style={styles.oldPrice}>{`  ${money(service.base_price)}`}</Text> : null}{'  ·  '}{formatDuration(service.estimated_duration_minutes)}</Text>
          </View>
          <CartControl service={service} />
        </View>
        {service.short_description ? <Text style={styles.lead}>{service.short_description}</Text> : null}
        {cartItem.error ? <Text style={styles.error}>{cartItem.error.message}</Text> : null}

        {hasOptions ? <View style={styles.section}><Text style={styles.sectionTitle}>{tr('Select an option')}</Text><View style={styles.optionGrid}>{family.options.map((option) => { const active = option.id === service.id; return <Pressable key={option.id} accessibilityRole="radio" accessibilityState={{ selected: active }} onPress={() => onSelect(option.id)} style={[styles.option, active && styles.optionActive]}>
          <Text numberOfLines={3} style={styles.optionLabel}>{option.optionLabel || option.name}</Text>
          <Text style={styles.optionPrice}>{money(option.effective_price)}</Text>
        </Pressable>; })}</View></View> : null}

        {full.isLoading ? <Text style={styles.meta}>{tr('Loading service…')}</Text> : null}
        {lines.length > 1 ? <View style={styles.section}><Text style={styles.sectionTitle}>{tr('Process')}</Text>{lines.map((step, index) => <Text key={step} style={styles.stepTitle}>{index + 1}. {step}</Text>)}</View>
          : lines.length ? <View style={styles.section}><Text style={styles.sectionTitle}>{tr('About this service')}</Text><Text style={styles.paragraph}>{service.description}</Text></View> : null}
        {included.length ? <View style={styles.section}><Text style={styles.sectionTitle}>{tr('Included')}</Text>{included.map((item) => <Bullet key={item} text={item} icon="checkmark-circle" color={colors.success} />)}</View> : null}
        {excluded.length ? <View style={styles.section}><Text style={styles.sectionTitle}>{tr('Not Included')}</Text>{excluded.map((item) => <Bullet key={item} text={item} icon="close-circle" color={colors.danger} />)}</View> : null}
        {notes.length ? <View style={styles.notes}><Text style={styles.notesTitle}>{tr('Important notes')}</Text>{notes.map((line) => <Text key={line} style={styles.notesText}>{notes.length > 1 ? '• ' : ''}{line}</Text>)}</View> : null}
        {service.popup_content_image ? <NaturalImage uri={service.popup_content_image} /> : null}

        <View style={styles.section}><Text style={styles.sectionTitle}>{tr('Price details')}</Text>
          {Number(service.base_price) > price ? <Line label={tr('Regular price')} value={money(service.base_price)} /> : null}
          <Line label={tr('Service price')} value={money(price)} />
          {fee > 0 ? <Line label={service.training_fee_per_unit ? tr('Training Fee (per unit)') : tr('Training Fee')} value={money(fee)} accent /> : null}
          <Line label={service.advance_payment_type === 'PERCENTAGE' ? tr('Advance at booking ({percent}%)', { percent: Number(service.advance_payment_value) }) : tr('Advance at booking')} value={money(advance)} strong />
          <Line label={tr('Pay after the service')} value={money(Math.max(0, price + fee - advance))} />
          <Line label={tr('Duration')} value={formatDuration(service.estimated_duration_minutes)} />
        </View>

        {faqs.data?.length ? <View style={styles.section}><Text style={styles.sectionTitle}>{tr('Frequently Asked Questions')}</Text>{faqs.data.map((faq) => { const open = openFaq === faq.id; return <Pressable key={faq.id} accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpenFaq(open ? null : faq.id)} style={styles.faq}>
          <View style={styles.faqRow}><Text style={styles.faqQuestion}>{faq.question}</Text><Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={colors.heading} /></View>
          {open ? <Text style={styles.faqAnswer}>{faq.answer}</Text> : null}
        </Pressable>; })}</View> : null}

        {reviewList.length ? <View style={styles.section}>
          <Text style={styles.sectionTitle}>★ {average.toFixed(1)} ({reviewList.length === 1 ? tr('1 review') : tr('{count} reviews', { count: reviewList.length })})</Text>
          {[5, 4, 3, 2, 1].map((star) => { const count = reviewList.filter((item) => item.rating === star).length; return <View key={star} style={styles.barRow}><Text style={styles.barLabel}>{star} ★</Text><View style={styles.barTrack}><View style={[styles.barFill, { width: `${(count / reviewList.length) * 100}%`, backgroundColor: star >= 4 ? colors.primary : '#F5A524' }]} /></View><Text style={styles.barCount}>{count}</Text></View>; })}
          <Text style={styles.subTitle}>{tr('Recent customer reviews')}</Text>
          {reviewList.filter((item) => item.comment.trim()).slice(0, 5).map((item) => <View key={item.id} style={styles.review}>
            <Text style={styles.reviewStars}>{'★'.repeat(item.rating)}<Text style={styles.reviewEmpty}>{'★'.repeat(5 - item.rating)}</Text>  <Text style={styles.reviewDate}>{new Date(item.created_at).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short', year: 'numeric' })}</Text></Text>
            <Text style={styles.reviewText}>{item.comment}</Text>
          </View>)}
        </View> : null}
      </View>
    </ScrollView>
    <View style={[styles.bottom, { paddingBottom: insets.bottom + spacing.md }]}>
      {cartItem.quantity ? <Button variant="secondary" style={styles.flex} onPress={() => router.push('/cart')}>{tr('View cart')}</Button> : null}
      <Button style={styles.flex} onPress={() => onBook(cartItem.quantity || 1)}>{tr('Book now')}</Button>
    </View>
  </SafeAreaView>;
}

function Bullet({ text, icon, color }: { text: string; icon: keyof typeof Ionicons.glyphMap; color: string }) { return <View style={styles.bullet}><Ionicons name={icon} size={17} color={color} style={styles.bulletIcon} /><Text style={styles.bulletText}>{text}</Text></View>; }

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
  stepTitle: { color: colors.heading, fontFamily: typography.regular, fontSize: 15, lineHeight: 22 },
  bullet: { flexDirection: 'row', gap: spacing.sm },
  bulletIcon: { marginTop: 2 },
  bulletText: { flex: 1, color: colors.body, fontFamily: typography.regular, fontSize: 15, lineHeight: 22 },
  notes: { gap: 6, padding: spacing.lg, borderRadius: radius.card, backgroundColor: colors.primarySoft },
  notesTitle: { color: colors.heading, fontFamily: typography.bold, fontSize: 15 },
  notesText: { color: colors.heading, fontFamily: typography.regular, fontSize: 14, lineHeight: 20 },
  category: { color: colors.primary, fontFamily: typography.medium, fontSize: 12, letterSpacing: 0.4, textTransform: 'uppercase' },
  lead: { color: colors.body, fontFamily: typography.regular, fontSize: 15, lineHeight: 22 },
  paragraph: { color: colors.body, fontFamily: typography.regular, fontSize: 15, lineHeight: 22 },
  faq: { gap: spacing.sm, paddingVertical: spacing.md, borderBottomWidth: 1, borderColor: colors.border },
  faqRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  faqQuestion: { flex: 1, color: colors.heading, fontFamily: typography.medium, fontSize: 15, lineHeight: 21 },
  faqAnswer: { color: colors.body, fontFamily: typography.regular, fontSize: 14, lineHeight: 20 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  barLabel: { width: 30, color: colors.heading, fontFamily: typography.medium, fontSize: 13 },
  barTrack: { flex: 1, height: 6, overflow: 'hidden', borderRadius: 3, backgroundColor: colors.tile },
  barFill: { height: 6, borderRadius: 3 },
  barCount: { width: 28, color: colors.body, fontFamily: typography.regular, fontSize: 12, textAlign: 'right' },
  subTitle: { marginTop: spacing.sm, color: colors.heading, fontFamily: typography.bold, fontSize: 16 },
  review: { gap: 4, paddingVertical: spacing.md, borderBottomWidth: 1, borderColor: colors.border },
  reviewStars: { color: colors.heading, fontSize: 14 },
  reviewEmpty: { color: colors.border },
  reviewDate: { color: colors.muted, fontFamily: typography.regular, fontSize: 12 },
  reviewText: { color: colors.body, fontFamily: typography.regular, fontSize: 14, lineHeight: 20 },
  natural: { width: '100%', borderRadius: radius.card, backgroundColor: colors.tile },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.md, backgroundColor: colors.white, borderTopWidth: 1, borderColor: colors.border },
  flex: { flex: 1 },
});
