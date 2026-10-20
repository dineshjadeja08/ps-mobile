import type { Service } from '@/types/api';

/**
 * A service with options, as on the website: e.g. "Overhead Water Tank Cleaning" with
 * options "Up to 1000 Litres", "1000 to 3000 Litres", … Each option is a backend service.
 */
export type ServiceFamily = { key: string; title: string; options: (Service & { optionLabel: string })[]; cheapest: Service };

// "Overhead Water Tank Cleaning - Up to 1000 Litres" → base + option label.
const SEPARATORS = [' – ', ' — ', ' - ', ' | ', ': ', ' ('];

export function splitServiceName(service: Service) {
  if (service.option_group) return { base: service.option_group.trim(), label: (service.option_label || service.name).trim() };
  for (const separator of SEPARATORS) {
    const index = service.name.indexOf(separator);
    if (index > 0) return { base: service.name.slice(0, index).trim(), label: service.name.slice(index + separator.length).replace(/\)\s*$/, '').trim() };
  }
  return { base: service.name.trim(), label: '' };
}

/** Group services into families, keeping the order in which families first appear. */
export function groupFamilies(services: Service[]): ServiceFamily[] {
  const families = new Map<string, ServiceFamily>();
  for (const service of services) {
    const { base, label } = splitServiceName(service);
    const key = `${service.category.slug}|${base.toLowerCase()}`;
    const option = { ...service, optionLabel: label };
    const family = families.get(key);
    if (family) family.options.push(option);
    else families.set(key, { key, title: base, options: [option], cheapest: service });
  }
  for (const family of families.values()) {
    family.options.sort((a, b) => Number(a.effective_price) - Number(b.effective_price));
    family.cheapest = family.options[0];
  }
  return [...families.values()];
}

/** The family a given service belongs to (a single-option family if it has none). */
export function familyOf(service: Service, all: Service[]) {
  const key = `${service.category.slug}|${splitServiceName(service).base.toLowerCase()}`;
  return groupFamilies(all.some((item) => item.id === service.id) ? all : [...all, service]).find((family) => family.key === key)!;
}

/** "Draining support\nScrubbing" or "Draining support, Scrubbing" → list items. */
export function listItems(text?: string | null) {
  if (!text) return [];
  const lines = text.split(/\r?\n|•|;/).map((line) => line.replace(/^[-*\d.)\s]+/, '').trim()).filter(Boolean);
  return lines.length > 1 ? lines : text.split(',').map((item) => item.trim()).filter(Boolean);
}

/** 90 → "1 hr 30 mins". */
export function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60); const rest = minutes % 60;
  return [hours ? `${hours} hr` : '', rest ? `${rest} mins` : ''].filter(Boolean).join(' ') || `${minutes} mins`;
}
