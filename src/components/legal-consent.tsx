import { router } from 'expo-router';
import { StyleSheet, Text } from 'react-native';
import { colors, typography } from '@/theme/tokens';

/** "By continuing you agree to…" line with links to the in-app Terms and Privacy Policy. */
export function LegalConsent() {
  return <Text style={styles.text}>By continuing, you agree to our <Text style={styles.link} onPress={() => router.push('/legal/terms')}>Terms</Text> and <Text style={styles.link} onPress={() => router.push('/legal/privacy')}>Privacy Policy</Text>.</Text>;
}

const styles = StyleSheet.create({
  text: { color: colors.muted, fontFamily: typography.regular, fontSize: 11.5, lineHeight: 17, textAlign: 'center' },
  link: { color: colors.primary, fontFamily: typography.semibold, textDecorationLine: 'underline' },
});
