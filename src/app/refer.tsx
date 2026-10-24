import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/ui/screen';
import { tr } from '@/i18n';
import { REFERRAL_AMOUNT, shareApp, shareWhatsApp } from '@/lib/referral';
import { colors, radius, spacing, typography } from '@/theme/tokens';

/** Refer & Earn, as in the design: share options, how it works and terms. */
export default function ReferScreen() {
  return <Screen>
    <View style={styles.hero}>
      <Text style={styles.title}>{tr('Refer and earn {amount} cashback', { amount: REFERRAL_AMOUNT })}</Text>
      <Text style={styles.body}>{tr('Invite your friends to try Purple Squad. You get {amount} cashback once they complete their first service.', { amount: REFERRAL_AMOUNT })}</Text>
      <Text style={styles.via}>{tr('Refer via')}</Text>
      <View style={styles.options}>
        <Option icon="logo-whatsapp" color="#25D366" label={tr('WhatsApp')} onPress={() => void shareWhatsApp()} />
        <Option icon="share-social" color={colors.primary} label={tr('More apps')} onPress={() => void shareApp()} />
      </View>
    </View>
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{tr('How it works?')}</Text>
      <Step number={1} text={tr('Invite your friends with your link')} />
      <Step number={2} text={tr('They install the app and book their first service')} />
      <Step number={3} text={tr('You get {amount} cashback once their service is completed', { amount: REFERRAL_AMOUNT })} />
    </View>
    <Text style={styles.terms}>{tr('Cashback is given after the referred friend’s first service is completed. One cashback per new customer. Purple Squad may change or end this offer at any time.')}</Text>
  </Screen>;
}

function Option({ icon, color, label, onPress }: { icon: keyof typeof Ionicons.glyphMap; color: string; label: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.option, pressed && styles.pressed]}><View style={styles.optionCircle}><Ionicons name={icon} size={30} color={color} /></View><Text style={styles.optionLabel}>{label}</Text></Pressable>;
}
function Step({ number, text }: { number: number; text: string }) {
  return <View style={styles.step}><View style={styles.stepNumber}><Text style={styles.stepNumberText}>{number}</Text></View><Text style={styles.stepText}>{text}</Text></View>;
}

const styles = StyleSheet.create({
  hero: { gap: spacing.md, padding: spacing.xl, borderRadius: radius.card, backgroundColor: colors.primarySoft },
  title: { color: colors.heading, fontFamily: typography.bold, fontSize: 24, lineHeight: 30 },
  body: { color: colors.body, fontFamily: typography.regular, fontSize: 16, lineHeight: 23 },
  via: { marginTop: spacing.sm, color: colors.heading, fontFamily: typography.medium, fontSize: 16 },
  options: { flexDirection: 'row', gap: spacing.xl },
  option: { alignItems: 'center', gap: 6 },
  pressed: { opacity: 0.7 },
  optionCircle: { width: 64, height: 64, alignItems: 'center', justifyContent: 'center', borderRadius: 32, backgroundColor: colors.white },
  optionLabel: { color: colors.heading, fontFamily: typography.regular, fontSize: 13 },
  card: { gap: spacing.lg, padding: spacing.xl, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border },
  cardTitle: { color: colors.heading, fontFamily: typography.bold, fontSize: 20 },
  step: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  stepNumber: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 17, backgroundColor: colors.tile },
  stepNumberText: { color: colors.heading, fontFamily: typography.bold, fontSize: 15 },
  stepText: { flex: 1, color: colors.heading, fontFamily: typography.regular, fontSize: 15, lineHeight: 21 },
  terms: { color: colors.muted, fontFamily: typography.regular, fontSize: 12, lineHeight: 18 },
});
