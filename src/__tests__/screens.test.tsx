import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react-native';
import HomeScreen from '@/app/(tabs)/index';
import { TechnicianCard } from '@/components/technician-card';
import { api } from '@/lib/api';
import type { BookingTechnician, Service } from '@/types/api';
import appConfig from '../../app.json';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: () => true }, useFocusEffect: jest.fn() }));
jest.mock('@/lib/firebase-phone-auth', () => ({ signOutFirebase: jest.fn() }));
// eslint-disable-next-line @typescript-eslint/no-require-imports
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
// eslint-disable-next-line @typescript-eslint/no-require-imports
jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));

it('does not show how many jobs the technician has completed', async () => {
  // The server still sends the count; the customer app must not display it.
  const technician = { name: 'Ravi', phone: '+919000000000', photo_url: '', average_rating: 4.8, is_verified: true, completed_job_count: 137 } as BookingTechnician;
  await render(<TechnicianCard technician={technician} />);
  expect(screen.getByText('Ravi')).toBeTruthy();
  expect(screen.getByText(/4\.8/)).toBeTruthy();
  expect(screen.queryByText(/137|jobs completed/)).toBeNull();
});

it('shows the categories on Home without a most booked section', async () => {
  const service: Service = {
    id: 'ac', slug: 'ac-service', name: 'Popular AC Visit', category: 'ac', category_id: 'c1', summary: '', image: null, starting_price_paise: 24900,
    packages: [{ id: 'ac', name: 'Popular AC Visit', price_paise: 24900, regular_price_paise: null, duration_minutes: 30, sort_order: 0 }], whats_included: '',
    advance_payment_type: 'FIXED', advance_payment_value: '49.00', advance_amount: '49.00', training_fee: '0.00', training_fee_per_unit: false, is_featured: true, is_popular: true, sort_order: 0,
  };
  jest.spyOn(api.catalogue, 'all').mockResolvedValue({ categories: [{ id: 'ac', slug: 'ac', name: 'AC Service', icon: null, banner: null, sort_order: 1 }], services: [service] });
  jest.spyOn(api, 'banners').mockResolvedValue([]);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  await render(<QueryClientProvider client={client}><HomeScreen /></QueryClientProvider>);
  expect((await screen.findAllByText('AC Service')).length).toBeGreaterThan(0);
  expect(screen.queryByText(/most booked/i)).toBeNull();
  expect(screen.queryByText('Popular AC Visit')).toBeNull();
  client.clear();
});

it('keeps Android predictive back off', () => {
  // React Native handles it only on Android 16. On Android 13 to 15, Back would close the app.
  expect(appConfig.expo.android.predictiveBackGestureEnabled).toBe(false);
});
