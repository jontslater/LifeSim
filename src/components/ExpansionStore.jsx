import { useState, useEffect } from 'react';
import { getExpansions, recordPurchase } from '../api';

const OWNED_EXPANSIONS_KEY = 'lifesim_expansions';

/** Fallback list when server is unreachable (must match server/expansions.js) */
const FALLBACK_EXPANSIONS = [
  { id: 'supernatural', displayName: 'Supernatural', price: 1.99, description: 'Become a vampire, werewolf, ghost, or witch—or hunt them.' },
  { id: 'superhero', displayName: 'Superhero', price: 1.99, description: 'Become a hero or villain via accident, experiment, or drug.' },
  { id: 'space', displayName: 'Space', price: 1.99, description: 'Colonist, astronaut, or diplomat in a spacefaring era.' },
  { id: 'royalty', displayName: 'Royalty', price: 1.99, description: 'Rise through nobility to knight, noble, or monarch.' },
  { id: 'apocalypse', displayName: 'Apocalypse', price: 1.99, description: 'Survive outbreak, rebuild, or lead in a broken world.' },
  { id: 'timetravel', displayName: 'Time Travel', price: 1.99, description: 'Jump eras and timelines; meet other selves.' },
  { id: 'crime', displayName: 'Crime Empire', price: 1.99, description: 'Build from street crew to crime lord.' },
  { id: 'fantasy', displayName: 'Fantasy', price: 1.99, description: 'Mage, dragon, fae, or warrior in a mythical world.' },
];

export default function ExpansionStore({ onBack, onNewLife, ownedExpansions, onPurchaseRecorded }) {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [serverUnreachable, setServerUnreachable] = useState(false);
  const [owned, setOwned] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(OWNED_EXPANSIONS_KEY) || '[]');
    } catch {
      return [];
    }
  });
  const effectiveOwned = Array.isArray(ownedExpansions) ? ownedExpansions : owned;

  useEffect(() => {
    getExpansions()
      .then((data) => {
        setList(Array.isArray(data) ? data : FALLBACK_EXPANSIONS);
        setServerUnreachable(false);
      })
      .catch(() => {
        setList(FALLBACK_EXPANSIONS);
        setServerUnreachable(true);
        setError(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const addOwned = async (id) => {
    if (effectiveOwned.includes(id)) return;
    setError(null);
    try {
      await recordPurchase({ expansionId: id });
      onPurchaseRecorded?.();
      if (!ownedExpansions) {
        const next = [...owned, id];
        setOwned(next);
        try {
          localStorage.setItem(OWNED_EXPANSIONS_KEY, JSON.stringify(next));
        } catch {}
      }
    } catch (e) {
      setError(e?.message || 'Failed to record purchase');
    }
  };

  const removeOwned = (id) => {
    if (Array.isArray(ownedExpansions)) return;
    const next = owned.filter((x) => x !== id);
    setOwned(next);
    try {
      localStorage.setItem(OWNED_EXPANSIONS_KEY, JSON.stringify(next));
    } catch {}
  };

  const handleNewLifeWithOwned = () => {
    onNewLife(effectiveOwned);
  };

  if (loading) return <p style={{ color: 'var(--muted)' }}>Loading store…</p>;
  if (error && !list.length) return <p className="error">{error}</p>;

  return (
    <>
      {serverUnreachable && (
        <p className="error" style={{ marginBottom: '1rem' }}>
          Could not reach the game server. Showing a cached list. Run <code style={{ fontSize: '0.85em' }}>npm run dev</code> so both client and server are running.
        </p>
      )}
      <p className="card-desc" style={{ marginBottom: '1rem' }}>
        Unlock expansion themes for new lives. Use &quot;Unlock&quot; to add packs to your list for the next New Life.
      </p>
      <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
        {list.map((exp) => (
          <li key={exp.id} className="store-item">
            <div className="card-title">{exp.displayName}</div>
            <div className="card-desc">{exp.description}</div>
            <div style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--success)', marginBottom: '0.5rem' }}>
              ${Number(exp.price).toFixed(2)}
            </div>
            <button
              type="button"
              className="choice-btn"
              onClick={() => (effectiveOwned.includes(exp.id) ? removeOwned(exp.id) : addOwned(exp.id))}
              style={effectiveOwned.includes(exp.id) ? { opacity: 0.85 } : {}}
            >
              {effectiveOwned.includes(exp.id) ? '✓ Unlocked (click to remove)' : 'Unlock'}
            </button>
          </li>
        ))}
      </ul>
      <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <button type="button" className="new-life-btn btn-secondary" onClick={onBack}>
          Back
        </button>
        <button type="button" className="new-life-btn" onClick={handleNewLifeWithOwned}>
          New Life with selected expansions
        </button>
      </div>
    </>
  );
}
