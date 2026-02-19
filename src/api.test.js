import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { startGame, playTurn, submitCharacter, getGame } from './api.js';

describe('api', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    global.fetch = vi.fn();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('startGame calls POST /api/game/start', async () => {
    global.fetch.mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ id: '123' }) });
    const result = await startGame();
    expect(global.fetch).toHaveBeenCalledWith('/api/game/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
    expect(result.id).toBe('123');
  });

  it('startGame throws on error', async () => {
    global.fetch.mockResolvedValueOnce({ ok: false, json: () => Promise.resolve({ error: 'API Error' }) });
    await expect(startGame()).rejects.toThrow('API Error');
  });

  it('playTurn calls POST /api/game/turn with gameId and choiceIndex', async () => {
    global.fetch.mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ narrative: 'Ok' }) });
    await playTurn('game-1', 2);
    expect(global.fetch).toHaveBeenCalledWith('/api/game/turn', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ gameId: 'game-1', choiceIndex: 2 }),
    });
  });

  it('submitCharacter sends character data', async () => {
    global.fetch.mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ choices: [] }) });
    await submitCharacter('game-1', {
      firstName: 'Alex',
      race: 'White',
      hairColor: 'brown',
      eyeColor: 'blue',
      gender: 'male',
    });
    expect(global.fetch).toHaveBeenCalledWith('/api/game/character', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        gameId: 'game-1',
        firstName: 'Alex',
        race: 'White',
        hairColor: 'brown',
        eyeColor: 'blue',
        gender: 'male',
      }),
    });
  });

  it('getGame fetches game by id', async () => {
    global.fetch.mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ id: 'game-1', age: 5 }) });
    const result = await getGame('game-1');
    expect(global.fetch).toHaveBeenCalledWith('/api/game/game-1');
    expect(result.id).toBe('game-1');
    expect(result.age).toBe(5);
  });

  it('getGame returns null on 404', async () => {
    global.fetch.mockResolvedValueOnce({ ok: false });
    const result = await getGame('nonexistent');
    expect(result).toBeNull();
  });
});
