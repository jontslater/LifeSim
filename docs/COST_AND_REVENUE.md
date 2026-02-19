# Life Unbound – Cost Breakdown & Revenue Plan

## Chosen monetization strategy (no turn limits)

- **No turn limits** – Unlimited choices for free so the game doesn’t feel restrictive.
- **Non-disruptive ads** – When the site is live and has traffic, run display/banner ads in low-intrusion spots (e.g. below the fold, between sections) so they don’t interrupt play.
- **Rewarded ad for bonus** – “Watch ad for bonus” in-game:
  - **+Stats** – Watch an ad → +5 to each of health, happiness, smarts, looks (capped at 100).
  - **+$500** – Watch an ad → +$500 in-game money.
  - One bonus per 10-minute cooldown per game (prevents abuse). When you integrate an ad network (e.g. Google AdMob, Unity Ads), show the rewarded video first and call the backend only after the ad completes so rewards are tied to real views.
- **Expansions** – $1.99 each (8 packs: Supernatural, Superhero, Space, Royalty, Apocalypse, Time Travel, Crime, Fantasy).
- **$2.99/month subscription** – Unlocks custom input (type-your-own actions). Free tier = four choices only; paid = custom actions.

Revenue mix: ad revenue from display + rewarded views, one-time expansion sales, and recurring $2.99/mo from subscribers.

---

## 1. Cost Breakdown

### 1.1 OpenAI API (GPT-3.5 Turbo)

- **Pricing (typical):** ~$0.50 / 1M input tokens, ~$1.50 / 1M output tokens.
- **Per turn (approximate):**
  - System prompt + state: ~1,500–2,500 input tokens
  - User prompt (choice or custom): ~300–800 input tokens
  - Response (narrative + JSON): ~400–800 output tokens
  - **Rough total per turn:** ~2,500 input + ~500 output → **~$0.002–0.003 per turn**
- **Per “life” (example):**
  - Birth: 1 call  
  - Character start: 1 call  
  - Turns: e.g. 100–400 (depending on how long they play)  
  - Custom actions: variable  
  - Age-up: 1 call per year skipped  
  - **Example:** 150 turns + birth + character + 10 age-ups ≈ 162 calls → **~$0.35–0.50 per full playthrough** (order of magnitude).
- **Monthly (example):**
  - 1,000 active players, 2 lives each, 200 turns per life → 400,000 turns → **~$800–1,200/month** in API cost (scales with usage).

### 1.2 Hosting & Infrastructure

- **Development:** Local only today; $0.
- **Production (when you launch):**
  - **Backend:** e.g. Railway, Render, Fly.io, or a VPS: **~$5–20/month** for low traffic; **~$20–100/month** as you grow.
  - **Frontend:** Vercel/Netlify static host: **$0 (free tier)** or **~$20/month** for more.
  - **Database (if added later):** e.g. Supabase/PlanetScale free tier, or **~$25+/month** for paid.
  - **Rough total at launch:** **~$10–50/month** (excluding API).

### 1.3 Other Costs

- **Domain:** ~$10–15/year.
- **App store / payment:** Apple/Google take ~15–30% of IAP; Stripe/payment ~2.9% + $0.30 per transaction.
- **No licensing cost** for the stack (React, Node, OpenAI usage is pay-per-use).

### 1.4 Summary Table (Order of Magnitude)

| Item              | Low (hobby/small) | Medium (growing) | High (scale)   |
|-------------------|-------------------|------------------|----------------|
| OpenAI API        | $50–200/mo        | $500–2,000/mo   | $2,000–10,000/mo |
| Hosting           | $10–30/mo         | $50–150/mo      | $200–500/mo    |
| Domain / misc     | ~$1–2/mo          | ~$5–10/mo       | ~$20/mo        |
| **Total**         | **~$60–230/mo**   | **~$555–2,160/mo** | **~$2,220–10,520/mo** |

API cost dominates once you have real usage; hosting is small by comparison.

---

## 2. Revenue Plan (What You Can Generate)

### 2.1 Paid Expansions ($1.99 each)

- **Current design:** 8 expansions (Supernatural, Superhero, Space, Royalty, Apocalypse, Time Travel, Crime, Fantasy) at **$1.99** each.
- **Possible revenue per user:** $0 (free only) up to **~$15.92** if they buy all 8.
- **Platform cut:** Apple/Google typically take ~15–30% on IAP → you keep **~$1.40–1.69 per expansion** after store cut.
- **Example:** 500 users buy 2 expansions each → 1,000 × ~$1.50 net ≈ **$1,500** one-time (or spread over time).

