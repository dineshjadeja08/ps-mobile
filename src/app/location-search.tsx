import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { PropsWithChildren, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '@/lib/api';
import { useAuth } from '@/stores/auth';
import { useServiceLocation } from '@/stores/location';
import { tr } from '@/i18n';
import { colors, radius, spacing, typography } from '@/theme/tokens';
import type { AddressSuggestion, NormalizedLocation } from '@/types/api';

export default function LocationSearchScreen() {
  const user = useAuth((state) => state.user); const saved = useServiceLocation((state) => state.location); const setLocation = useServiceLocation((state) => state.setLocation);
  const [input, setInput] = useState(''); const [term, setTerm] = useState(''); const [message, setMessage] = useState(''); const [locating, setLocating] = useState(false); const [choosing, setChoosing] = useState<string | null>(null); const [manual, setManual] = useState(false); const [blocked, setBlocked] = useState(false);
  useEffect(() => { const timer = setTimeout(() => setTerm(input.trim()), 350); return () => clearTimeout(timer); }, [input]);
  const typedPincode = /^\d{6}$/.test(input.trim()) ? input.trim() : '';
  const suggestions = useQuery({ queryKey: ['location-autocomplete', term], queryFn: () => api.location.autocomplete(term), enabled: term.length >= 3 && !/^\d+$/.test(term), retry: false, staleTime: 5 * 60_000 });
  const addresses = useQuery({ queryKey: ['addresses'], queryFn: api.addresses.list, enabled: Boolean(user) });

  const goHome = () => router.dismissTo('/(tabs)');
  const apply = async (id: string, pincode: string, address: string, city?: string) => {
    setChoosing(id); setMessage('');
    try {
      const area = await api.serviceArea(pincode);
      if (!area.is_supported) { router.push({ pathname: '/service-availability', params: { pincode, address } }); return; }
      await setLocation({ pincode, address: address || `${area.service_area?.name ?? 'Pincode'} ${pincode}`, city: city || area.service_area?.city });
      goHome();
    } catch (error) { setMessage(error instanceof Error ? error.message : tr('Couldn’t check this location. Please try again.')); } finally { setChoosing(null); }
  };
  const choose = async (id: string, location: NormalizedLocation & { description?: string }) => {
    setChoosing(id); setMessage('');
    let pincode = location.pincode;
    try { if (!pincode) pincode = await findPincode(location); } finally { setChoosing(null); }
    if (!pincode) { setMessage(tr('We couldn’t find a pincode for that place. Type your 6-digit pincode instead.')); return; }
    await apply(id, pincode, location.formatted_address || location.description || '', location.city);
  };
  const locateCurrent = async () => {
    setLocating(true); setMessage(''); setBlocked(false);
    try {
      // Shows the phone's own "Allow Purple Squad to access this device's location?" popup.
      let permission = await Location.getForegroundPermissionsAsync();
      if (!permission.granted && permission.canAskAgain) permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        setBlocked(!permission.canAskAgain);
        setMessage(permission.canAskAgain ? tr('Location permission was not granted. Search for your area or type your pincode instead.') : tr('Location is blocked for Purple Squad. Allow it in Settings, or enter your location manually.'));
        return;
      }
      if (!(await Location.hasServicesEnabledAsync())) {
        // On Android this shows the phone's "Turn on device location" dialog.
        try { if (Platform.OS !== 'android') throw new Error('off'); await Location.enableNetworkProviderAsync(); } catch { setMessage(tr('Turn on location (GPS) in your phone settings, or search for your area.')); return; }
      }
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      await choose('current', await api.location.reverse(position.coords.latitude, position.coords.longitude));
    } catch { setMessage(tr('We couldn’t get your current location. Search for your area or type your pincode.')); } finally { setLocating(false); }
  };
  // First time without a saved location: ask for the permission straight away.
  const asked = useRef(false);
  useEffect(() => {
    if (saved || asked.current) return;
    asked.current = true;
    const timer = setTimeout(() => void locateCurrent(), 400);
    return () => clearTimeout(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Without a saved location, Back from the search returns to the location screen instead of leaving.
  const back = () => (!saved ? setManual(false) : router.canGoBack() ? router.back() : router.replace('/(tabs)'));
  const showSaved = !input && Boolean(addresses.data?.results.length);

  if (!saved && !manual) return <SafeAreaView style={styles.safe}><View style={styles.intro}>
    <View style={styles.introCopy}>
      <Text accessibilityRole="header" style={styles.introTitle}>{tr('What’s your location?')}</Text>
      <Text style={styles.introText}>{tr('We need your location to show you our serviceable hubs.')}</Text>
      <View style={styles.map}>{[0, 1, 2].map((row) => <View key={row} style={styles.mapRow}>{[0, 1, 2].map((column) => row === 1 && column === 1 ? <View key={column} style={styles.pin}><Ionicons name="location" size={34} color={colors.white} /></View> : <Ionicons key={column} name={(row + column) % 2 ? 'home-outline' : 'business-outline'} size={32} color="#B9A6EE" />)}</View>)}</View>
      {message ? <Text style={styles.message}>{message}</Text> : null}
    </View>
    <View style={styles.introActions}>
      <Pressable accessibilityRole="button" disabled={locating} onPress={() => void locateCurrent()} style={({ pressed }) => [styles.green, pressed && styles.pressed]}>{locating ? <ActivityIndicator color={colors.white} /> : <><Ionicons name="locate" size={18} color={colors.white} /><Text style={styles.greenText}>{tr('Use current location')}</Text></>}</Pressable>
      {blocked ? <Pressable accessibilityRole="button" onPress={() => void Linking.openSettings()} style={({ pressed }) => [styles.outline, pressed && styles.pressed]}><Text style={styles.outlineText}>{tr('Open Settings')}</Text></Pressable> : null}
      <Pressable accessibilityRole="button" hitSlop={8} onPress={() => setManual(true)}><Text style={styles.manualText}>{tr('Enter location manually')}</Text></Pressable>
    </View>
  </View></SafeAreaView>;

  return <SafeAreaView style={styles.safe}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
    <View style={styles.header}><Pressable accessibilityLabel={tr('Go back')} onPress={back} style={styles.back}><Ionicons name="arrow-back" size={23} color={colors.primary} /></Pressable><Text style={styles.title}>{tr('Search Location')}</Text><View style={styles.back} /></View>
    <View style={styles.search}><Ionicons name="search" size={22} color={colors.muted} /><TextInput autoFocus value={input} onChangeText={setInput} placeholder={tr('Area, street or 6-digit pincode')} placeholderTextColor={colors.body} returnKeyType="search" style={styles.input} />{input ? <Pressable accessibilityLabel={tr('Clear')} onPress={() => setInput('')} hitSlop={12}><Ionicons name="close-circle" size={22} color={colors.muted} /></Pressable> : null}</View>
    <Pressable disabled={locating} onPress={() => void locateCurrent()} style={styles.current}>{locating ? <ActivityIndicator color={colors.primary} /> : <Ionicons name="locate" size={22} color={colors.primary} />}<View style={styles.resultCopy}><Text style={styles.currentText}>{tr('Use my current location')}</Text><Text style={styles.resultSecondary}>{tr('Using GPS')}</Text></View></Pressable>
    {message ? <Text style={styles.message}>{message}</Text> : null}
    {typedPincode ? <ResultRow icon="pin" title={tr('Use pincode {pincode}', { pincode: typedPincode })} subtitle={tr('Check if we serve this area')} busy={choosing === 'pincode'} onPress={() => void apply('pincode', typedPincode, '')} /> : null}
    {saved && !input ? <Section title={tr('Current location')}><ResultRow icon="navigate-circle-outline" title={saved.address} subtitle={tr('Pincode {pincode}', { pincode: saved.pincode })} onPress={() => router.dismissTo('/(tabs)')} /></Section> : null}
    {showSaved ? <Section title={tr('Saved addresses')}>{addresses.data!.results.map((address) => <ResultRow key={address.id} icon={address.label.toLowerCase().includes('work') ? 'business-outline' : 'home-outline'} title={address.label || address.address_line_1} subtitle={`${address.address_line_1}, ${address.city} — ${address.postal_code}`} busy={choosing === address.id} onPress={() => void apply(address.id, address.postal_code, `${address.address_line_1}, ${address.city}`, address.city)} />)}</Section> : null}
    {suggestions.isFetching ? <ActivityIndicator color={colors.primary} /> : null}
    {suggestions.isError ? <Text style={styles.message}>{tr('Search isn’t available right now. Type your 6-digit pincode or use your current location.')}</Text> : null}
    {suggestions.data && !suggestions.data.suggestions.length && !suggestions.isFetching ? <Text style={styles.message}>{tr('No places found for “{term}”. Try a nearby area or your pincode.', { term })}</Text> : null}
    {suggestions.data?.suggestions.length ? <Section title={tr('Search results')}>{suggestions.data.suggestions.map((item: AddressSuggestion) => <ResultRow key={item.id} icon="location-outline" title={item.main_text} subtitle={item.secondary_text || item.description} busy={choosing === item.id} onPress={() => void choose(item.id, item)} />)}</Section> : null}
  </ScrollView></SafeAreaView>;
}
/**
 * Search results for an area (e.g. "Anna Nagar") often come without a pincode.
 * Try, in order: a pincode in the text, the backend's reverse lookup of the result's
 * coordinates, then the phone's own geocoder on the place name.
 */
async function findPincode(location: NormalizedLocation & { description?: string }) {
  const text = `${location.formatted_address ?? ''} ${location.description ?? ''}`;
  const inText = text.match(/\b(\d{6})\b/)?.[1];
  if (inText) return inText;
  const fromCoords = async (latitude: number, longitude: number) => {
    try { const found = (await api.location.reverse(latitude, longitude)).pincode; if (found) return found; } catch { /* fall back to the device */ }
    try { const [place] = await Location.reverseGeocodeAsync({ latitude, longitude }); return place?.postalCode?.replace(/\s/g, '') || ''; } catch { return ''; }
  };
  if (location.latitude != null && location.longitude != null) { const found = await fromCoords(location.latitude, location.longitude); if (found) return found; }
  const query = [location.description || location.formatted_address, location.city].filter(Boolean).join(', ');
  if (!query) return '';
  // Android's geocoder may need location permission; ask once, and carry on either way.
  try { if (!(await Location.getForegroundPermissionsAsync()).granted) await Location.requestForegroundPermissionsAsync(); } catch { /* ignore */ }
  try { const [point] = await Location.geocodeAsync(query); if (point) return await fromCoords(point.latitude, point.longitude); } catch { /* no device geocoder */ }
  return '';
}
function Section({ title, children }: PropsWithChildren<{ title: string }>) { return <View style={styles.results}><Text style={styles.sectionTitle}>{title}</Text>{children}</View>; }
function ResultRow({ icon, title, subtitle, busy, onPress }: { icon: keyof typeof Ionicons.glyphMap; title: string; subtitle?: string; busy?: boolean; onPress: () => void }) {
  return <Pressable disabled={busy} onPress={onPress} style={({ pressed }) => [styles.result, pressed && styles.pressed]}><View style={styles.resultIcon}>{busy ? <ActivityIndicator size="small" color={colors.primary} /> : <Ionicons name={icon} size={20} color={colors.primary} />}</View><View style={styles.resultCopy}><Text numberOfLines={1} style={styles.resultMain}>{title}</Text>{subtitle ? <Text numberOfLines={2} style={styles.resultSecondary}>{subtitle}</Text> : null}</View></Pressable>;
}
const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: colors.white }, intro: { flex: 1, justifyContent: 'space-between', padding: spacing.xl }, introCopy: { flex: 1, justifyContent: 'center', gap: spacing.md }, introTitle: { color: colors.heading, fontFamily: typography.bold, fontSize: 28 }, introText: { color: colors.body, fontFamily: typography.regular, fontSize: 15, lineHeight: 22 }, map: { aspectRatio: 0.95, justifyContent: 'center', gap: 34, marginTop: spacing.sm, borderRadius: radius.card, backgroundColor: colors.primarySoft }, pin: { width: 64, height: 64, alignItems: 'center', justifyContent: 'center', borderRadius: 32, borderWidth: 6, borderColor: '#D9CCFB', backgroundColor: colors.primary }, mapRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 44 }, introActions: { gap: spacing.md }, green: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, borderRadius: radius.button, backgroundColor: colors.primary }, outline: { minHeight: 52, alignItems: 'center', justifyContent: 'center', borderRadius: radius.button, borderWidth: 1.5, borderColor: colors.primary }, outlineText: { color: colors.primary, fontFamily: typography.medium, fontSize: 16 }, greenText: { color: colors.white, fontFamily: typography.medium, fontSize: 16 }, manualText: { alignSelf: 'center', paddingVertical: spacing.sm, color: colors.primary, fontFamily: typography.medium, fontSize: 14 }, content: { flexGrow: 1, padding: spacing.lg, gap: spacing.xl }, header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }, title: { color: colors.heading, fontFamily: typography.bold, fontSize: 21 }, search: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, borderRadius: radius.button, borderWidth: 1.5, borderColor: '#DCDCE0', backgroundColor: colors.white }, input: { flex: 1, color: colors.heading, fontFamily: typography.regular, fontSize: 16 }, or: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.md }, line: { flex: 1, height: 1, backgroundColor: colors.muted }, orText: { color: colors.muted, fontFamily: typography.medium, fontSize: 13 }, current: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, borderWidth: 1, borderColor: colors.border, borderRadius: radius.card, backgroundColor: colors.primarySoft }, currentText: { color: colors.primary, fontFamily: typography.bold, fontSize: 15 }, provider: { color: colors.muted, fontFamily: typography.medium, fontSize: 11, textAlign: 'center' }, message: { color: colors.body, fontFamily: typography.medium, fontSize: 12, textAlign: 'center' }, results: { gap: spacing.xs }, sectionTitle: { color: colors.muted, fontFamily: typography.bold, fontSize: 11, letterSpacing: 0.8, textTransform: 'uppercase' }, resultIcon: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 19, backgroundColor: colors.primarySoft }, pressed: { opacity: 0.6 }, result: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md }, resultCopy: { flex: 1 }, resultMain: { color: colors.heading, fontFamily: typography.semibold, fontSize: 15, lineHeight: 21 }, resultSecondary: { marginTop: 3, color: colors.body, fontFamily: typography.regular, fontSize: 14, lineHeight: 20 } });
