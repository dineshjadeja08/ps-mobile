import AsyncStorage from '@react-native-async-storage/async-storage';
import * as StoreReview from 'expo-store-review';

const KEY = 'purple-squad-store-rating-asked-v1';

/**
 * Ask for a Play Store rating once, right after a happy customer (4–5 stars) reviews a
 * completed booking. Google Play decides whether the dialog is actually shown.
 */
export async function maybeAskForStoreRating(rating: number) {
  if (rating < 4) return;
  try {
    if (await AsyncStorage.getItem(KEY)) return;
    if (!(await StoreReview.hasAction())) return;
    await AsyncStorage.setItem(KEY, new Date().toISOString());
    await StoreReview.requestReview();
  } catch { /* never interrupt the booking screen */ }
}