### 2.2 Premium / “Pro” Subscription (Optional)

- **Custom actions:** Already a natural “premium” feature (free = 4 choices only; paid = type anything).
- **Possible model:** e.g. **$2.99/month** or **$19.99/year** for:
  - Unlimited (or N per day) custom actions
  - All expansions included, or discount on expansions
  - Ad-free if you add ads for free tier
- **Example:** 200 subscribers × $2.99 × 70% net ≈ **~$420/month** recurring.

### 2.3 Ads (Free Tier)

- **Rewarded video / interstitial:** e.g. $1–5 eCPM (per 1,000 impressions); “watch ad to get an extra custom action” or “continue after death.”
- **Example:** 10,000 free users, 5 ad views per session, 2 sessions/week → 100k impressions/week → **~$100–500/week** (~$400–2,000/month) at low eCPM.

### 2.4 One-Time “Tip” or “Unlock All” Pack

- **Tip jar or “support the dev”:** $0.99–4.99 one-time.
- **“Unlock all expansions” bundle:** e.g. $9.99 (discount vs 8 × $1.99) → **~$7 net** per bundle after store cut.
- Complements expansion and subscription revenue.

### 2.5 Revenue vs Cost (Illustrative)

- **Scenario A – Hobby / small:**  
  - Cost: **~$100/month** (API + hosting).  
  - Revenue: 50 expansion sales/month × ~$1.50 net ≈ **$75**; or 30 subs × $2.99 × 0.7 ≈ **$63**.  
  - **Slight loss or break-even** until you grow.

- **Scenario B – Growing:**  
  - Cost: **~$1,500/month** (API + hosting).  
  - Revenue: 400 expansion sales + 150 subs → **~$600 + ~$315 ≈ $915/month**.  
  - **Still under;** need more users or higher ARPU (e.g. more expansions, higher sub price, or ads).

- **Scenario C – Scale with ads + IAP + subs:**  
  - Cost: **~$5,000/month**.  
  - Revenue: 2,000 expansion sales + 500 subs + ad revenue **~$2,000** → **~$3,000 + ~$1,050 + $2,000 ≈ $6,050**.  
  - **Profitable** if you hit that usage and mix.

### 2.6 Levers to Improve Economics

1. **Cap free usage:** e.g. 1–2 lives per day or N turns per day on free; unlimited with subscription or after watching an ad.
2. **Optimize prompts:** Shorter system/user prompts and response length → fewer tokens → lower API cost per turn.
3. **Upgrade path:** Offer “Unlock all expansions” or “Pro” so a small share of users pay more per user.
4. **Ads on free tier:** Rewarded and interstitial to offset API for non-paying users.
5. **Caching / batching:** If you add more static content or reuse responses where safe, you can reduce calls (advanced).

---

## 3. Summary

- **Biggest cost:** OpenAI API; scales with number of turns (and thus active players and playtime).
- **Revenue:** Expansions ($1.99 each), optional subscription, optional ads, and one-time bundles.
- **To reach profitability:** Grow users, convert a share to paid (expansions or subscription), and/or add ads on free play; optionally tighten free limits and optimize token usage to lower cost per turn.

This document is a planning guide; actual numbers depend on your launch platform, pricing, and real usage.

---

## 4. Path to profitability (break-even and beyond)

### 4.1 Why cost wins first

- **API cost scales with turns.** Revenue scales with users and conversion. At low scale, cost per user often exceeds revenue per user unless you reduce cost per turn or raise ARPU.
- **Break-even condition:** `(MAU × turns per user per month × cost per turn) ≤ (display ad rev + rewarded rev + expansion sales + subscription rev)`.

### 4.2 Target numbers (aim for these)

| Lever | Current (approx) | Target | Effect |
|-------|-------------------|--------|--------|
| Cost per turn | ~\$0.0025 | ~\$0.0012 or lower | 2× fewer $ per turn (shorter prompts, max_tokens, less state in prompt). |
| Expansion conversion | 2% of MAU buy 1+ per month | 4–6% | 2–3× expansion revenue. |
| Subscription conversion | 0.5% of MAU | 1.5–2% | 3–4× subscription revenue. |
| Rewarded completion | 1 view/MAU/month | 2–3 | Higher ad revenue without hurting UX. |

