import { useState, useEffect } from 'react';

export default function ConsentBanner({ onChange, privacyHref }) {
  const [consent, setConsent] = useState(() => {
    try {
      return localStorage.getItem('ad_consent') || null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (onChange) onChange(consent);
  }, [consent, onChange]);

  if (consent) return null;

  const accept = (mode) => {
    try {
      localStorage.setItem('ad_consent', mode);
      setConsent(mode);
    } catch {}
  };

  return (
    <div style={{
      position: 'fixed',
      bottom: 12,
      left: '50%',
      transform: 'translateX(-50%)',
      background: 'var(--surface)',
      border: '1px solid rgba(255,255,255,0.06)',
      padding: '0.75rem 1rem',
      borderRadius: 10,
      boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
      zIndex: 1000,
      maxWidth: '92%',
      display: 'flex',
      gap: '0.5rem',
      alignItems: 'center',
    }}>
      <div style={{ fontSize: '0.95rem', color: 'var(--muted)' }}>
        We use ads to support the game. Allow personalized ads for the best experience, or choose non-personalized ads. You can change this later in settings.
        {privacyHref && (
          <> <a href={privacyHref} style={{ color: 'var(--accent)', textDecoration: 'underline' }}>Privacy policy</a></>
        )}
      </div>
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button className="new-life-btn" onClick={() => accept('personalized')}>Personalized</button>
        <button className="new-life-btn btn-secondary" onClick={() => accept('non_personalized')}>Non-personalized</button>
        <button className="choice-btn" onClick={() => accept('denied')}>Decline</button>
      </div>
    </div>
  );
}

