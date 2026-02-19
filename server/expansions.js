/**
 * Paid expansion registry. $1.99 each. Content is gated per game.
 */
export const EXPANSION_IDS = [
  'supernatural',
  'superhero',
  'space',
  'royalty',
  'apocalypse',
  'timetravel',
  'crime',
  'fantasy',
];

const PRICE = 1.99;

export const EXPANSION_META = [
  { id: 'supernatural', displayName: 'Supernatural', price: PRICE, description: 'Become a vampire, werewolf, ghost, or witch—or hunt them.' },
  { id: 'superhero', displayName: 'Superhero', price: PRICE, description: 'Become a hero or villain via accident, experiment, or drug.' },
  { id: 'space', displayName: 'Space', price: PRICE, description: 'Colonist, astronaut, or diplomat in a spacefaring era.' },
  { id: 'royalty', displayName: 'Royalty', price: PRICE, description: 'Rise through nobility to knight, noble, or monarch.' },
  { id: 'apocalypse', displayName: 'Apocalypse', price: PRICE, description: 'Survive outbreak, rebuild, or lead in a broken world.' },
  { id: 'timetravel', displayName: 'Time Travel', price: PRICE, description: 'Jump eras and timelines; meet other selves.' },
  { id: 'crime', displayName: 'Crime Empire', price: PRICE, description: 'Build from street crew to crime lord.' },
  { id: 'fantasy', displayName: 'Fantasy', price: PRICE, description: 'Mage, dragon, fae, or warrior in a mythical world.' },
];

const ALLOWED = new Set(EXPANSION_IDS);

/**
 * Returns only IDs that are in EXPANSION_IDS. Dedupes. Use for req.body.expansions and loadFromDisk.
 */
export function validateExpansions(ids) {
  if (!Array.isArray(ids)) return [];
  return [...new Set(ids.filter((id) => typeof id === 'string' && ALLOWED.has(id)))];
}
