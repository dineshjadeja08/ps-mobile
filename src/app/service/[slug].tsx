import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { LoadingState, MessageState } from '@/components/ui/states';
import { serviceImage } from '@/components/service-card';
import { api, money } from '@/lib/api';
import { familyOf, formatDuration, listItems } from '@/lib/families';
import { useAuth } from '@/stores/auth';
import { useBookingDraft } from '@/stores/booking';
import { tr } from '@/i18n';
import { colors, radius, spacing, typography } from '@/theme/tokens';

export default function ServiceDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>(); const user = useAuth((state) => state.user); const setService = useBookingDraft((state) => state.setService);
  const client = useQueryClient();
  const query = useQuery({ queryKey: ['service', slug], queryFn: () => api.catalogue.service(slug!), enabled: Boolean(slug) });
  // Same list as the Services tab (cached), used to find this service's other options.
  const all = useQuery({ queryKey: ['services', ''], queryFn: () => api.catalogue.services({ page_size: 100 }) });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const family = useMemo(() => (query.data ? familyOf(query.data, all.data?.results ?? []) : null), [query.data, all.data]);
  const service = family?.options.find((option) => option.id === selectedId) ?? (query.data ? family?.options.find((option) => option.id === query.data.id) ?? query.data : undefined);
  const addToCart = useMutation({ mutationFn: () => { if (!service) throw new Error(tr('Service is still loading.')); return api.cart.add(service.id); }, onSuccess: (cart) => client.setQueryData(['cart'], cart) });
  if (query.isLoading) return <Screen><LoadingState label={tr('Loading service…')} /></Screen>;
  if (query.isError || !query.data || !service || !family) return <Screen><MessageState title={tr('Service unavailable')} message={query.error?.message ?? tr('This service could not be found.')} actionLabel={tr('Try again')} onAction={() => void query.refetch()} /></Screen>;
  const hasOptions = family.options.length > 1;
  const optionLabel = 'optionLabel' in service ? String(service.optionLabel) : '';
  const uploaded = service.popup_cover_image || service.cover_image || service.list_image; const image = uploaded || serviceImage(service);
  const included = listItems(service.whats_included); const excluded = listItems(service.whats_excluded);
  const startBooking = () => { setService(service); if (!user) router.push({ pathname: '/login', params: { returnTo: '/book/address' } }); else router.push('/book/address'); };
  const saveToCart = () => { if (!user) { router.push({ pathname: '/login', params: { returnTo: `/service/${service.slug}` } }); return; } addToCart.mutate(); };
  return <Screen bottom={<View style={styles.actions}><Button variant="secondary" loading={addToCart.isPending} onPress={saveToCart}>{addToCart.isSuccess ? tr('Added to cart') : tr('Add to cart')}</Button><Button onPress={startBooking}>{tr('Book for {price}', { price: money(service.effective_price) })}</Button></View>}>
    <Image source={image} contentFit={uploaded ? 'cover' : 'contain'} style={styles.image} transition={200} />
    <View><Text style={styles.category}>{service.category.name}</Text><Text accessibilityRole="header" style={styles.title}>{family.title}</Text><Text style={styles.description}>{hasOptions ? tr('Starts at') + ' ' + money(family.cheapest.effective_price) + '  ·  ' : ''}{formatDuration(service.estimated_duration_minutes)}</Text></View>
    <View style={styles.metrics}><Metric icon="time-outline" value={formatDuration(service.estimated_duration_minutes)} /><Metric icon="shield-checkmark-outline" value={tr('Verified pro')} /><Metric icon="receipt-outline" value={tr('Clear price')} /></View>

    {hasOptions ? <View style={styles.optionGrid}>{family.options.map((option) => { const active = option.id === service.id; return <Pressable key={option.id} accessibilityRole="radio" accessibilityState={{ selected: active }} onPress={() => setSelectedId(option.id)} style={[styles.option, active && styles.optionActive]}>
      <Text numberOfLines={3} style={styles.optionLabel}>{option.optionLabel || option.name}</Text>
      <Text style={styles.optionPrice}>{money(option.effective_price)}</Text>
      <View style={[styles.optionButton, active && styles.optionButtonActive]}><Ionicons name={active ? 'checkmark' : 'add'} size={15} color={active ? colors.white : colors.primary} /><Text style={[styles.optionButtonText, active && styles.optionButtonTextActive]}>{active ? tr('Selected') : tr('Add')}</Text></View>
    </Pressable>; })}</View> : null}

    <View style={[styles.priceStrip, hasOptions && styles.priceStripFlow]}><View><Text style={styles.price}>{money(service.effective_price)}</Text><Text style={styles.meta}>{optionLabel || tr('Purple Squad service price')}</Text></View>{Number(service.base_price) > Number(service.effective_price) ? <View style={styles.saving}><Text style={styles.oldPrice}>{money(service.base_price)}</Text><Text style={styles.savingText}>{tr('You save {amount}', { amount: money(Number(service.base_price) - Number(service.effective_price)) })}</Text></View> : null}</View>
    <View style={styles.priceCard}><View><Text style={styles.meta}>{tr('Advance due now')}</Text><Text style={styles.advance}>{money(service.advance_amount)}</Text></View><View style={styles.trust}><Ionicons name="shield-checkmark" size={18} color={colors.success} /><Text style={styles.trustText}>{tr('Secure booking')}</Text></View></View>
    {addToCart.error ? <Text style={styles.error}>{addToCart.error.message}</Text> : null}

    {service.short_description || service.description ? <View style={styles.copy}><Text style={styles.copyTitle}>{tr('Process')}</Text>{[service.description || service.short_description].map((text, index) => <View key={index} style={styles.step}><Text style={styles.stepNumber}>{index + 1}</Text><Text style={styles.copyBody}>{text}</Text></View>)}</View> : null}
    {included.length ? <List title={tr('Included')} items={included} /> : null}
    {excluded.length ? <List title={tr('What’s not included')} items={excluded} /> : null}
    {service.important_notes ? <View style={styles.copy}><Text style={styles.copyTitle}>{tr('Important notes')}</Text><Text style={styles.copyBody}>{service.important_notes}</Text></View> : null}
    {service.popup_content_image ? <NaturalImage uri={service.popup_content_image} /> : null}
  </Screen>;
}

