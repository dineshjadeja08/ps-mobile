import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

export type SavedLocation = { pincode: string; address: string; city?: string };
const KEY = 'purple-squad-location-v1';

type LocationState = { ready: boolean; location: SavedLocation | null; hydrate: () => Promise<void>; setLocation: (location: SavedLocation) => Promise<void> };

/** The customer's chosen service location, kept across app restarts. */
export const useServiceLocation = create<LocationState>((set) => ({
  ready: false, location: null,
  hydrate: async () => {
    try { const raw = await AsyncStorage.getItem(KEY); set({ ready: true, location: raw ? JSON.parse(raw) as SavedLocation : null }); } catch { set({ ready: true, location: null }); }
  },
  setLocation: async (location) => { set({ location }); try { await AsyncStorage.setItem(KEY, JSON.stringify(location)); } catch { /* keep the in-memory value */ } },
}));
