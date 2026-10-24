import { useEffect, useState } from 'react';
import { Animated, StyleSheet, View, type DimensionValue } from 'react-native';
import { tr } from '@/i18n';
import { colors, radius, spacing } from '@/theme/tokens';

const BLOCK = '#ECEAF2';

/** Pulsing grey placeholder block shown while content loads. */
export function Skeleton({ width = '100%', height, borderRadius = radius.small }: { width?: DimensionValue; height: number; borderRadius?: number }) {
  const [opacity] = useState(() => new Animated.Value(0.5));
  useEffect(() => {
    const pulse = Animated.loop(Animated.sequence([
      Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 0.5, duration: 700, useNativeDriver: true }),
    ]));
    pulse.start();
    return () => pulse.stop();
  }, [opacity]);
  return <Animated.View style={{ width, height, borderRadius, backgroundColor: BLOCK, opacity }} />;
}

/** Placeholder shaped like a service row (name, price, two lines, picture on the right). */
export function ServiceCardSkeleton({ count = 3 }: { count?: number }) {
  return <View accessibilityLabel={tr('Loading')}>{Array.from({ length: count }, (_, index) => <View key={index} style={styles.row}>
    <View style={styles.rowCopy}><Skeleton width="80%" height={15} /><Skeleton width="45%" height={12} /><View style={styles.gap} /><Skeleton width="90%" height={11} /><Skeleton width="70%" height={11} /></View>
    <Skeleton width={104} height={104} borderRadius={radius.card} />
  </View>)}</View>;
}

/** Placeholder shaped like an order card (picture, status, name, details). */
export function RowSkeleton({ count = 3 }: { count?: number }) {
  return <>{Array.from({ length: count }, (_, index) => <View key={index} accessibilityLabel={tr('Loading')} style={styles.order}>
    <Skeleton width={76} height={76} borderRadius={radius.card} />
    <View style={styles.rowCopy}><Skeleton width={110} height={18} borderRadius={radius.pill} /><Skeleton width="75%" height={15} /><Skeleton width="55%" height={11} /></View>
  </View>)}</>;
}

/** Placeholder for Home: banner, category grid and a row of cards. */
export function HomeSkeleton() {
  return <View accessibilityLabel={tr('Loading')} style={styles.home}>
    <Skeleton height={150} borderRadius={radius.card} />
    <View style={styles.grid}>{Array.from({ length: 8 }, (_, index) => <View key={index} style={styles.tile}><Skeleton height={72} borderRadius={radius.card} /><Skeleton width="70%" height={10} /></View>)}</View>
    <Skeleton width={190} height={20} />
    <View style={styles.cards}>{Array.from({ length: 2 }, (_, index) => <View key={index} style={styles.card}><Skeleton height={120} borderRadius={radius.card} /><Skeleton width="85%" height={13} /><Skeleton width="40%" height={12} /><Skeleton width={84} height={34} /></View>)}</View>
  </View>;
}

/** Placeholder for a grid of category tiles. */
export function TileSkeleton({ count = 8 }: { count?: number }) {
  return <View style={styles.grid}>{Array.from({ length: count }, (_, index) => <View key={index} style={styles.tile}><Skeleton height={72} borderRadius={radius.card} /><Skeleton width="70%" height={10} /></View>)}</View>;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.lg, paddingVertical: spacing.xl, borderBottomWidth: 1, borderColor: colors.border },
  rowCopy: { flex: 1, gap: spacing.sm },
  gap: { height: spacing.xs },
  order: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border },
  home: { gap: 18 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.lg, marginHorizontal: -4 },
  tile: { width: '25%', alignItems: 'center', gap: 6, paddingHorizontal: 4 },
  cards: { flexDirection: 'row', gap: spacing.lg },
  card: { width: 150, gap: spacing.sm },
});
