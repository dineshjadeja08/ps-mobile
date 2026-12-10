import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';
import type { ReactElement } from 'react';
import CartScreen from '@/app/cart';
import CategoryScreen from '@/app/category/[group]';
import ServiceDetailScreen from '@/app/service/[slug]';
import { api } from '@/lib/api';
import { cartLineKey, categoryTiles, estimate, findCartLine, servicesIn } from '@/lib/catalogue';
import { useAuth } from '@/stores/auth';
import { useBookingDraft } from '@/stores/booking';
import type { Cart, CartItem, Service, ServicePackage, User } from '@/types/api';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: () => true }, useLocalSearchParams: jest.fn(), Redirect: () => null }));
jest.mock('@/lib/firebase-phone-auth', () => ({ signOutFirebase: jest.fn() }));
// eslint-disable-next-line @typescript-eslint/no-require-imports
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('expo-haptics', () => ({ impactAsync: jest.fn(), ImpactFeedbackStyle: { Light: 'light' } }));
// eslint-disable-next-line @typescript-eslint/no-require-imports
jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));

const size = (id: string, name: string, price_paise: number, duration_minutes: number): ServicePackage => ({ id, name, price_paise, regular_price_paise: null, duration_minutes, sort_order: 0 });
const service = (id: string, name: string, category: string, packages: ServicePackage[]): Service => ({
  id, slug: id, name, category, category_id: category, summary: '', image: null, packages,
  starting_price_paise: Math.min(...packages.map((item) => item.price_paise)), whats_included: '',
  advance_payment_type: 'FIXED', advance_payment_value: '100.00', advance_amount: '100.00', training_fee: '0.00', training_fee_per_unit: false,
  is_featured: false, is_popular: false, sort_order: 0,
});
const small = size('p-small', 'Up to 1000 Litres', 77900, 90);
const large = size('p-large', '1000 to 3000 Litres', 104900, 120);
const tank = service('tank', 'Overhead Water Tank Cleaning', 'water-tank', [small, large]);
const sump = service('sump', 'Sump Check', 'water-tank', [size('sump', 'Sump Check', 139900, 150)]);
const sofa = service('sofa', 'Water Tank Style Sofa', 'sofa', [size('sofa', 'Water Tank Style Sofa', 24900, 45)]);
const category = (slug: string) => ({ id: slug, slug, name: slug, icon: null, banner: null, sort_order: 1 });
const catalogue = { categories: [category('water-tank'), category('sofa'), category('unknown')], services: [tank, sump, sofa] };

const line = (option: ServicePackage): CartItem => ({
  id: option.id, service_id: tank.id, package_id: option.id, slug: tank.slug, name: tank.name, package_name: option.name,
  price: String(option.price_paise / 100), basePrice: '0', advance: '100', trainingFee: '0', available: true, quantity: 1, bookingId: null,
});
const cartOf = (...items: CartItem[]): Cart => ({ items, count: items.length, total: String(items.reduce((sum, item) => sum + Number(item.price), 0)), advance_total: '100' });

let client: QueryClient;
const show = (ui: ReactElement) => render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { gcTime: Infinity } } });
  jest.clearAllMocks();
  useAuth.setState({ ready: true, user: { id: 'u1' } as User });
  jest.spyOn(api.catalogue, 'all').mockResolvedValue(catalogue);
  jest.spyOn(api.catalogue, 'service').mockResolvedValue(tank);
  jest.spyOn(api, 'faqs').mockResolvedValue([]);
  jest.spyOn(api, 'serviceReviews').mockResolvedValue({ count: 0, next: null, previous: null, results: [] });
  jest.spyOn(api.cart, 'get').mockResolvedValue(cartOf());
});
afterEach(() => client.clear());

