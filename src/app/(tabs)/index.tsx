import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { BackHandler, Dimensions, Keyboard, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, ToastAndroid } from 'react-native';
import { ServiceCard, serviceImage, serviceImageFit } from '@/components/service-card';
import { Screen } from '@/components/ui/screen';
import { LoadingState, MessageState } from '@/components/ui/states';
import { ServiceCardSkeleton } from '@/components/ui/skeleton';
import { ApplianceArt, CategoryArt } from '@/components/category-art';
import { api, money } from '@/lib/api';
import { serviceKey } from '@/lib/catalogue';
import { useT } from '@/i18n';
import { useAuth } from '@/stores/auth';
import { useServiceLocation } from '@/stores/location';
import { goToTab } from '@/lib/navigation';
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
    if (!term) return { services: [], categories: [] };
    const tokens = searchTokens(term);
    const rank = (name: string) => (name.toLowerCase().startsWith(term) ? 0 : matchesAll(name, tokens) ? 1 : 2);
    const matchingServices = services.filter((item) => matchesAll(`${item.name} ${item.slug} ${item.category.name} ${item.short_description}`, tokens)).sort((a, b) => rank(a.name) - rank(b.name)).slice(0, 6);
    const matchingCategories = (categories.data ?? []).filter((item) => matchesAll(`${item.name} ${item.slug}`, tokens)).slice(0, 3);
    return { services: matchingServices, categories: matchingCategories };
  }, [term, services, categories.data]);
  const mostBooked = useMemo(() => {
    const flagged = popular.data?.results.length ? popular.data.results : services.filter((item) => item.is_popular || item.is_featured);
    if (flagged.length) return flagged.slice(0, 8);
    return services.filter((item) => MOST_BOOKED_HINTS.some((hint) => `${item.slug} ${item.category.slug}`.includes(hint))).slice(0, 8);
  }, [popular.data, services]);
  const trending = useMemo(() => (mostBooked.length ? mostBooked : services).slice(0, 4), [mostBooked, services]);

  const categoryItems = categories.data?.slice(0, 5) ?? [];
  const gridServices = services.slice(0, 7);
  const openService = (slug: string) => { setSearchFocused(false); router.push({ pathname: '/service/[slug]', params: { slug } }); };
  const openCategory = (slug: string) => { setSearchFocused(false); goToTab({ pathname: '/(tabs)/categories', params: { category: slug } }); };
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
      ToastAndroid.show('Press back again to exit', ToastAndroid.SHORT);
      return true;
    });
    return () => subscription.remove();
  }, [showPanel]));

  return <Screen refreshing={categories.isRefetching || allServices.isRefetching} onRefresh={() => void Promise.all([categories.refetch(), allServices.refetch(), popular.refetch()])}>
    <View style={styles.topbar}>
      <Image source={require('../../../assets/brand/logo.png')} contentFit="contain" style={styles.logo} />
      <View style={styles.locationBlock}>
        <View style={styles.locationLine}><Ionicons name="location" size={18} color={colors.primary} /><Text style={styles.locationLabel}>{t('serviceLocation').toUpperCase()}</Text></View>
        <Pressable onPress={() => router.push('/location-search')} style={styles.addressButton}><Text numberOfLines={1} style={styles.address}>{location?.address || t('chooseLocation')}</Text><Ionicons name="chevron-down" size={16} color={colors.heading} /></Pressable>
      </View>
      <Pressable accessibilityLabel="Open cart" onPress={() => router.push(user ? '/cart' : { pathname: '/login', params: { returnTo: '/cart' } })} style={styles.cartButton}><Ionicons name="bag-handle-outline" size={22} color={colors.heading} />{cart.data?.count ? <View style={styles.cartBadge}><Text style={styles.cartBadgeText}>{cart.data.count > 9 ? '9+' : cart.data.count}</Text></View> : null}</Pressable>
    </View>

    {area.data ? <Text style={[styles.areaMessage, { color: area.data.is_supported ? colors.success : colors.danger }]}>{area.data.is_supported ? `${t('availableIn')} ${area.data.service_area?.name ?? postalCode}` : t('unavailableArea')}</Text> : null}

    {!showPanel ? <View style={styles.hero}>
      <Image source={require('../../../assets/images/welcome-hero.jpg')} contentFit="cover" contentPosition="center" style={styles.heroImage} />
      <View style={styles.heroShade} />
      <View style={styles.heroCopy}>
        <Text style={styles.heroEyebrow}>PURPLE SQUAD HOME CARE</Text>
        <Text style={styles.heroTitle}>Expert service,{`\n`}right at your doorstep.</Text>
        <View style={styles.heroTrust}><Ionicons name="shield-checkmark" size={15} color={colors.white} /><Text style={styles.heroTrustText}>Verified professionals · Clear pricing</Text></View>
      </View>
    </View> : null}

    <View style={[styles.searchBox, showPanel && styles.searchBoxActive]}>
      {showPanel ? <Pressable accessibilityLabel="Close search" hitSlop={10} onPress={() => { setSearch(''); setSearchFocused(false); Keyboard.dismiss(); }}><Ionicons name="arrow-back" size={21} color={colors.primary} /></Pressable> : <Ionicons name="search" size={21} color={colors.muted} />}
      <TextInput value={search} onChangeText={setSearch} onFocus={() => setSearchFocused(true)} placeholder={t('searchPlaceholder')} placeholderTextColor={colors.muted} style={styles.searchInput} returnKeyType="search" />
      {search ? <Pressable accessibilityLabel="Clear search" hitSlop={10} onPress={() => setSearch('')}><Ionicons name="close-circle" size={20} color={colors.muted} /></Pressable> : null}
    </View>

    {showPanel ? <View style={styles.panel}>
      {!term ? <>
        <Text style={styles.panelTitle}>Popular searches</Text>
        <View style={styles.chips}>{POPULAR_SEARCHES.map((label) => <Pressable key={label} onPress={() => setSearch(label)} style={styles.chip}><Ionicons name="trending-up" size={14} color={colors.primary} /><Text style={styles.chipText}>{label}</Text></Pressable>)}</View>
        {categoryItems.length ? <><Text style={styles.panelTitle}>Browse categories</Text>{categoryItems.map((category) => <SuggestionRow key={category.id} title={category.name} subtitle="Category" art={<CategoryArt category={category} size={20} style={styles.rowArt} />} onPress={() => openCategory(category.slug)} />)}</> : null}
      </> : allServices.isLoading ? <ServiceCardSkeleton count={1} /> : suggestions.services.length || suggestions.categories.length ? <>
        {suggestions.categories.map((category) => <SuggestionRow key={category.id} title={category.name} subtitle="Category · see all services" art={<CategoryArt category={category} size={20} style={styles.rowArt} />} onPress={() => openCategory(category.slug)} />)}
        {suggestions.services.map((service) => <SuggestionRow key={service.id} title={service.name} subtitle={`${service.category.name} · ${t('startsAt')} ${money(service.effective_price)}`} art={<ApplianceArt appliance={serviceKey(service)} size={20} style={styles.rowArt} />} onPress={() => openService(service.slug)} />)}
      </> : <MessageState title={t('noMatches')} message={t('tryAnother')} actionLabel="Browse all services" onAction={() => router.push('/all-categories')} />}
    </View> : <>
      <SectionTitle title="Our Services" action={t('seeAll')} onPress={() => router.push('/all-categories')} />
      {allServices.isLoading ? <LoadingState /> : allServices.isError ? <MessageState title="Couldn’t load services" message={allServices.error.message} actionLabel="Retry" onAction={() => void allServices.refetch()} /> : <View style={styles.categoryGrid}>
        {gridServices.map((service) => <Pressable key={service.id} onPress={() => openService(service.slug)} style={styles.category}>
          <ApplianceArt appliance={serviceKey(service)} size={30} style={styles.categoryArt} />
          <Text numberOfLines={2} style={styles.categoryName}>{service.name}</Text>
        </Pressable>)}
        <Pressable onPress={() => router.push('/all-categories')} style={styles.category}><View style={styles.categoryArt}><Ionicons name="grid-outline" size={29} color={colors.primary} /></View><Text style={styles.categoryName}>{t('viewAll')}</Text></Pressable>
      </View>}

      {mostBooked.length ? <>
        <SectionTitle title="Most booked services" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={BANNER_WIDTH + spacing.md} decelerationRate="fast" contentContainerStyle={styles.banners} style={styles.bannerScroll}>
          {mostBooked.map((service, index) => <Pressable key={service.id} accessibilityRole="button" onPress={() => openService(service.slug)} style={({ pressed }) => [styles.banner, { backgroundColor: BANNER_COLORS[index % BANNER_COLORS.length] }, pressed && styles.bannerPressed]}>
            <View style={styles.bannerCopy}>
              <Text style={styles.bannerEyebrow}>{index === 0 ? 'MOST BOOKED' : 'POPULAR'}</Text>
              <Text numberOfLines={2} style={styles.bannerTitle}>{service.name}</Text>
              <Text style={styles.bannerPrice}>{t('startsAt')} {money(service.effective_price)}</Text>
              <View style={styles.bannerCta}><Text style={styles.bannerCtaText}>Book now</Text><Ionicons name="arrow-forward" size={13} color={colors.primary} /></View>
            </View>
            <Image source={serviceImage(service)} contentFit={serviceImageFit(service)} transition={150} style={styles.bannerImage} />
          </Pressable>)}
        </ScrollView>
      </> : null}

      <View style={styles.assurance}><Assurance icon="shield-checkmark-outline" label={t('verifiedPros')} /><Assurance icon="pricetag-outline" label={t('upfrontPrice')} /><Assurance icon="calendar-outline" label={t('easyBooking')} /></View>
      <SectionTitle title="Trending Near You" action={t('seeAll')} onPress={() => goToTab('/(tabs)/trending')} />
      {allServices.isLoading ? <ServiceCardSkeleton /> : allServices.isError ? <MessageState title="Couldn’t load services" message={allServices.error.message} actionLabel="Retry" onAction={() => void allServices.refetch()} /> : trending.map((service) => <ServiceCard key={service.id} service={service} />)}
    </>}
  </Screen>;
}

