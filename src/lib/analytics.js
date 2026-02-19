/**
 * Analytics: track events. Load only when consent is not "denied".
 * Set VITE_GA_MEASUREMENT_ID or use gtag if you add GA4 script to index.html.
 */
const CONSENT_KEY = 'ad_consent';

export function isAnalyticsAllowed() {
  try {
    return localStorage.getItem(CONSENT_KEY) !== 'denied';
  } catch {
    return false;
  }
}

export function track(eventName, params = {}) {
  if (!isAnalyticsAllowed()) return;
  try {
    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, params);
    }
    if (typeof window.plausible === 'function') {
      window.plausible(eventName, { props: params });
    }
    // Fallback: console in dev (optional)
    if (import.meta.env?.DEV && typeof console?.log === 'function') {
      console.log('[analytics]', eventName, params);
    }
  } catch (_) {}
}

export const events = {
  new_life: 'new_life',
  turn_played: 'turn_played',
  custom_used: 'custom_used',
  ad_bonus_requested: 'ad_bonus_requested',
  ad_bonus_completed: 'ad_bonus_completed',
  expansion_selected: 'expansion_selected',
  screen_view: 'screen_view',
};