describe('catalogue rules', () => {
  it('lists a service only under its own category, whatever its name says', () => {
    expect(servicesIn(catalogue.services, 'water-tank')).toEqual([tank, sump]);
    expect(servicesIn(catalogue.services, 'sofa')).toEqual([sofa]);
    expect(categoryTiles(catalogue.categories)).toEqual(['water-tank', 'sofa']);
  });

  it('identifies a cart line by service and package', () => {
    expect(cartLineKey(line(small))).not.toBe(cartLineKey(line(large)));
    expect(findCartLine([line(small), line(large)], tank, large)?.package_name).toBe('1000 to 3000 Litres');
    expect(findCartLine([line(small)], tank, large)).toBeUndefined();
  });

  it('works out the total, advance and balance of the chosen package', () => {
    expect(estimate(tank, large, 2)).toEqual({ itemTotal: 2098, trainingFee: 0, total: 2098, advance: 100, balance: 1998 });
  });
});

describe('category page', () => {
  beforeEach(() => (useLocalSearchParams as jest.Mock).mockReturnValue({ group: 'water-tank' }));

  it('shows each service once, with the starting price and number of sizes, and no service grid', async () => {
    await show(<CategoryScreen />);
    expect(await screen.findAllByText('Overhead Water Tank Cleaning')).toHaveLength(1);
    expect(screen.getByText(/Starts at ₹779/)).toBeTruthy();
    expect(screen.getByText('2 options')).toBeTruthy();
    expect(screen.queryByText('Water Tank Style Sofa')).toBeNull();
    expect(screen.queryByText('What service do you need?')).toBeNull();
  });

  it('opens the details page for several sizes, and adds a single package straight to the cart', async () => {
    const add = jest.spyOn(api.cart, 'add').mockResolvedValue(cartOf());
    await show(<CategoryScreen />);
    const [withSizes, single] = await screen.findAllByText('Add');
    await fireEvent.press(withSizes);
    expect(router.push).toHaveBeenCalledWith({ pathname: '/service/[slug]', params: { slug: 'tank' } });
    expect(add).not.toHaveBeenCalled();
    await fireEvent.press(single);
    expect(add).toHaveBeenCalledWith('sump', 'sump');
  });
});

describe('details page', () => {
  beforeEach(() => (useLocalSearchParams as jest.Mock).mockReturnValue({ slug: 'tank' }));

  it('selects the first size, and changes the price when another is chosen', async () => {
    const add = jest.spyOn(api.cart, 'add').mockResolvedValue(cartOf(line(large)));
    await show(<ServiceDetailScreen />);
    expect(await screen.findByText('Add to cart · ₹779')).toBeTruthy();
    expect(screen.getAllByRole('radio')[0]).toBeSelected();
    await fireEvent.press(screen.getByText('1000 to 3000 Litres'));
    await fireEvent.press(await screen.findByText('Add to cart · ₹1,049'));
    expect(add).toHaveBeenCalledWith('tank', 'p-large');
  });

  it('books the chosen size', async () => {
    await show(<ServiceDetailScreen />);
    await fireEvent.press(await screen.findByText('1000 to 3000 Litres'));
    await fireEvent.press(screen.getByText('Book now'));
    expect(useBookingDraft.getState().option?.id).toBe('p-large');
  });
});

describe('cart', () => {
  it('shows two sizes of one service as separate lines, and changes only the one pressed', async () => {
    jest.spyOn(api.cart, 'get').mockResolvedValue(cartOf(line(small), line(large)));
    const quantity = jest.spyOn(api.cart, 'quantity').mockResolvedValue(cartOf(line(small), line(large)));
    await show(<CartScreen />);
    expect(await screen.findAllByText('Overhead Water Tank Cleaning')).toHaveLength(2);
    expect(screen.getByText('Up to 1000 Litres')).toBeTruthy();
    expect(screen.getByText('₹1,049')).toBeTruthy();
    await fireEvent.press(screen.getAllByLabelText('Add one')[1]);
    expect(quantity).toHaveBeenCalledWith('p-large', 2);
  });
});
