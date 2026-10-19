import { router } from 'expo-router';
import { StyleSheet, Text } from 'react-native';
import { tr } from '@/i18n';
import { colors, typography } from '@/theme/tokens';

/** "By continuing you agree to…" line with links to the in-app Terms and Privacy Policy. */
export function LegalConsent() {
  return <Text style={styles.text}>{tr('By continuing, you agree to our')} <Text style={styles.link} onPress={() => router.push('/legal/terms')}>{tr('Terms')}</Text> {tr('and')} <Text style={styles.link} onPress={() => router.push('/legal/privacy')}>{tr('Privacy Policy')}</Text>.</Text>;
}

const styles = StyleSheet.create({
  text: { color: colors.muted, fontFamily: typography.regular, fontSize: 11.5, lineHeight: 17, textAlign: 'center' },
  link: { color: colors.primary, fontFamily: typography.semibold, textDecorationLine: 'underline' },
});
