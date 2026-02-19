/**
 * Env-driven experiment toggles. Log variant with analytics for A/B measurement.
 * Set VITE_SUB_PRICE, VITE_SHOW_SECOND_BANNER, etc. in build/env.
 */
import { track } from './analytics.js';

const SUB_PRICE = import.meta.env.VITE_SUB_PRICE || '2.99';
const SHOW_SECOND_BANNER = import.meta.env.VITE_SHOW_SECOND_BANNER === 'true';

export function getExperimentVariants() {
  return {
    subPrice: SUB_PRICE,
    showSecondBanner: SHOW_SECOND_BANNER,
  };
}

/** Call once on app load to log variant for this session (for analytics segmentation). */
export function logExperimentVariants() {
  const v = getExperimentVariants();
  track('experiment_variant', { subPrice: v.subPrice, showSecondBanner: v.showSecondBanner });
}

export { SUB_PRICE, SHOW_SECOND_BANNER };
