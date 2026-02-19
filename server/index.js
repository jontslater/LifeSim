import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import {
  createGame,
  getGame,
  applyDeltas,
  appendEvent,
  persistGame,
  loadFromDisk,
  addToCemetery,
  getCemetery,
} from './gameStore.js';
import {
  getOrCreateUser,
  getOwnedExpansions,
  getSubscribed,
  loadUsersFromDisk,
  addExpansion,
  setSubscribed,
  persistUsers,
} from './userStore.js';
import { validateExpansions, EXPANSION_META } from './expansions.js';
import { generateBirth, generateCharacterStart, generateTurn, generateCustom } from './gpt.js';

const CHOICES_PER_YEAR = 8;
const SEASONS = ['Winter', 'Spring', 'Summer', 'Fall'];

function getSeason(turnsThisYear) {
  return SEASONS[Math.floor((turnsThisYear ?? 0) / 2) % 4];
}

const app = express();
const PORT = process.env.PORT || 3001;

if (!process.env.OPENAI_API_KEY) {
  console.warn('OPENAI_API_KEY is not set. Set it in .env to use the game.');
}

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ ok: true }));

const REQUIRE_SUBSCRIPTION_FOR_CUSTOM = process.env.REQUIRE_SUBSCRIPTION_FOR_CUSTOM === 'true';

