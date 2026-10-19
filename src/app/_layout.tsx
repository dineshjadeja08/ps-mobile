import { Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold, Manrope_800ExtraBold, useFonts } from '@expo-google-fonts/manrope';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { AnimatedSplash } from '@/components/animated-splash';
import { OfflineBanner } from '@/components/offline-banner';
import { AppProvider } from '@/providers/app-provider';
import { useLanguage, tr } from '@/i18n';
import { useAuth } from '@/stores/auth';
import { useServiceLocation } from '@/stores/location';
import { colors, typography } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync();
export default function RootLayout() {
  const restore = useAuth((state) => state.restore); const ready = useAuth((state) => state.ready);
  const hydrateLanguage = useLanguage((state) => state.hydrate); const languageReady = useLanguage((state) => state.ready); const language = useLanguage((state) => state.language);
  const hydrateLocation = useServiceLocation((state) => state.hydrate); const locationReady = useServiceLocation((state) => state.ready);
  const [fontsLoaded] = useFonts({ Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold, Manrope_800ExtraBold });
  useEffect(() => { void restore(); }, [restore]);
  useEffect(() => { void hydrateLanguage(); }, [hydrateLanguage]);
  useEffect(() => { void hydrateLocation(); }, [hydrateLocation]);
  const appReady = Boolean(fontsLoaded && ready && languageReady && locationReady);
  // The animated splash hides the native one and stays until the app is ready.
  const [splashDone, setSplashDone] = useState(false);
  const finishSplash = useCallback(() => setSplashDone(true), []);
  return <View style={styles.root}>{appReady ? <AppProvider><StatusBar style="dark" /><Stack key={language} screenOptions={{ headerTintColor: colors.heading, headerTitleStyle: { fontFamily: typography.bold }, headerShadowVisible: false, headerBackButtonDisplayMode: 'minimal', animation: 'slide_from_right', gestureEnabled: true, contentStyle: { backgroundColor: colors.background } }}>
    <Stack.Screen name="index" options={{ headerShown: false }} /><Stack.Screen name="onboarding" options={{ headerShown: false }} /><Stack.Screen name="login" options={{ title: tr('Sign in') }} /><Stack.Screen name="register" options={{ headerShown: false }} /><Stack.Screen name="verify-otp" options={{ headerShown: false }} />
    <Stack.Screen name="(tabs)" options={{ headerShown: false, animation: 'fade' }} /><Stack.Screen name="service/[slug]" options={{ title: tr('Service details') }} /><Stack.Screen name="book/address" options={{ title: tr('Choose address') }} />
    <Stack.Screen name="book/slot" options={{ title: tr('Choose a time') }} /><Stack.Screen name="book/review" options={{ title: tr('Review booking') }} /><Stack.Screen name="book/pay/[bookingId]" options={{ title: tr('Secure payment') }} />
    <Stack.Screen name="booking/[id]" options={{ title: tr('Booking details') }} /><Stack.Screen name="booking-success/[bookingId]" options={{ headerShown: false, animation: 'fade', gestureEnabled: false }} /><Stack.Screen name="support" options={{ title: tr('Help & support') }} />
    <Stack.Screen name="booking/reschedule/[id]" options={{ title: tr('Reschedule') }} /><Stack.Screen name="profile/edit" options={{ title: tr('Edit profile') }} /><Stack.Screen name="help/faqs" options={{ title: tr('FAQs') }} /><Stack.Screen name="all-categories" options={{ title: tr('All services') }} /><Stack.Screen name="legal/[doc]" options={{ title: '' }} /><Stack.Screen name="delete-account" options={{ title: tr('Delete account') }} />
    <Stack.Screen name="cart" options={{ title: tr('Your cart') }} /><Stack.Screen name="addresses" options={{ title: tr('Saved addresses') }} /><Stack.Screen name="location-search" options={{ headerShown: false }} /><Stack.Screen name="service-availability" options={{ headerShown: false }} />
  </Stack><OfflineBanner /></AppProvider> : null}{splashDone ? null : <AnimatedSplash ready={appReady} onDone={finishSplash} />}</View>;
}

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: colors.background } });
