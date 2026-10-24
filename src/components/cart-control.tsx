import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { api } from '@/lib/api';
import { useToast } from '@/components/toast';
import { tr } from '@/i18n';
import { useAuth } from '@/stores/auth';
import { colors, radius, typography } from '@/theme/tokens';
import type { Cart, Service } from '@/types/api';

/** The signed-in customer's cart (shared cache key with the cart screen). */
export function useCart() {
  const user = useAuth((state) => state.user);
  return useQuery({ queryKey: ['cart'], queryFn: api.cart.get, enabled: Boolean(user) });
}

/** Add / change the quantity of one service in the cart. Signed-out customers are sent to sign in first. */
export function useCartItem(service: Pick<Service, 'id' | 'slug'> & { name?: string }) {
  const showToast = useToast((state) => state.show);
  const user = useAuth((state) => state.user);
  const client = useQueryClient();
  const cart = useCart();
  const sync = (data: Cart) => client.setQueryData(['cart'], data);
  const add = useMutation({ mutationFn: () => api.cart.add(service.id), onSuccess: (data) => { sync(data); showToast(service.name ? tr('{name} added to cart', { name: service.name }) : tr('Added to cart')); } });
  const change = useMutation({ mutationFn: (quantity: number) => (quantity < 1 ? api.cart.remove(service.id) : api.cart.quantity(service.id, quantity)), onSuccess: sync });
  const item = cart.data?.items.find((entry) => entry.id === service.id);
  const signIn = () => router.push({ pathname: '/login', params: { returnTo: `/service/${service.slug}` } });
  return {
    quantity: item?.quantity ?? 0,
    busy: add.isPending || change.isPending,
    error: add.error ?? change.error,
    add: () => (user ? add.mutate() : signIn()),
    setQuantity: (quantity: number) => change.mutate(Math.min(20, quantity)),
  };
}

/** Outlined "Add" button that turns into a "− 1 +" stepper once the service is in the cart. */
export function CartControl({ service, style }: { service: Pick<Service, 'id' | 'slug'> & { name?: string }; style?: StyleProp<ViewStyle> }) {
  const { quantity, busy, add, setQuantity } = useCartItem(service);
  if (!quantity) return <Pressable accessibilityRole="button" accessibilityLabel={tr('Add')} disabled={busy} onPress={add} style={({ pressed }) => [styles.box, style, pressed && styles.pressed]}>{busy ? <ActivityIndicator size="small" color={colors.primary} /> : <Text style={styles.add}>{tr('Add')}</Text>}</Pressable>;
  return <View style={[styles.box, styles.stepper, style]}>
    <Pressable accessibilityLabel={tr('Remove one')} disabled={busy} hitSlop={6} onPress={() => setQuantity(quantity - 1)} style={styles.step}><Text style={styles.stepText}>−</Text></Pressable>
    {busy ? <ActivityIndicator size="small" color={colors.primary} /> : <Text style={styles.count}>{quantity}</Text>}
    <Pressable accessibilityLabel={tr('Add one')} disabled={busy || quantity >= 20} hitSlop={6} onPress={() => setQuantity(quantity + 1)} style={styles.step}><Text style={styles.stepText}>+</Text></Pressable>
  </View>;
}

/** The same outlined "Add" look for services with options: it opens the service to pick one. */
export function ChooseButton({ onPress, style }: { onPress: () => void; style?: StyleProp<ViewStyle> }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.box, style, pressed && styles.pressed]}><Text style={styles.add}>{tr('Add')}</Text></Pressable>;
}

const styles = StyleSheet.create({
  box: { minWidth: 84, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: radius.small, borderWidth: 1.5, borderColor: colors.primary, backgroundColor: colors.white },
  pressed: { backgroundColor: colors.primarySoft },
  add: { color: colors.primary, fontFamily: typography.medium, fontSize: 15 },
  stepper: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4, backgroundColor: colors.primarySoft },
  step: { width: 24, alignItems: 'center' },
  stepText: { color: colors.primary, fontFamily: typography.bold, fontSize: 17 },
  count: { color: colors.primary, fontFamily: typography.bold, fontSize: 14 },
});
