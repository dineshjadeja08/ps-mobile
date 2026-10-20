import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { FamilyCard } from '@/components/family-card';
import { Screen } from '@/components/ui/screen';
import { MessageState } from '@/components/ui/states';
import { ServiceCardSkeleton } from '@/components/ui/skeleton';
import { CategoryTile } from '@/components/category-tile';
import { api } from '@/lib/api';
import { groupFamilies } from '@/lib/families';
import { GROUP_LABELS, groupsIn, isApplianceKey, serviceKey, type ApplianceKey } from '@/lib/catalogue';
import { tr } from '@/i18n';
import { colors, radius, spacing, typography } from '@/theme/tokens';

const CHIP_WIDTH = 92;

export default function CategoriesScreen() {
  const params = useLocalSearchParams<{ group?: string }>();
  const [group, setGroup] = useState<ApplianceKey | null>(isApplianceKey(params.group) ? params.group : null);
  // The tab stays mounted, so follow category links from Home, All services and search.
  const [linkedGroup, setLinkedGroup] = useState(params.group);
  if (params.group !== linkedGroup) { setLinkedGroup(params.group); setGroup(isApplianceKey(params.group) ? params.group : null); }
  const [search, setSearch] = useState('');
  // Same query as Home and All services, so the list comes from cache instantly.
  const services = useQuery({ queryKey: ['services', ''], queryFn: () => api.catalogue.services({ page_size: 100 }) });
  const all = useMemo(() => services.data?.results ?? [], [services.data]);
  const groups = useMemo(() => groupsIn(all), [all]);
  const filtered = useMemo(() => all.filter((item) => (!group || serviceKey(item) === group) && `${item.name} ${item.short_description}`.toLowerCase().includes(search.trim().toLowerCase())), [all, group, search]);
  const families = useMemo(() => groupFamilies(filtered), [filtered]);
  const selectedName = group ? tr(GROUP_LABELS[group]) : tr('All services');
  // Keep the selected category chip in view (e.g. after arriving from Home).
  const chipScroll = useRef<ScrollView>(null);
  const selectedIndex = group ? groups.indexOf(group) + 1 : 0;
  useEffect(() => { chipScroll.current?.scrollTo({ x: Math.max(0, selectedIndex * (CHIP_WIDTH + spacing.sm) - spacing.lg), animated: true }); }, [selectedIndex]);
  return <Screen title={tr('Services')} subtitle={tr('Choose what your home needs today.')} refreshing={services.isRefetching} onRefresh={() => void services.refetch()}>
    <View style={styles.promo}><View style={styles.promoCopy}><Text style={styles.promoEyebrow}>{tr('BOOK WITH CONFIDENCE')}</Text><Text style={styles.promoTitle}>{tr('Trusted experts.')}{`\n`}{tr('Transparent prices.')}</Text></View><View style={styles.promoMark}><Ionicons name="shield-checkmark" size={42} color={colors.white} /></View></View>
    <View style={styles.search}><View style={styles.searchIcon}><Ionicons name="search" size={17} color={colors.white} /></View><TextInput value={search} onChangeText={setSearch} placeholder={tr('Search AC, fridge, TV…')} placeholderTextColor="#8A8597" style={styles.searchInput} />{search ? <Pressable onPress={() => setSearch('')}><Ionicons name="close-circle" size={20} color={colors.muted} /></Pressable> : null}</View>
    <ScrollView ref={chipScroll} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={styles.chipScroll}>
      <CategoryTile group={null} active={!group} onPress={() => setGroup(null)} style={[styles.tile, !group && styles.tileActive]} />
      {groups.map((key) => <CategoryTile key={key} group={key} active={group === key} onPress={() => setGroup(key)} style={[styles.tile, group === key && styles.tileActive]} />)}
    </ScrollView>
    <View style={styles.sectionHeading}><View style={styles.headingCopy}><Text style={styles.sectionTitle}>{selectedName}</Text><Text style={styles.sectionSubtitle}>{services.isLoading ? tr('Loading services…') : families.length === 1 ? tr('1 service available') : tr('{count} services available', { count: families.length })}</Text></View><View style={styles.verified}><Ionicons name="shield-checkmark" size={15} color={colors.success} /><Text style={styles.verifiedText}>{tr('Verified')}</Text></View></View>
    {services.isLoading ? <ServiceCardSkeleton /> : services.isError ? <MessageState title={tr('Couldn’t load services')} message={services.error.message} actionLabel={tr('Retry')} onAction={() => void services.refetch()} /> : families.length ? <View>{families.map((family) => <FamilyCard key={family.key} family={family} />)}</View> : <MessageState title={tr('No services found')} message={tr('Try another category or a shorter search.')} actionLabel={group ? tr('Show all services') : undefined} onAction={group ? () => setGroup(null) : undefined} />}
  </Screen>;
}
const styles = StyleSheet.create({ promo: { minHeight: 132, flexDirection: 'row', overflow: 'hidden', borderRadius: 22, backgroundColor: colors.primary }, promoCopy: { flex: 1, justifyContent: 'center', padding: 20 }, promoEyebrow: { color: '#E6D1FF', fontFamily: typography.extrabold, fontSize: 9, letterSpacing: 1.1 }, promoTitle: { marginTop: 7, color: colors.white, fontFamily: typography.extrabold, fontSize: 21, lineHeight: 27 }, promoMark: { width: 104, alignItems: 'center', justifyContent: 'center', borderTopLeftRadius: 70, borderBottomLeftRadius: 70, backgroundColor: '#7B41C2' }, search: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 56, paddingHorizontal: spacing.md, borderRadius: radius.pill, backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.primary, shadowColor: colors.primaryPressed, shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 2 }, searchIcon: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: colors.primary }, searchInput: { flex: 1, color: colors.heading, fontFamily: typography.regular, fontSize: 15 }, chipScroll: { marginHorizontal: -spacing.lg }, chips: { gap: spacing.sm, paddingVertical: 2, paddingHorizontal: spacing.lg }, headingCopy: { flex: 1 }, tile: { width: CHIP_WIDTH, paddingVertical: spacing.sm, paddingHorizontal: 4, borderRadius: 18, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border }, tileActive: { borderWidth: 2, borderColor: colors.primary, backgroundColor: colors.primarySoft }, tileArt: { width: 72, aspectRatio: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 17, backgroundColor: colors.primarySoft }, tileImage: { width: 72, height: 61 }, tileText: { minHeight: 32, color: colors.heading, fontFamily: typography.semibold, fontSize: 12, lineHeight: 16, textAlign: 'center' }, tileTextActive: { color: colors.primary, fontFamily: typography.bold }, sectionHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, sectionTitle: { color: colors.heading, fontFamily: typography.extrabold, fontSize: 21 }, sectionSubtitle: { marginTop: 2, color: colors.body, fontFamily: typography.regular, fontSize: 11 }, verified: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.successSoft }, verifiedText: { color: colors.success, fontFamily: typography.bold, fontSize: 10 } });
