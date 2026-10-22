import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { BackHandler, Dimensions, Keyboard, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, ToastAndroid } from 'react-native';
import { CartControl, ChooseButton } from '@/components/cart-control';
import { serviceImage, serviceImageFit } from '@/components/service-card';
import { Screen } from '@/components/ui/screen';
import { LoadingState, MessageState } from '@/components/ui/states';
import { ServiceCardSkeleton } from '@/components/ui/skeleton';
import { ApplianceArt } from '@/components/category-art';
import { api, money } from '@/lib/api';
import { GROUP_LABELS, groupsIn, serviceKey, type ApplianceKey } from '@/lib/catalogue';
import { useT, tr } from '@/i18n';
import { useAuth } from '@/stores/auth';
import { useServiceLocation } from '@/stores/location';
import { goToTab } from '@/lib/navigation';
import { groupFamilies } from '@/lib/families';
import type { Service } from '@/types/api';
import { colors, radius, spacing, typography } from '@/theme/tokens';

const POPULAR_SEARCHES = ['AC service', 'Washing machine', 'Fridge repair', 'Water tank cleaning', 'Sofa repair', 'Chimney'];
const MOST_BOOKED_HINTS = ['ac', 'air', 'washing', 'fridge', 'refrigerator', 'purifier', 'geyser', 'tv'];

const FILLER_WORDS = new Set(['service', 'services', 'repair', 'repairs', 'and', 'the', 'for', 'near', 'me']);
/** Meaningful search words: "AC service" → ["ac"], "Fridge repair" → ["fridge"]. */
function searchTokens(term: string) {
  const words = term.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  const meaningful = words.filter((word) => !FILLER_WORDS.has(word));
  return meaningful.length ? meaningful : words;
}
/** Every token must start a word, so "ac" finds "AC repair" but not "replacement". */
function matchesAll(text: string, tokens: string[]) {
  const words = text.toLowerCase().split(/[^a-z0-9]+/);
  return tokens.length > 0 && tokens.every((token) => words.some((word) => word.startsWith(token) || (token === 'fridge' && word.startsWith('refrigerator'))));
}

