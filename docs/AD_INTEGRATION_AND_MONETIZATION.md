# Ad integration & monetization playbook

This document gives a practical, step-by-step plan to add non-disruptive ads + rewarded ads to Life Unbound, wire them to the existing backend bonus endpoint, and launch a monetization stack that complements expansions and a $2.99/month subscription.

NOTE: This plan assumes you want to keep unlimited turns (no gating). Ads are used to monetize free users without interrupting core gameplay; rewarded ads provide optional bonuses.

--- 

## 1. Overview (recommended stack)

- Banners / display (web): Google AdSense (simple) or Google Ad Manager (GAM) for later mediation.
- Rewarded video (mobile / PWA): AdMob (mobile native) or Unity/ironSource/AdColony for cross-platform reward videos. For PWAs consider provider web SDKs or implement a “show ad in web view / native shell” approach.
- Mediation (when scale): AdMob mediation, ironSource, or a mediation platform to aggregate demand.

You already have a server endpoint to grant rewards:

- `POST /api/game/:gameId/bonus` — accepts `{ type: 'stats' | 'money' }` and enforces a cooldown.

This is the API to call after the network confirms a rewarded ad was watched.

--- 

## 2. Accounts & ad units (setup)

1. Create publisher accounts:
   - Web banners: apply for Google AdSense (https://www.google.com/adsense).
   - Mobile rewarded & interstitial: create an AdMob account (https://admob.google.com) and link your app(s).
2. Verify domains / app ownership as required by the network.
3. Create ad units:
   - Banner slot(s) for the web (responsive / sticky footer or non-intrusive slot). Save the AdUnit ID.
   - Rewarded ad unit (AdMob) for mobile: save its AdUnit ID.
   - Optionally, interstitial for opportunistic moments (use sparingly).

Use *test ad units* while developing and testing; do not use real ad units in development.

--- 

## 3. Web (AdSense) banner integration – quick steps
1. Copy/paste the AdSense script and ad slot snippet into a React banner component. Use the network's recommended snippet (AdSense gives you a `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"></script>` + `<ins class="adsbygoogle"...>`).
2. In React, create a small `BannerAd` component that inserts the `ins` element and calls `(adsbygoogle = window.adsbygoogle || []).push({})` when mounted. Use `dangerouslySetInnerHTML` for the script (or include it in `index.html`).
3. Place the banner in non-intrusive locations: below narrative or as a small footer/banner. Avoid placing it over choices or core UI controls.
4. Use test ad units first; switch to real units only once your site is approved.

Sample (very minimal) banner component:

```jsx
// src/components/BannerAd.jsx
import { useEffect } from 'react';

export default function BannerAd({ client, slot, style = { display: 'block' } }) {
  useEffect(() => {
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch (e) {
      // ignore while testing
    }
  }, []);

  return (
    <ins className="adsbygoogle"
      style={style}
      data-ad-client={client}
      data-ad-slot={slot}
      data-ad-format="auto"
      data-full-width-responsive="true" />
  );
}
```

Add the `<script>` tag in `index.html` (once globally):

```html
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"></script>
```

--- 

## 4. Rewarded ads (recommended flow)

Rewarded video should be used only for optional bonuses (we implemented `/api/game/:gameId/bonus`). The correct flow is:

1. On client, user taps “Watch ad for bonus”.
2. Show the rewarded ad via the ad SDK (AdMob/Unity). Do NOT call your bonus API until the ad provider confirms the view/reward callback.
3. When the ad SDK reports success (reward granted), call `POST /api/game/:gameId/bonus` with `{ type: 'stats' }` or `{ type: 'money' }`.
4. The server performs cooldown check and returns the updated game payload; update UI accordingly.

Client-side placeholder (for testing without real ad SDK):

```js
// Example: simulateAdThenClaim(gameId, type)
async function simulateAdThenClaim(gameId, type) {
  // Show a fake progress or modal to simulate an ad
  await new Promise((r) => setTimeout(r, 2500)); // simulate 2.5s ad
  // then call the backend (in production, call this only after SDK reward callback)
  return await claimAdBonus(gameId, type);
}
```

**Implementation:** The app uses a rewarded-ad helper at `src/lib/rewardedAd.js`. It currently simulates an ad (short delay) then calls `POST /api/game/:id/bonus`. Replace the `showAd()` implementation with your ad SDK and call the bonus API only in the SDK’s reward callback.

- **Test vs live IDs:** Use test ad unit IDs in development; document and swap to live ad unit IDs for production (e.g. in this doc or your build env).
- Mobile native apps: use the AdMob SDK (Android/iOS); implement rewarded ads and call backend in `onUserEarnedReward`.
- PWAs / web: fewer standard rewarded-video options; you can:
  - Use a web-friendly rewarded provider (some game ad networks provide web SDKs).
  - Or host the PWA inside a native wrapper (Cordova/Capacitor) and use native SDKs.

--- 

## 5. Consent & privacy

1. Add a consent banner for GDPR/CCPA if you target EU/CA users: ask permission for personalized ads (and provide an opt-out). Several CMPs exist (OneTrust, Cookiebot) or a simple banner linking to your privacy policy and storing consent in localStorage is a minimal approach.
2. Update your privacy policy to mention ad partners and data use. Store ad network IDs and publisher info there.

--- 

## 6. Testing checklist

1. Use test ad units provided by the ad network in dev. Verify no policy violations in testing.  
2. Verify rewarded flow: show ad (or simulate), confirm backend call only after reward callback, ensure server-side cooldown works.  
3. Verify UI: banners do not overlap choices or block input; rewarded flow returns game state and UI updates.  
4. Monitor logs and ensure the bonus endpoint cannot be abused (cooldown in place). Later add server-side verification if the ad network supports reward tokens.

--- 

## 7. Post-launch optimization

1. Add mediation when traffic grows (AdMob mediation, ironSource) to increase eCPM and fill.  
2. Experiment with placements (footer vs in-page) and rewarded frequency. Avoid ad fatigue.  
3. Track metrics (DAU, ARPU, retention, ad impressions per user, rewarded completion rate, eCPM) and iterate.

--- 

## 8. Quick next tasks (actionable)

1. Create AdSense account and AdMob account.  
2. Create banner and rewarded ad units (use test IDs first).  
3. Add AdSense script to `index.html` and a `BannerAd` component (example above).  
4. Hook rewarded flow: for now, use the existing “+Stats / +$500” buttons as **test hooks**; replace with SDK calls and reward callback wiring before going live.  
5. Add consent banner and privacy policy page/URL.  
6. Monitor revenue and add mediation when you have consistent traffic.

--- 

If you want, I can now:
- Add the `BannerAd` component into the codebase (React) and place a banner under the narrative area as a non-intrusive initial placement.  
- Add a small consent banner component and a template privacy policy file in `docs/` that you can adapt.  

Which of those should I do next?  
