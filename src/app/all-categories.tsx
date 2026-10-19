import { useQuery } from '@tanstack/react-query';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CategoryArt } from '@/components/category-art';
import { Screen } from '@/components/ui/screen';
import { MessageState } from '@/components/ui/states';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';
import { goToTab } from '@/lib/navigation';
import { colors, radius, spacing, typography } from '@/theme/tokens';

/** Every service category as an icon grid, like the website's services menu. */
export default function AllCategoriesScreen() {
  const categories = useQuery({ queryKey: ['categories'], queryFn: api.catalogue.categories });
  return <Screen title="All services" subtitle="Pick a category to see its services." refreshing={categories.isRefetching} onRefresh={() => void categories.refetch()}>
    {categories.isError ? <MessageState title="Couldn’t load services" message={categories.error.message} actionLabel="Retry" onAction={() => void categories.refetch()} /> : <View style={styles.grid}>
      {categories.isLoading ? Array.from({ length: 9 }, (_, index) => <View key={index} style={styles.tile}><Skeleton width={72} height={68} borderRadius={18} /><Skeleton width={64} height={12} /></View>)
        : categories.data?.map((category) => <Pressable key={category.id} accessibilityRole="button" onPress={() => goToTab({ pathname: '/(tabs)/categories', params: { category: category.slug } })} style={({ pressed }) => [styles.tile, pressed && styles.pressed]}>
          <CategoryArt category={category} size={32} style={styles.art} />
          <Text numberOfLines={2} style={styles.name}>{category.name}</Text>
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
