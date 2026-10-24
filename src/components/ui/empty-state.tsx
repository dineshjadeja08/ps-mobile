import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { APPLIANCE_PHOTOS } from '@/components/category-art';
import { Button } from '@/components/ui/button';
import type { ApplianceKey } from '@/lib/catalogue';
import { colors, radius, spacing, typography } from '@/theme/tokens';

/** Lavender illustration card with a purple icon, a title, a line of help and one action. */
export function EmptyState({ icon, appliances, title, message, actionLabel, onAction }: { icon: keyof typeof Ionicons.glyphMap; appliances: [ApplianceKey, ApplianceKey]; title: string; message: string; actionLabel?: string; onAction?: () => void }) {
  return <View style={styles.wrap}>
    <View style={styles.card}>
      <Image source={APPLIANCE_PHOTOS[appliances[0]]} contentFit="contain" style={[styles.float, styles.topLeft]} />
      <Image source={APPLIANCE_PHOTOS[appliances[1]]} contentFit="contain" style={[styles.float, styles.bottomRight]} />
      <View style={styles.circle}><Ionicons name={icon} size={32} color={colors.white} /></View>
    </View>
    <Text accessibilityRole="header" style={styles.title}>{title}</Text>
    <Text style={styles.message}>{message}</Text>
    {actionLabel && onAction ? <Button onPress={onAction} style={styles.button}>{actionLabel}</Button> : null}
  </View>;
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm, paddingVertical: spacing.lg },
  card: { height: 210, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md, borderRadius: radius.card, backgroundColor: colors.primarySoft },
  float: { position: 'absolute', width: 56, height: 56, padding: 4, borderRadius: radius.card, backgroundColor: colors.white, opacity: 0.75 },
  topLeft: { top: 22, left: 22 },
  bottomRight: { right: 22, bottom: 22 },
  circle: { width: 84, height: 84, alignItems: 'center', justifyContent: 'center', borderRadius: 42, borderWidth: 7, borderColor: '#D9CCFB', backgroundColor: colors.primary },
  title: { color: colors.heading, fontFamily: typography.bold, fontSize: 20, textAlign: 'center' },
  message: { color: colors.body, fontFamily: typography.regular, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  button: { marginTop: spacing.md },
});
