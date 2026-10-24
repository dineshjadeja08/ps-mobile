import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Dimensions, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ApplianceArt } from '@/components/category-art';
import { api, money } from '@/lib/api';
import { GROUP_LABELS, isApplianceKey, serviceKey, type ApplianceKey } from '@/lib/catalogue';
import { tr } from '@/i18n';
import { colors, radius, spacing, typography } from '@/theme/tokens';
import type { HomeBanner, Service } from '@/types/api';

const WIDTH = Dimensions.get('window').width - spacing.lg * 2;
const HEIGHT = Math.round(WIDTH * 0.42);
const COLORS = [colors.deep, colors.primary, '#1F5F4A', '#B4510F', '#25407A'];

type Slide = { id: string; image?: string; alt: string; title?: string; text?: string; cta?: string; art?: ApplianceKey; color?: string; onPress: () => void };

/** Open a banner's link: a service or category of the app, a web page, or nothing. */
function openLink(link: string, services: Service[]) {
  const value = link.trim();
  if (!value) return;
  const slug = value.replace(/^https?:\/\/[^/]+/, '').split(/[/?#]/).filter(Boolean).pop() ?? '';
  const service = services.find((item) => item.slug === slug);
  if (service) { router.push({ pathname: '/service/[slug]', params: { slug: service.slug } }); return; }
  if (isApplianceKey(slug)) { router.push({ pathname: '/category/[group]', params: { group: slug } }); return; }
  if (/^https?:\/\//.test(value)) void Linking.openURL(value);
}

/**
 * Side-scrolling banners. Uses the banners uploaded in the admin for this placement;
 * without any, shows Purple Squad category banners built from the live catalogue.
 */
export function BannerCarousel({ slot, services, groups }: { slot: 'top' | 'middle' | 'lower'; services: Service[]; groups: ApplianceKey[] }) {
  // Top: "Main banner" placement. Middle and lower: the "Promotional carousel" banners, split in two.
  const placement = slot === 'top' ? 'MAIN' : 'PROMOTIONAL_CAROUSEL';
  const banners = useQuery({ queryKey: ['banners', placement], queryFn: () => api.banners(placement), staleTime: 5 * 60_000, retry: false });
  const live = (Array.isArray(banners.data) ? banners.data : []).filter((item: HomeBanner) => item.mobile_image_url || item.desktop_image_url);
  const half = Math.ceil(live.length / 2);
  const mine = slot === 'top' ? live : slot === 'middle' ? live.slice(0, half) : live.slice(half);
  const uploaded: Slide[] = mine.filter((item: HomeBanner) => item.mobile_image_url || item.desktop_image_url).map((item) => ({
    id: item.id, image: (item.mobile_image_url || item.desktop_image_url)!, alt: item.image_alt_text || item.title, onPress: () => openLink(item.button_link, services),
  }));
  // Built-in banners: each carousel shows the next three categories.
  const start = slot === 'top' ? 0 : slot === 'middle' ? 3 : 6;
  const builtIn: Slide[] = (groups.length ? [0, 1, 2].map((offset) => groups[(start + offset) % groups.length]) : []).filter((key, index, list) => list.indexOf(key) === index).map((key, index) => {
    const cheapest = services.filter((item) => serviceKey(item) === key).sort((a, b) => Number(a.effective_price) - Number(b.effective_price))[0];
    return { id: key, alt: tr(GROUP_LABELS[key]), title: tr(GROUP_LABELS[key]), text: cheapest ? tr('Starts at {price}', { price: money(cheapest.effective_price) }) : tr('Verified experts at your doorstep'), cta: tr('Book now'), art: key, color: COLORS[(index + start) % COLORS.length], onPress: () => router.push({ pathname: '/category/[group]', params: { group: key } }) };
  });
  const slides = uploaded.length ? uploaded : banners.isLoading ? [] : builtIn;

  const scroll = useRef<ScrollView>(null);
  const [active, setActive] = useState(0);
  // Move to the next banner every 4 seconds.
  useEffect(() => {
    if (slides.length < 2) return undefined;
    const timer = setInterval(() => setActive((index) => { const next = (index + 1) % slides.length; scroll.current?.scrollTo({ x: next * (WIDTH + spacing.md), animated: true }); return next; }), 4000);
    return () => clearInterval(timer);
  }, [slides.length]);

  if (!slides.length) return null;
  return <View style={styles.wrap}>
    <ScrollView ref={scroll} horizontal showsHorizontalScrollIndicator={false} snapToInterval={WIDTH + spacing.md} decelerationRate="fast" contentContainerStyle={styles.row} style={styles.scroll}
      onMomentumScrollEnd={(event) => setActive(Math.round(event.nativeEvent.contentOffset.x / (WIDTH + spacing.md)))}>
      {slides.map((slide) => <Pressable key={slide.id} accessibilityRole="button" accessibilityLabel={slide.alt} onPress={slide.onPress} style={({ pressed }) => [styles.slide, { backgroundColor: slide.color ?? colors.tile }, pressed && styles.pressed]}>
        {slide.image ? <Image source={slide.image} contentFit="cover" transition={200} style={StyleSheet.absoluteFill} /> : <>
          <View style={styles.copy}>
            <Text numberOfLines={2} style={styles.title}>{slide.title}</Text>
            <Text numberOfLines={1} style={styles.text}>{slide.text}</Text>
            <View style={styles.cta}><Text style={styles.ctaText}>{slide.cta}</Text></View>
          </View>
          {slide.art ? <ApplianceArt appliance={slide.art} style={styles.art} /> : null}
        </>}
      </Pressable>)}
    </ScrollView>
    {slides.length > 1 ? <View style={styles.dots}>{slides.map((slide, index) => <View key={slide.id} style={[styles.dot, index === active && styles.dotActive]} />)}</View> : null}
  </View>;
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  scroll: { marginHorizontal: -spacing.lg },
  row: { gap: spacing.md, paddingHorizontal: spacing.lg },
  slide: { width: WIDTH, height: HEIGHT, flexDirection: 'row', alignItems: 'center', overflow: 'hidden', borderRadius: radius.card },
  pressed: { opacity: 0.9 },
  copy: { flex: 1, gap: 6, paddingLeft: spacing.xl },
  title: { color: colors.white, fontFamily: typography.bold, fontSize: 20, lineHeight: 25 },
  text: { color: 'rgba(255,255,255,0.88)', fontFamily: typography.regular, fontSize: 13 },
  cta: { alignSelf: 'flex-start', marginTop: 4, paddingHorizontal: 18, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: colors.white },
  ctaText: { color: colors.heading, fontFamily: typography.medium, fontSize: 13 },
  art: { width: HEIGHT - 36, height: HEIGHT - 36, marginRight: spacing.lg, borderRadius: radius.card },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.border },
  dotActive: { width: 18, backgroundColor: colors.primary },
});
