import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { useEffect, useState } from 'react';
import { onboardingStorage } from '@/lib/session';
import { useServiceLocation } from '@/stores/location';
import { colors } from '@/theme/tokens';

export default function Index() {
  const [done, setDone] = useState<boolean | null>(null);
  const hasLocation = useServiceLocation((state) => Boolean(state.location));
  useEffect(() => { void onboardingStorage.get().then(setDone); }, []);
  if (done === null) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={colors.primary} /></View>;
  // First run: onboarding. After that, ask for the service location until one is saved.
  return <Redirect href={!done ? '/onboarding' : hasLocation ? '/(tabs)' : '/location-search'} />;
}
