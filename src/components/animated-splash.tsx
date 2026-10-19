import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';

const BRAND_PURPLE = '#4D029B';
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
    <Animated.Image
      accessibilityLabel="Purple Squad"
      source={require('../../assets/images/splash-icon.png')}
      resizeMode="contain"
      style={[styles.logo, { opacity: logo, transform: [{ scale: logo.interpolate({ inputRange: [0, 1], outputRange: [0.82, 1] }) }] }]}
    />
  </Animated.View>;
}

const styles = StyleSheet.create({
  screen: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 1000, elevation: 50, alignItems: 'center', justifyContent: 'center', backgroundColor: BRAND_PURPLE },
  logo: { width: 260, height: 260 },
});
