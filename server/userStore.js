/**
 * Per-user ownership: expansions and subscription.
 * Keyed by userId (anonymous UUID from client). Persisted to data/users.json.
 */
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { EXPANSION_IDS } from './expansions.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');

const users = new Map();

function ensureUser(userId) {
  if (!users.has(userId)) {
    users.set(userId, { userId, expansions: [], subscribed: false });
  }
  return users.get(userId);
}

export function getOrCreateUser(userId) {
  if (!userId || typeof userId !== 'string') return null;
  const id = userId.trim().slice(0, 128);
  if (!id) return null;
  return ensureUser(id);
}

export function getOwnedExpansions(userId) {
  const user = userId ? getOrCreateUser(userId) : null;
  if (!user) return [];
  return Array.isArray(user.expansions)
    ? user.expansions.filter((id) => EXPANSION_IDS.includes(id))
    : [];
}

export function getSubscribed(userId) {
  const user = userId ? getOrCreateUser(userId) : null;
  return user ? !!user.subscribed : false;
}

export function setExpansions(userId, expansionIds) {
  const user = getOrCreateUser(userId);
  if (!user) return null;
  user.expansions = Array.isArray(expansionIds)
    ? expansionIds.filter((id) => EXPANSION_IDS.includes(id))
    : [];
  persistUsers().catch((err) => console.error('Persist users error:', err));
  return user;
}

export function setSubscribed(userId, subscribed) {
  const user = getOrCreateUser(userId);
  if (!user) return null;
  user.subscribed = !!subscribed;
  persistUsers().catch((err) => console.error('Persist users error:', err));
  return user;
}

export function addExpansion(userId, expansionId) {
  const user = getOrCreateUser(userId);
  if (!user || !EXPANSION_IDS.includes(expansionId)) return null;
  if (!user.expansions.includes(expansionId)) user.expansions.push(expansionId);
  persistUsers().catch((err) => console.error('Persist users error:', err));
  return user;
}

export async function loadUsersFromDisk() {
  try {
    const raw = await fs.readFile(USERS_FILE, 'utf8');
    const list = JSON.parse(raw);
    if (Array.isArray(list)) {
      for (const u of list) {
        if (u && u.userId) {
          users.set(u.userId, {
            userId: u.userId,
            expansions: Array.isArray(u.expansions) ? u.expansions.filter((id) => EXPANSION_IDS.includes(id)) : [],
            subscribed: !!u.subscribed,
          });
        }
      }
    }
  } catch (err) {
    if (err.code !== 'ENOENT') console.error('Load users error:', err);
  }
}

export async function persistUsers() {
  const list = [...users.values()];
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(USERS_FILE, JSON.stringify(list), 'utf8');
}

export function getAllUsers() {
  return users;
}
