import { tr, useLanguage } from '@/i18n';
import type { BookingStatus, PaymentStatus } from '@/types/api';

/** Locale for dates in the current app language. */
export const dateLocale = () => (useLanguage.getState().language === 'ta' ? 'ta-IN' : 'en-IN');

const bookingLabels: Record<BookingStatus, string> = {
  PENDING_PAYMENT: 'Awaiting payment', PAYMENT_FAILED: 'Payment failed', CONFIRMED: 'Confirmed',
  TECHNICIAN_ASSIGNED: 'Technician assigned', TECHNICIAN_EN_ROUTE: 'Technician on the way', IN_PROGRESS: 'In progress',
  COMPLETED: 'Completed', CLOSED: 'Closed', CANCELLED: 'Cancelled', REFUND_PENDING: 'Refund in progress', REFUNDED: 'Refunded',
};
const paymentLabels: Record<PaymentStatus, string> = { UNPAID: 'Not paid', PARTIALLY_PAID: 'Advance paid', PAID: 'Fully paid', FAILED: 'Payment failed', REFUNDED: 'Refunded' };

export const bookingStatusLabel = (status: string) => tr(bookingLabels[status as BookingStatus] ?? status.replaceAll('_', ' ').toLowerCase());
export const paymentStatusLabel = (status: string) => tr(paymentLabels[status as PaymentStatus] ?? status.replaceAll('_', ' ').toLowerCase());

/** "2026-10-16" → "Fri, 16 Oct 2026" */
export function formatDate(isoDate: string) {
  const date = new Date(`${isoDate}T12:00:00`);
  return Number.isNaN(date.getTime()) ? isoDate : date.toLocaleDateString(dateLocale(), { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

/** "14:30:00" → "2:30 PM" */
export function formatTime(time: string) {
  const [h, m] = time.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return time;
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

/** "08:00:00","10:00:00" → "8 – 10 AM"; "10:00:00","12:00:00" → "10 AM – 12 PM" (as on the website). */
export function formatSlot(start: string, end: string) {
  const part = (time: string) => { const [h, m] = time.split(':').map(Number); return { text: `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''}`, period: h < 12 ? 'AM' : 'PM', valid: !Number.isNaN(h) }; };
  const a = part(start); const b = part(end);
  if (!a.valid || !b.valid) return `${start} – ${end}`;
  return a.period === b.period ? `${a.text} – ${b.text} ${b.period}` : `${a.text} ${a.period} – ${b.text} ${b.period}`;
}

/** Short, stable hash of a string (djb2), used to tie idempotency keys to a request body. */
export function hashText(text: string) {
  let hash = 5381;
  for (let index = 0; index < text.length; index += 1) hash = ((hash << 5) + hash + text.charCodeAt(index)) | 0;
  return (hash >>> 0).toString(36);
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
