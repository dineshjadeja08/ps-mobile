import { Ionicons } from '@expo/vector-icons';
import { PropsWithChildren, ReactNode, useEffect, useState } from 'react';
import { Animated, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKeyboardHeight } from '@/lib/keyboard';
import { tr } from '@/i18n';
import { colors, radius, spacing, typography } from '@/theme/tokens';

type SheetProps = PropsWithChildren<{ title?: string; onClose: () => void; footer?: ReactNode; maxHeight?: `${number}%` }>;

/** Dimmed backdrop with a white panel rising from the bottom (the design's bottom sheets). */
export function SheetPanel({ title, onClose, footer, maxHeight = '88%', children }: SheetProps) {
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardHeight();
  const [rise] = useState(() => new Animated.Value(0));
  useEffect(() => { Animated.spring(rise, { toValue: 1, useNativeDriver: true, bounciness: 0, speed: 16 }).start(); }, [rise]);
  return <View style={styles.root}>
    <Pressable accessibilityLabel={tr('Close')} onPress={onClose} style={styles.backdrop} />
    <Animated.View style={[styles.sheet, { maxHeight, marginBottom: keyboard, paddingBottom: (keyboard ? spacing.md : insets.bottom + spacing.md) }, { transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [500, 0] }) }] }]}>
      {title ? <View style={styles.header}><Text accessibilityRole="header" style={styles.title}>{title}</Text><Pressable accessibilityLabel={tr('Close')} hitSlop={12} onPress={onClose}><Ionicons name="close" size={20} color={colors.primary} /></Pressable></View> : null}
      <ScrollView bounces={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}>{children}</ScrollView>
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </Animated.View>
  </View>;
}

/** A bottom sheet shown over the current screen. */
export function BottomSheet({ visible, ...props }: SheetProps & { visible: boolean }) {
  return <Modal visible={visible} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={props.onClose}>{visible ? <SheetPanel {...props} /> : null}</Modal>;
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: colors.overlay },
  sheet: { borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, backgroundColor: colors.white, paddingTop: spacing.xl },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, paddingHorizontal: spacing.xl, paddingBottom: spacing.sm },
  title: { flex: 1, color: colors.heading, fontFamily: typography.bold, fontSize: 20 },
  body: { gap: spacing.lg, paddingHorizontal: spacing.xl, paddingVertical: spacing.sm },
  footer: { paddingHorizontal: spacing.lg, paddingTop: spacing.md },
});