/** Shows an uploaded detail image at its own proportions (no cropping or stretching). */
function NaturalImage({ uri }: { uri: string }) {
  const [ratio, setRatio] = useState(1);
  return <Image source={uri} contentFit="contain" transition={200} onLoad={(event) => { const { width, height } = event.source; if (width && height) setRatio(width / height); }} style={[styles.natural, { aspectRatio: ratio }]} />;
}
function List({ title, items }: { title: string; items: string[] }) {
  return <View style={styles.copy}><Text style={styles.copyTitle}>{title}</Text>{items.map((item) => <View key={item} style={styles.listRow}><Ionicons name="checkmark-circle" size={16} color={colors.success} /><Text style={styles.copyBody}>{item}</Text></View>)}</View>;
}
function Metric({ icon, value }: { icon: keyof typeof Ionicons.glyphMap; value: string }) { return <View style={styles.metric}><Ionicons name={icon} size={20} color={colors.primary} /><Text style={styles.metricText}>{value}</Text></View>; }
const styles = StyleSheet.create({ priceStripFlow: { marginTop: 0, marginHorizontal: 0 }, optionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }, option: { width: '31.5%', minHeight: 132, justifyContent: 'space-between', gap: 6, padding: spacing.md, borderRadius: radius.button, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white }, optionActive: { borderWidth: 2, borderColor: colors.primary, backgroundColor: colors.primarySoft }, optionLabel: { color: colors.heading, fontFamily: typography.semibold, fontSize: 12.5, lineHeight: 17 }, optionPrice: { color: colors.heading, fontFamily: typography.extrabold, fontSize: 15 }, optionButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3, paddingVertical: 7, borderRadius: radius.small, borderWidth: 1, borderColor: colors.primary, backgroundColor: colors.white }, optionButtonActive: { backgroundColor: colors.primary }, optionButtonText: { color: colors.primary, fontFamily: typography.bold, fontSize: 12 }, optionButtonTextActive: { color: colors.white }, step: { flexDirection: 'row', gap: spacing.sm }, stepNumber: { width: 22, height: 22, borderRadius: 11, overflow: 'hidden', textAlign: 'center', lineHeight: 22, backgroundColor: colors.primarySoft, color: colors.primary, fontFamily: typography.bold, fontSize: 12 }, listRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm }, natural: { width: '100%', borderRadius: radius.card, backgroundColor: '#F5F5F5' }, image: { width: '100%', aspectRatio: 1.55, borderRadius: radius.card, backgroundColor: '#F5F5F5' }, placeholder: { width: '100%', aspectRatio: 1.55, borderRadius: radius.card, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }, priceStrip: { marginTop: -30, marginHorizontal: spacing.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.md, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white }, saving: { alignItems: 'flex-end' }, oldPrice: { color: colors.muted, fontFamily: typography.medium, fontSize: 11, textDecorationLine: 'line-through' }, savingText: { color: colors.success, fontFamily: typography.bold, fontSize: 10 }, category: { color: colors.primary, fontFamily: typography.extrabold, fontSize: 11, letterSpacing: 1 }, title: { marginTop: 5, color: colors.heading, fontFamily: typography.extrabold, fontSize: 27, lineHeight: 33 }, description: { marginTop: spacing.sm, color: colors.body, fontFamily: typography.regular, fontSize: 15, lineHeight: 23 }, metrics: { flexDirection: 'row', gap: spacing.sm }, metric: { flex: 1, minHeight: 76, alignItems: 'center', justifyContent: 'center', gap: 6, padding: 6, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, borderRadius: radius.button }, metricText: { color: colors.heading, fontFamily: typography.semibold, fontSize: 10, textAlign: 'center' }, priceCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.lg, borderRadius: radius.card, backgroundColor: colors.primarySoft }, meta: { color: colors.body, fontFamily: typography.medium, fontSize: 11 }, price: { color: colors.heading, fontFamily: typography.extrabold, fontSize: 24 }, advance: { marginTop: 3, color: colors.primary, fontFamily: typography.extrabold, fontSize: 20 }, trust: { flexDirection: 'row', alignItems: 'center', gap: 5 }, trustText: { color: colors.success, fontFamily: typography.bold, fontSize: 11 }, actions: { gap: spacing.sm }, error: { color: colors.danger, fontFamily: typography.semibold, fontSize: 13 }, copy: { gap: spacing.sm, paddingTop: spacing.sm }, copyTitle: { color: colors.heading, fontFamily: typography.bold, fontSize: 18 }, copyBody: { color: colors.body, fontFamily: typography.regular, fontSize: 14, lineHeight: 23 } });
