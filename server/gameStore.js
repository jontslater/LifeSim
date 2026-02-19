/**
 * Game state store. In-memory Map with optional file persistence (Phase 2).
 */
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { validateExpansions } from './expansions.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');

const games = new Map();

const STAT_KEYS = ['health', 'happiness', 'smarts', 'looks'];
const clamp = (v, min = 0, max = 100) => Math.min(max, Math.max(min, v));

function defaultStats() {
  return { health: 80, happiness: 70, smarts: 50, looks: 50 };
}

/** Expansion state fields (all games have them; only used when expansion is in game.expansions). */
function defaultExpansionState() {
  return {
    supernaturalType: null,
    supernaturalHunter: false,
    superStatus: null,
    superOrigin: null,
    era: 'modern',
    spaceRole: null,
    title: null,
    kingdom: null,
    apocalypsePhase: null,
    survivorRole: null,
    currentEra: null,
    timelineId: null,
    crimeTier: null,
    territory: null,
    magicType: null,
    quests: [],
  };
}

export function createGame(expansionIds = []) {
  const id = crypto.randomUUID?.() ?? `game-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const state = {
    id,
    age: 0,
    turnsThisYear: 0,
    money: 0,
    stats: defaultStats(),
    job: null,
    location: null,
    situationSummary: '',
    recentEvents: [],
    narrative: '',
    choices: [],
    parents: null,
    character: null,
    spouse: null,
    children: [],
    friends: [],
    isDead: false,
    deathReason: null,
    education: null,
    salary: 0,
    pets: [],
    assets: { houses: [], cars: [] },
    healthConditions: [],
    inPrison: false,
    prisonYearsLeft: 0,
    emigrationHistory: [],
    achievements: [],
    interests: [],
    traits: [],
    currentGoal: null,
    lifeChapterSummary: null,
    lastAdBonusAt: null,
    expansions: validateExpansions(expansionIds),
    expansionsSelectionDone: false,
    ...defaultExpansionState(),
  };
  games.set(id, state);
  persist(id).catch((err) => console.error('Persist error:', err));
  return state;
}

export function getGame(gameId) {
  return games.get(gameId) ?? null;
}

export function updateGame(gameId, updates) {
  const game = games.get(gameId);
  if (!game) return null;
  Object.assign(game, updates);
  return game;
}

export function applyDeltas(gameId, statChanges = {}, moneyChange = 0) {
  const game = games.get(gameId);
  if (!game) return null;
  const stats = { ...game.stats };
  STAT_KEYS.forEach((key) => {
    if (typeof statChanges[key] === 'number') {
      stats[key] = clamp(stats[key] + statChanges[key]);
    }
  });
  const money = Math.max(0, (game.money ?? 0) + (moneyChange ?? 0));
  game.stats = stats;
  game.money = money;
  return game;
}

export function appendEvent(gameId, text) {
  const game = games.get(gameId);
  if (!game) return;
  const list = game.recentEvents || [];
  list.push(text);
  if (list.length > 10) list.shift();
  game.recentEvents = list;
}

async function persist(gameId) {
  const game = games.get(gameId);
  if (!game) return;
  const content = JSON.stringify(game, null, 0);
  if (content.length < 10) return;
  await fs.mkdir(DATA_DIR, { recursive: true });
  const file = path.join(DATA_DIR, `${gameId}.json`);
  await fs.writeFile(file, content, 'utf8');
}

export function persistGame(gameId) {
  return persist(gameId);
}

export async function loadFromDisk() {
  try {
    const files = await fs.readdir(DATA_DIR);
    for (const f of files) {
      if (!f.endsWith('.json') || f === 'cemetery.json') continue;
      const file = path.join(DATA_DIR, f);
      const raw = await fs.readFile(file, 'utf8');
      try {
        const game = JSON.parse(raw);
        if (game.id) {
          game.turnsThisYear = Number(game.turnsThisYear) || 0;
          game.age = Number(game.age) || 0;
          game.expansions = validateExpansions(Array.isArray(game.expansions) ? game.expansions : []);
          const defaults = defaultExpansionState();
          for (const key of Object.keys(defaults)) {
            if (game[key] === undefined) game[key] = defaults[key];
          }
          if (game.expansionsSelectionDone === undefined) game.expansionsSelectionDone = true;
          if (!Array.isArray(game.interests)) game.interests = [];
          if (!Array.isArray(game.traits)) game.traits = [];
          if (game.currentGoal === undefined) game.currentGoal = null;
          if (game.lifeChapterSummary === undefined) game.lifeChapterSummary = null;
          if (game.lastAdBonusAt === undefined) game.lastAdBonusAt = null;
          games.set(game.id, game);
        }
      } catch (_) {
        console.warn('Skipping corrupt game file:', f);
      }
    }
  } catch (err) {
    if (err.code !== 'ENOENT') console.error('Load games error:', err);
  }
}

const CEMETERY_FILE = path.join(DATA_DIR, 'cemetery.json');

export async function addToCemetery(record) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  let list = [];
  try {
    const raw = await fs.readFile(CEMETERY_FILE, 'utf8');
    list = JSON.parse(raw);
  } catch (_) {}
  list.unshift({ ...record, createdAt: new Date().toISOString() });
  list = list.slice(0, 100);
  await fs.writeFile(CEMETERY_FILE, JSON.stringify(list), 'utf8');
}

export async function getCemetery() {
  try {
    const raw = await fs.readFile(CEMETERY_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (_) {
    return [];
  }
}
