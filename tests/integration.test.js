/**
 * Integration test: full game flow (choices and progression).
 * Requires OPENAI_API_KEY in .env. Starts the server automatically.
 * Run with: npm run test:integration
 */
import 'dotenv/config';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.TEST_PORT || '3002';
const API_BASE = `http://localhost:${PORT}`;
const hasApiKey = !!process.env.OPENAI_API_KEY;
const shouldStartServer = process.env.SKIP_SERVER_START !== '1';

let serverProcess;

async function waitForServer(maxAttempts = 60) {
  for (let i = 0; i < maxAttempts; i++) {
    try {
      const res = await fetch(`${API_BASE}/api/health`);
      if (res.ok) return true;
    } catch (_) {}
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error(`Server did not start in 60s. Is port ${PORT} free?`);
}

async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || res.statusText);
  return data;
}

async function apiStatus(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

describe.skipIf(!hasApiKey)('Game integration (choices and progression)', () => {
  beforeAll(async () => {
    if (shouldStartServer) {
      const projectRoot = path.join(__dirname, '..');
      serverProcess = spawn('node', ['server/index.js'], {
        cwd: projectRoot,
        stdio: ['ignore', 'pipe', 'pipe'],
        env: { ...process.env, PORT },
        shell: true,
      });
      serverProcess.stderr?.on('data', (d) => console.error('[server]', d.toString()));
    }
    await waitForServer();
  }, 90000);

  afterAll(() => {
    if (serverProcess) serverProcess.kill();
  });

  it('completes full flow: start -> character -> choices -> progression', async () => {
    // 1. Start game (birth)
    const birth = await api('/api/game/start', { method: 'POST', body: '{}' });
    expect(birth.id).toBeTruthy();
    expect(birth.narrative).toBeTruthy();
    expect(birth.narrative.length).toBeGreaterThan(20);
    expect(birth.parents).toBeTruthy();
    expect(birth.parents.motherName).toBeTruthy();
    expect(birth.parents.fatherName).toBeTruthy();
    expect(birth.parents.lastName).toBeTruthy();
    expect(birth.choices).toEqual([]);
    expect(birth.age).toBe(0);

    const gameId = birth.id;

    // 2. Submit character
    const afterChar = await api('/api/game/character', {
      method: 'POST',
      body: JSON.stringify({
        gameId,
        firstName: 'TestPlayer',
        race: 'White',
        hairColor: 'brown',
        eyeColor: 'blue',
        gender: 'male',
      }),
    });
    expect(afterChar.character).toBeTruthy();
    expect(afterChar.character.firstName).toBe('TestPlayer');
    expect(afterChar.character.lastName).toBe(birth.parents.lastName);
    expect(afterChar.choices).toHaveLength(4);
    expect(afterChar.narrative).toBeTruthy();
    expect(birth.parents.lastName).toBeTruthy();

    // 3. Play first turn
    const choice0 = afterChar.choices[0];
    expect(typeof choice0).toBe('string');
    expect(choice0.length).toBeGreaterThan(0);
    expect(choice0).not.toBe('[object Object]');

    const afterTurn1 = await api('/api/game/turn', {
      method: 'POST',
      body: JSON.stringify({ gameId, choiceIndex: 0 }),
    });
    expect(afterTurn1.age).toBe(0);
    expect(afterTurn1.turnsThisYear).toBe(1);
    expect(afterTurn1.narrative).toBeTruthy();
    expect(afterTurn1.choices).toHaveLength(4);
    expect(afterTurn1.stats).toBeTruthy();
    expect(afterTurn1.stats.health).toBeGreaterThanOrEqual(0);
    expect(afterTurn1.stats.health).toBeLessThanOrEqual(100);

    // 4. Play second turn
    const afterTurn2 = await api('/api/game/turn', {
      method: 'POST',
      body: JSON.stringify({ gameId, choiceIndex: 1 }),
    });
    expect(afterTurn2.age).toBe(0);
    expect(afterTurn2.turnsThisYear).toBe(2);
    expect(afterTurn2.choices).toHaveLength(4);
    afterTurn2.choices.forEach((c) => {
      expect(typeof c).toBe('string');
      expect(c).not.toBe('[object Object]');
    });

    // 5. Verify choices are contextual (not generic)
    const genericChoices = ['Continue', 'Do something else', 'Rest', 'Explore'];
    const hasNonGeneric = afterTurn2.choices.some(
      (c) => !genericChoices.includes(c) && c.length > 3
    );
    expect(hasNonGeneric).toBe(true);

    // 6. Resume game (GET)
    const resumed = await api(`/api/game/${gameId}`);
    expect(resumed.id).toBe(gameId);
    expect(resumed.age).toBe(0);
    expect(resumed.turnsThisYear).toBe(2);
    expect(resumed.character.firstName).toBe('TestPlayer');

    // 7. Play 6 more turns to reach 8 total; age should become 1
    for (let i = 0; i < 6; i++) {
      await api('/api/game/turn', {
        method: 'POST',
        body: JSON.stringify({ gameId, choiceIndex: i % 4 }),
      });
    }
    const after8Turns = await api(`/api/game/${gameId}`);
    expect(after8Turns.age).toBe(1);
    expect(after8Turns.turnsThisYear).toBe(0);
  }, 60000);

  it('full life cycle: aging, outputs, and season progression', async () => {
    // 1. Start and create character
    const birth = await api('/api/game/start', { method: 'POST', body: '{}' });
    const gameId = birth.id;

    await api('/api/game/character', {
      method: 'POST',
      body: JSON.stringify({
        gameId,
        firstName: 'LifeCycle',
        race: 'White',
        hairColor: 'black',
        eyeColor: 'brown',
        gender: 'female',
      }),
    });

    // 2. Play 24 turns (3 full years) and verify aging
    const ageCheckpoints = [0, 1, 2, 3];
    const turnsPerYear = 8;

    for (let turn = 0; turn < 24; turn++) {
      const res = await api('/api/game/turn', {
        method: 'POST',
        body: JSON.stringify({ gameId, choiceIndex: turn % 4 }),
      });

      // Outputs: narrative and choices must be valid
      expect(res.narrative).toBeTruthy();
      expect(res.narrative.length).toBeGreaterThan(10);
      expect(res.choices).toHaveLength(4);
      res.choices.forEach((c) => {
        expect(typeof c).toBe('string');
        expect(c).not.toBe('[object Object]');
        expect(c.length).toBeGreaterThan(0);
      });

      // Season should be present
      expect(res.season).toBeTruthy();
      expect(['Winter', 'Spring', 'Summer', 'Fall']).toContain(res.season);

      // Stats within bounds
      expect(res.stats.health).toBeGreaterThanOrEqual(0);
      expect(res.stats.health).toBeLessThanOrEqual(100);
      expect(res.stats.happiness).toBeGreaterThanOrEqual(0);
      expect(res.stats.happiness).toBeLessThanOrEqual(100);

      // Aging: after turn 7, age=1; after turn 15, age=2; after turn 23, age=3
      const expectedAge = Math.floor((turn + 1) / turnsPerYear);
      expect(res.age).toBe(expectedAge);
      expect(res.turnsThisYear).toBe((turn + 1) % turnsPerYear);
    }

    const final = await api(`/api/game/${gameId}`);
    expect(final.age).toBe(3);
    expect(final.turnsThisYear).toBe(0);
  }, 90000);

  it('Age button advances year and resets turnsThisYear', async () => {
    const birth = await api('/api/game/start', { method: 'POST', body: '{}' });
    const gameId = birth.id;

    await api('/api/game/character', {
      method: 'POST',
      body: JSON.stringify({
        gameId,
        firstName: 'AgeTest',
        race: 'Asian',
        hairColor: 'black',
        eyeColor: 'brown',
        gender: 'male',
      }),
    });

    // 3 turns in (age still 0)
    for (let i = 0; i < 3; i++) {
      await api('/api/game/turn', {
        method: 'POST',
        body: JSON.stringify({ gameId, choiceIndex: 0 }),
      });
    }
    const beforeAge = await api(`/api/game/${gameId}`);
    expect(beforeAge.age).toBe(0);
    expect(beforeAge.turnsThisYear).toBe(3);

    // Click Age button
    const afterAge = await api('/api/game/age', {
      method: 'POST',
      body: JSON.stringify({ gameId }),
    });
    expect(afterAge.age).toBe(1);
    expect(afterAge.turnsThisYear).toBe(0);
    expect(afterAge.narrative).toBeTruthy();
    expect(afterAge.choices).toHaveLength(4);
  }, 30000);

  it('bonus cooldown: second request within 10 min returns 429', async () => {
    const birth = await api('/api/game/start', { method: 'POST', body: '{}' });
    const gameId = birth.id;
    await api('/api/game/character', {
      method: 'POST',
      body: JSON.stringify({
        gameId,
        firstName: 'Bonus',
        race: 'White',
        hairColor: 'brown',
        eyeColor: 'blue',
        gender: 'male',
      }),
    });
    const first = await api(`/api/game/${gameId}/bonus`, {
      method: 'POST',
      body: JSON.stringify({ type: 'stats' }),
    });
    expect(first.stats).toBeTruthy();
    const { status, data } = await apiStatus(`/api/game/${gameId}/bonus`, {
      method: 'POST',
      body: JSON.stringify({ type: 'stats' }),
    });
    expect(status).toBe(429);
    expect(data.error).toBeTruthy();
    expect(data.nextBonusAt).toBeTruthy();
  }, 15000);

  it('expansion filtering at start: only owned expansions applied', async () => {
    const meRes = await fetch(`${API_BASE}/api/me`, { headers: { 'Content-Type': 'application/json' } });
    const me = await meRes.json();
    const userId = me.userId;
    expect(userId).toBeTruthy();
    await api('/api/me/purchases', {
      method: 'POST',
      headers: { 'X-User-Id': userId },
      body: JSON.stringify({ expansionId: 'supernatural' }),
    });
    const startRes = await fetch(`${API_BASE}/api/game/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-User-Id': userId },
      body: JSON.stringify({ expansions: ['supernatural', 'space', 'royalty'] }),
    });
    const game = await startRes.json();
    expect(game.id).toBeTruthy();
    expect(Array.isArray(game.expansions)).toBe(true);
    expect(game.expansions).toContain('supernatural');
    expect(game.expansions).not.toContain('space');
    expect(game.expansions).not.toContain('royalty');
  }, 10000);
});

describe.skipIf(!hasApiKey || process.env.REQUIRE_SUBSCRIPTION_FOR_CUSTOM !== 'true')(
  'Subscription-required custom (run with REQUIRE_SUBSCRIPTION_FOR_CUSTOM=true)',
  () => {
    beforeAll(async () => {
      if (shouldStartServer && !serverProcess) {
        const projectRoot = path.join(__dirname, '..');
        serverProcess = spawn('node', ['server/index.js'], {
          cwd: projectRoot,
          stdio: ['ignore', 'pipe', 'pipe'],
          env: { ...process.env, PORT, REQUIRE_SUBSCRIPTION_FOR_CUSTOM: 'true' },
          shell: true,
        });
        serverProcess.stderr?.on('data', (d) => console.error('[server]', d.toString()));
      }
      await waitForServer();
    }, 90000);

    it('custom without subscription returns 403 when REQUIRE_SUBSCRIPTION_FOR_CUSTOM=true', async () => {
      const birth = await api('/api/game/start', { method: 'POST', body: '{}' });
      const gameId = birth.id;
      await api('/api/game/character', {
        method: 'POST',
        body: JSON.stringify({
          gameId,
          firstName: 'Sub',
          race: 'White',
          hairColor: 'brown',
          eyeColor: 'blue',
          gender: 'female',
        }),
      });
      const { status, data } = await apiStatus('/api/game/custom', {
        method: 'POST',
        body: JSON.stringify({ gameId, customText: 'Go to the park' }),
      });
      expect(status).toBe(403);
      expect(data.code).toBe('SUBSCRIPTION_REQUIRED');
      expect(data.error).toMatch(/subscription/i);
    }, 15000);
  }
);
