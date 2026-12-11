import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { APPLIANCE_PHOTOS } from '@/components/category-art';
import { Button } from '@/components/ui/button';
import { onboardingStorage } from '@/lib/session';
import { tr } from '@/i18n';
import { colors, radius, spacing, typography } from '@/theme/tokens';

/** Three short slides (swipe or Next, Skip at the top), ending with Register / Log in. */
export default function OnboardingScreen() {
  const { width } = useWindowDimensions();
  const scroll = useRef<ScrollViewInstance>(null);
  const [page, setPage] = useState(0);
  const slides: { art: ReactNode; title: string; text: string }[] = [
    { art: <AppliancesArt />, title: tr('Every appliance,\none trusted team'), text: tr('AC, washing machine, fridge, TV, water tank and more — repaired and serviced at home.') },
    { art: <BookingArt />, title: tr('Book in a minute,\nclear prices'), text: tr('Pick a time slot, pay a small advance and the rest after the service.') },
    { art: <ProArt />, title: tr('Verified Purple Pros,\nsafe with a service OTP'), text: tr('Track your technician and share the OTP only when they arrive.') },
  ];
  const last = page === slides.length - 1;
  const goTo = (index: number) => { scroll.current?.scrollTo({ x: index * width, animated: true }); setPage(index); };
  const open = async (route: '/register' | '/login') => { await onboardingStorage.complete(); router.push(route); };

  return <SafeAreaView style={styles.safe}>
    <View style={styles.top}>{!last ? <Pressable accessibilityRole="button" hitSlop={12} onPress={() => goTo(slides.length - 1)}><Text style={styles.skip}>{tr('Skip')}</Text></Pressable> : null}</View>
    <ScrollView ref={scroll} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={(event) => setPage(Math.round(event.nativeEvent.contentOffset.x / width))} style={styles.pages}>
      {slides.map((slide) => <View key={slide.title} style={[styles.page, { width }]}>
        <View style={styles.art}>{slide.art}</View>
        <Text accessibilityRole="header" style={styles.title}>{slide.title}</Text>
        <Text style={styles.text}>{slide.text}</Text>
      </View>)}
    </ScrollView>
    <View style={styles.dots}>{slides.map((slide, index) => <View key={slide.title} style={[styles.dot, index === page && styles.dotOn]} />)}</View>
    <View style={styles.actions}>
      {last ? <>
        <Button onPress={() => void open('/register')}>{tr('Register')}</Button>
        <Button variant="secondary" onPress={() => void open('/login')}>{tr('Log In')}</Button>
      </> : <Button onPress={() => goTo(page + 1)}>{tr('Next')}</Button>}
    </View>
  </SafeAreaView>;
}

function Floating({ appliance, style }: { appliance: keyof typeof APPLIANCE_PHOTOS; style: object }) {
  return <Image source={APPLIANCE_PHOTOS[appliance]} contentFit="contain" style={[styles.float, style]} />;
}
function AppliancesArt() {
  return <>
    <Floating appliance="ac" style={{ top: 28, left: 24 }} />
    <Floating appliance="washing-machine" style={{ top: 40, right: 28 }} />
    <Floating appliance="refrigerator" style={{ bottom: 34, left: 40 }} />
    <Floating appliance="tv" style={{ bottom: 28, right: 36 }} />
    <View style={styles.circle}><Ionicons name="construct" size={32} color={colors.white} /></View>
  </>;
}
function BookingArt() {
  return <View style={styles.stack}>
    <View style={styles.mini}><Text style={styles.miniMuted}>{tr('Pick a date')}</Text><Text style={styles.miniTitle}>{tr('AC Check-up · 4 – 6 PM')}</Text></View>
    <View style={[styles.mini, styles.miniRow]}><Text style={styles.miniText}>{tr('Pay advance')}</Text><Text style={styles.miniPrice}>₹99</Text></View>
    <View style={styles.confirmed}><Ionicons name="checkmark" size={14} color={colors.white} /><Text style={styles.confirmedText}>{tr('Booking confirmed')}</Text></View>
  </View>;
}
function ProArt() {
  return <View style={styles.stack}>
    <View style={styles.badge}><Ionicons name="shield-checkmark" size={36} color={colors.primary} /></View>
    <Text style={styles.miniTitle}>{tr('Verified Purple Pro')}</Text>
    <View style={styles.otp}>{['•', '•', '•', '•'].map((digit, index) => <View key={index} style={styles.otpBox}><Text style={styles.otpText}>{digit}</Text></View>)}</View>
    <Text style={styles.miniMuted}>{tr('Service OTP')}</Text>
  </View>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  top: { height: 40, alignItems: 'flex-end', justifyContent: 'center', paddingHorizontal: spacing.xl },
  skip: { color: colors.muted, fontFamily: typography.medium, fontSize: 15 },
  pages: { flex: 1 },
  page: { paddingHorizontal: spacing.xl, paddingTop: spacing.sm },
  art: { height: 300, alignItems: 'center', justifyContent: 'center', borderRadius: radius.card, backgroundColor: colors.primarySoft },
  title: { marginTop: spacing.xl, color: colors.heading, fontFamily: typography.bold, fontSize: 28, lineHeight: 35 },
  text: { marginTop: spacing.sm, color: colors.body, fontFamily: typography.regular, fontSize: 16, lineHeight: 23 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, paddingVertical: spacing.lg },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#DDD8EA' },
  dotOn: { width: 18, backgroundColor: colors.primary },
  actions: { gap: spacing.md, paddingHorizontal: spacing.xl, paddingBottom: spacing.lg },
  float: { position: 'absolute', width: 64, height: 64, padding: 5, borderRadius: radius.card, backgroundColor: colors.white },
  circle: { width: 92, height: 92, alignItems: 'center', justifyContent: 'center', borderRadius: 46, borderWidth: 8, borderColor: '#D9CCFB', backgroundColor: colors.primary },
  stack: { alignItems: 'center', gap: spacing.md },
  mini: { width: 230, padding: spacing.md, borderRadius: radius.card, backgroundColor: colors.white },
  miniRow: { flexDirection: 'row', justifyContent: 'space-between' },
  miniMuted: { color: colors.muted, fontFamily: typography.regular, fontSize: 12 },
  miniTitle: { color: colors.heading, fontFamily: typography.medium, fontSize: 15 },
  miniText: { color: colors.heading, fontFamily: typography.regular, fontSize: 14 },
  miniPrice: { color: colors.primary, fontFamily: typography.bold, fontSize: 16 },
  confirmed: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: spacing.lg, paddingVertical: 7, borderRadius: radius.pill, backgroundColor: colors.success },
  confirmedText: { color: colors.white, fontFamily: typography.medium, fontSize: 13 },
  badge: { width: 84, height: 84, alignItems: 'center', justifyContent: 'center', borderRadius: radius.card, backgroundColor: colors.white },
  otp: { flexDirection: 'row', gap: spacing.sm },
  otpBox: { width: 42, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: radius.small, backgroundColor: colors.white },
  otpText: { color: colors.heading, fontFamily: typography.bold, fontSize: 22 },
});
