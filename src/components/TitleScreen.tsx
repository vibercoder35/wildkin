import { useEffect, useState, type CSSProperties } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Coins,
  Crown,
  Flame,
  Heart,
  Layers,
  Lock,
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
import { getFloorNumber } from '../game/map';
import type { MetaState, RunState } from '../game/types';
import { ACT_ROWS } from '../game/types';
import { Modal } from './Modal';

export interface TitleScreenProps {
  meta: MetaState;
  savedRun: RunState | null;
  onContinue: () => void;
  onStart: (starterId: string) => void;
  muted: boolean;
  onMute: () => void;
  onHelp: () => void;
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

export function TitleScreen({ meta, savedRun, onContinue, onStart, muted, onMute, onHelp }: TitleScreenProps) {
  const unlocked = meta.unlockedStarters;
  const fallbackStarter = unlocked.includes(meta.lastStarterId) ? meta.lastStarterId : unlocked[0] ?? 'emberkit';
  const [selectedId, setSelectedId] = useState(fallbackStarter);
  const [confirmNew, setConfirmNew] = useState(false);

  useEffect(() => {
    if (!unlocked.includes(selectedId)) setSelectedId(fallbackStarter);
  }, [unlocked, selectedId, fallbackStarter]);

  const selectedDef = getMonsterDef(selectedId);
  const selectedInfo = ELEMENT_INFO[selectedDef.element];
  const savedDef = savedRun ? getMonsterDef(savedRun.starterId) : null;
  const voltfinLocked = !unlocked.includes('voltfin');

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

  const handleStartClick = () => {
    if (savedRun) {
      sfx.play('click');
      setConfirmNew(true);
      return;
    }
    sfx.play('card');
    onStart(selectedId);
  };

  const confirmNewRun = () => {
    setConfirmNew(false);
    sfx.play('card');
    onStart(selectedId);
  };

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
          <button type="button" className="btn btn-ghost btn-sm" onClick={onHelp}>
            <BookOpen size={16} aria-hidden="true" />
            How to play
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
                  {savedDef.name} · Floor {getFloorNumber(savedRun)} of {ACT_ROWS + 1}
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

            <button type="button" className="btn btn-primary btn-lg btn-block title-start" onClick={handleStartClick}>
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
            Your active run with <strong>{savedDef.name}</strong> on floor {getFloorNumber(savedRun)} will be replaced by
            a fresh run with <strong>{selectedDef.name}</strong>. Your best scores, unlocked starters and caught count
            stay saved.
          </p>
        </Modal>
      ) : null}
    </div>
  );
}

export default TitleScreen;