/** Returns current user/subscription state. Client sends X-User-Id (anonymous UUID). */
app.get('/api/me', (req, res) => {
  let userId = req.get('x-user-id') || req.query.userId || null;
  if (userId) userId = String(userId).trim().slice(0, 128);
  if (!userId) {
    const newId = crypto.randomUUID?.() ?? `user-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    getOrCreateUser(newId);
    return res.json({ userId: newId, subscribed: false, expansions: [] });
  }
  const user = getOrCreateUser(userId);
  res.json({
    userId: user.userId,
    subscribed: !!user.subscribed,
    expansions: Array.isArray(user.expansions) ? user.expansions : [],
  });
});

function isSubscriptionActive(req) {
  const userId = (req.get('x-user-id') || req.body?.userId || '').trim().slice(0, 128);
  if (userId && getSubscribed(userId)) return true;
  return req.body?.subscriptionActive === true || req.get('x-subscription-active') === 'true';
}

app.get('/api/expansions', (req, res) => {
  try {
    const list = Array.isArray(EXPANSION_META) ? EXPANSION_META : [];
    res.json(list);
  } catch (err) {
    console.error('Expansions error:', err);
    res.status(500).json({ error: 'Failed to load expansions' });
  }
});

app.post('/api/game/start', async (req, res) => {
  try {
    const userId = (req.get('x-user-id') || req.body?.userId || '').trim().slice(0, 128) || null;
    const requested = validateExpansions(req.body?.expansions || []);
    const owned = userId ? getOwnedExpansions(userId) : null;
    const expansionIds =
      owned != null
        ? requested.filter((id) => owned.includes(id))
        : requested;
    const game = createGame(expansionIds.length ? expansionIds : requested);
    const birth = await generateBirth();
    game.narrative = birth.narrative;
    game.parents = birth.parents;
    game.choices = [];
    game.location = birth.parents?.location || null;
    appendEvent(game.id, birth.narrative);
    await persistGame(game.id);
    res.json(toClientGame(game));
  } catch (err) {
    console.error('Start error:', err);
    res.status(500).json({ error: err.message || 'Failed to start game' });
  }
});

app.put('/api/game/:gameId/expansions', async (req, res) => {
  const game = getGame(req.params.gameId);
  if (!game) return res.status(404).json({ error: 'Game not found' });
  if (game.isDead) return res.status(400).json({ error: 'Game has ended' });
  const expansionIds = validateExpansions(req.body?.expansions || []);
  game.expansions = expansionIds;
  game.expansionsSelectionDone = true;
  await persistGame(game.id);
  res.json(toClientGame(game));
});

app.post('/api/game/character', async (req, res) => {
  const { gameId, firstName, race, hairColor, eyeColor, gender } = req.body;
  const game = getGame(gameId);
  if (!game) return res.status(404).json({ error: 'Game not found' });
  const lastName = game.parents?.lastName || 'Smith';
  if (!firstName || !race || !hairColor || !eyeColor || !gender) {
    return res.status(400).json({ error: 'firstName, race, hairColor, eyeColor, and gender are required' });
  }

  try {
    game.character = {
      firstName: String(firstName).trim(),
      lastName: String(lastName),
      race: String(race),
      hairColor: String(hairColor),
      eyeColor: String(eyeColor),
      gender: String(gender),
    };
    const result = await generateCharacterStart(game);
    game.narrative = result.narrative;
    game.choices = result.choices;
    if (Object.keys(result.statChanges).length) applyDeltas(game.id, result.statChanges, result.moneyChange);
    else if (result.moneyChange) applyDeltas(game.id, {}, result.moneyChange);
    if (result.situationSummary) game.situationSummary = result.situationSummary;
    appendEvent(game.id, result.narrative);
    await persistGame(game.id);
    res.json(toClientGame(game));
  } catch (err) {
    console.error('Character error:', err);
    res.status(500).json({ error: err.message || 'Failed to create character' });
  }
});

app.post('/api/game/turn', async (req, res) => {
  const { gameId, choiceIndex } = req.body;
  const game = getGame(gameId);
  if (!game) return res.status(404).json({ error: 'Game not found' });
  const choice = game.choices?.[Number(choiceIndex)];
  if (choice == null) return res.status(400).json({ error: 'Invalid choice' });

  try {
    const result = await generateTurn(game, choice);
    applyDeltas(game.id, result.statChanges, result.moneyChange);
    applyInheritance(game, result.inheritanceUpdate);
    applyAllUpdates(game, result);
    applyExpansionUpdates(game, result);
    game.narrative = result.narrative;
    game.choices = result.choices;
    if (result.situationSummary) game.situationSummary = result.situationSummary;
    appendEvent(game.id, result.narrative);
    advanceTurnProgress(game);
    checkAchievements(game);
    checkDeath(game, result);
    await persistGame(game.id);
    if (game.isDead) await addToCemetery(toCemeteryRecord(game));
    const payload = toClientGame(game);
    payload.age = Number(game.age) || 0;
    payload.turnsThisYear = Number(game.turnsThisYear) || 0;
    res.json(payload);
  } catch (err) {
    console.error('Turn error:', err);
    res.status(500).json({ error: err.message || 'Failed to play turn' });
  }
});

app.post('/api/game/custom', async (req, res) => {
  if (REQUIRE_SUBSCRIPTION_FOR_CUSTOM && !isSubscriptionActive(req)) {
    return res.status(403).json({
      error: 'Custom input requires an active subscription.',
      code: 'SUBSCRIPTION_REQUIRED',
    });
  }
  const { gameId, customText } = req.body;
  const game = getGame(gameId);
  if (!game) return res.status(404).json({ error: 'Game not found' });
  const text = String(customText || '').trim();
  if (!text) return res.status(400).json({ error: 'customText required' });

  try {
    const result = await generateCustom(game, text);
    applyDeltas(game.id, result.statChanges, result.moneyChange);
    applyInheritance(game, result.inheritanceUpdate);
    applyAllUpdates(game, result);
    applyExpansionUpdates(game, result);
    game.narrative = result.narrative;
    if (result.choices?.length >= 4) game.choices = result.choices.slice(0, 4);
    if (result.situationSummary) game.situationSummary = result.situationSummary;
    appendEvent(game.id, result.narrative);
    advanceTurnProgress(game);
    checkAchievements(game);
    checkDeath(game, result);
    await persistGame(game.id);
    if (game.isDead) await addToCemetery(toCemeteryRecord(game));
    const payload = toClientGame(game);
    payload.age = Number(game.age) || 0;
    payload.turnsThisYear = Number(game.turnsThisYear) || 0;
    res.json(payload);
  } catch (err) {
    console.error('Custom error:', err);
    res.status(500).json({ error: err.message || 'Failed to process custom action' });
  }
});

function advanceTurnProgress(game) {
  const prevTurns = Number(game.turnsThisYear) || 0;
  const nextTurns = prevTurns + 1;
  game.turnsThisYear = nextTurns;

  if (nextTurns >= CHOICES_PER_YEAR) {
    game.age = (Number(game.age) || 0) + 1;
    game.turnsThisYear = 0;
    applyBillsAndIncome(game);
    if (game.inPrison && game.prisonYearsLeft > 0) game.prisonYearsLeft--;
    return true;
  }
  return false;
}

function applyInheritance(game, inheritance) {
  if (!inheritance || inheritance.amount <= 0) return;
  game.money = Math.max(0, (game.money ?? 0) + inheritance.amount);
  appendEvent(game.id, `Inherited $${inheritance.amount.toLocaleString()} from ${inheritance.from}'s will.`);
}

function applyAllUpdates(game, result) {
  const ru = result.relationshipUpdates;
  if (ru && typeof ru === 'object') {
    if (ru.spouse !== undefined) game.spouse = ru.spouse ? String(ru.spouse) : null;
    if (Array.isArray(ru.children)) game.children = ru.children.map(String).slice(0, 20);
    if (Array.isArray(ru.friends)) game.friends = ru.friends.map(String).slice(0, 20);
    if (Array.isArray(ru.pets)) game.pets = ru.pets.map((p) => (typeof p === 'object' ? { name: p.name || 'Pet', type: p.type || 'unknown' } : { name: String(p), type: 'unknown' })).slice(0, 10);
  }
  const ju = result.jobUpdates;
  if (ju && typeof ju === 'object') {
    if (ju.job !== undefined) game.job = ju.job ? String(ju.job) : null;
    if (typeof ju.salary === 'number') game.salary = Math.max(0, ju.salary);
  }
  const eu = result.educationUpdates;
  if (eu && typeof eu === 'object' && eu.education !== undefined) game.education = eu.education ? String(eu.education) : null;
  const au = result.assetUpdates;
  if (au && typeof au === 'object') {
    if (Array.isArray(au.houses)) game.assets.houses = au.houses.slice(0, 5).map((h) => (typeof h === 'object' ? { name: h.name || 'House', value: Number(h.value) || 0 } : { name: String(h), value: 0 }));
    if (Array.isArray(au.cars)) game.assets.cars = au.cars.slice(0, 5).map((c) => (typeof c === 'object' ? { name: c.name || 'Car', value: Number(c.value) || 0 } : { name: String(c), value: 0 }));
  }
  const hcu = result.healthConditionUpdates;
  if (hcu && typeof hcu === 'object') {
    if (Array.isArray(hcu.add)) game.healthConditions = [...new Set([...(game.healthConditions || []), ...hcu.add.map(String)])].slice(0, 10);
    if (Array.isArray(hcu.remove)) game.healthConditions = (game.healthConditions || []).filter((c) => !hcu.remove.includes(c));
  }
  const pu = result.prisonUpdates;
  if (pu && typeof pu === 'object') {
    if (pu.inPrison !== undefined) game.inPrison = !!pu.inPrison;
    if (typeof pu.yearsLeft === 'number') game.prisonYearsLeft = Math.max(0, pu.yearsLeft);
  }
  if (result.locationUpdate) {
    game.location = result.locationUpdate;
    (game.emigrationHistory = game.emigrationHistory || []).push(result.locationUpdate);
  }
  const iu = result.interestUpdates;
  if (iu && typeof iu === 'object') {
    game.interests = game.interests || [];
    if (Array.isArray(iu.add)) {
      game.interests = [...new Set([...game.interests, ...iu.add.map((s) => String(s).toLowerCase().trim()).filter(Boolean)])].slice(0, 25);
    }
    if (Array.isArray(iu.remove)) {
      const removeSet = new Set(iu.remove.map((s) => String(s).toLowerCase().trim()));
      game.interests = game.interests.filter((x) => !removeSet.has(x));
    }
  }
  const tu = result.traitUpdates;
  if (tu && typeof tu === 'object') {
    game.traits = game.traits || [];
    if (Array.isArray(tu.add)) {
      game.traits = [...new Set([...game.traits, ...tu.add.map((s) => String(s).toLowerCase().trim()).filter(Boolean)])].slice(0, 15);
    }
    if (Array.isArray(tu.remove)) {
      const removeSet = new Set(tu.remove.map((s) => String(s).toLowerCase().trim()));
      game.traits = game.traits.filter((x) => !removeSet.has(x));
    }
  }
  if (result.goalSuggestion != null) game.currentGoal = result.goalSuggestion ? String(result.goalSuggestion).slice(0, 120) : null;
  if (result.lifeChapterSummary != null) game.lifeChapterSummary = result.lifeChapterSummary ? String(result.lifeChapterSummary).slice(0, 300) : null;
}

const EXPANSION_UPDATE_KEYS = {
  supernatural: ['supernaturalType', 'supernaturalHunter'],
  superhero: ['superStatus', 'superOrigin'],
  space: ['era', 'spaceRole'],
  royalty: ['title', 'kingdom'],
  apocalypse: ['apocalypsePhase', 'survivorRole'],
  timetravel: ['currentEra', 'timelineId'],
  crime: ['crimeTier', 'territory'],
  fantasy: ['magicType', 'quests'],
};

function applyExpansionUpdates(game, result) {
  const expansions = game.expansions || [];
  for (const id of expansions) {
    const key = id + 'Updates';
    const updates = result[key];
    if (!updates || typeof updates !== 'object') continue;
    const fields = EXPANSION_UPDATE_KEYS[id];
    if (!fields) continue;
    for (const field of fields) {
      if (updates[field] === undefined) continue;
      if (field === 'quests' && Array.isArray(updates[field])) {
        game[field] = updates[field].slice(0, 20);
      } else if (field === 'supernaturalHunter') {
        game[field] = !!updates[field];
      } else {
        game[field] = updates[field];
      }
    }
  }
}

function applyBillsAndIncome(game) {
  const salary = game.salary ?? 0;
  const baseBills = 500 + (game.age || 0) * 5;
  const bills = Math.min(3000, baseBills);
  game.money = Math.max(0, (game.money ?? 0) + salary - bills);
}

const ACHIEVEMENTS = [
  { id: 'first_job', check: (g) => g.job && !(g.achievements || []).includes('first_job'), name: 'First Job' },
  { id: 'married', check: (g) => g.spouse && !(g.achievements || []).includes('married'), name: 'Married' },
  { id: 'millionaire', check: (g) => (g.money ?? 0) >= 1000000 && !(g.achievements || []).includes('millionaire'), name: 'Millionaire' },
  { id: 'centenarian', check: (g) => (g.age ?? 0) >= 100 && !(g.achievements || []).includes('centenarian'), name: 'Lived to 100' },
  { id: 'parent', check: (g) => (g.children?.length ?? 0) > 0 && !(g.achievements || []).includes('parent'), name: 'Parent' },
  { id: 'educated', check: (g) => g.education && !(g.achievements || []).includes('educated'), name: 'Educated' },
];

function checkAchievements(game) {
  game.achievements = game.achievements || [];
  for (const a of ACHIEVEMENTS) {
    if (a.check(game)) game.achievements.push(a.id);
  }
}

function checkDeath(game, result) {
  const s = game.stats || {};
  if (result.isDead && result.deathReason) {
    game.isDead = true;
    game.deathReason = result.deathReason;
    game.choices = [];
    return;
  }
  if ((s.health ?? 100) <= 0 || (s.happiness ?? 100) <= 0 || (game.age ?? 0) >= 120) {
    game.isDead = true;
    game.deathReason = (s.health ?? 0) <= 0 ? 'Poor health' : (s.happiness ?? 0) <= 0 ? 'Depression' : 'Old age';
    game.choices = [];
  }
}

function toCemeteryRecord(game) {
  const name = game.character?.firstName && game.character?.lastName ? `${game.character.firstName} ${game.character.lastName}` : game.character?.firstName || 'Unknown';
  return { id: game.id, characterName: name, age: game.age, deathReason: game.deathReason, stats: game.stats, job: game.job };
}

function toClientGame(game) {
  const expansions = game.expansions || [];
  const payload = {
    id: game.id,
    age: Number(game.age) || 0,
    turnsThisYear: Number(game.turnsThisYear) || 0,
    season: getSeason(game.turnsThisYear),
    money: game.money,
    stats: game.stats,
    job: game.job,
    salary: game.salary,
    location: game.location,
    narrative: game.narrative,
    choices: game.choices,
    parents: game.parents,
    character: game.character,
    spouse: game.spouse,
    children: game.children,
    friends: game.friends,
    pets: game.pets,
    education: game.education,
    assets: game.assets,
    healthConditions: game.healthConditions,
    inPrison: game.inPrison,
    prisonYearsLeft: game.prisonYearsLeft,
    isDead: game.isDead,
    deathReason: game.deathReason,
    achievements: game.achievements,
    interests: Array.isArray(game.interests) ? game.interests : [],
    traits: Array.isArray(game.traits) ? game.traits : [],
    currentGoal: game.currentGoal ? String(game.currentGoal) : null,
    lifeChapterSummary: game.lifeChapterSummary ? String(game.lifeChapterSummary) : null,
    lastAdBonusAt: game.lastAdBonusAt || null,
    expansions,
    expansionsSelectionDone: game.expansionsSelectionDone === true,
  };
  if (expansions.includes('supernatural')) {
    payload.supernaturalType = game.supernaturalType ?? null;
    payload.supernaturalHunter = !!game.supernaturalHunter;
  }
  if (expansions.includes('superhero')) {
    payload.superStatus = game.superStatus ?? null;
    payload.superOrigin = game.superOrigin ?? null;
  }
  if (expansions.includes('space')) {
    payload.era = game.era ?? 'modern';
    payload.spaceRole = game.spaceRole ?? null;
  }
  if (expansions.includes('royalty')) {
    payload.title = game.title ?? null;
    payload.kingdom = game.kingdom ?? null;
  }
  if (expansions.includes('apocalypse')) {
    payload.apocalypsePhase = game.apocalypsePhase ?? null;
    payload.survivorRole = game.survivorRole ?? null;
  }
  if (expansions.includes('timetravel')) {
    payload.currentEra = game.currentEra ?? null;
    payload.timelineId = game.timelineId ?? null;
  }
  if (expansions.includes('crime')) {
    payload.crimeTier = game.crimeTier ?? null;
    payload.territory = game.territory ?? null;
  }
  if (expansions.includes('fantasy')) {
    payload.magicType = game.magicType ?? null;
    payload.quests = Array.isArray(game.quests) ? game.quests : [];
  }
  return payload;
}

app.post('/api/game/age', async (req, res) => {
  const { gameId } = req.body;
  const game = getGame(gameId);
  if (!game) return res.status(404).json({ error: 'Game not found' });
  if (game.isDead) return res.status(400).json({ error: 'Game has ended' });

  try {
    const result = await generateTurn(game, '[Age up - a year passes]');
    applyDeltas(game.id, result.statChanges, result.moneyChange);
    applyAllUpdates(game, result);
    applyExpansionUpdates(game, result);
    game.narrative = result.narrative;
    game.choices = result.choices;
    if (result.situationSummary) game.situationSummary = result.situationSummary;
    appendEvent(game.id, result.narrative);
    game.age = (game.age || 0) + 1;
    game.turnsThisYear = 0;
    applyBillsAndIncome(game);
    if (game.inPrison && game.prisonYearsLeft > 0) game.prisonYearsLeft--;
    checkAchievements(game);
    checkDeath(game, result);
    await persistGame(game.id);
    if (game.isDead) await addToCemetery(toCemeteryRecord(game));
    res.json(toClientGame(game));
  } catch (err) {
    console.error('Age error:', err);
    res.status(500).json({ error: err.message || 'Failed to age' });
  }
});

const AD_BONUS_COOLDOWN_MS = 10 * 60 * 1000; // 10 minutes
const AD_BONUS_STAT_BUMP = 5;
const AD_BONUS_MONEY = 500;

app.post('/api/game/:gameId/bonus', async (req, res) => {
  const game = getGame(req.params.gameId);
  if (!game) return res.status(404).json({ error: 'Game not found' });
  if (game.isDead) return res.status(400).json({ error: 'Game has ended' });
  const type = req.body?.type === 'money' ? 'money' : 'stats';
  const now = Date.now();
  const last = game.lastAdBonusAt ? new Date(game.lastAdBonusAt).getTime() : 0;
  if (now - last < AD_BONUS_COOLDOWN_MS) {
    const waitMin = Math.ceil((AD_BONUS_COOLDOWN_MS - (now - last)) / 60000);
    return res.status(429).json({ error: `Bonus available again in ${waitMin} minute(s).`, nextBonusAt: last + AD_BONUS_COOLDOWN_MS });
  }
  try {
    game.lastAdBonusAt = new Date(now).toISOString();
    if (type === 'money') {
      game.money = Math.max(0, (game.money ?? 0) + AD_BONUS_MONEY);
      appendEvent(game.id, `Watched an ad and received $${AD_BONUS_MONEY}.`);
    } else {
      const stats = { ...game.stats };
      ['health', 'happiness', 'smarts', 'looks'].forEach((k) => {
        if (stats[k] !== undefined) stats[k] = Math.min(100, (stats[k] ?? 0) + AD_BONUS_STAT_BUMP);
      });
      game.stats = stats;
      appendEvent(game.id, 'Watched an ad and got a small boost to stats.');
    }
    await persistGame(game.id);
    res.json(toClientGame(game));
  } catch (err) {
    console.error('Bonus error:', err);
    res.status(500).json({ error: err.message || 'Failed to apply bonus' });
  }
});

/** Record a purchase (expansion or subscription). Call after payment provider verification. */
app.post('/api/me/purchases', async (req, res) => {
  const userId = (req.get('x-user-id') || req.body?.userId || '').trim().slice(0, 128);
  if (!userId) return res.status(400).json({ error: 'userId or X-User-Id required' });
  const { expansionId, subscription } = req.body || {};
  if (subscription === true) setSubscribed(userId, true);
  if (expansionId && typeof expansionId === 'string') addExpansion(userId, expansionId);
  await persistUsers().catch(() => {});
  const user = getOrCreateUser(userId);
  res.json({ userId: user.userId, expansions: user.expansions, subscribed: !!user.subscribed });
});

app.get('/api/cemetery', async (req, res) => {
  try {
    const list = await getCemetery();
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/game/:gameId', (req, res) => {
  const game = getGame(req.params.gameId);
  if (!game) return res.status(404).json({ error: 'Game not found' });
  const payload = toClientGame(game);
  payload.age = Number(game.age) || 0;
  payload.turnsThisYear = Number(game.turnsThisYear) || 0;
  res.json(payload);
});

app.listen(PORT, async () => {
  await loadFromDisk();
  await loadUsersFromDisk();
  console.log(`Server running at http://localhost:${PORT}`);
});