**Rough break-even (illustrative):** At **\$0.0012/turn**, **100 turns/MAU/month**, **\$20 hosting**: you need about **\$0.12+ revenue per MAU per month** (e.g. from ads + a small % buying expansions/subs). Example: 5,000 MAU → **\$600** cost (API + hosting) vs **\$600+** revenue (ads + ~150 expansion purchasers + ~75 subs) → around break-even.

### 4.3 Prioritized actions (do in order)

1. **Reduce cost per turn (already partly done)**  
   - Keep system and user prompts short; cap `recentEvents` to 3 in stateSummary; use `max_tokens` (512/600/800) on all completion calls.  
   - Optionally log token usage from OpenAI response: set `LOG_TOKEN_USAGE=1` in `.env` and check server logs for `[tokens] turn in=… out=… est.$…` to track cost per turn.

2. **Maximize conversion (revenue)**  
   - **Expansions:** Prominent store entry after character creation; “Unlock all” bundle (e.g. \$9.99); limited-time discount.  
   - **Subscription:** Clear paywall when custom input is used; trial (e.g. 3 days) or first custom free.  
   - **Rewarded:** One clear CTA (“Watch ad for +Stats or +\$500”); show cooldown so users return.

3. **Ads live and measured**  
   - Use test ad units in dev; switch to live AdSense/AdMob when approved.  
   - Track `ad_bonus_requested` and `ad_bonus_completed` (and display impressions if you have a banner) so you can see eCPM and completion rate.

4. **Experiments**  
   - Run one at a time: subscription price (\$2.99 vs \$4.99), rewarded CTA copy, or “Unlock all” price. Log variant in analytics; compare revenue and conversion after 1–2 weeks.

5. **Grow MAU**  
   - Once unit economics are near break-even, invest in distribution (organic, paid, or partnerships) so revenue grows faster than cost.

### 4.4 When you’re profitable

- Reinvest in: better models (e.g. gpt-4o-mini for quality), more content (expansions, events), or marketing.  
- Keep monitoring cost per turn and ARPU; small improvements compound.

---

## Purchases and server-side verification

- **Ownership store:** Server keeps per-user expansion ownership and subscription in `data/users.json` (see `server/userStore.js`). Clients identify via `X-User-Id` (anonymous UUID).
- **Endpoints:** `GET /api/me` returns `{ userId, expansions, subscribed }`. `POST /api/me/purchases` with `{ expansionId?, subscription? }` records a purchase (call after payment provider confirms). `POST /api/game/start` validates requested expansions against the user’s owned list when `X-User-Id` is sent.
- **IAP verification:** For Apple/Google IAP, verify receipts on the server (or via your payment provider’s webhook), then call `POST /api/me/purchases` (or update the user store directly) so ownership is authoritative and works across devices.

---

## Growth and monetization experiments

Use env-driven toggles or feature flags to run A/B tests. Log the experiment variant with analytics so you can measure impact.

- **Subscription price test:** e.g. `VITE_SUB_PRICE=2.99` vs `4.99`; show the value in the paywall and track conversions.
- **Rewarded placement / frequency:** Toggle a second "Watch ad" CTA or change copy. Log `ad_bonus_requested` and `ad_bonus_completed` with a variant property.
- **Second banner slot:** `VITE_SHOW_SECOND_BANNER=true` to show an extra banner; compare revenue and bounce.

Implement one experiment at a time and document the variant in events (e.g. `experiment_variant`) so analytics can segment by variant.

---

## Implementation notes: rewarded ad bonus

- **Backend:** `POST /api/game/:gameId/bonus` with body `{ type: "stats" | "money" }`. Applies the bonus and enforces a 10-minute cooldown (`lastAdBonusAt` on the game). Response is the updated game or 429 with `nextBonusAt` when on cooldown.
- **Frontend:** “Watch ad for bonus” row with **+Stats** and **+$500** buttons that call `claimAdBonus(gameId, type)`. Right now they call the API directly (no ad). When you go live:
  1. Integrate an ad SDK (e.g. AdMob Rewarded, Unity Ads).
  2. On button click: show the rewarded ad; in the “on rewarded” callback, call `claimAdBonus(gameId, type)` so the server only grants the bonus after a completed view.
  3. Optionally use `game.lastAdBonusAt` to show “Available again in X min” and disable the buttons until cooldown has passed.
