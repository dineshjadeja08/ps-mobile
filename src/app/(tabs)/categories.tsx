import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ApplianceArt } from '@/components/category-art';
import { ServiceRow } from '@/components/service-row';
import { Screen } from '@/components/ui/screen';
import { MessageState } from '@/components/ui/states';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';
import { categoryTiles, GROUP_LABELS, type ApplianceKey } from '@/lib/catalogue';
import { tr } from '@/i18n';
import { colors, radius, spacing, typography } from '@/theme/tokens';

/** Sections of the services menu, as in the design's "Large appliances / Other appliances" sheet. */
const SECTIONS: { title: string; keys: ApplianceKey[] }[] = [
  { title: 'Large appliances', keys: ['ac', 'washing-machine', 'refrigerator', 'tv'] },
  { title: 'Other appliances', keys: ['geyser', 'water-purifier', 'microwave', 'dishwasher', 'chimney', 'cctv'] },
  { title: 'Home care', keys: ['water-tank', 'sofa', 'mosquito-net'] },
];

export default function CategoriesScreen() {
  const [search, setSearch] = useState('');
  // Same query as Home, so the list comes from cache instantly.
  const services = useQuery({ queryKey: ['catalogue'], queryFn: api.catalogue.all });
  const all = useMemo(() => services.data?.services ?? [], [services.data]);
  const categoryNames = useMemo(() => new Map(services.data?.categories.map((item) => [item.slug, item.name])), [services.data]);
  const present = useMemo(() => new Set(categoryTiles(services.data?.categories ?? [])), [services.data]);
  const term = search.trim().toLowerCase();
  const matches = useMemo(() => (term ? all.filter((item) => `${item.name} ${item.summary} ${categoryNames.get(item.category) ?? ''}`.toLowerCase().includes(term)) : []), [all, categoryNames, term]);
  const open = (group: ApplianceKey) => router.push({ pathname: '/category/[group]', params: { group } });
  return <Screen title={tr('Services')} refreshing={services.isRefetching} onRefresh={() => void services.refetch()}>
    <View style={styles.search}><Ionicons name="search-outline" size={20} color={colors.body} /><TextInput value={search} onChangeText={setSearch} placeholder={tr('Search for ‘{term}’', { term: tr('AC service') })} placeholderTextColor={colors.body} style={styles.searchInput} />{search ? <Pressable accessibilityLabel={tr('Clear search')} onPress={() => setSearch('')}><Ionicons name="close-circle" size={20} color={colors.muted} /></Pressable> : null}</View>
    {services.isError ? <MessageState title={tr('Couldn’t load services')} message={services.error.message} actionLabel={tr('Retry')} onAction={() => void services.refetch()} />
      : term ? (matches.length ? <View>{matches.map((service) => <ServiceRow key={service.id} service={service} />)}</View> : <EmptyState icon="search" appliances={['refrigerator', 'water-purifier']} title={tr('No matches for “{term}”', { term: search.trim() })} message={tr('Try a shorter word, or browse all services.')} />)
      : SECTIONS.map(({ title, keys }) => {
        const shown = services.isLoading ? keys : keys.filter((key) => present.has(key));
        if (!shown.length) return null;
        return <View key={title} style={styles.section}>
          <Text style={styles.sectionTitle}>{tr(title)}</Text>
          <View style={styles.grid}>{shown.map((key) => services.isLoading ? <View key={key} style={styles.tile}><Skeleton width="100%" height={76} borderRadius={radius.card} /></View> : <Pressable key={key} accessibilityRole="button" onPress={() => open(key)} style={({ pressed }) => [styles.tile, pressed && styles.pressed]}>
            <ApplianceArt appliance={key} style={styles.art} />
            <Text numberOfLines={2} style={styles.name}>{tr(GROUP_LABELS[key])}</Text>
          </Pressable>)}</View>
        </View>;
      })}
  </Screen>;
}

const styles = StyleSheet.create({
  search: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, borderRadius: radius.button, borderWidth: 1.5, borderColor: '#DCDCE0', backgroundColor: colors.white },
  searchInput: { flex: 1, color: colors.heading, fontFamily: typography.regular, fontSize: 16 },
  section: { gap: spacing.lg, marginTop: spacing.sm },
  sectionTitle: { color: colors.heading, fontFamily: typography.bold, fontSize: 20 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.lg, marginHorizontal: -4 },
  tile: { width: '25%', alignItems: 'center', gap: 6, paddingHorizontal: 4 },
  pressed: { opacity: 0.7 },
  art: { width: '100%', aspectRatio: 1, borderRadius: radius.card, backgroundColor: colors.tile },
  name: { minHeight: 30, color: colors.heading, fontFamily: typography.regular, fontSize: 12, lineHeight: 15, textAlign: 'center' },
});
