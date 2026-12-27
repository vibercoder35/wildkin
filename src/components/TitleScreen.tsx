import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  Coins,
  Crown,
  DatabaseBackup,
  Flame,
  Hash,
  Heart,
  Layers,
  Lock,
  PawPrint,
  Shield,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { sfx } from '../audio/sound';
import { ElementIcon } from '../art/ElementIcon';
import { MonsterArt } from '../art/MonsterArt';
import { STARTER_IDS, MONSTERS } from '../data/monsters';
import { CARDS as CARD_DEFS } from '../data/cards';
import { ELEMENT_INFO, getMonsterDef } from '../game/rules';
import { getFloorNumber, getTotalFloorNumber } from '../game/map';
import { getDailyStreak } from '../game/records';
import { clampOath, getActiveOathRules, oathLabel, oathRoman } from '../game/oath';
import { formatSeed, getDailySeed, parseSeed } from '../game/seed';
import type { MetaState, RunState, StartRunOptions } from '../game/types';
import { ACT_ROWS, MAX_OATH } from '../game/types';
import { Modal } from './Modal';

export interface TitleScreenProps {
  meta: MetaState;
  savedRun: RunState | null;
  onContinue: () => void;
  onStart: (starterId: string, options: StartRunOptions) => void;
  muted: boolean;
  onMute: () => void;
  onHelp: () => void;
  onFieldGuide: () => void;
  onBackup: () => void;
}

const FIREFLY_STYLES = [
  { left: '12%', top: '28%', delay: '0s', duration: '7s' },
  { left: '22%', top: '62%', delay: '1.4s', duration: '9s' },
  { left: '38%', top: '18%', delay: '2.2s', duration: '8s' },
  { left: '54%', top: '46%', delay: '0.6s', duration: '10s' },
  { left: '66%', top: '72%', delay: '3s', duration: '8.5s' },
  { left: '74%', top: '24%', delay: '1.1s', duration: '7.5s' },
  { left: '86%', top: '52%', delay: '2.7s', duration: '9.5s' },
  { left: '46%', top: '80%', delay: '1.8s', duration: '8s' },
];

