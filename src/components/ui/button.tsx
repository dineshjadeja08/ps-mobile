import * as Haptics from 'expo-haptics';
import { PropsWithChildren } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, type PressableProps } from 'react-native';
import { colors, radius, typography } from '@/theme/tokens';

type Props = PressableProps & { loading?: boolean; variant?: 'primary' | 'secondary' | 'danger' };
export function Button({ children, loading, variant = 'primary', disabled, style, onPress, ...props }: PropsWithChildren<Props>) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: Boolean(disabled || loading), busy: Boolean(loading) }} disabled={disabled || loading} onPress={(event) => { void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onPress?.(event); }} style={(state) => [styles.base, styles[variant], state.pressed && styles.pressed, disabled && styles.disabled, typeof style === 'function' ? style(state) : style]} {...props}>
    {loading ? <ActivityIndicator color={variant === 'primary' ? colors.white : colors.primary} /> : <Text style={[styles.label, variant !== 'primary' && styles.secondaryLabel, variant === 'danger' && styles.dangerLabel, disabled && styles.disabledLabel]}>{children}</Text>}
  </Pressable>;
}
const styles = StyleSheet.create({ base: { minHeight: 52, borderRadius: radius.button, paddingHorizontal: 22, alignItems: 'center', justifyContent: 'center' }, primary: { backgroundColor: colors.primary }, secondary: { backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.primary }, danger: { backgroundColor: colors.dangerSoft, borderWidth: 1, borderColor: '#FECDCA' }, pressed: { opacity: 0.85 }, disabled: { opacity: 1, backgroundColor: '#E4E4E7', borderColor: '#E4E4E7' }, label: { color: colors.white, fontFamily: typography.medium, fontSize: 16 }, secondaryLabel: { color: colors.primary }, dangerLabel: { color: colors.danger }, disabledLabel: { color: colors.white } });
