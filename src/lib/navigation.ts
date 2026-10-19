import { router, type Href } from 'expo-router';
import { useServiceLocation } from '@/stores/location';

const AUTH_ROUTES = new Set(['index', 'onboarding', 'login', 'register', 'verify-otp']);

/**
 * Leave the sign-in flow without leaving login screens behind it, so Back never
 * returns to the OTP or login page. `routes` is the root stack's current routes.
 */
export function finishAuth(routes: { name: string }[], returnTo?: string) {
  let firstAuth = routes.length;
  while (firstAuth > 0 && AUTH_ROUTES.has(routes[firstAuth - 1].name)) firstAuth -= 1;
  const hasLocation = Boolean(useServiceLocation.getState().location);
  const wantsHome = !returnTo || returnTo === '/(tabs)';

  if (firstAuth === 0) {
    // Signed in from onboarding: nothing behind the auth screens.
    router.dismissAll();
    router.replace((wantsHome ? (hasLocation ? '/(tabs)' : '/location-search') : returnTo) as Href);
    return;
  }
  router.dismiss(routes.length - firstAuth);
  if (!wantsHome) router.push(returnTo as Href);
}

/** Jump to a tab (optionally with params), closing any screens stacked above the tabs. */
export function goToTab(href: Href) {
  if (router.canDismiss()) router.dismissAll();
  router.navigate(href);
}
