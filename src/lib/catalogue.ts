import type { CartItem, Category, Service, ServicePackage } from '@/types/api';

/** The app categories that have a bundled picture, in the order of the category tiles. */
export const OFFERED = ['ac', 'washing-machine', 'refrigerator', 'water-tank', 'tv', 'geyser', 'water-purifier', 'cctv', 'microwave', 'dishwasher', 'sofa', 'mosquito-net', 'chimney'] as const;
export type ApplianceKey = (typeof OFFERED)[number];

/** Display names for the appliance categories shown as icons in the app. */
export const GROUP_LABELS: Record<ApplianceKey, string> = {
  'water-tank': 'Water Tank Cleaning', sofa: 'Sofa Repair', 'mosquito-net': 'Mosquito Net', ac: 'AC Service',
  'washing-machine': 'Washing Machine', refrigerator: 'Refrigerator', 'water-purifier': 'Water Purifier', tv: 'TV Repair',
  geyser: 'Geyser', microwave: 'Microwave', dishwasher: 'Dishwasher', chimney: 'Chimney', cctv: 'CCTV',
};

export function isApplianceKey(value: unknown): value is ApplianceKey { return typeof value === 'string' && (OFFERED as readonly string[]).includes(value); }

/** The picture key for a category slug; null when the app has no picture for it. */
export const artKey = (slug?: string | null): ApplianceKey | null => (isApplianceKey(slug) ? slug : null);

/** The category tiles to show, in the order the server sends them. */
export const categoryTiles = (categories: Category[]) => categories.map((category) => category.slug).filter(isApplianceKey);

/** The services of one category. Only the category slug decides, never words in a service's name. */
export const servicesIn = (services: Service[], category: string) => services.filter((service) => service.category === category);

export const hasSizes = (service: Service) => service.packages.length > 1;

/** The package with this id, or the first one (the default choice). */
export const packageOf = (service: Service, id?: string | null): ServicePackage => service.packages.find((item) => item.id === id) ?? service.packages[0];

/** Whole paise → rupees. */
export const rupees = (paise: number) => paise / 100;

/** A cart line is one package of one service, so two sizes of a service are two lines. */
export const cartLineKey = (line: Pick<CartItem, 'service_id' | 'package_id'>) => `${line.service_id}:${line.package_id}`;

export const findCartLine = (items: CartItem[] | undefined, service: Pick<Service, 'id'>, option: Pick<ServicePackage, 'id'>) =>
  items?.find((item) => cartLineKey(item) === cartLineKey({ service_id: service.id, package_id: option.id }));

/** What a package costs, the advance paid now and the balance. For display only: the server works out the real amounts. */
export function estimate(service: Service, option: ServicePackage, quantity = 1) {
  const itemTotal = rupees(option.price_paise) * quantity;
  const trainingFee = Number(service.training_fee) * (service.training_fee_per_unit ? quantity : 1);
  const total = itemTotal + trainingFee;
  const advance = service.advance_payment_type === 'PERCENTAGE' ? (total * Number(service.advance_payment_value)) / 100 : Math.min(Number(service.advance_amount), total);
  return { itemTotal, trainingFee, total, advance, balance: Math.max(0, total - advance) };
}
