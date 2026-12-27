import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Flame, Heart, Sparkles } from 'lucide-react';
import { sfx } from '../audio/sound';
import { getCardDef, getCardStats, getMonsterDef, ELEMENT_INFO } from '../game/rules';
import { getRestHealPercent, previewUpgrade } from '../game/run';
import type { CardInstance } from '../game/types';
import { CardView } from './CardView';
import { HpBar } from './HpBar';
import { KeywordText, keywordHelpSuffix } from './KeywordText';
import { MonsterArt } from '../art/MonsterArt';
import type { RunScreenProps } from './ScreenProps';
import { RunHud } from './RunHud';

/** Rest site: heal the party or upgrade one card. */
export function RestScreen({ run, actions, muted, onMute, onDeck, onBag, onMenu }: RunScreenProps) {
  const [mode, setMode] = useState<'choose' | 'upgrade'>('choose');
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  const healPct = getRestHealPercent(run);
  const healPercentLabel = Math.round(healPct * 100);
  const allFull = run.party.every((m) => m.hp >= m.maxHp);
  const hasTea = run.relics.includes('hearth_tea');

  const upgradeable = useMemo(() => {
    return [...run.deck]
      .filter((c) => !c.upgraded)
      .sort((a, b) => {
        const da = getCardDef(a.cardId);
        const db = getCardDef(b.cardId);
        const ca = getCardStats(da, a.upgraded).cost;
        const cb = getCardStats(db, b.upgraded).cost;
        if (ca !== cb) return ca - cb;
        return da.name.localeCompare(db.name);
      });
  }, [run.deck]);

  const selectedCard: CardInstance | null = selectedUid ? run.deck.find((c) => c.uid === selectedUid) ?? null : null;
  const preview = selectedCard ? previewUpgrade(run, selectedCard) : null;

  const handleHeal = () => {
    if (allFull) return;
    sfx.play('heal');
    actions.restHeal();
  };

  const handleUpgrade = () => {
    if (!selectedCard) return;
    sfx.play('relic');
    actions.restUpgrade(selectedCard.uid);
  };

  return (
    <div className="sub-screen rest-screen">
      <div className="sub-glow sub-glow--rest" aria-hidden="true" />
      <RunHud run={run} subtitle="Rest Site" onDeck={onDeck} onBag={onBag} onMenu={onMenu} muted={muted} onMute={onMute} />

      <main className="sub-content rest-content">
        <header className="sub-hero rest-hero">
          <div>
            <span className="sub-kicker">Rest Site</span>
            <h1>A Quiet Hollow</h1>
            <p>
              Roots cup a pocket of warm light where the Spire seems to hold its breath. Take a moment to mend wounds or
              sharpen a card before the path climbs on.
            </p>
          </div>
          <div className="rest-hero__art" aria-hidden="true">
            <MonsterArt monsterId={run.party[0]?.speciesId ?? 'mossling'} />
            <span className="rest-firefly rest-firefly--a" />
            <span className="rest-firefly rest-firefly--b" />
            <span className="rest-firefly rest-firefly--c" />
          </div>
        </header>

        {mode === 'choose' ? (
          <>
            <section className="rest-party surface" aria-label="Party health">
              <div className="sub-section-head">
                <div>
                  <h2>Your party</h2>
                  <p>
                    Rest heals <strong>{healPercentLabel}%</strong> of max HP for everyone{hasTea ? ' (Hearthleaf Tea +10%)' : ''}.
                  </p>
                </div>
              </div>
              <div className="rest-party__grid">
                {run.party.map((m) => {
                  const def = getMonsterDef(m.speciesId);
                  const info = ELEMENT_INFO[def.element];
                  const heal = Math.max(1, Math.round(m.maxHp * healPct));
                  const after = Math.min(m.maxHp, m.hp + heal);
                  const fainted = m.hp <= 0;
                  return (
                    <div className="rest-member" key={m.uid}>
                      <div
                        className="rest-member__art"
                        style={{ background: `radial-gradient(circle at 50% 40%, ${info.soft}, ${info.color}55 70%, transparent)` }}
                      >
                        <MonsterArt monsterId={def.id} />
                      </div>
                      <div className="rest-member__body">
                        <div className="rest-member__name">
                          <strong>{def.name}</strong>
                          {fainted ? <span className="rest-member__badge rest-member__badge--faint">Fainted</span> : null}
                        </div>
                        <HpBar value={m.hp} max={m.maxHp} />
                        <span className="rest-member__preview">
                          <Heart size={13} aria-hidden="true" /> +{after - m.hp} HP → {after} / {m.maxHp}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="rest-options">
                <article className="rest-card paper">
                  <div className="rest-card__icon rest-card__icon--heal">
                    <Flame size={24} aria-hidden="true" />
                  </div>
                  <h3>Tend the party</h3>
                  <p>
                    Heal {healPercentLabel}% max HP to every party member. Fainted wildkin wake with the same healing and
                    can rejoin the climb.
                  </p>
                  <button type="button" className="btn btn-primary btn-block" onClick={handleHeal} disabled={allFull}>
                    {allFull ? 'Everyone is at full health' : 'Rest and heal'}
                  </button>
                </article>

                <article className="rest-card paper">
                  <div className="rest-card__icon rest-card__icon--upgrade">
                    <Sparkles size={24} aria-hidden="true" />
                  </div>
                  <h3>Sharpen a card</h3>
                  <p>
                    Upgrade one card in your deck for the rest of the run. Stronger numbers, lower costs, and a golden
                    border to match.
                  </p>
                  <button
                    type="button"
                    className="btn btn-gold btn-block"
                    onClick={() => {
                      sfx.play('select');
                      setMode('upgrade');
                    }}
                    disabled={upgradeable.length === 0}
                  >
                    {upgradeable.length === 0 ? 'Every card is upgraded' : `Choose from ${upgradeable.length} card${upgradeable.length === 1 ? '' : 's'}`}
                  </button>
                </article>
              </div>
            </section>
          </>
        ) : (
          <section className="rest-upgrade" aria-label="Choose a card to upgrade">
            <div className="sub-section-head">
              <div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm rest-back"
                  onClick={() => {
                    sfx.play('click');
                    setMode('choose');
                    setSelectedUid(null);
                  }}
                >
                  <ArrowLeft size={16} aria-hidden="true" /> Back to rest options
                </button>
                <h2>Choose a card to upgrade</h2>
                <p>Tap a card to preview its upgraded text. Upgrades last for the whole run.</p>
              </div>
              <span className="chip chip--gold hide-xs">{upgradeable.length} upgradeable</span>
            </div>

            <div className="card-grid rest-upgrade__grid">
              {upgradeable.map((inst) => {
                const selected = inst.uid === selectedUid;
                const def = getCardDef(inst.cardId);
                const text = getCardStats(def, false).text;
                return (
                  <button
                    key={inst.uid}
                    type="button"
                    className={`card-btn ${selected ? 'is-chosen' : ''}`}
                    onClick={() => {
                      if (selectedUid !== inst.uid) {
                        setSelectedUid(inst.uid);
                        sfx.play('select');
                      }
                    }}
                    aria-pressed={selected}
                    aria-label={`${def.name}. ${text}${keywordHelpSuffix(text)} Tap to preview the upgrade.`}
                  >
                    <CardView cardId={inst.cardId} keywordsInButton />
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </main>

      {mode === 'upgrade' ? (
        <div className="sticky-actions-wrap">
          <div className="sticky-actions sticky-actions--upgrade">
            <div className="upgrade-preview">
              {preview ? (
                <>
                  <div className="upgrade-preview__head">
                    <strong>{preview.name}+</strong>
                    <span className="upgrade-preview__cost">
                      {preview.beforeCost === preview.afterCost
                        ? `${preview.afterCost} Energy`
                        : `${preview.beforeCost} → ${preview.afterCost} Energy`}
                    </span>
                  </div>
                  <p className="upgrade-preview__before">
                    <span>Before</span> <KeywordText text={preview.before} />
                  </p>
                  <p className="upgrade-preview__after">
                    <Check size={14} aria-hidden="true" /> <span>After</span>{' '}
                    <KeywordText text={preview.after} />
                  </p>
                </>
              ) : (
                <p className="upgrade-preview__empty">Select a card above to preview its upgrade.</p>
              )}
            </div>
            {selectedCard && !confirming ? (
              <button
                type="button"
                className="btn btn-gold"
                onClick={() => {
                  sfx.play('click');
                  setConfirming(true);
                }}
              >
                Upgrade this card
                <ArrowRight size={17} aria-hidden="true" />
              </button>
            ) : null}
            {selectedCard && confirming ? (
              <div className="upgrade-confirm">
                <span className="upgrade-confirm__ask">Upgrade {preview?.name}? This cannot be undone.</span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    sfx.play('click');
                    setConfirming(false);
                  }}
                >
                  Cancel
                </button>
                <button type="button" className="btn btn-primary btn-sm" onClick={handleUpgrade}>
                  <Check size={16} aria-hidden="true" /> Confirm upgrade
                </button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default RestScreen;
