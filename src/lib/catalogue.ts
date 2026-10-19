/**
 * The services Purple Squad offers in the app, in display order. Anything else the
 * backend returns (general cleaning, plumbing, electrician, pest control, …) is hidden.
 */
export const OFFERED = ['water-tank', 'sofa', 'mosquito-net', 'ac', 'washing-machine', 'refrigerator', 'water-purifier', 'tv', 'geyser', 'microwave', 'dishwasher', 'chimney', 'cctv'] as const;
export type ApplianceKey = (typeof OFFERED)[number];

// Checked in order; the first match wins (e.g. water tank before water purifier, dishwasher before washing machine).
const KEYWORDS: [ApplianceKey, string[]][] = [
  ['water-tank', ['tank']],
  ['sofa', ['sofa', 'upholster']],
  ['mosquito-net', ['mosquito']],
  ['chimney', ['chimney']],
  ['dishwasher', ['dishwasher']],
  ['washing-machine', ['washing', 'washer', 'laundry']],
  ['refrigerator', ['fridge', 'refrigerator']],
  ['water-purifier', ['purifier', 'ro']],
  ['geyser', ['geyser', 'heater']],
  ['microwave', ['microwave', 'oven']],
  ['cctv', ['cctv']],
  ['tv', ['tv', 'television']],
  ['ac', ['ac', 'air conditioner', 'air conditioning', 'aircon']],
];

/** Which offered service a name/slug refers to; null if it is not one we offer. */
export function applianceFor(item: { slug: string; name: string }): ApplianceKey | null {
  const text = ` ${`${item.slug} ${item.name}`.toLowerCase().replace(/[^a-z0-9]+/g, ' ')} `;
  for (const [key, words] of KEYWORDS) {
    // Short words (ac, tv, ro) must be whole words; longer ones may have endings (fridges, geysers).
    if (words.some((word) => text.includes(word.length <= 3 ? ` ${word} ` : ` ${word}`))) return key;
  }
  return null;
}

type ServiceLike = { slug: string; name: string; category: { slug: string; name: string }; show_in_app?: boolean; app_category?: string | null };

/**
 * The app category of a service: the admin's `app_category` when the backend sends one,
 * otherwise worked out from the service (or its category) name.
 */
export const serviceKey = (service: ServiceLike): ApplianceKey | null =>
  (isApplianceKey(service.app_category) ? service.app_category : null) ?? applianceFor(service) ?? applianceFor(service.category);

/** Whether to show a service: the admin's `show_in_app` switch when present, else name matching. */
export const isVisibleInApp = (service: ServiceLike) => service.show_in_app ?? serviceKey(service) !== null;

/** Sort helper: offered services in the order above. */
export const offeredRank = (key: ApplianceKey | null) => (key ? OFFERED.indexOf(key) : OFFERED.length);

/** Display names for the appliance categories shown as icons in the app. */
export const GROUP_LABELS: Record<ApplianceKey, string> = {
  'water-tank': 'Water Tank Cleaning', sofa: 'Sofa Repair', 'mosquito-net': 'Mosquito Net', ac: 'AC Service',
  'washing-machine': 'Washing Machine', refrigerator: 'Refrigerator', 'water-purifier': 'Water Purifier', tv: 'TV Repair',
  geyser: 'Geyser', microwave: 'Microwave', dishwasher: 'Dishwasher', chimney: 'Chimney', cctv: 'CCTV',
};

/** The categories that currently have at least one service, in display order. */
export function groupsIn(services: ServiceLike[]) {
  const present = new Set(services.map(serviceKey).filter((key): key is ApplianceKey => key !== null));
  return OFFERED.filter((key) => present.has(key));
}

export function isApplianceKey(value: unknown): value is ApplianceKey { return typeof value === 'string' && (OFFERED as readonly string[]).includes(value); }
