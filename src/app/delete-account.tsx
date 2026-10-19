import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { BUSINESS } from '@/content/legal';
import { useAuth } from '@/stores/auth';
import { tr } from '@/i18n';
import { colors, radius, spacing, typography } from '@/theme/tokens';

/** In-app account deletion request (required by Google Play for apps with sign-up). */
export default function DeleteAccountScreen() {
  const user = useAuth((state) => state.user);
  if (!user) return <Redirect href={{ pathname: '/login', params: { returnTo: '/delete-account' } }} />;
  const name = user.customer_profile?.display_name || `${user.first_name} ${user.last_name}`.trim() || 'Customer';
  const message = `Please delete my Purple Squad account and personal data.\n\nName: ${name}\nRegistered mobile: ${user.phone_number}\n\nI understand that bookings in progress will be cancelled and some records may be kept where the law requires.`;
  const email = () => void Linking.openURL(`mailto:${BUSINESS.email}?subject=${encodeURIComponent('Account deletion request')}&body=${encodeURIComponent(message)}`);
  const whatsapp = () => void Linking.openURL(`https://wa.me/917676076361?text=${encodeURIComponent(message)}`);
  return <Screen title={tr('Delete account')} subtitle={tr('Ask us to permanently delete your Purple Squad account and personal data.')}>
    <View style={styles.card}>
      <Row icon="person-remove-outline" text="Your profile, saved addresses and login will be deleted." />
      <Row icon="calendar-outline" text="Upcoming bookings will be cancelled. Refunds follow our Cancellation and Refund Policy." />
      <Row icon="document-text-outline" text="Invoices and payment records may be kept for the period required by tax and accounting law." />
      <Row icon="time-outline" text="We confirm and complete deletion requests within 30 days." />
    </View>
    <Text style={styles.note}>{tr('Your request will be sent from your registered number {phone} so we can verify it.', { phone: user.phone_number })}</Text>
    <Button variant="danger" onPress={email}>{tr('Request deletion by email')}</Button>
    <Button variant="secondary" onPress={whatsapp}>{tr('Request deletion on WhatsApp')}</Button>
  </Screen>;
}

function Row({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  return <View style={styles.row}><Ionicons name={icon} size={20} color={colors.primary} /><Text style={styles.rowText}>{text}</Text></View>;
}

const styles = StyleSheet.create({
  card: { gap: spacing.md, padding: spacing.lg, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  row: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  rowText: { flex: 1, color: colors.body, fontFamily: typography.regular, fontSize: 14, lineHeight: 21 },
  note: { color: colors.muted, fontFamily: typography.medium, fontSize: 12, lineHeight: 18 },
});
