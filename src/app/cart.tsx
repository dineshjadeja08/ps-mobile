import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Redirect, router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { EstimateNotes, PaymentSummary } from '@/components/payment-summary';
import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { LoadingState, MessageState } from '@/components/ui/states';
import { EmptyState } from '@/components/ui/empty-state';
import { api, money } from '@/lib/api';
import { cartLineKey } from '@/lib/catalogue';
import { useAuth } from '@/stores/auth';
import { useBookingDraft } from '@/stores/booking';
import { goToTab } from '@/lib/navigation';
import { tr } from '@/i18n';
import { colors, radius, spacing, typography } from '@/theme/tokens';
import type { Cart, CartItem } from '@/types/api';

export default function CartScreen() {
  const user = useAuth((state) => state.user); const setService = useBookingDraft((state) => state.setService); const client = useQueryClient();
  const cart = useQuery({ queryKey: ['cart'], queryFn: api.cart.get, enabled: Boolean(user) });
  const sync = (data: Cart) => client.setQueryData(['cart'], data);
  const quantity = useMutation({ mutationFn: ({ id, value }: { id: string; value: number }) => (value < 1 ? api.cart.remove(id) : api.cart.quantity(id, value)), onSuccess: sync });
  const choose = useMutation({ mutationFn: (item: CartItem) => api.catalogue.service(item.slug).then((service) => {
    const option = service.packages.find((entry) => entry.id === item.package_id);
    if (!option) throw new Error(tr('This size is no longer available. Remove it and choose another.'));
    return { service, option, quantity: item.quantity };
  }), onSuccess: ({ service, option, quantity: count }) => { setService(service, option, count); router.push('/book/address'); } });
  if (!user) return <Redirect href={{ pathname: '/login', params: { returnTo: '/cart' } }} />;
  const data = cart.data;
  const items = data?.items ?? [];
  const next = items.find((item) => item.available && !item.bookingId) ?? items.find((item) => item.available);
  const trainingFee = items.reduce((sum, item) => sum + Number(item.trainingFee), 0);
  const total = Number(data?.total ?? 0);
  return <Screen refreshing={cart.isRefetching} onRefresh={() => void cart.refetch()} bottom={next ? <Button loading={choose.isPending} onPress={() => choose.mutate(next)}>{items.length > 1 ? tr('Select address for {name}', { name: next.name }) : tr('Select address')}</Button> : undefined}>
    {cart.isLoading ? <LoadingState label={tr('Loading your cart…')} /> : cart.isError ? <MessageState title={tr('Couldn’t load your cart')} message={cart.error.message} actionLabel={tr('Retry')} onAction={() => void cart.refetch()} /> : !items.length ? <EmptyState icon="cart" appliances={['ac', 'geyser']} title={tr('Your cart is empty')} message={tr('Add a service and book it when you are ready.')} actionLabel={tr('Browse services')} onAction={() => goToTab('/(tabs)/categories')} /> : <>
      <View style={styles.items}>{items.map((item) => <View key={cartLineKey(item)} style={styles.item}>
        <View style={styles.itemCopy}><Text style={styles.itemName}>{item.name}</Text>{item.package_name ? <Text style={styles.packageName}>{item.package_name}</Text> : null}{!item.available ? <Text style={styles.unavailable}>{tr('Currently unavailable')}</Text> : null}</View>
        <View style={styles.stepper}>
          <Pressable accessibilityLabel={tr('Remove one')} disabled={quantity.isPending} hitSlop={8} onPress={() => quantity.mutate({ id: item.package_id, value: item.quantity - 1 })}><Text style={styles.stepText}>−</Text></Pressable>
          <Text style={styles.count}>{item.quantity}</Text>
          <Pressable accessibilityLabel={tr('Add one')} disabled={item.quantity >= 20 || quantity.isPending} hitSlop={8} onPress={() => quantity.mutate({ id: item.package_id, value: item.quantity + 1 })}><Text style={styles.stepText}>+</Text></Pressable>
        </View>
        <Text style={styles.itemPrice}>{money(Number(item.price) - Number(item.trainingFee))}</Text>
      </View>)}</View>
      {quantity.error ? <Text style={styles.error}>{quantity.error.message}</Text> : null}
      {choose.error ? <Text style={styles.error}>{choose.error.message}</Text> : null}
      <Pressable onPress={() => goToTab('/(tabs)/categories')}><Text style={styles.addMore}>+ {tr('Add more services')}</Text></Pressable>
      <PaymentSummary itemTotal={total - trainingFee} trainingFee={trainingFee} total={total} advance={data!.advance_total} />
      <EstimateNotes />
      {items.length > 1 ? <Text style={styles.note}>{tr('Each service is booked for its own time slot. Book them one after another.')}</Text> : null}
    </>}
  </Screen>;
}
const styles = StyleSheet.create({
  items: { gap: spacing.lg },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  itemCopy: { flex: 1, minWidth: 0 },
  itemName: { color: colors.heading, fontFamily: typography.regular, fontSize: 15, lineHeight: 21 },
  packageName: { marginTop: 2, color: colors.body, fontFamily: typography.regular, fontSize: 13, lineHeight: 18 },
  unavailable: { marginTop: 2, color: colors.danger, fontFamily: typography.medium, fontSize: 12 },
  stepper: { minWidth: 76, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm, paddingHorizontal: spacing.sm, paddingVertical: 5, borderRadius: radius.small, borderWidth: 1, borderColor: colors.primary, backgroundColor: colors.primarySoft },
  stepText: { color: colors.primary, fontFamily: typography.bold, fontSize: 17 },
  count: { color: colors.primary, fontFamily: typography.bold, fontSize: 14 },
  itemPrice: { minWidth: 64, color: colors.heading, fontFamily: typography.bold, fontSize: 15, textAlign: 'right' },
  addMore: { color: colors.primary, fontFamily: typography.medium, fontSize: 14 },
  error: { color: colors.danger, fontFamily: typography.medium, fontSize: 13 },
  note: { color: colors.body, fontFamily: typography.regular, fontSize: 12, lineHeight: 18 },
});
