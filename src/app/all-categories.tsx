import { useQuery } from '@tanstack/react-query';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ApplianceArt } from '@/components/category-art';
import { Screen } from '@/components/ui/screen';
import { MessageState } from '@/components/ui/states';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';
import { GROUP_LABELS, groupsIn } from '@/lib/catalogue';
import { goToTab } from '@/lib/navigation';
import { tr } from '@/i18n';
import { colors, radius, spacing, typography } from '@/theme/tokens';

/** Every service category as an icon grid, like the website's services menu. Tapping one lists its services. */
export default function AllServicesScreen() {
  const services = useQuery({ queryKey: ['services', ''], queryFn: () => api.catalogue.services({ page_size: 100 }) });
  return <Screen title={tr('All services')} subtitle={tr('Pick a category to see its services.')} refreshing={services.isRefetching} onRefresh={() => void services.refetch()}>
    {services.isError ? <MessageState title={tr('Couldn’t load services')} message={services.error.message} actionLabel={tr('Retry')} onAction={() => void services.refetch()} /> : <View style={styles.grid}>
      {services.isLoading ? Array.from({ length: 12 }, (_, index) => <View key={index} style={styles.tile}><Skeleton width={84} height={78} borderRadius={18} /><Skeleton width={64} height={12} /></View>)
        : groupsIn(services.data?.results ?? []).map((key) => <Pressable key={key} accessibilityRole="button" onPress={() => goToTab({ pathname: '/(tabs)/categories', params: { group: key } })} style={({ pressed }) => [styles.tile, pressed && styles.pressed]}>
          <ApplianceArt appliance={key} size={34} style={styles.art} />
          <Text numberOfLines={2} style={styles.name}>{tr(GROUP_LABELS[key])}</Text>
        </Pressable>)}
    </View>}
  </Screen>;
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.md },
  tile: { width: '33.33%', alignItems: 'center', gap: spacing.sm, paddingHorizontal: 4 },
  pressed: { opacity: 0.6, transform: [{ scale: 0.97 }] },
  art: { width: 84, aspectRatio: 1, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border },
  name: { minHeight: 32, color: colors.heading, fontFamily: typography.semibold, fontSize: 12, lineHeight: 16, textAlign: 'center' },
});
