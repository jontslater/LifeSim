const API = '/api';

const USER_ID_KEY = 'lifesim_userId';

function getStoredUserId() {
  try {
    return localStorage.getItem(USER_ID_KEY) || null;
  } catch {
    return null;
  }
}

function storeUserId(id) {
  try {
    if (id) localStorage.setItem(USER_ID_KEY, id);
  } catch {}
}

function apiHeaders(extra = {}) {
  const h = { 'Content-Type': 'application/json', ...extra };
  const uid = getStoredUserId();
  if (uid) h['X-User-Id'] = uid;
  return h;
}

/** Current user/subscription state. Use for paywall and expansion ownership. */
export async function getMe() {
  const res = await fetch(`${API}/me`, { headers: apiHeaders() });
  if (!res.ok) return null;
  const data = await res.json();
  if (data.userId) storeUserId(data.userId);
  return data;
}

export async function getGame(gameId) {
  const res = await fetch(`${API}/game/${gameId}`);
  if (!res.ok) return null;
  return res.json();
}

export async function startGame(body = {}) {
  const payload = { ...body };
  const uid = getStoredUserId();
  if (uid) payload.userId = uid;
  const res = await fetch(`${API}/game/start`, {
    method: 'POST',
    headers: apiHeaders(),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    throw new Error(e.error || res.statusText);
  }
  return res.json();
}

export async function getExpansions() {
  const res = await fetch(`${API}/expansions`);
  if (!res.ok) throw new Error('Failed to load expansions');
  return res.json();
}

export async function setGameExpansions(gameId, expansions) {
  const res = await fetch(`${API}/game/${gameId}/expansions`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ expansions: Array.isArray(expansions) ? expansions : [] }),
  });
  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    throw new Error(e.error || res.statusText);
  }
  return res.json();
}

export async function submitCharacter(gameId, character) {
  const res = await fetch(`${API}/game/character`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ gameId, ...character }),
  });
  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    throw new Error(e.error || res.statusText);
  }
  return res.json();
}

export async function playTurn(gameId, choiceIndex) {
  const res = await fetch(`${API}/game/turn`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ gameId, choiceIndex }),
  });
  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    throw new Error(e.error || res.statusText);
  }
  return res.json();
}

export async function playCustom(gameId, customText, options = {}) {
  const body = { gameId, customText: customText.trim() };
  if (options.subscriptionActive === true) body.subscriptionActive = true;
  const uid = getStoredUserId();
  if (uid) body.userId = uid;
  const res = await fetch(`${API}/game/custom`, {
    method: 'POST',
    headers: apiHeaders(),
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    throw new Error(e.error || res.statusText);
  }
  return res.json();
}

export async function ageGame(gameId) {
  const res = await fetch(`${API}/game/age`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ gameId }),
  });
  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    throw new Error(e.error || res.statusText);
  }
  return res.json();
}

/** Watch-ad bonus: type 'stats' (+5 each) or 'money' (+$500). Cooldown 10 min. When live, show ad first then call this. */
export async function claimAdBonus(gameId, type = 'stats') {
  const res = await fetch(`${API}/game/${gameId}/bonus`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: type === 'money' ? 'money' : 'stats' }),
  });
  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    throw new Error(e.error || res.statusText);
  }
  return res.json();
}

export async function getCemetery() {
  const res = await fetch(`${API}/cemetery`);
  if (!res.ok) throw new Error('Failed to load cemetery');
  return res.json();
}

/** Record a purchase (expansion or subscription). Call after payment verification. */
export async function recordPurchase(body = {}) {
  const payload = { ...body };
  const uid = getStoredUserId();
  if (uid) payload.userId = uid;
  const res = await fetch(`${API}/me/purchases`, {
    method: 'POST',
    headers: apiHeaders(),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    throw new Error(e.error || res.statusText);
  }
  return res.json();
}
