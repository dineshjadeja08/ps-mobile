import { create } from 'zustand';
import { makeIdempotencyKey } from '@/lib/api';
import type { Address, Service, ServicePackage, TimeSlot } from '@/types/api';

type BookingDraft = {
  service: Service | null; option: ServicePackage | null; quantity: number; address: Address | null; date: string; slot: TimeSlot | null; problemDescription: string; customerNotes: string; bookingKey: string;
  setService: (service: Service, option: ServicePackage, quantity?: number) => void; setAddress: (address: Address) => void; setSchedule: (date: string, slot: TimeSlot) => void;
  setNotes: (problemDescription: string, customerNotes: string) => void; renewKey: () => void; reset: () => void;
};
const initial = () => ({ service: null, option: null, quantity: 1, address: null, date: '', slot: null, problemDescription: '', customerNotes: '', bookingKey: makeIdempotencyKey('booking') });
export const useBookingDraft = create<BookingDraft>((set) => ({ ...initial(), setService: (service, option, quantity = 1) => set({ service, option, quantity: Math.max(1, quantity), address: null, date: '', slot: null, problemDescription: '', customerNotes: '', bookingKey: makeIdempotencyKey('booking') }), setAddress: (address) => set({ address, date: '', slot: null }), setSchedule: (date, slot) => set({ date, slot }), setNotes: (problemDescription, customerNotes) => set({ problemDescription, customerNotes }), renewKey: () => set({ bookingKey: makeIdempotencyKey('booking') }), reset: () => set(initial()) }));
