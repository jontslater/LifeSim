export default function Cemetery({ records, onBack, onNewLife }) {
  return (
    <section className="cemetery">
      <h2 style={{ marginBottom: '0.5rem', fontWeight: 700 }}>Cemetery</h2>
      <p className="card-desc" style={{ marginBottom: '1rem' }}>
        Past lives that have ended.
      </p>
      {records.length === 0 ? (
        <p style={{ color: 'var(--muted)' }}>No lives in the cemetery yet.</p>
      ) : (
        <ul className="cemetery-list">
          {records.map((r) => (
            <li key={r.id} className="cemetery-item">
              <strong>{r.characterName}</strong>
              <span className="meta"> – Age {r.age} – {r.deathReason}</span>
              {r.job && <span className="meta"> • {r.job}</span>}
            </li>
          ))}
        </ul>
      )}
      <div style={{ marginTop: '1.5rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <button className="new-life-btn" onClick={onNewLife}>
          New Life
        </button>
        <button className="new-life-btn btn-secondary" onClick={onBack}>
          Back
        </button>
      </div>
    </section>
  );
}
