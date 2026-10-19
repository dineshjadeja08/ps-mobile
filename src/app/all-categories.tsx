import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ApplianceArt } from '@/components/category-art';
import { Screen } from '@/components/ui/screen';
import { MessageState } from '@/components/ui/states';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';
import { serviceKey } from '@/lib/catalogue';
import { colors, radius, spacing, typography } from '@/theme/tokens';

/** Every service Purple Squad offers as an icon grid, like the website's services menu. */
export default function AllServicesScreen() {
  const services = useQuery({ queryKey: ['services', ''], queryFn: () => api.catalogue.services({ page_size: 100 }) });
  return <Screen title="All services" subtitle="Choose a service to see details and book." refreshing={services.isRefetching} onRefresh={() => void services.refetch()}>
    {services.isError ? <MessageState title="Couldn’t load services" message={services.error.message} actionLabel="Retry" onAction={() => void services.refetch()} /> : <View style={styles.grid}>
      {services.isLoading ? Array.from({ length: 12 }, (_, index) => <View key={index} style={styles.tile}><Skeleton width={84} height={78} borderRadius={18} /><Skeleton width={64} height={12} /></View>)
        : services.data?.results.map((service) => <Pressable key={service.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/service/[slug]', params: { slug: service.slug } })} style={({ pressed }) => [styles.tile, pressed && styles.pressed]}>
          <ApplianceArt appliance={serviceKey(service)} size={34} style={styles.art} />
          <Text numberOfLines={2} style={styles.name}>{service.name}</Text>
        </Pressable>)}
    </View>}
  </Screen>;
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.md },
  tile: { width: '33.33%', alignItems: 'center', gap: spacing.sm, paddingHorizontal: 4 },
  pressed: { opacity: 0.6, transform: [{ scale: 0.97 }] },
  art: { width: 84, height: 78, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border },
  name: { minHeight: 32, color: colors.heading, fontFamily: typography.semibold, fontSize: 12, lineHeight: 16, textAlign: 'center' },
});
