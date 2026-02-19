/**
 * Privacy policy page. Linked from footer and consent banner.
 */
export default function PrivacyPage({ onBack }) {
  return (
    <>
      <header className="app-header">
        <img src="/logo.png" alt="Life Unbound" className="app-logo" />
      </header>
      <main className="card" style={{ maxWidth: '42rem', margin: '0 auto 2rem', padding: '1.5rem', textAlign: 'left' }}>
        <h1 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>Privacy Policy</h1>
        <p style={{ color: 'var(--muted)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
          Life Unbound. Last updated: 2025.
        </p>
        <section style={{ marginBottom: '1.25rem' }}>
          <h2 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>Overview</h2>
          <p style={{ color: 'var(--muted)', lineHeight: 1.6 }}>
            Life Unbound (&quot;we&quot;, &quot;us&quot;, &quot;our&quot;) values your privacy. This document explains what data we collect, why we collect it, and how we use it — including ad partners.
          </p>
        </section>
        <section style={{ marginBottom: '1.25rem' }}>
          <h2 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>Data we collect</h2>
          <ul style={{ color: 'var(--muted)', lineHeight: 1.7, paddingLeft: '1.25rem' }}>
            <li>Game play data: in-game choices, character state, achievements, and events necessary to run the game and provide narrative.</li>
            <li>Device / usage data: basic analytics (page views, session length) to monitor performance and improve the experience.</li>
            <li>Cookies and localStorage: used to store game progress and ad-consent preferences.</li>
          </ul>
        </section>
        <section style={{ marginBottom: '1.25rem' }}>
          <h2 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>Ads and third-party partners</h2>
          <p style={{ color: 'var(--muted)', lineHeight: 1.6 }}>
            We use third-party ad providers (e.g., Google AdSense / AdMob) to serve ads and monetize the game. These providers may collect information about your device and activity for ad personalization and reporting.
          </p>
          <p style={{ color: 'var(--muted)', lineHeight: 1.6, marginTop: '0.5rem' }}>
            You can choose to accept personalized ads, non-personalized ads, or decline ads via the consent dialog. We do not grant rewards unless the ad provider confirms a completed view.
          </p>
        </section>
        <section style={{ marginBottom: '1.25rem' }}>
          <h2 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>How we use data</h2>
          <ul style={{ color: 'var(--muted)', lineHeight: 1.7, paddingLeft: '1.25rem' }}>
            <li>To run and persist your game state.</li>
            <li>To personalize content and suggest relevant narrative directions (e.g., interests/traits).</li>
            <li>To serve ads and measure ad performance (when you consent).</li>
          </ul>
        </section>
        <section style={{ marginBottom: '1.25rem' }}>
          <h2 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>Your choices</h2>
          <ul style={{ color: 'var(--muted)', lineHeight: 1.7, paddingLeft: '1.25rem' }}>
            <li>You can clear stored data in your browser/localStorage to reset your game.</li>
            <li>Manage ad consent via the in-game consent dialog.</li>
          </ul>
        </section>
        <section style={{ marginBottom: '1.25rem' }}>
          <h2 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>Contact</h2>
          <p style={{ color: 'var(--muted)', lineHeight: 1.6 }}>Email: [you@example.com]</p>
        </section>
        {onBack && (
          <button type="button" className="new-life-btn" onClick={onBack} style={{ marginTop: '1rem' }}>
            Back to game
          </button>
        )}
      </main>
    </>
  );
}
