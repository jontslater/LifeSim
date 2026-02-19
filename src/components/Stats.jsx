const ACHIEVEMENT_NAMES = { first_job: 'First Job', married: 'Married', millionaire: 'Millionaire', centenarian: 'Lived to 100', parent: 'Parent', educated: 'Educated' };

const CHOICES_PER_YEAR = 8;

export default function Stats({ age, money, stats, character, spouse, children, friends, pets, job, salary, education, assets, healthConditions, inPrison, prisonYearsLeft, achievements, interests = [], traits = [], currentGoal, lifeChapterSummary, turnsThisYear = 0, season = '' }) {
  const s = stats || {};
  const fullName = character?.firstName && character?.lastName
    ? `${character.firstName} ${character.lastName}`
    : character?.firstName || null;
  const hasRelationships = spouse || (children?.length > 0) || (friends?.length > 0) || (pets?.length > 0);
  const petNames = pets?.map((p) => (typeof p === 'object' ? p.name : p)).join(', ');
  const bars = [
    { key: 'health', label: 'Health', value: s.health ?? 0, color: 'var(--stat-health)' },
    { key: 'happiness', label: 'Happiness', value: s.happiness ?? 0, color: 'var(--stat-happiness)' },
    { key: 'smarts', label: 'Smarts', value: s.smarts ?? 0, color: 'var(--stat-smarts)' },
    { key: 'looks', label: 'Looks', value: s.looks ?? 0, color: 'var(--stat-looks)' },
  ];

  return (
    <section className="stats" aria-label="Character stats">
      {fullName && (
        <div className="stats-name" style={{ marginBottom: '0.5rem', fontWeight: 600 }}>
          {fullName}
        </div>
      )}
      <div className="stats-row">
        <span className="stat-age" title="Actions this year (8 actions = next birthday)">
          Age: {Number(age) || 0} ({Number(turnsThisYear) || 0}/{CHOICES_PER_YEAR})
        </span>
        <span className="stat-money">${Number(money ?? 0).toLocaleString()}</span>
      </div>
      {season && (
        <div style={{ fontSize: '0.8rem', color: 'var(--muted)', marginTop: '0.25rem' }}>
          {season}
        </div>
      )}
      {(job || education) && (
        <div className="stats-career" style={{ marginTop: '0.5rem', fontSize: '0.85rem', color: 'var(--muted)' }}>
          {job && <div>Job: {job}{salary ? ` ($${salary.toLocaleString()}/mo)` : ''}</div>}
          {education && <div>Education: {education}</div>}
        </div>
      )}
      {hasRelationships && (
        <div className="stats-relationships" style={{ marginTop: '0.5rem', fontSize: '0.85rem', color: 'var(--muted)' }}>
          {spouse && <div>Spouse: {spouse}</div>}
          {children?.length > 0 && <div>Children: {children.join(', ')}</div>}
          {friends?.length > 0 && <div>Friends: {friends.join(', ')}</div>}
          {petNames && <div>Pets: {petNames}</div>}
        </div>
      )}
      {(assets?.houses?.length > 0 || assets?.cars?.length > 0) && (
        <div className="stats-assets" style={{ marginTop: '0.5rem', fontSize: '0.85rem', color: 'var(--muted)' }}>
          {assets.houses?.length > 0 && <div>Houses: {assets.houses.map((h) => (typeof h === 'object' ? h.name : h)).join(', ')}</div>}
          {assets.cars?.length > 0 && <div>Cars: {assets.cars.map((c) => (typeof c === 'object' ? c.name : c)).join(', ')}</div>}
        </div>
      )}
      {healthConditions?.length > 0 && (
        <div style={{ marginTop: '0.5rem', fontSize: '0.85rem', color: 'var(--danger)' }}>
          Conditions: {healthConditions.join(', ')}
        </div>
      )}
      {inPrison && (
        <div style={{ marginTop: '0.5rem', fontSize: '0.85rem', color: 'var(--danger)' }}>
          In prison: {prisonYearsLeft ?? 0} years left
        </div>
      )}
      {achievements?.length > 0 && (
        <div style={{ marginTop: '0.5rem', fontSize: '0.8rem', color: 'var(--accent)' }}>
          {achievements.map((a) => ACHIEVEMENT_NAMES[a] || a).join(' • ')}
        </div>
      )}
      {(interests?.length > 0 || traits?.length > 0) && (
        <div style={{ marginTop: '0.5rem', fontSize: '0.85rem', color: 'var(--muted)' }}>
          {interests?.length > 0 && (
            <div>Interests: {interests.map((i) => i.charAt(0).toUpperCase() + i.slice(1)).join(', ')}</div>
          )}
          {traits?.length > 0 && (
            <div>Traits: {traits.map((t) => t.charAt(0).toUpperCase() + t.slice(1)).join(', ')}</div>
          )}
          <div style={{ marginTop: '0.25rem', fontSize: '0.75rem', opacity: 0.9 }}>These shape your opportunities and story.</div>
        </div>
      )}
      {currentGoal && (
        <div style={{ marginTop: '0.5rem', fontSize: '0.85rem', color: 'var(--accent)' }}>
          Current direction: {currentGoal}
        </div>
      )}
      {lifeChapterSummary && (
        <div style={{ marginTop: '0.5rem', fontSize: '0.8rem', color: 'var(--muted)', fontStyle: 'italic' }}>
          Recent chapter: {lifeChapterSummary}
        </div>
      )}
      <div className="stat-bars">
        {bars.map(({ key, label, value, color }) => (
          <div key={key} className="stat-bar-wrap">
            <span className="stat-label">{label}</span>
            <div className="stat-bar" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
              <div className="stat-fill" style={{ width: `${Math.min(100, Math.max(0, value))}%`, backgroundColor: color }} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
