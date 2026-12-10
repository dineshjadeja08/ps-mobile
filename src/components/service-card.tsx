import { APPLIANCE_PHOTOS } from '@/components/category-art';
import { artKey } from '@/lib/catalogue';
import type { Service } from '@/types/api';

/** The service's uploaded picture, falling back to its category's bundled icon. */
export function serviceImage(service: Service) {
  return service.image || APPLIANCE_PHOTOS[artKey(service.category) ?? 'ac'];
}
/** How to fit a service picture in a frame: whole (bundled icons) or filled (uploaded photos). */
export const serviceImageFit = (service: Service) => (service.image ? 'cover' : 'contain');