export function TitleScreen({
  meta,
  savedRun,
  onContinue,
  onStart,
  muted,
  onMute,
  onHelp,
  onFieldGuide,
  onBackup,
}: TitleScreenProps) {
  const unlocked = meta.unlockedStarters;
  const fallbackStarter = unlocked.includes(meta.lastStarterId) ? meta.lastStarterId : unlocked[0] ?? 'emberkit';
  const [selectedId, setSelectedId] = useState(fallbackStarter);
  const [confirmNew, setConfirmNew] = useState(false);
  const [seedInput, setSeedInput] = useState('');
  const [dailyDate, setDailyDate] = useState<string | null>(null);
  const [oath, setOath] = useState(0);
  const today = useMemo(() => getDailySeed(), []);

  const unlockedOath = clampOath(meta.oathUnlocked ?? 0);
  const selectedOath = Math.min(oath, unlockedOath);

  useEffect(() => {
    if (!unlocked.includes(selectedId)) setSelectedId(fallbackStarter);
  }, [unlocked, selectedId, fallbackStarter]);

  useEffect(() => {
    if (oath > unlockedOath) setOath(unlockedOath);
  }, [oath, unlockedOath]);

  const selectedDef = getMonsterDef(selectedId);
  const selectedInfo = ELEMENT_INFO[selectedDef.element];
  const savedDef = savedRun ? getMonsterDef(savedRun.starterId) : null;
  const voltfinLocked = !unlocked.includes('voltfin');

  const trimmedSeed = seedInput.trim();
  const parsedSeed = trimmedSeed.length > 0 ? parseSeed(trimmedSeed) : null;
  const seedError = trimmedSeed.length > 0 && parsedSeed === null;
  const dailyActive = dailyDate !== null && dailyDate === today.dateKey;
  const todayDailyResult = meta.dailyResults?.[today.dateKey] ?? null;
  const dailyStreak = getDailyStreak(meta.dailyResults, today.dateKey);
  const savedOath = savedRun ? clampOath(savedRun.oath ?? 0) : 0;
  const savedSummitLeg = savedRun?.summitLeg ?? 0;
  const savedPlaceLabel = savedRun
    ? savedSummitLeg > 0
      ? `Summit ${savedSummitLeg}, floor ${getTotalFloorNumber(savedRun)}`
      : `floor ${getFloorNumber(savedRun)}`
    : '';

  const buildStartOptions = (): StartRunOptions => ({
    seed: parsedSeed ?? undefined,
    oath: selectedOath,
    isDaily: dailyActive,
    dailyDate: dailyActive ? today.dateKey : undefined,
  });

  const pickStarter = (id: string) => {
    if (!unlocked.includes(id)) {
      sfx.play('error');
      return;
    }
    if (id !== selectedId) {
      setSelectedId(id);
      sfx.play('select');
    }
  };

  const handleSeedChange = (value: string) => {
    const next = value
      .toUpperCase()
      .replace(/[^0-9A-Z]/g, '')
      .slice(0, 7);
    setSeedInput(next);
    if (dailyDate !== null) setDailyDate(null);
  };

  const toggleDaily = () => {
    sfx.play('select');
    if (dailyActive) {
      setSeedInput('');
      setDailyDate(null);
      return;
    }
    setSeedInput(formatSeed(today.seed));
    setDailyDate(today.dateKey);
  };

  const pickOath = (rank: number) => {
    if (rank > unlockedOath) {
      sfx.play('error');
      return;
    }
    if (rank !== selectedOath) {
      setOath(rank);
      sfx.play('select');
    }
  };

  const handleStartClick = () => {
    if (seedError) {
      sfx.play('error');
      return;
    }
    if (savedRun) {
      sfx.play('click');
      setConfirmNew(true);
      return;
    }
    sfx.play('card');
    onStart(selectedId, buildStartOptions());
  };

  const confirmNewRun = () => {
    if (seedError) return;
    setConfirmNew(false);
    sfx.play('card');
    onStart(selectedId, buildStartOptions());
  };

  const seedSummary = dailyActive
    ? `Daily Spire seed ${formatSeed(today.seed)}`
    : parsedSeed !== null
      ? `seed ${formatSeed(parsedSeed)}`
      : 'a random seed';

  return (
    <div className="title-screen">
      <div className="title-scene" aria-hidden="true">
        <div className="title-moon" />
        <div className="title-stars" />
        <svg className="title-hills" viewBox="0 0 1440 560" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
          <defs>
            <linearGradient id="title-hill-far" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1f4f3d" />
              <stop offset="100%" stopColor="#0e2c22" />
            </linearGradient>
            <linearGradient id="title-hill-mid" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#163c2e" />
              <stop offset="100%" stopColor="#0a2119" />
            </linearGradient>
            <linearGradient id="title-hill-near" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0d271f" />
              <stop offset="100%" stopColor="#06120e" />
            </linearGradient>
          </defs>
          <path d="M0 372 C 150 320 300 350 450 300 C 610 246 760 310 920 268 C 1090 224 1240 286 1440 236 L 1440 560 L 0 560 Z" fill="url(#title-hill-far)" opacity="0.9" />
          <path d="M0 430 C 180 392 360 430 560 388 C 760 346 900 402 1100 362 C 1240 334 1350 362 1440 340 L 1440 560 L 0 560 Z" fill="url(#title-hill-mid)" />
          <g fill="#0b241c" opacity="0.9">
            <path d="M90 470 L118 380 L146 470 Z M130 470 L156 400 L182 470 Z M250 480 L284 370 L318 480 Z M305 480 L330 405 L355 480 Z M1160 462 L1192 360 L1224 462 Z M1214 465 L1240 392 L1266 465 Z M1320 470 L1352 380 L1384 470 Z" />
          </g>
          <path d="M0 486 C 220 448 400 478 620 446 C 850 412 1010 470 1210 436 C 1310 420 1380 430 1440 420 L 1440 560 L 0 560 Z" fill="url(#title-hill-near)" />
          <g fill="#06120e" opacity="0.85">
            <path d="M40 560 L74 452 L108 560 Z M116 560 L144 478 L172 560 Z M1262 560 L1298 448 L1334 560 Z M1350 560 L1380 478 L1410 560 Z" />
          </g>
        </svg>
        <div className="title-boss">
          <MonsterArt monsterId="gloomstag" />
        </div>
        <div className="title-fireflies">
          {FIREFLY_STYLES.map((style, index) => (
            <span
              key={index}
              style={{
                left: style.left,
                top: style.top,
                animationDelay: style.delay,
                animationDuration: style.duration,
              }}
            />
          ))}
        </div>
        <div className="title-mist" />
      </div>

      <header className="title-topbar">
        <div className="title-topbar__brand">
          <span className="title-brand-mark" aria-hidden="true">
            W
          </span>
          <span>Wildkin</span>
        </div>
        <div className="title-topbar__actions">
          <span className="offline-pill hide-xs">
            <Check size={13} strokeWidth={3} aria-hidden="true" /> Plays offline
          </span>
          <button
            type="button"
            className="icon-btn"
            onClick={onMute}
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            title={muted ? 'Unmute sound' : 'Mute sound'}
          >
            {muted ? <VolumeX size={19} aria-hidden="true" /> : <Volume2 size={19} aria-hidden="true" />}
          </button>
          <button
            type="button"
            className="icon-btn title-backup"
            onClick={onBackup}
            aria-label="Back up and restore saves"
            title="Back up and restore saves"
          >
            <DatabaseBackup size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm title-field-guide"
            onClick={onFieldGuide}
            aria-label="Field guide"
            title="Field guide"
          >
            <PawPrint size={16} aria-hidden="true" />
            <span className="title-topbar__label">Field guide</span>
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm title-help"
            onClick={onHelp}
            aria-label="How to play"
            title="How to play"
          >
            <BookOpen size={16} aria-hidden="true" />
            <span className="title-topbar__label">How to play</span>
          </button>
        </div>
      </header>

      <main className="title-hero">
        <section className="title-copy">
          <p className="title-kicker">A monster-taming roguelike deckbuilder</p>
          <h1 className="title-logo">Wildkin</h1>
          <p className="title-tagline">Catch wildkin. Build your deck. Climb the Verdant Spire.</p>
          <p className="title-pitch">
            Weaken wild creatures to recruit them, weave their signature cards into your party’s deck, and outplay the
            Warden waiting at the crown of the forest.
          </p>
          <div className="title-tags" aria-label="Game features">
            <span className="title-tag">
              <Layers size={15} aria-hidden="true" /> 13-floor climb
            </span>
            <span className="title-tag">
              <Sparkles size={15} aria-hidden="true" /> Catch &amp; bond
            </span>
            <span className="title-tag">
              <Swords size={15} aria-hidden="true" /> 3-on-3 party tactics
            </span>
          </div>
        </section>

        <section className="title-right" aria-label="Expedition setup">
          {savedRun && savedDef ? (
            <div className="title-continue surface anim-rise">
              <div className="title-continue__art" style={{ background: `radial-gradient(circle at 50% 40%, ${ELEMENT_INFO[savedDef.element].soft}, ${ELEMENT_INFO[savedDef.element].color}55 70%, transparent)` }}>
                <MonsterArt monsterId={savedDef.id} />
              </div>
              <div className="title-continue__body">
                <span className="label" style={{ color: '#f6c453' }}>
                  Expedition in progress
                </span>
                <h2>
                  {savedDef.name} ·{' '}
                  {savedSummitLeg > 0
                    ? `Summit ${savedSummitLeg} · Floor ${getTotalFloorNumber(savedRun)}`
                    : `Floor ${getFloorNumber(savedRun)} of ${ACT_ROWS + 1}`}
                </h2>
                <div className="title-continue__stats">
                  <span>
                    <Heart size={13} aria-hidden="true" /> {savedRun.party.reduce((sum, m) => sum + Math.max(0, m.hp), 0)} party HP
                  </span>
                  <span>
                    <Coins size={13} aria-hidden="true" /> {savedRun.gold} gold
                  </span>
                  <span>
                    <Layers size={13} aria-hidden="true" /> {savedRun.deck.length} cards
                  </span>
                  {savedOath > 0 ? (
                    <span>
                      <Crown size={13} aria-hidden="true" /> Oath {oathRoman(savedOath)}
                    </span>
                  ) : null}
                  <span>
                    <Hash size={13} aria-hidden="true" /> Seed {formatSeed(savedRun.seed)}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-gold btn-block"
                  onClick={() => {
                    sfx.play('click');
                    onContinue();
                  }}
                >
                  Continue climb
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : null}

          <div className="title-panel paper anim-rise" style={{ animationDelay: '80ms' }}>
            <div className="title-panel__head">
              <span className="label title-panel__label">Expedition</span>
              <h2>Choose your starter</h2>
              <p>Each starter brings four signature cards and a different way to fight.</p>
            </div>

            <div className="starter-grid" role="group" aria-label="Starter wildkin">
              {STARTER_IDS.map((id) => {
                const def = MONSTERS[id];
                if (!def) return null;
                const info = ELEMENT_INFO[def.element];
                const locked = !unlocked.includes(id);
                const selected = id === selectedId && !locked;
                return (
                  <button
                    key={id}
                    type="button"
                    className={`starter-pick ${selected ? 'is-selected' : ''} ${locked ? 'is-locked' : ''}`}
                    style={{ '--pick-color': info.color, '--pick-soft': info.soft } as CSSProperties}
                    onClick={() => pickStarter(id)}
                    aria-pressed={selected}
                    aria-label={locked ? `${def.name}, locked. Defeat Gloomstag to unlock.` : `${def.name}, ${info.label}, ${def.maxHp} HP`}
                  >
                    <span className="starter-pick__art">
                      <MonsterArt monsterId={id} />
                      {locked ? (
                        <span className="starter-pick__lock">
                          <Lock size={17} aria-hidden="true" />
                        </span>
                      ) : null}
                    </span>
                    <span className="starter-pick__meta">
                      <strong>{def.name}</strong>
                      <span>
                        <ElementIcon element={def.element} /> {locked ? 'Locked' : `${info.label} · ${def.maxHp} HP`}
                      </span>
                    </span>
                    {selected ? (
                      <span className="starter-pick__check" aria-hidden="true">
                        <Check size={15} strokeWidth={3} />
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            <div className="starter-detail" style={{ borderColor: `${selectedInfo.color}66` }}>
              <div className="starter-detail__top">
                <div>
                  <h3>
                    {selectedDef.name} <span>{selectedDef.title}</span>
                  </h3>
                  <p>{selectedDef.flavor}</p>
                </div>
                <div className="starter-detail__hp">
                  <span>
                    <Heart size={14} aria-hidden="true" /> {selectedDef.maxHp} HP
                  </span>
                  <span>
                    <Shield size={14} aria-hidden="true" /> 9-card deck
                  </span>
                </div>
              </div>
              <div className="starter-detail__cards">
                <span className="starter-detail__cards-label">Signature cards</span>
                <div className="starter-card-chips">
                  {selectedDef.signatureCards.map((cardId) => {
                    const card = CARD_DEFS[cardId];
                    if (!card) return null;
                    return (
                      <span className="starter-card-chip" key={cardId}>
                        <ElementIcon element={card.element} />
                        {card.name}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="seed-box">
              <div className="seed-box__row">
                <label className="seed-box__label" htmlFor="title-seed-input">
                  Seed
                </label>
                <div className={`seed-field ${dailyActive ? 'is-daily' : ''} ${seedError ? 'is-invalid' : ''}`}>
                  <Hash size={14} aria-hidden="true" />
                  <input
                    id="title-seed-input"
                    className="title-seed-input"
                    type="text"
                    value={seedInput}
                    onChange={(event) => handleSeedChange(event.target.value)}
                    placeholder="Random"
                    maxLength={7}
                    autoComplete="off"
                    autoCapitalize="characters"
                    autoCorrect="off"
                    spellCheck={false}
                    aria-label="Seed code"
                    aria-invalid={seedError}
                    aria-describedby={seedError ? 'title-seed-error' : undefined}
                    title="Leave empty for a random seed"
                  />
                </div>
                <button
                  type="button"
                  className={`btn btn-ghost btn-sm title-daily-btn ${dailyActive ? 'is-active' : ''}`}
                  onClick={toggleDaily}
                  aria-pressed={dailyActive}
                  title={
                    dailyActive
                      ? 'Leave the Daily Spire seed'
                      : `Use today's Daily Spire seed (${formatSeed(today.seed)})${dailyStreak.current > 0 ? ` · Current streak: ${dailyStreak.current} day${dailyStreak.current === 1 ? '' : 's'}` : ''}`
                  }
                >
                  <CalendarDays size={15} aria-hidden="true" />
                  {dailyActive ? 'Daily on' : 'Daily'}
                  {dailyStreak.current > 0 ? (
                    <>
                      <span className="title-daily-streak" aria-hidden="true">
                        <Flame size={11} strokeWidth={2.8} />
                        {dailyStreak.current}
                      </span>
                      <span className="sr-only">, {dailyStreak.current} day Daily streak</span>
                    </>
                  ) : null}
                </button>
              </div>
              {seedError ? (
                <p className="seed-box__hint">
                  <span id="title-seed-error" className="title-seed-error" role="alert">
                    Use 1–7 letters or numbers (0–9, A–Z).
                  </span>
                </p>
              ) : dailyActive ? (
                <p className="seed-box__hint">
                  <span className="seed-note">
                    Daily Spire — the same seed for every player today (UTC).
                    {dailyStreak.current > 0
                      ? ` · Streak ${dailyStreak.current} day${dailyStreak.current === 1 ? '' : 's'}`
                      : ''}
                  </span>
                </p>
              ) : parsedSeed !== null ? (
                <p className="seed-box__hint">
                  <span className="seed-note">
                    Seed <strong>{formatSeed(parsedSeed)}</strong> — this climb replays the same run.
                  </span>
                </p>
              ) : null}
              {todayDailyResult ? (
                <p className="seed-daily-result">
                  <Sparkles size={13} aria-hidden="true" />
                  <span>
                    Today's Daily: <strong>{(Number(todayDailyResult.score) || 0).toLocaleString('en-US')} pts</strong>{' '}
                    with {MONSTERS[todayDailyResult.starterId]?.name ?? todayDailyResult.starterId} (
                    {todayDailyResult.won
                      ? Number(todayDailyResult.floor) > 13
                        ? `Warden down · Floor ${Number(todayDailyResult.floor) || 0}`
                        : 'Won'
                      : `Floor ${Number(todayDailyResult.floor) || 0}`})
                    {dailyStreak.current > 0
                      ? ` · Streak ${dailyStreak.current} day${dailyStreak.current === 1 ? '' : 's'}`
                      : ''}
                  </span>
                </p>
              ) : null}
            </div>

            {unlockedOath >= 1 ? (
              <div className="oath-box" role="group" aria-label="Warden's Oath rank">
                <div className="oath-box__head">
                  <span className="oath-box__title">
                    <Crown size={15} aria-hidden="true" /> Warden's Oath
                  </span>
                  <span className="oath-box__hint">Optional harder rules. Each rank adds one rule.</span>
                </div>
                <div className="oath-picks">
                  {Array.from({ length: MAX_OATH + 1 }, (_, rank) => {
                    const locked = rank > unlockedOath;
                    const selected = rank === selectedOath && !locked;
                    const roman = oathRoman(rank);
                    const label =
                      rank === 0
                        ? 'No Oath'
                        : locked
                          ? `Oath ${roman}, locked. Win at Oath ${oathRoman(rank - 1)} to unlock.`
                          : `Oath ${roman}`;
                    return (
                      <button
                        key={rank}
                        type="button"
                        className={`oath-pick ${selected ? 'is-selected' : ''} ${locked ? 'is-locked' : ''}`}
                        onClick={() => pickOath(rank)}
                        disabled={locked}
                        aria-pressed={selected}
                        aria-label={label}
                        title={rank === 0 ? 'No extra rules' : locked ? `Win at Oath ${oathRoman(rank - 1)} to unlock` : `Oath ${roman}`}
                      >
                        {locked ? <Lock size={12} aria-hidden="true" /> : null}
                        {rank === 0 ? 'None' : roman}
                      </button>
                    );
                  })}
                </div>
                <div className="oath-summary" aria-live="polite">
                  {selectedOath === 0 ? (
                    <p className="oath-rules oath-rules--none">No extra rules — the standard climb.</p>
                  ) : (
                    <details className="oath-details" key={selectedOath}>
                      <summary>
                        <span className="oath-details__names">
                          {getActiveOathRules(selectedOath)
                            .map((rule) => rule.name)
                            .join(' · ')}
                        </span>
                        <span className="oath-details__toggle" aria-hidden="true">
                          Rules
                        </span>
                      </summary>
                      <ul className="oath-rules">
                        {getActiveOathRules(selectedOath).map((rule) => (
                          <li key={rule.rank}>
                            <strong>{rule.name}</strong> — {rule.description}
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </div>
              </div>
            ) : (
              <p className="oath-locked-note">
                <Crown size={14} aria-hidden="true" /> Defeat Gloomstag to unlock Warden's Oath ranks.
              </p>
            )}

            <button
              type="button"
              className="btn btn-primary btn-lg btn-block title-start"
              onClick={handleStartClick}
              disabled={seedError}
            >
              {savedRun ? <Flame size={19} aria-hidden="true" /> : <Swords size={19} aria-hidden="true" />}
              {savedRun ? `Begin new run with ${selectedDef.name}` : `Start with ${selectedDef.name}`}
            </button>

            {voltfinLocked ? (
              <p className="title-unlock-note">
                <Crown size={14} aria-hidden="true" />
                Voltfin, the Static Minnow, unlocks when you defeat Gloomstag.
              </p>
            ) : (
              <p className="title-unlock-note is-unlocked">
                <Check size={14} aria-hidden="true" />
                Voltfin is unlocked. All four starters are ready for the climb.
              </p>
            )}
          </div>
        </section>
      </main>

      <footer className="title-meta">
        <div className="title-meta__stats">
          <div>
            <span>Best score</span>
            <strong>{meta.bestScore.toLocaleString()}</strong>
          </div>
          <div>
            <span>Expeditions won</span>
            <strong>
              {meta.runsWon} <small>/ {meta.runsPlayed}</small>
            </strong>
          </div>
          <div>
            <span>Deepest floor</span>
            <strong>{meta.highestFloor}</strong>
          </div>
          <div>
            <span>Wildkin caught</span>
            <strong>{meta.totalCaught}</strong>
          </div>
        </div>
        <p className="title-meta__note">
          <Check size={13} aria-hidden="true" /> Saves automatically on this device. Install from your browser menu to
          play offline.
        </p>
      </footer>

      {confirmNew && savedRun && savedDef ? (
        <Modal
          title="Start a new expedition?"
          onClose={() => setConfirmNew(false)}
          narrow
          footer={
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setConfirmNew(false)}>
                Keep my run
              </button>
              <button type="button" className="btn btn-primary" onClick={confirmNewRun}>
                Replace run &amp; start
              </button>
            </>
          }
        >
          <p className="confirm-copy">
            Your active run with <strong>{savedDef.name}</strong> on {savedPlaceLabel} will be replaced by a fresh run
            with <strong>{selectedDef.name}</strong>. Your best scores, unlocked starters and caught count stay saved.
          </p>
          <p className="confirm-copy confirm-copy__options">
            New climb: <strong>{seedSummary}</strong>
            {selectedOath > 0 ? (
              <>
                {' '}
                at <strong>{oathLabel(selectedOath)}</strong>
              </>
            ) : null}
            .
          </p>
        </Modal>
      ) : null}
    </div>
  );
}

export default TitleScreen;
