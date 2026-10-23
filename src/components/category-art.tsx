import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { applianceFor, type ApplianceKey } from '@/lib/catalogue';
import { colors } from '@/theme/tokens';

export const APPLIANCE_PHOTOS: Partial<Record<ApplianceKey, number>> = {
  'water-tank': require('../../assets/services/water-tank.png'),
  sofa: require('../../assets/services/sofa-repair.png'),
  'mosquito-net': require('../../assets/services/mosquito-net.png'),
  ac: require('../../assets/services/ac.png'),
  'washing-machine': require('../../assets/services/washing-machine.png'),
  refrigerator: require('../../assets/services/refrigerator.png'),
  'water-purifier': require('../../assets/services/water-purifier.png'),
  tv: require('../../assets/services/tv.png'),
  geyser: require('../../assets/services/geyser.png'),
  microwave: require('../../assets/services/microwave.png'),
  dishwasher: require('../../assets/services/dishwasher.png'),
  chimney: require('../../assets/services/chimney.jpg'),
  cctv: require('../../assets/services/cctv.png'),
};

/** Purple Squad picture for an offered service; an icon if no photo matches. */
export function ApplianceArt({ appliance, size = 30, style }: { appliance: ApplianceKey | null; size?: number; style?: StyleProp<ViewStyle> }) {
  const photo = appliance ? APPLIANCE_PHOTOS[appliance] : undefined;
  if (photo) return <View style={[styles.box, styles.photo, style]}><Image source={photo} contentFit="cover" transition={150} style={StyleSheet.absoluteFill} /></View>;
  return <View style={[styles.box, style]}><Ionicons name="construct-outline" size={size} color={colors.primary} /></View>;
}

export function CategoryArt({ category, size, style }: { category: { slug: string; name: string }; size?: number; style?: StyleProp<ViewStyle> }) {
  return <ApplianceArt appliance={applianceFor(category)} size={size} style={style} />;
}

const styles = StyleSheet.create({
  box: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft },
  photo: { backgroundColor: '#F5F5F5' },
});