const BANNER_WIDTH = Math.min(Dimensions.get('window').width * 0.8, 340);
const BANNER_COLORS = [colors.primary, '#3F1D7A', '#B4510F', '#1F5F4A'];

function SuggestionRow({ title, subtitle, art, onPress }: { title: string; subtitle: string; art: ReactNode; onPress: () => void }) {
  return <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}>{art}<View style={styles.rowCopy}><Text numberOfLines={1} style={styles.rowTitle}>{title}</Text><Text numberOfLines={1} style={styles.rowSubtitle}>{subtitle}</Text></View><Ionicons name="chevron-forward" size={18} color={colors.muted} /></Pressable>;
}
function SectionTitle({ title, action, onPress }: { title: string; action?: string; onPress?: () => void }) {
  return <View style={styles.sectionTitle}><Text style={styles.sectionText}>{title}</Text>{action ? <Pressable hitSlop={8} onPress={onPress}><Text style={styles.action}>{action}</Text></Pressable> : null}</View>;
}
function Assurance({ icon, label }: { icon: keyof typeof Ionicons.glyphMap; label: string }) {
  return <View style={styles.assuranceItem}><Ionicons name={icon} size={21} color={colors.primary} /><Text style={styles.assuranceText}>{label}</Text></View>;
}

const styles = StyleSheet.create({
  topbar: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  logo: { width: 44, height: 44, borderRadius: 12 },
  locationBlock: { flex: 1, minWidth: 0 },
  locationLine: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  locationLabel: { color: colors.primary, fontFamily: typography.extrabold, fontSize: 9, letterSpacing: 1 },
  addressButton: { maxWidth: '92%', flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 2 },
  address: { maxWidth: '90%', color: colors.heading, fontFamily: typography.bold, fontSize: 15 },
  cartButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.white, shadowColor: '#251436', shadowOpacity: 0.08, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 2 },
  cartBadge: { position: 'absolute', top: -3, right: -2, minWidth: 18, height: 18, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, borderRadius: 9, backgroundColor: colors.accent, borderWidth: 2, borderColor: colors.background },
  cartBadgeText: { color: colors.white, fontFamily: typography.extrabold, fontSize: 8 },
  areaMessage: { marginTop: -10, fontFamily: typography.semibold, fontSize: 11 },
  hero: { position: 'relative', height: 176, overflow: 'hidden', borderRadius: 22, backgroundColor: '#261432' },
  heroImage: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  heroShade: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(24,10,35,0.48)' },
  heroCopy: { flex: 1, justifyContent: 'center', paddingHorizontal: 20, paddingBottom: 12 },
  heroEyebrow: { color: '#E5D1FF', fontFamily: typography.extrabold, fontSize: 9, letterSpacing: 1.2 },
  heroTitle: { marginTop: 7, color: colors.white, fontFamily: typography.extrabold, fontSize: 23, lineHeight: 29, letterSpacing: -0.4 },
  heroTrust: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 },
  heroTrustText: { color: colors.white, fontFamily: typography.semibold, fontSize: 10 },
  searchBox: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: -42, marginHorizontal: spacing.md, paddingHorizontal: spacing.md, borderRadius: radius.pill, backgroundColor: colors.white, borderWidth: 1, borderColor: '#E1DFE7', shadowColor: '#21112E', shadowOpacity: 0.13, shadowRadius: 12, shadowOffset: { width: 0, height: 5 }, elevation: 5 },
  searchBoxActive: { marginTop: 0, marginHorizontal: 0, borderColor: colors.primary },
  panel: { gap: spacing.sm },
  panelTitle: { marginTop: spacing.sm, color: colors.muted, fontFamily: typography.bold, fontSize: 11, letterSpacing: 0.8, textTransform: 'uppercase' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: spacing.md, paddingVertical: 9, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  chipText: { color: colors.heading, fontFamily: typography.semibold, fontSize: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.sm, borderRadius: radius.button, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  rowPressed: { opacity: 0.6 },
  rowArt: { width: 46, height: 46, borderRadius: 12 },
  rowCopy: { flex: 1, minWidth: 0 },
  rowTitle: { color: colors.heading, fontFamily: typography.bold, fontSize: 14 },
  rowSubtitle: { marginTop: 2, color: colors.body, fontFamily: typography.regular, fontSize: 12 },
  bannerScroll: { marginHorizontal: -spacing.lg },
  banners: { gap: spacing.md, paddingHorizontal: spacing.lg },
  banner: { width: BANNER_WIDTH, minHeight: 148, flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg, borderRadius: 22, overflow: 'hidden' },
  bannerPressed: { opacity: 0.88, transform: [{ scale: 0.99 }] },
  bannerCopy: { flex: 1, minWidth: 0, gap: 4 },
  bannerEyebrow: { color: 'rgba(255,255,255,0.75)', fontFamily: typography.extrabold, fontSize: 9, letterSpacing: 1.2 },
  bannerTitle: { color: colors.white, fontFamily: typography.extrabold, fontSize: 18, lineHeight: 23 },
  bannerPrice: { color: 'rgba(255,255,255,0.9)', fontFamily: typography.semibold, fontSize: 12 },
  bannerCta: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6, paddingHorizontal: spacing.md, paddingVertical: 7, borderRadius: radius.pill, backgroundColor: colors.white },
  bannerCtaText: { color: colors.primary, fontFamily: typography.bold, fontSize: 12 },
  bannerImage: { width: 96, height: 96, borderRadius: 18, backgroundColor: '#F4F4F4' },
  searchInput: { flex: 1, color: colors.heading, fontFamily: typography.regular, fontSize: 14 },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.xs },
  sectionText: { color: colors.heading, fontFamily: typography.extrabold, fontSize: 20, letterSpacing: -0.3 },
  action: { color: colors.primary, fontFamily: typography.bold, fontSize: 12 },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingVertical: spacing.sm, borderRadius: radius.card, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  category: { width: '25%', alignItems: 'center', gap: 6, paddingHorizontal: 3, paddingVertical: 9 },
  categoryArt: { width: 62, height: 58, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: colors.primarySoft },
  categoryName: { minHeight: 28, color: colors.heading, fontFamily: typography.semibold, fontSize: 10, lineHeight: 14, textAlign: 'center' },
  assurance: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.md, paddingHorizontal: spacing.sm, borderRadius: 16, backgroundColor: colors.primarySoft },
  assuranceItem: { flex: 1, alignItems: 'center', gap: 5 },
  assuranceText: { color: colors.heading, fontFamily: typography.semibold, fontSize: 10 },
});
