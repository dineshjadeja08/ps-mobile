import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApplianceArt } from '@/components/category-art';
import { useCart } from '@/components/cart-control';
import { ServiceRow } from '@/components/service-row';
import { serviceImage, serviceImageFit } from '@/components/service-card';
import { MessageState } from '@/components/ui/states';
import { EmptyState } from '@/components/ui/empty-state';
import { ServiceCardSkeleton } from '@/components/ui/skeleton';
import { BottomSheet } from '@/components/ui/sheet';
import { api, money } from '@/lib/api';
import { GROUP_LABELS, isApplianceKey, servicesIn } from '@/lib/catalogue';
import { tr } from '@/i18n';
import { colors, radius, spacing, typography } from '@/theme/tokens';

/** One category (e.g. AC Service): hero, then each service once. Sizes are picked on the service's page. */
export default function CategoryScreen() {
  const { group } = useLocalSearchParams<{ group: string }>();
  const insets = useSafeAreaInsets();
  const services = useQuery({ queryKey: ['catalogue'], queryFn: api.catalogue.all });
  const cart = useCart();
  const [searching, setSearching] = useState(false);
  const [search, setSearch] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);
  const listTop = useRef(0);
  const offsets = useRef<Record<string, number>>({});
  const term = search.trim().toLowerCase();
  const list = useMemo(() => servicesIn(services.data?.services ?? [], group).filter((item) => !term || `${item.name} ${item.summary}`.toLowerCase().includes(term)), [services.data, group, term]);
  const banner = services.data?.categories.find((item) => item.slug === group)?.banner;
  if (!isApplianceKey(group)) return <Redirect href="/(tabs)/categories" />;
  const title = tr(GROUP_LABELS[group]);
  const jumpTo = (key: string) => { setMenuOpen(false); scroll.current?.scrollTo({ y: Math.max(0, listTop.current + (offsets.current[key] ?? 0) - spacing.md), animated: true }); };
  const cartCount = cart.data?.count ?? 0;

  return <SafeAreaView edges={['top']} style={styles.safe}>
    <View style={styles.header}>
      <Pressable accessibilityLabel={tr('Go back')} hitSlop={12} onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}><Ionicons name="chevron-back" size={24} color={colors.heading} /></Pressable>
      {searching ? <TextInput autoFocus value={search} onChangeText={setSearch} placeholder={tr('Search in {name}', { name: title })} placeholderTextColor={colors.muted} style={styles.searchInput} /> : <Text numberOfLines={1} accessibilityRole="header" style={styles.title}>{title}</Text>}
      <Pressable accessibilityLabel={searching ? tr('Close search') : tr('Search')} hitSlop={12} onPress={() => { setSearching(!searching); setSearch(''); }}><Ionicons name={searching ? 'close' : 'search-outline'} size={22} color={colors.heading} /></Pressable>
    </View>
    <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, { paddingBottom: 110 + insets.bottom }]}>
      {!term ? <View style={styles.hero}>
        <View style={styles.heroCopy}><Text style={styles.heroTitle}>{title}</Text><Text style={styles.heroText}>{tr('Expert service at your doorstep')}</Text><View style={styles.heroBadge}><Ionicons name="shield-checkmark" size={14} color={colors.primary} /><Text style={styles.heroBadgeText}>{tr('Verified professionals')}</Text></View></View>
        {banner ? <Image source={banner} contentFit="cover" style={styles.heroArt} /> : <ApplianceArt appliance={group} style={styles.heroArt} />}
      </View> : null}
      {services.isLoading ? <ServiceCardSkeleton count={4} /> : services.isError ? <MessageState title={tr('Couldn’t load services')} message={services.error.message} actionLabel={tr('Retry')} onAction={() => void services.refetch()} /> : !list.length ? <EmptyState icon="search" appliances={['ac', 'tv']} title={term ? tr('No matches for “{term}”', { term: search.trim() }) : tr('No services here yet')} message={term ? tr('Try a shorter word, or browse all services.') : tr('Please check back soon or browse other services.')} actionLabel={tr('See all services')} onAction={() => router.push('/(tabs)/categories')} /> : <>
        <View onLayout={(event) => { listTop.current = event.nativeEvent.layout.y; }}>
          {list.map((service) => <View key={service.id} onLayout={(event) => { offsets.current[service.id] = event.nativeEvent.layout.y; }}><ServiceRow service={service} /></View>)}
        </View>
      </>}
    </ScrollView>
    <View style={[styles.bottom, cartCount ? styles.bottomFilled : null, { paddingBottom: insets.bottom + spacing.md }]}>
      {cartCount ? <>
        {list.length > 1 ? <Pressable accessibilityRole="button" onPress={() => setMenuOpen(true)} style={styles.menuPill}><Ionicons name="menu" size={16} color={colors.white} /><Text style={styles.menuPillText}>{tr('Menu')}</Text></Pressable> : null}
        <View style={styles.cartBar}>
          <View><Text style={styles.cartTotal}>{money(cart.data!.total)}</Text><Text style={styles.cartCount}>{cartCount === 1 ? tr('1 item') : tr('{count} items', { count: cartCount })}</Text></View>
          <Pressable accessibilityRole="button" onPress={() => router.push('/cart')} style={({ pressed }) => [styles.proceed, pressed && styles.pressed]}><Text style={styles.proceedText}>{tr('View cart')}</Text></Pressable>
        </View>
      </> : list.length > 1 ? <Pressable accessibilityRole="button" onPress={() => setMenuOpen(true)} style={({ pressed }) => [styles.menuButton, pressed && styles.pressed]}><Ionicons name="menu" size={20} color={colors.white} /><Text style={styles.menuText}>{tr('Menu')}</Text></Pressable> : null}
    </View>
    <BottomSheet visible={menuOpen} onClose={() => setMenuOpen(false)} title={tr('Choose a service')}>
      <View style={styles.tiles}>{list.map((service) => <Pressable key={service.id} accessibilityRole="button" onPress={() => jumpTo(service.id)} style={({ pressed }) => [styles.tile, pressed && styles.pressed]}>
        <Image source={serviceImage(service)} contentFit={serviceImageFit(service)} style={styles.tileArt} />
        <Text numberOfLines={2} style={styles.tileText}>{service.name}</Text>
      </Pressable>)}</View>
    </BottomSheet>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  header: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: spacing.lg, paddingHorizontal: spacing.lg },
  title: { flex: 1, color: colors.heading, fontFamily: typography.bold, fontSize: 21 },
  searchInput: { flex: 1, minHeight: 42, paddingHorizontal: spacing.md, borderRadius: radius.button, borderWidth: 1.5, borderColor: colors.primary, color: colors.heading, fontFamily: typography.regular, fontSize: 15 },
  content: { gap: spacing.xl, paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  hero: { minHeight: 150, flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.xl, borderRadius: radius.card, backgroundColor: colors.primarySoft },
  heroCopy: { flex: 1, gap: 6 },
  heroTitle: { color: colors.heading, fontFamily: typography.bold, fontSize: 22, lineHeight: 28 },
  heroText: { color: colors.body, fontFamily: typography.regular, fontSize: 14, lineHeight: 20 },
  heroBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4 },
  heroBadgeText: { color: colors.primary, fontFamily: typography.medium, fontSize: 12 },
  heroArt: { width: 100, height: 100, borderRadius: radius.card },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.lg, marginHorizontal: -4 },
  tile: { width: '25%', alignItems: 'center', gap: 6, paddingHorizontal: 4 },
  tileArt: { width: '100%', aspectRatio: 1, borderRadius: radius.card, backgroundColor: colors.tile },
  tileText: { color: colors.heading, fontFamily: typography.regular, fontSize: 12, lineHeight: 15, textAlign: 'center' },
  pressed: { opacity: 0.7 },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg },
  bottomFilled: { backgroundColor: colors.white },
  menuButton: { alignSelf: 'stretch', minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, borderRadius: radius.button, backgroundColor: colors.primary },
  menuText: { color: colors.white, fontFamily: typography.medium, fontSize: 17 },
  menuPill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: spacing.lg, paddingVertical: 9, borderRadius: radius.pill, backgroundColor: colors.ink },
  menuPillText: { color: colors.white, fontFamily: typography.medium, fontSize: 14 },
  cartBar: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, paddingTop: spacing.md, borderTopWidth: 1, borderColor: colors.border, backgroundColor: colors.white, marginHorizontal: -spacing.lg, paddingHorizontal: spacing.lg },
  cartTotal: { color: colors.heading, fontFamily: typography.bold, fontSize: 18 },
  cartCount: { color: colors.body, fontFamily: typography.regular, fontSize: 12 },
  proceed: { minWidth: 160, minHeight: 50, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.xl, borderRadius: radius.button, backgroundColor: colors.primary },
  proceedText: { color: colors.white, fontFamily: typography.medium, fontSize: 16 },
});
