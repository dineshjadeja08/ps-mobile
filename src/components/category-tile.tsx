import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { ApplianceArt } from '@/components/category-art';
import { GROUP_LABELS, type ApplianceKey } from '@/lib/catalogue';
import { tr } from '@/i18n';
import { colors, typography } from '@/theme/tokens';

/** Appliance category icon with its name; `group` null renders the "All" / "View all" tile. */
export function CategoryTile({ group, label, active, onPress, style, artStyle }: { group: ApplianceKey | null; label?: string; active?: boolean; onPress: () => void; style?: StyleProp<ViewStyle>; artStyle?: StyleProp<ViewStyle> }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected: Boolean(active) }} onPress={onPress} style={({ pressed }) => [styles.tile, style, active && styles.active, pressed && styles.pressed]}>
    {group ? <ApplianceArt appliance={group} size={30} style={[styles.art, artStyle]} /> : <View style={[styles.art, styles.allArt, artStyle]}><Ionicons name="grid-outline" size={28} color={colors.primary} /></View>}
    <Text numberOfLines={2} style={[styles.label, active && styles.activeLabel]}>{label ?? tr(group ? GROUP_LABELS[group] : 'All')}</Text>
  </Pressable>;
}

const styles = StyleSheet.create({
  tile: { alignItems: 'center', gap: 6 },
  active: {},
  pressed: { opacity: 0.6, transform: [{ scale: 0.97 }] },
  art: { width: 64, aspectRatio: 1, borderRadius: 16 },
  allArt: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft },
  label: { minHeight: 28, color: colors.heading, fontFamily: typography.semibold, fontSize: 11, lineHeight: 14, textAlign: 'center' },
  activeLabel: { color: colors.primary, fontFamily: typography.bold },
});
