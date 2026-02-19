import { useState, useEffect } from 'react';
import { getExpansions, setGameExpansions } from '../api';
import { track, events } from '../lib/analytics';

const OWNED_EXPANSIONS_KEY = 'lifesim_expansions';

const FALLBACK_CATALOG = [
  { id: 'supernatural', displayName: 'Supernatural', price: 1.99, description: 'Become a vampire, werewolf, ghost, or witch—or hunt them.' },
  { id: 'superhero', displayName: 'Superhero', price: 1.99, description: 'Become a hero or villain via accident, experiment, or drug.' },
  { id: 'space', displayName: 'Space', price: 1.99, description: 'Colonist, astronaut, or diplomat in a spacefaring era.' },
  { id: 'royalty', displayName: 'Royalty', price: 1.99, description: 'Rise through nobility to knight, noble, or monarch.' },
  { id: 'apocalypse', displayName: 'Apocalypse', price: 1.99, description: 'Survive outbreak, rebuild, or lead in a broken world.' },
  { id: 'timetravel', displayName: 'Time Travel', price: 1.99, description: 'Jump eras and timelines; meet other selves.' },
  { id: 'crime', displayName: 'Crime Empire', price: 1.99, description: 'Build from street crew to crime lord.' },
  { id: 'fantasy', displayName: 'Fantasy', price: 1.99, description: 'Mage, dragon, fae, or warrior in a mythical world.' },
];

export default function ExpansionSelection({ game, onContinue, loading, setLoading, setError, ownedExpansions }) {
  const [catalog, setCatalog] = useState([]);
  const [owned, setOwned] = useState([]);
  const [selected, setSelected] = useState([]);
  const [ready, setReady] = useState(false);
  const effectiveOwned = Array.isArray(ownedExpansions) ? ownedExpansions : owned;

  useEffect(() => {
    if (Array.isArray(ownedExpansions)) {
      setOwned(ownedExpansions);
    } else {
      try {
        const ownedIds = JSON.parse(localStorage.getItem(OWNED_EXPANSIONS_KEY) || '[]');
        setOwned(Array.isArray(ownedIds) ? ownedIds : []);
      } catch {
        setOwned([]);
      }
    }
    let mounted = true;
    getExpansions()
      .then((list) => {
        if (mounted) setCatalog(Array.isArray(list) && list.length ? list : FALLBACK_CATALOG);
      })
      .catch(() => {
        if (mounted) setCatalog(FALLBACK_CATALOG);
      })
      .finally(() => {
        if (mounted) setReady(true);
      });
    return () => { mounted = false; };
  }, [ownedExpansions]);

  useEffect(() => {
    if (!game?.expansions || !effectiveOwned.length) return;
    const current = game.expansions.filter((id) => effectiveOwned.includes(id));
    setSelected((prev) => (prev.length === 0 ? current : prev));
  }, [game?.expansions, effectiveOwned]);

  const toggle = (id) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleContinue = async () => {
    if (!game?.id || loading) return;
    setError(null);
    setLoading(true);
    try {
      const data = await setGameExpansions(game.id, selected);
      track(events.expansion_selected, { count: selected.length });
      onContinue(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const ownedCatalog = catalog.filter((exp) => effectiveOwned.includes(exp.id));

  return (
    <section className="card" style={{ marginBottom: '1rem' }}>
      <h2 style={{ fontSize: '1.25rem', marginBottom: '0.5rem', fontWeight: 700 }}>Enable expansion packs</h2>
      <p className="card-desc" style={{ marginBottom: '1rem' }}>
        Turn on the expansion packs you&apos;ve purchased for this life. You can enable multiple at once.
      </p>
      {!ready ? (
        <p style={{ color: 'var(--muted)' }}>Loading…</p>
      ) : ownedCatalog.length === 0 ? (
        <p className="card-desc" style={{ marginBottom: '1rem' }}>
          You don&apos;t have any expansion packs yet. Visit the Store to get some, or continue with the base game.
        </p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 1rem' }}>
          {ownedCatalog.map((exp) => (
            <li key={exp.id} className="expansion-select-item">
              <input
                type="checkbox"
                id={`exp-${exp.id}`}
                checked={selected.includes(exp.id)}
                onChange={() => toggle(exp.id)}
                disabled={loading}
              />
              <label htmlFor={`exp-${exp.id}`}>
                <strong className="card-title" style={{ display: 'block' }}>{exp.displayName}</strong>
                <span className="card-desc" style={{ display: 'block' }}>{exp.description}</span>
              </label>
            </li>
          ))}
        </ul>
      )}
      <button type="button" className="new-life-btn" onClick={handleContinue} disabled={loading}>
        {loading ? 'Saving…' : 'Continue'}
      </button>
    </section>
  );
}
