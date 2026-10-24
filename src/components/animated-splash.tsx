import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

const BRAND_PURPLE = '#5925DC';
const MIN_VISIBLE_MS = 900;

/**
 * Launch animation: the native splash is plain brand purple; this overlay (same colour)
 * takes over, fades and scales the PS logo in, waits until the app is ready, then fades out.
 */
export function AnimatedSplash({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const [logo] = useState(() => new Animated.Value(0));
  const [screen] = useState(() => new Animated.Value(1));
  const [introDone, setIntroDone] = useState(false);
  const hidNative = useRef(false);

  useEffect(() => {
    Animated.timing(logo, { toValue: 1, duration: 650, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    const timer = setTimeout(() => setIntroDone(true), MIN_VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [logo]);

  useEffect(() => {
    if (!ready || !introDone) return;
    Animated.timing(screen, { toValue: 0, duration: 350, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(({ finished }) => { if (finished) onDone(); });
  }, [ready, introDone, screen, onDone]);

  // Hide the native splash only once this identical-looking overlay is on screen, so there is no flash.
  const onLayout = () => { if (!hidNative.current) { hidNative.current = true; void SplashScreen.hideAsync(); } };

  return <Animated.View pointerEvents={ready && introDone ? 'none' : 'auto'} onLayout={onLayout} style={[styles.screen, { opacity: screen }]}>
    <View style={styles.shade} />
    <Animated.View style={[styles.center, { opacity: logo, transform: [{ scale: logo.interpolate({ inputRange: [0, 1], outputRange: [0.86, 1] }) }] }]}>
      <View style={styles.glow}><Animated.Image accessibilityLabel="Purple Squad" source={require('../../assets/images/splash-icon.png')} resizeMode="contain" style={styles.logo} /></View>
      <Text style={styles.name}>Purple Squad</Text>
      <Text style={styles.tagline}>Home appliance experts at your doorstep</Text>
    </Animated.View>
    <Animated.View style={[styles.dots, { opacity: logo }]}><View style={[styles.dot, styles.dotOn]} /><View style={styles.dot} /><View style={styles.dot} /></Animated.View>
  </Animated.View>;
}

const styles = StyleSheet.create({
  screen: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 1000, elevation: 50, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: BRAND_PURPLE },
  // A large deep-purple circle low on the screen gives the gradient look of the design.
  shade: { position: 'absolute', width: 900, height: 900, borderRadius: 450, bottom: -620, backgroundColor: '#431073', opacity: 0.85 },
  center: { alignItems: 'center' },
  glow: { width: 220, height: 220, alignItems: 'center', justifyContent: 'center', borderRadius: 110, backgroundColor: 'rgba(255,255,255,0.12)' },
  logo: { width: 170, height: 170 },
  name: { marginTop: 8, color: '#FFFFFF', fontSize: 26, fontWeight: '700' },
  tagline: { marginTop: 6, color: 'rgba(255,255,255,0.85)', fontSize: 14 },
  dots: { position: 'absolute', bottom: 64, flexDirection: 'row', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.4)' },
  dotOn: { width: 18, backgroundColor: '#FFFFFF' },
});
