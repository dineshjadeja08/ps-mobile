import { Stack, useLocalSearchParams } from 'expo-router';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/ui/screen';
import { MessageState } from '@/components/ui/states';
import { BUSINESS, LEGAL_DATES, LEGAL_DOCS, type LegalDocKey } from '@/content/legal';
import { colors, radius, spacing, typography } from '@/theme/tokens';

/** Privacy policy, terms, cancellation policy and about us, shown inside the app. */
export default function LegalScreen() {
  const { doc } = useLocalSearchParams<{ doc: string }>();
  const content = LEGAL_DOCS[doc as LegalDocKey];
  if (!content) return <Screen><MessageState title="Page not found" message="This page is not available." /></Screen>;
  return <Screen>
    <Stack.Screen options={{ title: content.title }} />
    <View style={styles.header}>
      <Text accessibilityRole="header" style={styles.title}>{content.title}</Text>
      <Text style={styles.dates}>Effective {LEGAL_DATES.effective} · Last updated {LEGAL_DATES.updated}</Text>
      {content.intro ? <Text style={styles.intro}>{content.intro}</Text> : null}
    </View>
    {content.sections.map((section) => <View key={section.heading} style={styles.section}>
      <Text accessibilityRole="header" style={styles.heading}>{section.heading}</Text>
      {section.body?.map((paragraph) => <Text key={paragraph} style={styles.body}>{paragraph}</Text>)}
      {section.bullets?.map((item) => <View key={item} style={styles.bullet}><Text style={styles.dot}>•</Text><Text style={[styles.body, styles.bulletText]}>{item}</Text></View>)}
    </View>)}
    <View style={styles.contact}>
      <Text style={styles.link} onPress={() => void Linking.openURL(`mailto:${BUSINESS.email}`)}>{BUSINESS.email}</Text>
      <Text style={styles.link} onPress={() => void Linking.openURL(BUSINESS.phoneUri)}>{BUSINESS.phone}</Text>
    </View>
  </Screen>;
}

const styles = StyleSheet.create({
  header: { gap: spacing.sm },
  title: { color: colors.heading, fontFamily: typography.extrabold, fontSize: 26, lineHeight: 32 },
  dates: { color: colors.muted, fontFamily: typography.medium, fontSize: 12 },
  intro: { marginTop: spacing.xs, color: colors.body, fontFamily: typography.regular, fontSize: 15, lineHeight: 23 },
  section: { gap: spacing.sm, padding: spacing.lg, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  heading: { color: colors.heading, fontFamily: typography.bold, fontSize: 16, lineHeight: 22 },
  body: { color: colors.body, fontFamily: typography.regular, fontSize: 14, lineHeight: 22 },
  bullet: { flexDirection: 'row', gap: spacing.sm },
  dot: { color: colors.primary, fontFamily: typography.bold, fontSize: 14, lineHeight: 22 },
  bulletText: { flex: 1 },
  contact: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.md },
  link: { color: colors.primary, fontFamily: typography.bold, fontSize: 14 },
});
