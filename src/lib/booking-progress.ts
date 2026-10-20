import { tr } from '@/i18n';
import type { Booking, BookingStatus } from '@/types/api';

/**
 * Job flow from the technician partner app:
 * TECHNICIAN_ASSIGNED (accepted_at set on accept) → TECHNICIAN_EN_ROUTE (arrived_at set on arrival)
 * → IN_PROGRESS (after the customer's OTP) → COMPLETED.
 */
type Progress = Pick<Booking, 'booking_status' | 'accepted_at' | 'arrived_at' | 'start_otp_verified' | 'technician'>;

const AFTER_START: BookingStatus[] = ['IN_PROGRESS', 'COMPLETED', 'CLOSED'];
const ON_THE_WAY: BookingStatus[] = ['TECHNICIAN_EN_ROUTE', ...AFTER_START];
const ASSIGNED: BookingStatus[] = ['TECHNICIAN_ASSIGNED', ...ON_THE_WAY];
const BOOKED: BookingStatus[] = ['CONFIRMED', ...ASSIGNED];

export const PROGRESS_STEPS = ['Booked', 'Technician assigned', 'Accepted', 'On the way', 'Arrived', 'Service started', 'Completed'] as const;

/** Which of PROGRESS_STEPS are done. */
export function progressDone(booking: Progress): boolean[] {
  const status = booking.booking_status;
  return [
    BOOKED.includes(status),
    ASSIGNED.includes(status) || booking.technician !== null,
    Boolean(booking.accepted_at) || ON_THE_WAY.includes(status),
    ON_THE_WAY.includes(status),
    Boolean(booking.arrived_at) || AFTER_START.includes(status),
    booking.start_otp_verified || AFTER_START.includes(status),
    status === 'COMPLETED' || status === 'CLOSED',
  ];
}

/** True while the customer still needs to give the technician the service OTP. */
export const awaitingStartOtp = (booking: Progress) =>
  (['CONFIRMED', 'TECHNICIAN_ASSIGNED', 'TECHNICIAN_EN_ROUTE'] as BookingStatus[]).includes(booking.booking_status) && booking.start_otp_verified === false;

/** Status name for a booking, including the in-between job steps. */
export function progressLabel(booking: Progress) {
  switch (booking.booking_status) {
    case 'CONFIRMED': return tr('Booked');
    case 'TECHNICIAN_ASSIGNED': return booking.accepted_at ? tr('Technician accepted') : tr('Technician assigned');
    case 'TECHNICIAN_EN_ROUTE': return booking.arrived_at ? tr('Technician arrived') : tr('Technician on the way');
    case 'IN_PROGRESS': return tr('Service started');
    default: return null;
  }
}
