import { Image } from 'expo-image';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { applianceFor, type ApplianceKey } from '@/lib/catalogue';

export const APPLIANCE_PHOTOS: Record<ApplianceKey, number> = {
  ac: require('../../assets/services/ac.jpg'),
  'washing-machine': require('../../assets/services/washing-machine.jpg'),
  refrigerator: require('../../assets/services/refrigerator.jpg'),
  'water-purifier': require('../../assets/services/water-purifier.jpg'),
  tv: require('../../assets/services/tv.jpg'),
  geyser: require('../../assets/services/geyser.jpg'),
  microwave: require('../../assets/services/microwave.jpg'),
  dishwasher: require('../../assets/services/dishwasher.jpg'),
  cctv: require('../../assets/services/cctv.jpg'),
};

/** Purple Squad appliance icon for a category. */
export function CategoryArt({ category, style }: { category: { slug: string; name: string }; size?: number; style?: StyleProp<ViewStyle> }) {
  const key = applianceFor(category);
  return <View style={[styles.box, style]}>{key ? <Image source={APPLIANCE_PHOTOS[key]} contentFit="cover" transition={150} style={StyleSheet.absoluteFill} /> : null}</View>;
}

const styles = StyleSheet.create({ box: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: '#8A8D90' } });
