import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';
import { tr } from '@/i18n';
import { colors, radius, spacing, typography } from '@/theme/tokens';

type ToastState = { id: number; message: string; show: (message: string) => void; hide: () => void };
/** One short message at a time, e.g. "AC Check-up added to cart". */
export const useToast = create<ToastState>((set) => ({ id: 0, message: '', show: (message) => set((state) => ({ id: state.id + 1, message })), hide: () => set({ message: '' }) }));

const VISIBLE_MS = 2500;

/** Dark toast that slides up above the bottom bar, with a View cart action. */
export function Toast() {
  const { id, message, hide } = useToast();
  const insets = useSafeAreaInsets();
  const [offset] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!message) return undefined;
    Animated.spring(offset, { toValue: 1, useNativeDriver: true, bounciness: 4 }).start();
    const timer = setTimeout(() => Animated.timing(offset, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => hide()), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [id, message, offset, hide]);
  if (!message) return null;
  return <Animated.View pointerEvents="box-none" style={[styles.wrap, { bottom: insets.bottom + 84, opacity: offset, transform: [{ translateY: offset.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) }] }]}>
    <Pressable accessibilityRole="button" accessibilityLiveRegion="polite" onPress={() => { hide(); router.push('/cart'); }} style={styles.toast}>
      <Ionicons name="checkmark-circle" size={22} color={colors.success} />
      <Text numberOfLines={2} style={styles.text}>{message}</Text>
      <Text style={styles.action}>{tr('VIEW CART')}</Text>
    </Pressable>
  </Animated.View>;
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: spacing.lg, right: spacing.lg, zIndex: 900, elevation: 30 },
  toast: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: 14, borderRadius: radius.card, backgroundColor: colors.ink, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
  text: { flex: 1, color: colors.white, fontFamily: typography.regular, fontSize: 14 },
  action: { color: '#C9B6FF', fontFamily: typography.bold, fontSize: 13 },
});
