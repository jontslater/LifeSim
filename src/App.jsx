import { useState, useEffect } from 'react';
import { startGame, submitCharacter, playTurn, playCustom, getGame, getCemetery, ageGame, getMe } from './api';
import { showRewardedAdAndClaim } from './lib/rewardedAd';
import { track, events } from './lib/analytics';
import { SUB_PRICE, logExperimentVariants } from './lib/experiments';
import Stats from './components/Stats';
import Narrative from './components/Narrative';
import Choices from './components/Choices';
import CustomInput from './components/CustomInput';
import CharacterCreation from './components/CharacterCreation';
import DeathScreen from './components/DeathScreen';
import Cemetery from './components/Cemetery';
import ExpansionStore from './components/ExpansionStore';
import ExpansionSelection from './components/ExpansionSelection';
import BannerAd from './components/BannerAd';
import ConsentBanner from './components/ConsentBanner';
import PrivacyPage from './components/PrivacyPage';

const SAVED_GAME_KEY = 'lifesim_gameId';
const OWNED_EXPANSIONS_KEY = 'lifesim_expansions';
const SUBSCRIPTION_KEY = 'lifesim_subscribed';

/** All expansion IDs (for test user: pre-populate owned and default new games to all) */
const ALL_EXPANSION_IDS = [
  'supernatural', 'superhero', 'space', 'royalty', 'apocalypse', 'timetravel', 'crime', 'fantasy',
];

(function ensureOwnedExpansions() {
  try {
    const raw = localStorage.getItem(OWNED_EXPANSIONS_KEY);
    if (!raw || raw === '[]') {
      localStorage.setItem(OWNED_EXPANSIONS_KEY, JSON.stringify(ALL_EXPANSION_IDS));
    }
  } catch (_) {}
})();

function getExpansionBadges(game) {
  if (!game?.expansions?.length) return [];
  const badges = [];
  for (const id of game.expansions) {
    if (id === 'supernatural' && game.supernaturalType) {
      badges.push({ label: game.supernaturalHunter ? 'Hunter' : game.supernaturalType.charAt(0).toUpperCase() + game.supernaturalType.slice(1) });
    } else if (id === 'superhero' && game.superStatus) {
      badges.push({ label: game.superStatus.charAt(0).toUpperCase() + game.superStatus.slice(1) });
    } else if (id === 'space' && game.spaceRole) {
      badges.push({ label: game.spaceRole.charAt(0).toUpperCase() + game.spaceRole.slice(1) });
    } else if (id === 'royalty' && game.title) {
      badges.push({ label: game.title.charAt(0).toUpperCase() + game.title.slice(1) });
    } else if (id === 'apocalypse' && (game.apocalypsePhase || game.survivorRole)) {
      badges.push({ label: (game.survivorRole || game.apocalypsePhase || '').replace(/\b\w/g, (c) => c.toUpperCase()) });
    } else if (id === 'timetravel' && game.currentEra) {
      badges.push({ label: game.currentEra });
    } else if (id === 'crime' && game.crimeTier) {
      badges.push({ label: game.crimeTier.charAt(0).toUpperCase() + game.crimeTier.slice(1) });
    } else if (id === 'fantasy' && game.magicType) {
      badges.push({ label: game.magicType.charAt(0).toUpperCase() + game.magicType.slice(1) });
    }
  }
  return badges;
}

