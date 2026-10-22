import { ServiceRow } from '@/components/service-row';
import type { ServiceFamily } from '@/lib/families';

/** A service family as one design row: its cheapest option, priced "Starts at" when there are several. */
export function FamilyCard({ family }: { family: ServiceFamily }) {
  return <ServiceRow service={family.cheapest} name={family.title} options={family.options.length} />;
}
