import { useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  CalendarDays,
  Check,
  Crown,
  Eye,
  Flame,
  Footprints,
  Lock,
  MapPin,
  PawPrint,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';
import { sfx } from '../audio/sound';
import { ElementIcon } from '../art/ElementIcon';
import { MonsterArt } from '../art/MonsterArt';
import { BOSS_ID, EARLY_WILD_IDS, ELITE_IDS, LATE_WILD_IDS, MONSTERS, STARTER_IDS } from '../data/monsters';
import { getActiveOathRules, OATH_RULES, oathLabel, oathRoman } from '../game/oath';
import { ELEMENT_INFO, getCardDef } from '../game/rules';
import type { MetaState, MonsterRole, StarterRecord } from '../game/types';
import { MAX_OATH } from '../game/types';
import { Modal } from './Modal';

export interface FieldGuideModalProps {
  meta: MetaState;
  onClose: () => void;
}

type Tab = 'wildkin' | 'records';
type SpeciesStatus = 'partner' | 'caught' | 'seen' | 'faced' | 'unknown';

interface SpeciesGroup {
  key: string;
  title: string;
  caption: string;
  ids: string[];
}

const WILD_IDS = [...EARLY_WILD_IDS, ...LATE_WILD_IDS];
const EARLY_SET = new Set(EARLY_WILD_IDS);
const LATE_SET = new Set(LATE_WILD_IDS);
const ALL_IDS = [...STARTER_IDS, ...EARLY_WILD_IDS, ...LATE_WILD_IDS, ...ELITE_IDS, BOSS_ID].filter((id) => MONSTERS[id]);

const GROUPS: SpeciesGroup[] = [
  { key: 'starters', title: 'Starters', caption: 'Partner wildkin', ids: STARTER_IDS },
  { key: 'wild', title: 'Wild wildkin', caption: 'Catch to recruit', ids: WILD_IDS },
  { key: 'elites', title: 'Trainer elites', caption: 'Cannot be caught', ids: ELITE_IDS },
  { key: 'boss', title: 'Grove Warden', caption: 'Floor 13', ids: [BOSS_ID] },
];

const STATUS_LABEL: Record<SpeciesStatus, string> = {
  partner: 'Partner',
  caught: 'Caught',
  seen: 'Seen',
  faced: 'Faced',
  unknown: 'Unseen',
};

const ROLE_LABEL: Record<MonsterRole, string> = {
  starter: 'Starter wildkin',
  wild: 'Wild wildkin',
  elite: 'Trainer elite',
  boss: 'Grove Warden',
};

const EMPTY_RECORD: StarterRecord = { runs: 0, wins: 0, bestScore: 0, bestFloor: 0 };

function statusFor(id: string, seen: Set<string>, caught: Set<string>): SpeciesStatus {
  const def = MONSTERS[id];
  if (!def) return 'unknown';
  if (def.role === 'starter') return 'partner';
  if (def.role === 'wild') {
    if (caught.has(id)) return 'caught';
    if (seen.has(id)) return 'seen';
    return 'unknown';
  }
  return seen.has(id) || caught.has(id) ? 'faced' : 'unknown';
}

function hintFor(id: string): string {
  if (EARLY_SET.has(id)) return 'Roams floors 1–5';
  if (LATE_SET.has(id)) return 'Roams floors 6–12';
  const def = MONSTERS[id];
  if (def?.role === 'elite') return 'Guards trainer elite nodes on the climb';
  if (def?.role === 'boss') return 'Waits at the crown on floor 13';
  return 'Roams the Verdant Spire';
}

function unknownCopy(id: string): string {
  const role = MONSTERS[id]?.role;
  if (role === 'wild') return 'Find this wildkin on the climb and catch it to fill in the page.';
  if (role === 'elite') return 'Face a trainer elite on the climb to record this wildkin.';
  if (role === 'boss') return 'Reach the crown of the Spire to face the Warden.';
  return 'Encounter this wildkin on the climb to fill in the page.';
}

function spriteBackground(id: string): CSSProperties | undefined {
  const def = MONSTERS[id];
  if (!def) return undefined;
  const info = ELEMENT_INFO[def.element];
  return { background: `radial-gradient(circle at 50% 42%, ${info.soft}, ${info.color}55 70%, transparent 94%)` };
}

/**
 * Field Guide journal: every wildkin as a partner, caught, seen, or a mystery silhouette,
 * plus overall records, per-starter bests, Warden's Oath progress and Daily Spire history.
 */
export function FieldGuideModal({ meta, onClose }: FieldGuideModalProps) {
  const [tab, setTab] = useState<Tab>('wildkin');
  const [selectedId, setSelectedId] = useState<string>(() => (MONSTERS[STARTER_IDS[0]] ? STARTER_IDS[0] : 'emberkit'));
  const detailRef = useRef<HTMLElement>(null);

  const seenSet = useMemo(() => new Set([...(meta.seenSpecies ?? []), ...(meta.caughtSpecies ?? [])]), [meta.seenSpecies, meta.caughtSpecies]);
  const caughtSet = useMemo(() => new Set(meta.caughtSpecies ?? []), [meta.caughtSpecies]);

  const statuses = useMemo(() => {
    const map: Record<string, SpeciesStatus> = {};
    for (const id of ALL_IDS) map[id] = statusFor(id, seenSet, caughtSet);
    return map;
  }, [seenSet, caughtSet]);

  const totalCount = ALL_IDS.length;
  const seenCount = ALL_IDS.filter((id) => statuses[id] !== 'unknown').length;
  const caughtWildCount = WILD_IDS.filter((id) => caughtSet.has(id)).length;
  const wildTotal = WILD_IDS.length;

  const selectedDef = MONSTERS[selectedId] ?? MONSTERS[STARTER_IDS[0]] ?? MONSTERS.emberkit;
  const selectedStatus = selectedDef ? statuses[selectedDef.id] ?? statusFor(selectedDef.id, seenSet, caughtSet) : 'unknown';
  const selectedKnown = selectedStatus !== 'unknown';
  const selectedInfo = selectedDef ? ELEMENT_INFO[selectedDef.element] : ELEMENT_INFO.none;

  const switchTab = (next: Tab) => {
    if (next !== tab) {
      sfx.play('click');
      setTab(next);
    }
  };

  const pickSpecies = (id: string) => {
    if (id !== selectedDef.id) {
      sfx.play('select');
      setSelectedId(id);
    }
    if (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(max-width: 820px)').matches
    ) {
      window.requestAnimationFrame(() => {
        detailRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      });
    }
  };

  /* ----------------------------- Records ---------------------------- */
  const unlockedOath = Math.max(0, Math.min(MAX_OATH, Math.floor(meta.oathUnlocked ?? 0)));
  const activeRules = getActiveOathRules(unlockedOath);
  const nextRule = OATH_RULES.find((rule) => rule.rank > unlockedOath);
  const starterRows = STARTER_IDS.filter((id) => MONSTERS[id]).map((id) => ({
    id,
    def: MONSTERS[id],
    unlocked: (meta.unlockedStarters ?? []).includes(id),
    record: (meta.starterRecords ?? {})[id] ?? EMPTY_RECORD,
  }));
  const dailyRows = Object.values(meta.dailyResults ?? {})
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 7);

  return (
    <Modal title="Field Guide" onClose={onClose} className="modal-panel--field-guide">
      <div className="fg">
        <div className="fg-top">
          <div className="fg-tabs" role="tablist" aria-label="Field Guide sections">
            <button
              type="button"
              role="tab"
              id="fg-tab-wildkin"
              aria-selected={tab === 'wildkin'}
              aria-controls="fg-panel-wildkin"
              className={`fg-tab ${tab === 'wildkin' ? 'is-active' : ''}`}
              onClick={() => switchTab('wildkin')}
            >
              <PawPrint size={16} aria-hidden="true" /> Wildkin
              <span className="fg-tab__count">
                {seenCount}/{totalCount}
              </span>
            </button>
            <button
              type="button"
              role="tab"
              id="fg-tab-records"
              aria-selected={tab === 'records'}
              aria-controls="fg-panel-records"
              className={`fg-tab ${tab === 'records' ? 'is-active' : ''}`}
              onClick={() => switchTab('records')}
            >
              <Trophy size={16} aria-hidden="true" /> Records
            </button>
          </div>

          {tab === 'wildkin' ? (
            <div className="fg-progress" aria-label="Field Guide progress">
              <span className="fg-progress__pill">
                <Check size={13} aria-hidden="true" /> Caught <strong>{caughtWildCount}</strong> / {wildTotal} wild wildkin
              </span>
              <span className="fg-progress__pill">
                <Eye size={13} aria-hidden="true" /> Seen <strong>{seenCount}</strong> / {totalCount}
              </span>
            </div>
          ) : (
            <p className="fg-top__caption">Records, Oath ranks, and Daily Spire results</p>
          )}
        </div>

        {tab === 'wildkin' ? (
          <div
            className="fg-panel"
            id="fg-panel-wildkin"
            role="tabpanel"
            aria-labelledby="fg-tab-wildkin"
          >
            <div className="fg-grid">
              {GROUPS.map((group) => (
                <section className="fg-group" key={group.key} aria-label={group.title}>
                  <h3 className="fg-group__title">
                    {group.title} <span>{group.caption}</span>
                  </h3>
                  <div className="fg-list">
                    {group.ids
                      .filter((id) => MONSTERS[id])
                      .map((id) => {
                        const def = MONSTERS[id];
                        const status = statuses[id] ?? 'unknown';
                        const known = status !== 'unknown';
                        const info = ELEMENT_INFO[def.element];
                        const selected = id === selectedDef.id;
                        return (
                          <button
                            key={id}
                            type="button"
                            data-species-id={id}
                            data-status={status}
                            className={`fg-species ${selected ? 'is-selected' : ''} ${known ? 'is-known' : 'is-unknown'}`}
                            onClick={() => pickSpecies(id)}
                            aria-pressed={selected}
                            aria-label={`${known ? def.name : 'Unknown wildkin'}, ${info.label}, ${STATUS_LABEL[status]}`}
                          >
                            <span className="fg-species__art" style={known ? spriteBackground(id) : undefined} aria-hidden="true">
                              <MonsterArt monsterId={id} />
                            </span>
                            <span className="fg-species__text">
                              <strong>{known ? def.name : '???'}</strong>
                              <span className="fg-species__meta">
                                <ElementIcon element={def.element} /> {STATUS_LABEL[status]}
                              </span>
                            </span>
                            {status === 'caught' ? (
                              <span className="fg-species__tick" aria-hidden="true">
                                <Check size={11} strokeWidth={3.3} />
                              </span>
                            ) : null}
                            {status === 'partner' ? (
                              <span className="fg-species__tick fg-species__tick--partner" aria-hidden="true">
                                <Sparkles size={10} strokeWidth={2.8} />
                              </span>
                            ) : null}
                          </button>
                        );
                      })}
                  </div>
                </section>
              ))}
            </div>

            <aside className="fg-detail paper" ref={detailRef} aria-live="polite" aria-label="Wildkin entry">
              <div className="fg-detail__hero">
                <div className="fg-detail__art" style={selectedKnown ? spriteBackground(selectedDef.id) : undefined} aria-hidden="true">
                  <MonsterArt monsterId={selectedDef.id} className={selectedKnown ? undefined : 'fg-silhouette'} />
                </div>
                <div className="fg-detail__head">
                  <span className="label fg-detail__label">{selectedKnown ? ROLE_LABEL[selectedDef.role] : 'Unknown wildkin'}</span>
                  <h3>{selectedKnown ? selectedDef.name : '???'}</h3>
                  <p className="fg-detail__title">{selectedKnown ? selectedDef.title : 'Entry not yet discovered'}</p>
                  <div className="fg-detail__chips">
                    <span className="fg-el" style={{ background: selectedInfo.soft, borderColor: selectedInfo.color }}>
                      <ElementIcon element={selectedDef.element} /> {selectedInfo.label}
                    </span>
                    {selectedKnown ? (
                      <span className={`fg-status fg-status--${selectedStatus}`}>{STATUS_LABEL[selectedStatus]}</span>
                    ) : (
                      <span className="fg-status fg-status--unknown">
                        <Lock size={11} aria-hidden="true" /> Unseen
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {selectedKnown ? (
                <>
                  <p className="fg-detail__flavor">{selectedDef.flavor}</p>
                  <p className="fg-detail__hint">
                    <MapPin size={14} aria-hidden="true" /> {hintFor(selectedDef.id)}
                  </p>

                  {selectedDef.signatureCards.length > 0 ? (
                    <div className="fg-detail__cards">
                      <div className="fg-detail__cards-head">
                        <span className="label">Signature cards</span>
                        {selectedStatus === 'seen' ? (
                          <span className="fg-detail__note">Catch it to add these cards to your deck.</span>
                        ) : selectedStatus === 'partner' ? (
                          <span className="fg-detail__note">In this starter’s opening deck.</span>
                        ) : null}
                      </div>
                      <div className="fg-cards">
                        {selectedDef.signatureCards.map((cardId) => {
                          const card = getCardDef(cardId);
                          return (
                            <span
                              key={cardId}
                              className={`fg-card ${selectedStatus === 'seen' ? 'is-locked' : ''}`}
                            >
                              <ElementIcon element={card.element} />
                              <strong>{card.name}</strong>
                              <small>{card.cost} Energy</small>
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <p className="fg-detail__note fg-detail__note--block">
                      {selectedDef.role === 'boss'
                        ? 'The Warden of the Verdant Crown cannot be caught.'
                        : 'Trainer partners and the Warden cannot be caught.'}
                    </p>
                  )}
                </>
              ) : (
                <>
                  <p className="fg-detail__flavor fg-detail__flavor--unknown">{unknownCopy(selectedDef.id)}</p>
                  <p className="fg-detail__hint">
                    <MapPin size={14} aria-hidden="true" /> {hintFor(selectedDef.id)}
                  </p>
                </>
              )}
            </aside>
          </div>
        ) : (
          <div className="fg-records" id="fg-panel-records" role="tabpanel" aria-labelledby="fg-tab-records">
            <div className="fg-stats" aria-label="Overall records">
              <div className="fg-stat">
                <Trophy size={16} aria-hidden="true" />
                <span>Best score</span>
                <strong>{meta.bestScore.toLocaleString()}</strong>
              </div>
              <div className="fg-stat">
                <Crown size={16} aria-hidden="true" />
                <span>Runs won</span>
                <strong>
                  {meta.runsWon} <small>/ {meta.runsPlayed}</small>
                </strong>
              </div>
              <div className="fg-stat">
                <Footprints size={16} aria-hidden="true" />
                <span>Deepest floor</span>
                <strong>{meta.highestFloor}</strong>
              </div>
              <div className="fg-stat">
                <PawPrint size={16} aria-hidden="true" />
                <span>Wildkin caught</span>
                <strong>{meta.totalCaught}</strong>
              </div>
              <div className="fg-stat">
                <Flame size={16} aria-hidden="true" />
                <span>Warden’s Oath</span>
                <strong>{unlockedOath > 0 ? oathLabel(unlockedOath) : 'None'}</strong>
              </div>
            </div>

            <section className="fg-record-card paper" aria-label="Warden's Oath progress">
              <div className="fg-record-head">
                <span className="fg-record-icon" aria-hidden="true">
                  <Flame size={18} />
                </span>
                <div>
                  <h3>Warden’s Oath</h3>
                  <p>
                    {unlockedOath > 0
                      ? `${oathLabel(unlockedOath)} unlocked. Pick a rank on the title screen before a new climb. Each rank adds one rule.`
                      : 'No Oath ranks unlocked yet. Defeat Gloomstag to unlock the first rank.'}
                  </p>
                </div>
              </div>
              {activeRules.length > 0 ? (
                <ul className="fg-oath-list">
                  {activeRules.map((rule) => (
                    <li key={rule.rank}>
                      <span className="fg-oath-rank" aria-hidden="true">
                        {oathRoman(rule.rank)}
                      </span>
                      <div>
                        <strong>{rule.name}</strong>
                        <span>{rule.description}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : nextRule ? (
                <p className="fg-record-note">
                  Next unlock: <strong>Oath I · {nextRule.name}</strong> — {nextRule.description}
                </p>
              ) : null}
            </section>

            <section className="fg-record-card fg-record-card--plain" aria-label="Starter records">
              <div className="fg-record-head">
                <span className="fg-record-icon" aria-hidden="true">
                  <Star size={18} />
                </span>
                <div>
                  <h3>Starter records</h3>
                  <p>Best results for each starter wildkin.</p>
                </div>
              </div>
              <div className="fg-starters">
                {starterRows.map(({ id, def, unlocked, record }) =>
                  unlocked ? (
                    <article className="fg-starter paper" key={id} data-starter-id={id}>
                      <div className="fg-starter__top">
                        <span className="fg-starter__art" style={spriteBackground(id)} aria-hidden="true">
                          <MonsterArt monsterId={id} />
                        </span>
                        <div className="fg-starter__who">
                          <strong>{def.name}</strong>
                          <span className="fg-starter__meta">
                            <ElementIcon element={def.element} /> {ELEMENT_INFO[def.element].label}
                          </span>
                        </div>
                      </div>
                      <dl className="fg-starter__stats">
                        <div>
                          <dt>Runs</dt>
                          <dd>{record.runs}</dd>
                        </div>
                        <div>
                          <dt>Wins</dt>
                          <dd>{record.wins}</dd>
                        </div>
                        <div>
                          <dt>Best score</dt>
                          <dd>{record.bestScore.toLocaleString()}</dd>
                        </div>
                        <div>
                          <dt>Best floor</dt>
                          <dd>{record.bestFloor}</dd>
                        </div>
                      </dl>
                    </article>
                  ) : (
                    <article className="fg-starter fg-starter--locked" key={id} data-starter-id={id}>
                      <div className="fg-starter__top">
                        <span className="fg-starter__art fg-starter__art--locked" aria-hidden="true">
                          <Lock size={18} />
                        </span>
                        <div className="fg-starter__who">
                          <strong>{def.name}</strong>
                          <span className="fg-starter__meta">Locked</span>
                        </div>
                      </div>
                      <p className="fg-starter__lock">Defeat Gloomstag to unlock this starter.</p>
                    </article>
                  ),
                )}
              </div>
            </section>

            <section className="fg-record-card fg-record-card--plain" aria-label="Daily Spire history">
              <div className="fg-record-head">
                <span className="fg-record-icon" aria-hidden="true">
                  <CalendarDays size={18} />
                </span>
                <div>
                  <h3>Daily Spire</h3>
                  <p>Recent daily climbs. Every player gets the same seed each UTC day.</p>
                </div>
              </div>
              {dailyRows.length > 0 ? (
                <ul className="fg-daily">
                  {dailyRows.map((entry) => (
                    <li key={entry.date}>
                      <span className="fg-daily__date">{entry.date}</span>
                      <span className="fg-daily__starter">{MONSTERS[entry.starterId]?.name ?? entry.starterId}</span>
                      <span className={`fg-daily__outcome ${entry.won ? 'is-won' : ''}`}>
                        {entry.won ? 'Won' : `Floor ${entry.floor}`}
                      </span>
                      <strong className="fg-daily__score">{entry.score.toLocaleString()}</strong>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="fg-empty">No Daily Spire runs yet. Use the Daily seed on the title screen to join today’s climb.</p>
              )}
            </section>
          </div>
        )}
      </div>
    </Modal>
  );
}

export default FieldGuideModal;
