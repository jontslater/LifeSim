export default function DeathScreen({ game, onNewLife, onViewCemetery }) {
  const name = game?.character?.firstName && game?.character?.lastName
    ? `${game.character.firstName} ${game.character.lastName}`
    : game?.character?.firstName || 'Unknown';

  return (
    <section className="death-screen">
      <h2>You have died</h2>
      <p style={{ margin: 0, fontSize: '1.1rem' }}>{name} lived to age {game?.age ?? 0}.</p>
      <p style={{ margin: '0.5rem 0', color: 'var(--muted)' }}>Cause: {game?.deathReason || 'Unknown'}</p>
      {game?.narrative && <p style={{ marginTop: '1rem', fontStyle: 'italic', color: 'var(--muted)' }}>{game.narrative}</p>}
      <div style={{ marginTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <button className="new-life-btn" onClick={onNewLife}>
          New Life
        </button>
        <button className="new-life-btn btn-secondary" onClick={onViewCemetery}>
          View Cemetery
        </button>
      </div>
    </section>
  );
}