export default function App() {
  const [game, setGame] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [customText, setCustomText] = useState('');
  const [resuming, setResuming] = useState(true);
  const [viewCemetery, setViewCemetery] = useState(false);
  const [viewStore, setViewStore] = useState(false);
  const [cemeteryRecords, setCemeteryRecords] = useState([]);
  const [subscribed, setSubscribed] = useState(() => {
    try {
      return localStorage.getItem(SUBSCRIPTION_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [serverExpansions, setServerExpansions] = useState(null);
  const [showPrivacy, setShowPrivacy] = useState(() => typeof window !== 'undefined' && window.location.hash === '#/privacy');

  useEffect(() => {
    const onHash = () => setShowPrivacy(window.location.hash === '#/privacy');
    window.addEventListener('hashchange', onHash);
    onHash();
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    logExperimentVariants();
  }, []);
  useEffect(() => {
    getMe()
      .then((me) => {
        if (me) {
          if (me.subscribed === true) setSubscribed(true);
          if (Array.isArray(me.expansions)) setServerExpansions(me.expansions);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const savedId = localStorage.getItem(SAVED_GAME_KEY);
    if (!savedId) {
      setResuming(false);
      return;
    }
    getGame(savedId)
      .then((data) => {
        if (data) setGame(data);
      })
      .finally(() => setResuming(false));
  }, []);

  useEffect(() => {
    if (game?.id) localStorage.setItem(SAVED_GAME_KEY, game.id);
  }, [game?.id]);

  const handleNewLife = async (expansions) => {
    setError(null);
    setLoading(true);
    localStorage.removeItem(SAVED_GAME_KEY);
    try {
      const owned =
        expansions ??
        (Array.isArray(serverExpansions) ? serverExpansions : null) ??
        (() => {
          try {
            return JSON.parse(localStorage.getItem(OWNED_EXPANSIONS_KEY) || '[]');
          } catch {
            return [];
          }
        })();
      const list = Array.isArray(owned) && owned.length > 0 ? owned : ALL_EXPANSION_IDS;
      const data = await startGame({ expansions: list });
      setGame(data);
      track(events.new_life, { expansions: list?.length ?? 0 });
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitCharacter = async (character) => {
    if (!game?.id || loading) return;
    setError(null);
    setLoading(true);
    try {
      const data = await submitCharacter(game.id, character);
      setGame(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleChoice = async (choiceIndex) => {
    if (!game?.id || loading) return;
    setError(null);
    setLoading(true);
    try {
      const data = await playTurn(game.id, choiceIndex);
      setGame({
        ...data,
        age: Number(data.age),
        turnsThisYear: Number(data.turnsThisYear),
      });
      track(events.turn_played);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAge = async () => {
    if (!game?.id || loading) return;
    setError(null);
    setLoading(true);
    try {
      const data = await ageGame(game.id);
      setGame(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleViewCemetery = async () => {
    setError(null);
    try {
      const records = await getCemetery();
      setCemeteryRecords(records);
      setViewCemetery(true);
    } catch (e) {
      setError(e.message);
    }
  };

  const handleCustom = async () => {
    if (!game?.id || !customText.trim() || loading) return;
    if (!subscribed) {
      setError(`Custom input is a Pro feature. Subscribe for $${SUB_PRICE}/mo to type your own actions.`);
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const data = await playCustom(game.id, customText, { subscriptionActive: true });
      setGame({
        ...data,
        age: Number(data.age),
        turnsThisYear: Number(data.turnsThisYear),
      });
      setCustomText('');
      track(events.custom_used);
    } catch (e) {
      const err = e?.message || String(e);
      if (err.includes('SUBSCRIPTION_REQUIRED') || err.includes('subscription')) {
        setSubscribed(false);
        setError(`Custom input is a Pro feature. Subscribe for $${SUB_PRICE}/mo to type your own actions.`);
      } else {
        setError(err);
      }
    } finally {
      setLoading(false);
    }
  };

  const noGame = !game;
  const needsCharacter = game?.parents && !game?.character;
  const needsExpansionSelection = game?.character && game.expansionsSelectionDone === false;
  const isDead = game?.isDead;

  if (showPrivacy) {
    return (
      <PrivacyPage onBack={() => { window.location.hash = ''; setShowPrivacy(false); }} />
    );
  }

  if (viewCemetery) {
    return (
      <>
        <header className="app-header">
          <img src="/logo.png" alt="Life Unbound" className="app-logo" />
        </header>
        <Cemetery records={cemeteryRecords} onBack={() => setViewCemetery(false)} onNewLife={() => handleNewLife()} />
      </>
    );
  }

  if (viewStore) {
    return (
      <>
        <header className="app-header">
          <img src="/logo.png" alt="Life Unbound" className="app-logo" />
        </header>
        <ExpansionStore
            onBack={() => setViewStore(false)}
            onNewLife={(expansions) => {
              setViewStore(false);
              handleNewLife(expansions);
            }}
            ownedExpansions={Array.isArray(serverExpansions) ? serverExpansions : undefined}
            onPurchaseRecorded={() => getMe().then((me) => me && Array.isArray(me.expansions) && setServerExpansions(me.expansions))}
          />
      </>
    );
  }

  if (resuming) {
    return <p style={{ color: 'var(--muted)' }}>Loading…</p>;
  }

  return (
    <>
      <header className="app-header">
        <img src="/logo.png" alt="Life Unbound" className="app-logo" />
        <p className="tagline">Your choices shape your life. Anything is possible.</p>
      </header>
      <ConsentBanner onChange={() => {}} privacyHref="#/privacy" />

      {error && <p className="error">{error}</p>}

      {noGame ? (
        <>
          <button className="new-life-btn" onClick={() => handleNewLife()} disabled={loading}>
            {loading ? 'Starting…' : 'New Life'}
          </button>
          <button
            type="button"
            className="new-life-btn btn-secondary"
            onClick={() => setViewStore(true)}
            disabled={loading}
            style={{ marginLeft: '0.5rem' }}
          >
            Store
          </button>
        </>
      ) : isDead ? (
        <DeathScreen game={game} onNewLife={() => handleNewLife()} onViewCemetery={handleViewCemetery} />
      ) : needsCharacter ? (
        <>
          <Narrative text={game.narrative} />
          <CharacterCreation
            game={game}
            onSubmit={handleSubmitCharacter}
            loading={loading}
            error={error}
          />
          <button
            type="button"
            className="new-life-btn btn-secondary"
            onClick={() => handleNewLife()}
            disabled={loading}
            style={{ marginTop: '1rem' }}
          >
            Start over
          </button>
        </>
      ) : needsExpansionSelection ? (
        <>
          <Narrative text={game.narrative} />
          <ExpansionSelection
            game={game}
            onContinue={(updatedGame) => setGame(updatedGame)}
            loading={loading}
            setLoading={setLoading}
            setError={setError}
            ownedExpansions={Array.isArray(serverExpansions) ? serverExpansions : undefined}
          />
        </>
      ) : (
        <>
          {getExpansionBadges(game).length > 0 && (
            <div className="expansion-badges">
              {getExpansionBadges(game).map((b, i) => (
                <span key={i} className="expansion-badge">{b.label}</span>
              ))}
            </div>
          )}
          <Stats
            age={game.age}
            turnsThisYear={game.turnsThisYear}
            season={game.season}
            money={game.money}
            stats={game.stats}
            character={game.character}
            spouse={game.spouse}
            children={game.children}
            friends={game.friends}
            pets={game.pets}
            job={game.job}
            salary={game.salary}
            education={game.education}
            assets={game.assets}
            healthConditions={game.healthConditions}
            inPrison={game.inPrison}
            prisonYearsLeft={game.prisonYearsLeft}
            achievements={game.achievements}
            interests={game.interests}
            traits={game.traits}
            currentGoal={game.currentGoal}
            lifeChapterSummary={game.lifeChapterSummary}
          />
          <Narrative text={game.narrative} />
          {/* Non-intrusive banner ad (replace client/slot with your real IDs before going live) */}
          <div style={{ margin: '0.6rem 0' }}>
            <BannerAd dataAdClient="ca-pub-0000000000000000" dataAdSlot="0000000000" />
          </div>
          <div className={loading ? 'loading' : ''}>
            <Choices choices={game.choices} onChoose={handleChoice} disabled={loading} />
          </div>
          <button
            type="button"
            className="choice-btn"
            onClick={handleAge}
            disabled={loading}
            style={{ marginBottom: '0.5rem' }}
          >
            Age (skip a year)
          </button>

          <CustomInput
            value={customText}
            onChange={setCustomText}
            onSubmit={handleCustom}
            disabled={loading}
          />
          {!subscribed && (
            <div className="card" style={{ marginTop: '0.5rem', padding: '0.75rem', background: 'var(--surface)' }}>
              <p style={{ fontSize: '0.9rem', color: 'var(--muted)', marginBottom: '0.5rem' }}>
                {`Custom input is a Pro feature. Subscribe for $${SUB_PRICE}/mo to type your own actions.`}
              </p>
              <button
                type="button"
                className="new-life-btn"
                onClick={() => {
                  try {
                    localStorage.setItem(SUBSCRIPTION_KEY, 'true');
                    setSubscribed(true);
                    setError(null);
                  } catch {}
                  // TODO: open payment page or subscription modal
                }}
              >
                Subscribe
              </button>
            </div>
          )}

          <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>Watch ad for bonus:</span>
            <button
              type="button"
              className="choice-btn"
              onClick={async () => {
                if (!game?.id || loading) return;
                setError(null);
                setLoading(true);
                track(events.ad_bonus_requested, { type: 'stats' });
                try {
                  const data = await showRewardedAdAndClaim(game.id, 'stats');
                  if (data) {
                    setGame({ ...data, age: Number(data.age), turnsThisYear: Number(data.turnsThisYear) });
                    track(events.ad_bonus_completed, { type: 'stats' });
                  } else {
                    setError('Ad not available. Try again later.');
                  }
                } catch (e) {
                  setError(e.message);
                } finally {
                  setLoading(false);
                }
              }}
              disabled={loading}
              style={{ padding: '0.4rem 0.75rem', fontSize: '0.9rem' }}
            >
              +Stats
            </button>
            <button
              type="button"
              className="choice-btn"
              onClick={async () => {
                if (!game?.id || loading) return;
                setError(null);
                setLoading(true);
                track(events.ad_bonus_requested, { type: 'money' });
                try {
                  const data = await showRewardedAdAndClaim(game.id, 'money');
                  if (data) {
                    setGame({ ...data, age: Number(data.age), turnsThisYear: Number(data.turnsThisYear) });
                    track(events.ad_bonus_completed, { type: 'money' });
                  } else {
                    setError('Ad not available. Try again later.');
                  }
                } catch (e) {
                  setError(e.message);
                } finally {
                  setLoading(false);
                }
              }}
              disabled={loading}
              style={{ padding: '0.4rem 0.75rem', fontSize: '0.9rem' }}
            >
              +$500
            </button>
          </div>

          <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button className="new-life-btn" onClick={() => handleNewLife()} disabled={loading}>
              New Life
            </button>
            <button
              className="new-life-btn btn-secondary"
              onClick={() => setViewStore(true)}
              disabled={loading}
            >
              Store
            </button>
            <button
              className="new-life-btn btn-secondary"
              onClick={handleViewCemetery}
              disabled={loading}
            >
              Cemetery
            </button>
          </div>
        </>
      )}
      <footer style={{ marginTop: '2rem', padding: '0.75rem', textAlign: 'center' }}>
        <a href="#/privacy" style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>Privacy policy</a>
      </footer>
    </>
  );
}
