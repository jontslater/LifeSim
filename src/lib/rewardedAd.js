/**
 * Rewarded ad flow: show ad (or simulate), then claim bonus via API.
 * Replace the showAd() implementation with your ad SDK (AdMob, Unity, etc.)
 * and call onReward() only after the SDK's reward callback.
 */
import { claimAdBonus } from '../api.js';

const SIMULATE_AD_MS = 2500;

/**
 * Shows a rewarded ad (or simulates one), then calls POST /api/game/:id/bonus on success.
 * @param {string} gameId
 * @param {'stats'|'money'} type
 * @returns {Promise<object|null>} Updated game payload or null on failure
 */
export async function showRewardedAdAndClaim(gameId, type) {
  try {
    const rewarded = await showAd();
    if (!rewarded) return null;
    const data = await claimAdBonus(gameId, type);
    return data;
  } catch (e) {
    throw e;
  }
}

/**
 * Show rewarded ad. Replace with real SDK in production.
 * Return true when user earned reward, false on skip/fail/no-fill.
 */
function showAd() {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve(false);
      return;
    }
    // Simulate: wait then resolve true. In production, load ad SDK and resolve(true) in reward callback.
    setTimeout(() => resolve(true), SIMULATE_AD_MS);
  });
}