export default function HomeScreen() {
  const t = useT();
  const user = useAuth((state) => state.user);
  const location = useServiceLocation((state) => state.location);
  const [search, setSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const postalCode = location?.pincode ?? '';
  const categories = useQuery({ queryKey: ['categories'], queryFn: api.catalogue.categories });
  // Same query as the Services tab, so the full list is shared from cache.
  const allServices = useQuery({ queryKey: ['services', ''], queryFn: () => api.catalogue.services({ page_size: 100 }) });
  const popular = useQuery({ queryKey: ['services', 'trending'], queryFn: () => api.catalogue.services({ is_popular: true, page_size: 40 }) });
  const area = useQuery({ queryKey: ['service-area', postalCode], queryFn: () => api.serviceArea(postalCode), enabled: postalCode.length === 6, retry: false });
  const cart = useQuery({ queryKey: ['cart'], queryFn: api.cart.get, enabled: Boolean(user) });

  const services = useMemo(() => allServices.data?.results ?? [], [allServices.data]);
  const term = search.trim().toLowerCase();
  const suggestions = useMemo(() => {
    if (!term) return { services: [], groups: [] };
    const tokens = searchTokens(term);
    const rank = (name: string) => (name.toLowerCase().startsWith(term) ? 0 : matchesAll(name, tokens) ? 1 : 2);
    const matchingServices = services.filter((item) => matchesAll(`${item.name} ${item.slug} ${item.category.name} ${item.short_description}`, tokens)).sort((a, b) => rank(a.name) - rank(b.name)).slice(0, 6);
    const matchingGroups = groupsIn(services).filter((key) => matchesAll(`${GROUP_LABELS[key]} ${key}`, tokens)).slice(0, 3);
    return { services: matchingServices, groups: matchingGroups };
  }, [term, services]);
  const mostBooked = useMemo(() => {
    const flagged = popular.data?.results.length ? popular.data.results : services.filter((item) => item.is_popular || item.is_featured);
    if (flagged.length) return flagged.slice(0, 8);
    return services.filter((item) => MOST_BOOKED_HINTS.some((hint) => `${item.slug} ${item.category.slug}`.includes(hint))).slice(0, 8);
  }, [popular.data, services]);

  const groups = useMemo(() => groupsIn(services), [services]);
  const openService = (slug: string) => { setSearchFocused(false); router.push({ pathname: '/service/[slug]', params: { slug } }); };
  const openGroup = (group: ApplianceKey) => { setSearchFocused(false); router.push({ pathname: '/category/[group]', params: { group } }); };
  const showPanel = searchFocused || Boolean(term);

  // Android Back on Home: close the search panel first, then ask for a second press before leaving the app.
  const lastBackPress = useRef(0);
  useFocusEffect(useCallback(() => {
    if (Platform.OS !== 'android') return undefined;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (showPanel) { setSearch(''); setSearchFocused(false); Keyboard.dismiss(); return true; }
      const now = Date.now();
      if (now - lastBackPress.current < 2000) return false;
      lastBackPress.current = now;
      ToastAndroid.show(tr('Press back again to exit'), ToastAndroid.SHORT);
      return true;
    });
    return () => subscription.remove();
  }, [showPanel]));

  // Rotating hint in the search box, like the design ("Search for 'AC service'").
  const [hintIndex, setHintIndex] = useState(0);
  useEffect(() => { const timer = setInterval(() => setHintIndex((index) => (index + 1) % POPULAR_SEARCHES.length), 2500); return () => clearInterval(timer); }, []);
  const [place, ...rest] = (location?.address || '').split(',');
  const sections = useMemo(() => groups.slice(0, 4).map((key) => ({ key, families: groupFamilies(services.filter((item) => serviceKey(item) === key)).slice(0, 6) })).filter((section) => section.families.length), [groups, services]);

  return <Screen refreshing={categories.isRefetching || allServices.isRefetching} onRefresh={() => void Promise.all([categories.refetch(), allServices.refetch(), popular.refetch()])}>
    <View style={styles.topbar}>
      <Pressable accessibilityRole="button" accessibilityLabel={tr('Change location')} onPress={() => router.push('/location-search')} style={styles.locationBlock}>
        <View style={styles.locationLine}><Text numberOfLines={1} style={styles.locationTitle}>{location ? place.trim() : t('chooseLocation')}</Text><Ionicons name="chevron-down" size={18} color={colors.heading} /></View>
        <Text numberOfLines={1} style={styles.address}>{location ? (rest.join(',').trim() || tr('Pincode {pincode}', { pincode: location.pincode })) : tr('Set your service location')}</Text>
      </Pressable>
      <Pressable accessibilityLabel={tr('Open cart')} onPress={() => router.push(user ? '/cart' : { pathname: '/login', params: { returnTo: '/cart' } })} style={styles.roundButton}><Ionicons name="cart-outline" size={21} color={colors.heading} />{cart.data?.count ? <View style={styles.cartBadge}><Text style={styles.cartBadgeText}>{cart.data.count > 9 ? '9+' : cart.data.count}</Text></View> : null}</Pressable>
      <Pressable accessibilityLabel={t('account')} onPress={() => goToTab('/(tabs)/account')} style={styles.roundButton}><Ionicons name="person-outline" size={20} color={colors.heading} /></Pressable>
    </View>
    {area.data && !area.data.is_supported ? <Text style={styles.areaMessage}>{t('unavailableArea')}</Text> : null}

    <View style={[styles.searchBox, showPanel && styles.searchBoxActive]}>
      {showPanel ? <Pressable accessibilityLabel={tr('Close search')} hitSlop={10} onPress={() => { setSearch(''); setSearchFocused(false); Keyboard.dismiss(); }}><Ionicons name="arrow-back" size={21} color={colors.heading} /></Pressable> : <Ionicons name="search-outline" size={20} color={colors.body} />}
      <TextInput value={search} onChangeText={setSearch} onFocus={() => setSearchFocused(true)} placeholder={tr('Search for ‘{term}’', { term: tr(POPULAR_SEARCHES[hintIndex]) })} placeholderTextColor={colors.body} style={styles.searchInput} returnKeyType="search" />
      {search ? <Pressable accessibilityLabel={tr('Clear search')} hitSlop={10} onPress={() => setSearch('')}><Ionicons name="close-circle" size={20} color={colors.muted} /></Pressable> : null}
    </View>

    {showPanel ? <View style={styles.panel}>
      {!term ? <>
        <Text style={styles.panelTitle}>{tr('Popular searches')}</Text>
        <View style={styles.chips}>{POPULAR_SEARCHES.map((label) => <Pressable key={label} onPress={() => setSearch(label)} style={styles.chip}><Ionicons name="trending-up" size={14} color={colors.primary} /><Text style={styles.chipText}>{tr(label)}</Text></Pressable>)}</View>
        {groups.length ? <><Text style={styles.panelTitle}>{tr('Browse categories')}</Text>{groups.slice(0, 5).map((key) => <SuggestionRow key={key} title={tr(GROUP_LABELS[key])} subtitle={tr('Category')} art={<ApplianceArt appliance={key} size={20} style={styles.rowArt} />} onPress={() => openGroup(key)} />)}</> : null}
      </> : allServices.isLoading ? <ServiceCardSkeleton count={1} /> : suggestions.services.length || suggestions.groups.length ? <>
        {suggestions.groups.map((key) => <SuggestionRow key={key} title={tr(GROUP_LABELS[key])} subtitle={tr('Category · see all services')} art={<ApplianceArt appliance={key} size={20} style={styles.rowArt} />} onPress={() => openGroup(key)} />)}
        {suggestions.services.map((service) => <SuggestionRow key={service.id} title={service.name} subtitle={`${service.category.name} · ${t('startsAt')} ${money(service.effective_price)}`} art={<ApplianceArt appliance={serviceKey(service)} size={20} style={styles.rowArt} />} onPress={() => openService(service.slug)} />)}
      </> : <MessageState title={t('noMatches')} message={t('tryAnother')} actionLabel={tr('Browse all services')} onAction={() => goToTab('/(tabs)/categories')} />}
    </View> : <>
      <Pressable accessibilityRole="button" onPress={() => goToTab('/(tabs)/categories')} style={styles.banner}>
        <View style={styles.bannerCopy}>
          <Text style={styles.bannerTitle}>{tr('Smart appliance care')}</Text>
          <Text style={styles.bannerText}>{tr('Verified experts at your doorstep')}</Text>
          <View style={styles.bannerCta}><Text style={styles.bannerCtaText}>{tr('Book now')}</Text></View>
        </View>
        <Image source={require('../../../assets/services/ac.jpg')} contentFit="cover" style={styles.bannerImage} />
      </Pressable>

      {allServices.isLoading ? <LoadingState /> : allServices.isError ? <MessageState title={tr('Couldn’t load services')} message={allServices.error.message} actionLabel={tr('Retry')} onAction={() => void allServices.refetch()} /> : <View style={styles.categoryGrid}>
        {groups.map((key) => <Pressable key={key} accessibilityRole="button" onPress={() => openGroup(key)} style={({ pressed }) => [styles.category, pressed && styles.pressed]}>
          <ApplianceArt appliance={key} size={30} style={styles.categoryArt} />
          <Text numberOfLines={2} style={styles.categoryName}>{tr(GROUP_LABELS[key])}</Text>
        </Pressable>)}
      </View>}

      {mostBooked.length ? <>
        <SectionTitle title={tr('Most booked services')} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cards} style={styles.cardScroll}>
          {mostBooked.map((service) => <ProductCard key={service.id} service={service} onPress={() => openService(service.slug)} />)}
        </ScrollView>
      </> : null}

      {sections.map(({ key, families }) => <View key={key} style={styles.section}>
        <SectionTitle title={tr(GROUP_LABELS[key])} action={t('seeAll')} onPress={() => openGroup(key)} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cards} style={styles.cardScroll}>
          {families.map((family) => <ProductCard key={family.key} service={family.cheapest} title={family.title} from={family.options.length > 1} onPress={() => openService(family.cheapest.slug)} />)}
        </ScrollView>
      </View>)}

      <View style={styles.promise}>
        <Text style={styles.promiseTitle}>{tr('The Purple Squad promise')}</Text>
        <PromiseRow icon="shield-checkmark-outline" label={t('verifiedPros')} />
        <PromiseRow icon="pricetag-outline" label={t('upfrontPrice')} />
        <PromiseRow icon="calendar-outline" label={t('easyBooking')} />
      </View>
    </>}
  </Screen>;
}

