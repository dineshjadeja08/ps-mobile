/**
 * Purple Squad offers only the appliance categories that have an app icon.
 * Anything else the backend returns (cleaning, plumbing, …) is hidden in the app.
 */
export type ApplianceKey = 'ac' | 'washing-machine' | 'refrigerator' | 'water-purifier' | 'tv' | 'geyser' | 'microwave' | 'dishwasher' | 'cctv';

// Checked in order; the first match wins (dishwasher before washing machine).
const KEYWORDS: [ApplianceKey, string[]][] = [
  ['dishwasher', ['dishwasher']],
  ['washing-machine', ['washing', 'washer', 'laundry']],
  ['refrigerator', ['fridge', 'refrigerator']],
  ['water-purifier', ['purifier', 'ro']],
  ['geyser', ['geyser', 'heater']],
  ['microwave', ['microwave', 'oven']],
  ['cctv', ['cctv', 'camera']],
  ['tv', ['tv', 'television']],
  ['ac', ['ac', 'air conditioner', 'air-conditioner', 'aircon']],
];

/** Which appliance a category (or service) belongs to, from its slug and name; null if none. */
export function applianceFor(item: { slug: string; name: string }): ApplianceKey | null {
  const text = ` ${`${item.slug} ${item.name}`.toLowerCase().replace(/[^a-z0-9]+/g, ' ')} `;
  for (const [key, words] of KEYWORDS) {
    // Short words (ac, tv, ro) must be whole words; longer ones may have endings (fridges, geysers).
    if (words.some((word) => text.includes(word.length <= 3 ? ` ${word} ` : ` ${word.replace(/-/g, ' ')}`))) return key;
  }
  return null;
}

export const isOfferedCategory = (category: { slug: string; name: string }) => applianceFor(category) !== null;
