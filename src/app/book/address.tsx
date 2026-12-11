import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Redirect, router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { SheetPanel } from '@/components/ui/sheet';
import { LoadingState, MessageState } from '@/components/ui/states';
import { api } from '@/lib/api';
import { useAuth } from '@/stores/auth';
import { useBookingDraft } from '@/stores/booking';
import { useServiceLocation } from '@/stores/location';
import { tr } from '@/i18n';
import { colors, radius, spacing, typography } from '@/theme/tokens';
import type { AddressInput } from '@/types/api';

const schema = z.object({ label: z.string().min(1), recipient_name: z.string().min(2), phone: z.string().regex(/^\+?[0-9]{10,13}$/, 'Enter a valid phone number'), address_line_1: z.string().min(5), address_line_2: z.string(), landmark: z.string(), locality: z.string(), city: z.string().min(2), state: z.string().min(2), postal_code: z.string().regex(/^\d{6}$/, 'Enter a 6-digit pincode'), country: z.string(), is_default: z.boolean() });
type Form = z.infer<typeof schema>;
export default function AddressScreen() {
  const user = useAuth((state) => state.user); const service = useBookingDraft((state) => state.service); const selected = useBookingDraft((state) => state.address); const setAddress = useBookingDraft((state) => state.setAddress); const client = useQueryClient(); const location = useServiceLocation((state) => state.location);
  const list = useQuery({ queryKey: ['addresses'], queryFn: api.addresses.list, enabled: Boolean(user) });
  const [mode, setMode] = useState<'choose' | 'detected' | 'form'>('choose'); const [showAdd, setShowAdd] = useState(false); const [house, setHouse] = useState(''); const [houseError, setHouseError] = useState(''); const detectedStreet = useRef(''); const [detecting, setDetecting] = useState(false); const [detectMessage, setDetectMessage] = useState(''); const [detected, setDetected] = useState(''); const coords = useRef<{ latitude: number; longitude: number } | null>(null);
  const { control, handleSubmit, reset, setValue } = useForm<Form>({ resolver: zodResolver(schema), defaultValues: { label: 'Home', recipient_name: user?.customer_profile?.display_name || `${user?.first_name ?? ''} ${user?.last_name ?? ''}`.trim() || 'Customer', phone: user?.phone_number ?? '+91', address_line_1: '', address_line_2: '', landmark: '', locality: '', city: location?.city || 'Chennai', state: 'Tamil Nadu', postal_code: location?.pincode ?? '', country: 'India', is_default: false } });
  const create = useMutation({ mutationFn: async (values: Form) => { const area = await api.serviceArea(values.postal_code); if (!area.is_supported) throw new Error(tr('Purple Squad does not currently serve this pincode.')); const point = coords.current; return api.addresses.create({ ...values, latitude: point ? Number(point.latitude.toFixed(6)) : null, longitude: point ? Number(point.longitude.toFixed(6)) : null } as AddressInput); }, onSuccess: async (address) => { await client.invalidateQueries({ queryKey: ['addresses'] }); setAddress(address); reset(); coords.current = null; setDetected(''); setMode('choose'); setShowAdd(false); }, onError: () => {} });

  // Pre-select the default (or only) saved address, as in the design's sheet.
  useEffect(() => { const saved = list.data?.results ?? []; if (!selected && saved.length) setAddress(saved.find((item) => item.is_default) ?? saved[0]); }, [list.data, selected, setAddress]);
  // Auto-detect: GPS position → address from the backend, falling back to the phone's geocoder.
  const detect = async () => {
    setDetecting(true); setDetectMessage('');
    try {
      // The phone's own permission popup, then (Android) its "Turn on device location" dialog if GPS is off.
      if (!(await Location.requestForegroundPermissionsAsync()).granted) throw new Error(tr('Location permission was not granted. You can enter the address manually.'));
      if (!(await Location.hasServicesEnabledAsync())) {
        try { if (Platform.OS !== 'android') throw new Error('off'); await Location.enableNetworkProviderAsync(); } catch { throw new Error(tr('Turn on location (GPS) in your phone settings, or enter the address manually.')); }
      }
      const { coords: point } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const found = { street: '', locality: '', city: '', state: '', pincode: '', label: '' };
      try {
        const place = await api.location.reverse(point.latitude, point.longitude);
        Object.assign(found, { street: [place.house_number, place.street].filter(Boolean).join(', '), locality: place.locality ?? '', city: place.city, state: place.state, pincode: place.pincode, label: place.formatted_address });
      } catch { /* use the phone's geocoder below */ }
      if (!found.pincode || !found.city) {
        const [place] = await Location.reverseGeocodeAsync(point);
        if (place) Object.assign(found, { street: found.street || [place.streetNumber, place.street].filter(Boolean).join(' '), locality: found.locality || place.district || place.subregion || '', city: found.city || place.city || '', state: found.state || place.region || '', pincode: found.pincode || (place.postalCode ?? '').replace(/\s/g, ''), label: found.label || [place.district, place.city, place.postalCode].filter(Boolean).join(', ') });
      }
      if (!found.pincode) throw new Error(tr('We couldn’t detect your address. Please enter it manually.'));
      coords.current = { latitude: point.latitude, longitude: point.longitude };
      detectedStreet.current = found.street; setValue('locality', found.locality); if (found.city) setValue('city', found.city); if (found.state) setValue('state', found.state); setValue('postal_code', found.pincode);
      setDetected(found.label || `${found.locality ? `${found.locality}, ` : ''}${found.city} ${found.pincode}`); setHouse(''); setHouseError(''); setMode('detected');
    } catch (error) { setDetectMessage(error instanceof Error ? error.message : tr('We couldn’t detect your location. Please enter the address manually.')); } finally { setDetecting(false); }
  };
  if (!user) return <Redirect href={{ pathname: '/login', params: { returnTo: '/book/address' } }} />;
  if (!service) return <Redirect href="/(tabs)/categories" />;
  const addresses = list.data?.results ?? [];
  const adding = mode !== 'choose' || showAdd || (list.isSuccess && !addresses.length);
  return <SheetPanel title={tr('Saved Addresses')} onClose={() => router.back()} maxHeight={adding ? '94%' : '80%'} footer={<Button disabled={!selected} onPress={() => router.replace('/book/slot')}>{tr('Select and proceed')}</Button>}>
    {!adding ? <Pressable hitSlop={8} onPress={() => setShowAdd(true)}><Text style={styles.addLink}>+ {tr('Add Another Address')}</Text></Pressable> : null}
    {list.isLoading ? <LoadingState /> : list.isError ? <MessageState title={tr('Couldn’t load addresses')} message={list.error.message} actionLabel={tr('Retry')} onAction={() => void list.refetch()} /> : addresses.map((address) => { const active = selected?.id === address.id; return <Pressable key={address.id} accessibilityRole="radio" accessibilityState={{ selected: active }} onPress={() => setAddress(address)} style={styles.address}>
      <View style={styles.addressCopy}><Text style={styles.addressLabel}>{(address.label || tr('Home')).toUpperCase()}</Text><Text style={styles.addressBody}>{address.address_line_1}{address.address_line_2 ? `, ${address.address_line_2}` : ''}, {address.city} – {address.postal_code}</Text></View>
      <View style={[styles.radio, active && styles.radioActive]}>{active ? <View style={styles.radioDot} /> : null}</View>
    </Pressable>; })}
    {adding ? <View style={styles.form}>
      <Text style={styles.formTitle}>{tr('Add a new address')}</Text>
      {mode === 'choose' ? <>
        <Pressable accessibilityRole="button" disabled={detecting} onPress={() => void detect()} style={({ pressed }) => [styles.detect, pressed && styles.pressed]}>
          {detecting ? <ActivityIndicator color={colors.primary} /> : <Ionicons name="locate" size={22} color={colors.primary} />}
          <View style={styles.detectCopy}><Text style={styles.detectTitle}>{detecting ? tr('Detecting your location…') : tr('Use my current location')}</Text><Text style={styles.detectHint}>{tr('Auto-detect your address with GPS')}</Text></View>
        </Pressable>
        {detectMessage ? <><Text style={styles.error}>{detectMessage}</Text><Text onPress={() => { coords.current = null; setDetected(''); setMode('form'); }} style={styles.manual}>{tr('Enter address manually')}</Text></> : null}
      </> : mode === 'detected' ? <>
        <View style={styles.detected}><Ionicons name="location" size={20} color={colors.success} /><View style={styles.detectCopy}><Text style={styles.detectedLabel}>{tr('Detected location')}</Text><Text style={styles.detectedText}>{detected}</Text></View><Text onPress={() => void detect()} style={styles.manual}>{tr('Redo')}</Text></View>
        <Field label={tr('House / flat no.')} value={house} onChangeText={(value) => { setHouse(value); setHouseError(''); }} placeholder={tr('e.g. 12B, 2nd floor')} error={houseError} />
        <Controller control={control} name="landmark" render={({ field }) => <Field label={tr('Landmark (optional)')} value={String(field.value)} onChangeText={field.onChange} />} />
        {create.error ? <Text style={styles.error}>{create.error.message}</Text> : null}
        <Button variant="secondary" loading={create.isPending} onPress={() => {
          if (!house.trim()) { setHouseError(tr('Enter your house or flat number')); return; }
          setValue('address_line_1', [house.trim(), detectedStreet.current].filter(Boolean).join(', '));
          void handleSubmit((values) => create.mutate(values), () => setHouseError(tr('Please check the address details.')))();
        }}>{tr('Save address')}</Button>
      </> : <>
        {(['address_line_1','address_line_2','landmark','locality','city','state','postal_code','label','recipient_name','phone'] as const).map((name) => <Controller key={name} control={control} name={name} render={({ field, fieldState }) => <Field label={tr(labels[name])} value={String(field.value)} onChangeText={field.onChange} keyboardType={name === 'postal_code' || name === 'phone' ? 'phone-pad' : 'default'} error={fieldState.error?.message && tr(fieldState.error.message)} />} />)}
        {create.error ? <Text style={styles.error}>{create.error.message}</Text> : null}<Button variant="secondary" loading={create.isPending} onPress={() => void handleSubmit((values) => create.mutate(values))()}>{tr('Save address')}</Button>
      </>}
      {addresses.length ? <Text onPress={() => { setMode('choose'); setDetectMessage(''); setShowAdd(false); }} style={styles.manual}>{tr('Cancel')}</Text> : null}
    </View> : null}
  </SheetPanel>;
}
const labels: Record<string, string> = { label: 'Label (Home, Work)', recipient_name: 'Recipient name', phone: 'Contact phone', address_line_1: 'House / flat no. and street', address_line_2: 'Address line 2 (optional)', landmark: 'Landmark (optional)', locality: 'Locality', city: 'City', state: 'State', postal_code: 'Pincode' };
const styles = StyleSheet.create({
  addLink: { color: colors.primary, fontFamily: typography.medium, fontSize: 15 },
  address: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm },
  addressCopy: { flex: 1, minWidth: 0, gap: 6 },
  addressLabel: { color: colors.heading, fontFamily: typography.bold, fontSize: 15 },
  addressBody: { color: colors.body, fontFamily: typography.regular, fontSize: 14, lineHeight: 20 },
  radio: { width: 22, height: 22, alignItems: 'center', justifyContent: 'center', borderRadius: 11, borderWidth: 2, borderColor: colors.muted },
  radioActive: { borderColor: colors.primary },
  radioDot: { width: 11, height: 11, borderRadius: 6, backgroundColor: colors.primary },
  form: { gap: spacing.md, paddingTop: spacing.md, borderTopWidth: 1, borderColor: colors.border },
  formTitle: { color: colors.heading, fontFamily: typography.bold, fontSize: 16 },
  detect: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg, borderRadius: radius.card, borderWidth: 1.5, borderColor: colors.primary, backgroundColor: colors.primarySoft },
  pressed: { opacity: 0.7 },
  detectCopy: { flex: 1, minWidth: 0 },
  detectTitle: { color: colors.primary, fontFamily: typography.bold, fontSize: 15 },
  detectHint: { marginTop: 2, color: colors.body, fontFamily: typography.regular, fontSize: 12 },
  manual: { alignSelf: 'center', paddingVertical: spacing.sm, color: colors.primary, fontFamily: typography.medium, fontSize: 14 },
  detected: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.card, backgroundColor: colors.successSoft },
  detectedLabel: { color: colors.success, fontFamily: typography.bold, fontSize: 11 },
  detectedText: { marginTop: 2, color: colors.heading, fontFamily: typography.medium, fontSize: 13, lineHeight: 18 },
  error: { color: colors.danger, fontFamily: typography.medium, fontSize: 13 },
});