/** Design's product card: picture tile, name, price and an outlined Add button. */
function ProductCard({ service, title, from, onPress }: { service: Service; title?: string; from?: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
    <Image source={serviceImage(service)} contentFit={serviceImageFit(service)} transition={150} style={styles.cardImage} />
    <Text numberOfLines={2} style={styles.cardTitle}>{title ?? service.name}</Text>
    <Text style={styles.cardPrice}>{from ? `${tr('Starts at')} ` : ''}{money(service.effective_price)}</Text>
    {from ? <ChooseButton onPress={onPress} style={styles.cardAdd} /> : <CartControl service={service} style={styles.cardAdd} />}
  </Pressable>;
}
function SuggestionRow({ title, subtitle, art, onPress }: { title: string; subtitle: string; art: ReactNode; onPress: () => void }) {
  return <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>{art}<View style={styles.rowCopy}><Text numberOfLines={1} style={styles.rowTitle}>{title}</Text><Text numberOfLines={1} style={styles.rowSubtitle}>{subtitle}</Text></View><Ionicons name="chevron-forward" size={18} color={colors.muted} /></Pressable>;
}
function SectionTitle({ title, action, onPress }: { title: string; action?: string; onPress?: () => void }) {
  return <View style={styles.sectionTitle}><Text style={styles.sectionText}>{title}</Text>{action ? <Pressable hitSlop={8} onPress={onPress}><Text style={styles.action}>{action}</Text></Pressable> : null}</View>;
}
function PromiseRow({ icon, label }: { icon: keyof typeof Ionicons.glyphMap; label: string }) {
  return <View style={styles.promiseRow}><Ionicons name={icon} size={20} color={colors.primary} /><Text style={styles.promiseText}>{label}</Text></View>;
}

const CARD_WIDTH = Math.min(Dimensions.get('window').width * 0.38, 160);
const styles = StyleSheet.create({
  topbar: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  locationBlock: { flex: 1, minWidth: 0 },
  locationLine: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  locationTitle: { flexShrink: 1, color: colors.heading, fontFamily: typography.bold, fontSize: 20 },
  address: { marginTop: 2, color: colors.body, fontFamily: typography.regular, fontSize: 13 },
  roundButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 20, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  cartBadge: { position: 'absolute', top: -4, right: -4, minWidth: 18, height: 18, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, borderRadius: 9, backgroundColor: colors.primary, borderWidth: 2, borderColor: colors.white },
  cartBadgeText: { color: colors.white, fontFamily: typography.bold, fontSize: 9 },
  areaMessage: { marginTop: -8, color: colors.danger, fontFamily: typography.medium, fontSize: 12 },
  searchBox: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, borderRadius: radius.button, borderWidth: 1.5, borderColor: '#DCDCE0', backgroundColor: colors.white },
  searchBoxActive: { borderColor: colors.primary },
  searchInput: { flex: 1, color: colors.heading, fontFamily: typography.regular, fontSize: 16 },
  panel: { gap: spacing.sm },
  panelTitle: { marginTop: spacing.sm, color: colors.muted, fontFamily: typography.bold, fontSize: 11, letterSpacing: 0.8, textTransform: 'uppercase' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: spacing.md, paddingVertical: 9, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  chipText: { color: colors.heading, fontFamily: typography.medium, fontSize: 13 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm, borderBottomWidth: 1, borderColor: colors.border },
  pressed: { opacity: 0.7 },
  rowArt: { width: 46, height: 46, borderRadius: radius.button },
  rowCopy: { flex: 1, minWidth: 0 },
  rowTitle: { color: colors.heading, fontFamily: typography.medium, fontSize: 15 },
  rowSubtitle: { marginTop: 2, color: colors.body, fontFamily: typography.regular, fontSize: 12 },
  banner: { minHeight: 150, flexDirection: 'row', alignItems: 'center', overflow: 'hidden', borderRadius: 6, backgroundColor: colors.deep },
  bannerCopy: { flex: 1, gap: spacing.sm, padding: spacing.xl, paddingRight: 0 },
  bannerTitle: { color: colors.white, fontFamily: typography.bold, fontSize: 22, lineHeight: 28 },
  bannerText: { color: 'rgba(255,255,255,0.85)', fontFamily: typography.regular, fontSize: 13 },
  bannerCta: { alignSelf: 'flex-start', marginTop: spacing.xs, paddingHorizontal: 22, paddingVertical: 10, borderRadius: radius.pill, backgroundColor: colors.white },
  bannerCtaText: { color: colors.heading, fontFamily: typography.medium, fontSize: 15 },
  bannerImage: { width: 112, height: 112, marginRight: spacing.lg, borderRadius: radius.card },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.lg, marginHorizontal: -4 },
  category: { width: '25%', alignItems: 'center', gap: 6, paddingHorizontal: 4 },
  categoryArt: { width: '100%', aspectRatio: 1, borderRadius: radius.card, backgroundColor: colors.tile },
  categoryName: { minHeight: 30, color: colors.heading, fontFamily: typography.regular, fontSize: 12, lineHeight: 15, textAlign: 'center' },
  section: { gap: 18 },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.sm },
  sectionText: { flex: 1, color: colors.heading, fontFamily: typography.bold, fontSize: 22 },
  action: { color: colors.primary, fontFamily: typography.medium, fontSize: 15 },
  cardScroll: { marginHorizontal: -spacing.lg },
  cards: { gap: spacing.lg, paddingHorizontal: spacing.lg },
  card: { width: CARD_WIDTH, gap: 6 },
  cardImage: { width: CARD_WIDTH, height: CARD_WIDTH * 0.82, borderRadius: radius.card, backgroundColor: colors.tileWarm },
  cardTitle: { minHeight: 38, marginTop: 2, color: colors.heading, fontFamily: typography.regular, fontSize: 15, lineHeight: 19 },
  cardPrice: { color: colors.heading, fontFamily: typography.medium, fontSize: 14 },
  cardAdd: { alignSelf: 'flex-start', marginTop: 4 },
  promise: { gap: spacing.md, marginTop: spacing.sm, padding: spacing.xl, borderRadius: radius.card, backgroundColor: colors.primarySoft },
  promiseTitle: { color: colors.heading, fontFamily: typography.bold, fontSize: 20 },
  promiseRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  promiseText: { color: colors.heading, fontFamily: typography.regular, fontSize: 15 },
});
