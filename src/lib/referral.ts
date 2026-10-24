import { Linking, Share } from 'react-native';
import { tr } from '@/i18n';

export const APP_LINK = 'https://play.google.com/store/apps/details?id=in.purplesquad.customer';
export const REFERRAL_AMOUNT = '₹50';
const message = () => tr('Book trusted home appliance services with Purple Squad – AC, washing machine, fridge and more. Download the app: {link}', { link: APP_LINK });

/** Opens the phone's share sheet with the app link. */
export const shareApp = () => Share.share({ message: message() });
export const shareWhatsApp = async () => {
  const url = `whatsapp://send?text=${encodeURIComponent(message())}`;
  if (await Linking.canOpenURL(url).catch(() => false)) await Linking.openURL(url); else await shareApp();
};

