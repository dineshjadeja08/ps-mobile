import { useQuery } from '@tanstack/react-query';
import { View } from 'react-native';
import { ServiceRow } from '@/components/service-row';
import { Screen } from '@/components/ui/screen';
import { MessageState } from '@/components/ui/states';
import { ServiceCardSkeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';
import { tr } from '@/i18n';

export default function TrendingScreen() {
  const query = useQuery({ queryKey: ['catalogue'], queryFn: api.catalogue.all });
  const popular = query.data?.services.filter((service) => service.is_popular) ?? [];
  return <Screen title={tr('Trending near you')} subtitle={tr('The services your neighbours book the most.')} refreshing={query.isRefetching} onRefresh={() => void query.refetch()}>{query.isLoading ? <ServiceCardSkeleton count={3} /> : query.isError ? <MessageState title={tr('Couldn’t load trending services')} message={query.error.message} actionLabel={tr('Retry')} onAction={() => void query.refetch()} /> : popular.length ? <View>{popular.map((service) => <ServiceRow key={service.id} service={service} />)}</View> : <MessageState title={tr('Nothing trending yet')} message={tr('Check back soon for the most popular services in your area.')} />}</Screen>;
}
