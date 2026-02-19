import { describe, it, expect, beforeEach } from 'vitest';
import { createGame, getGame, applyDeltas, appendEvent, updateGame } from './gameStore.js';

describe('gameStore', () => {
  let gameId;

  beforeEach(() => {
    const game = createGame();
    gameId = game.id;
  });

  it('creates a game with default state', () => {
    const game = getGame(gameId);
    expect(game).toBeTruthy();
    expect(game.id).toBe(gameId);
    expect(game.age).toBe(0);
    expect(game.money).toBe(0);
    expect(game.stats).toEqual({ health: 80, happiness: 70, smarts: 50, looks: 50 });
    expect(game.choices).toEqual([]);
    expect(game.parents).toBeNull();
    expect(game.character).toBeNull();
    expect(game.spouse).toBeNull();
    expect(game.children).toEqual([]);
    expect(game.friends).toEqual([]);
  });

  it('returns null for unknown game id', () => {
    expect(getGame('nonexistent')).toBeNull();
  });

  it('applyDeltas updates stats correctly', () => {
    applyDeltas(gameId, { health: -10, happiness: 5 }, 100);
    const game = getGame(gameId);
    expect(game.stats.health).toBe(70);
    expect(game.stats.happiness).toBe(75);
    expect(game.money).toBe(100);
  });

  it('applyDeltas clamps stats between 0 and 100', () => {
    applyDeltas(gameId, { health: -200, happiness: 500 }, 0);
    const game = getGame(gameId);
    expect(game.stats.health).toBe(0);
    expect(game.stats.happiness).toBe(100);
  });

  it('applyDeltas keeps money non-negative', () => {
    applyDeltas(gameId, {}, -500);
    const game = getGame(gameId);
    expect(game.money).toBe(0);
  });

  it('appendEvent adds to recentEvents', () => {
    appendEvent(gameId, 'Event 1');
    appendEvent(gameId, 'Event 2');
    const game = getGame(gameId);
    expect(game.recentEvents).toEqual(['Event 1', 'Event 2']);
  });

  it('appendEvent limits recentEvents to 10', () => {
    for (let i = 0; i < 12; i++) appendEvent(gameId, `Event ${i}`);
    const game = getGame(gameId);
    expect(game.recentEvents).toHaveLength(10);
    expect(game.recentEvents[0]).toBe('Event 2');
  });

  it('updateGame applies updates', () => {
    updateGame(gameId, { age: 5, job: 'Student' });
    const game = getGame(gameId);
    expect(game.age).toBe(5);
    expect(game.job).toBe('Student');
  });
});
