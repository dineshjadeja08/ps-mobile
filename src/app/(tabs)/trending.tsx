import { useQuery } from '@tanstack/react-query';
import { View } from 'react-native';
import { FamilyCard } from '@/components/family-card';
import { Screen } from '@/components/ui/screen';
import { MessageState } from '@/components/ui/states';
import { ServiceCardSkeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';
import { groupFamilies } from '@/lib/families';
import { tr } from '@/i18n';

export default function TrendingScreen() {
  const query = useQuery({ queryKey: ['services', 'trending'], queryFn: () => api.catalogue.services({ is_popular: true, page_size: 40 }) });
  return <Screen title={tr('Trending near you')} subtitle={tr('The services your neighbours book the most.')} refreshing={query.isRefetching} onRefresh={() => void query.refetch()}>{query.isLoading ? <ServiceCardSkeleton count={3} /> : query.isError ? <MessageState title={tr('Couldn’t load trending services')} message={query.error.message} actionLabel={tr('Retry')} onAction={() => void query.refetch()} /> : query.data?.results.length ? <View>{groupFamilies(query.data.results).map((family) => <FamilyCard key={family.key} family={family} />)}</View> : <MessageState title={tr('Nothing trending yet')} message={tr('Check back soon for the most popular services in your area.')} />}</Screen>;
}
