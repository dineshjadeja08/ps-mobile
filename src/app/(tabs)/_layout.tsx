import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Redirect, Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, typography } from '@/theme/tokens';
import { useT } from '@/i18n';
import { useServiceLocation } from '@/stores/location';

const icons = { trending: ['trending-up', 'trending-up-outline'], index: ['home', 'home-outline'], categories: ['grid', 'grid-outline'], bookings: ['bag-check', 'bag-check-outline'], account: ['person', 'person-outline'] } as const;
// Home is the starting tab, and Android Back from any other tab returns to it.
export const unstable_settings = { initialRouteName: 'index' };

export default function TabsLayout() {
  const t = useT();
  const insets = useSafeAreaInsets();
  // No service location yet: ask for it before showing any tab.
  const hasLocation = useServiceLocation((state) => Boolean(state.location));
  if (!hasLocation) return <Redirect href="/location-search" />;
  return <Tabs backBehavior="initialRoute" screenListeners={{ tabPress: () => void Haptics.selectionAsync() }} screenOptions={({ route }) => ({ headerShown: false, animation: 'shift', sceneStyle: { paddingTop: insets.top, backgroundColor: colors.background }, tabBarActiveTintColor: colors.heading, tabBarInactiveTintColor: colors.muted, tabBarHideOnKeyboard: true, tabBarLabelStyle: { fontFamily: typography.medium, fontSize: 11, marginTop: 2 }, tabBarItemStyle: { paddingTop: 4 }, tabBarStyle: { height: 64 + insets.bottom, paddingTop: 6, paddingBottom: 8 + insets.bottom, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.white, elevation: 0, shadowOpacity: 0 }, tabBarIcon: ({ color, focused }) => { const pair = icons[route.name as keyof typeof icons] ?? icons.index; return <Ionicons name={pair[focused ? 0 : 1]} size={22} color={color as string} />; } })}>
    <Tabs.Screen name="index" options={{ title: t('home') }} /><Tabs.Screen name="categories" options={{ title: t('services'), href: null }} /><Tabs.Screen name="trending" options={{ title: t('trending'), href: null }} /><Tabs.Screen name="bookings" options={{ title: t('orders') }} /><Tabs.Screen name="account" options={{ title: t('profile') }} />
  </Tabs>;
}
