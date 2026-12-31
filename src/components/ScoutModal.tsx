import { ArrowRight, Heart, Home, Sparkles, Swords } from 'lucide-react';
import { ElementIcon } from '../art/ElementIcon';
import { MonsterArt } from '../art/MonsterArt';
import { canCaptureEnemy, ELEMENT_INFO, getCaptureThresholdHp, getMonsterDef, getTargetEnemy } from '../game/rules';
import { getSpeciesPerk } from '../game/speciesPerks';
import type { RunState } from '../game/types';
import { CardView } from './CardView';
import { HpBar } from './HpBar';
import { Modal } from './Modal';
import '../styles/species-perks.css';

export interface ScoutModalProps {
  run: RunState;
  onClose: () => void;
}

/**
 * In-battle scouting report for a wild enemy: catch threshold, where a caught
 * wildkin goes (party if there is room, otherwise reserve), and the full catch
 * cards added to the deck on a successful catch.
 */
export function ScoutModal({ run, onClose }: ScoutModalProps) {
  const battle = run.battle;
  if (!battle) return null;
  const enemy = getTargetEnemy(battle);
  if (enemy.kind !== 'wild') return null;
  const def = getMonsterDef(enemy.speciesId);
  const info = ELEMENT_INFO[def.element];
  const thresholdHp = getCaptureThresholdHp(enemy.maxHp);
  const catchable = canCaptureEnemy(enemy);
  const canRecruit = def.recruitable && def.signatureCards.length > 0;
  const joinsParty = run.party.length < 3;
  const destination = joinsParty ? 'party' : 'reserve';
  const destinationLabel = joinsParty ? 'Your party' : 'Your reserve';
  const caughtHp = Math.max(1, Math.round((def.maxHp * 50) / 100));
  const catchCards = def.signatureCards;
  const perk = getSpeciesPerk(def.id);

  return (
    <Modal title={`Scout · ${def.name}`} onClose={onClose} className="modal-panel--scout">
      <div className="scout" data-species-id={def.id}>
        <section className="scout-hero surface" aria-label={`${def.name} overview`}>
          <div
            className="scout-hero__art"
            style={{ background: `radial-gradient(circle at 50% 42%, ${info.soft}, ${info.color}55 70%, transparent 94%)` }}
          >
            <MonsterArt monsterId={def.id} />
          </div>
          <div className="scout-hero__body">
            <span className="scout-kicker">Wild wildkin · {info.label}</span>
            <h3>
              {def.name} <small>{def.title}</small>
            </h3>
            <p className="scout-flavor">{def.flavor}</p>
            {perk ? (
              <div className="species-perk species-perk--scout" aria-label={`Signature perk: ${perk.name}. ${perk.description}`}>
                <span className="species-perk__label">Signature perk</span>
                <strong>{perk.name}</strong>
                <span>{perk.description}</span>
              </div>
            ) : null}
            <div className="scout-hp">
              <HpBar
                value={enemy.hp}
                max={enemy.maxHp}
                enemy
                marks={[
                  {
                    percent: 30,
                    label: 'Catch 30%',
                    tone: 'catch',
                    description: `Catch line at 30% HP (${thresholdHp} HP or less).`,
                  },
                ]}
              />
              <span className={`scout-status ${catchable ? 'is-ready' : ''}`}>
                {catchable ? 'In catch range!' : `${thresholdHp} HP or less to catch`}
              </span>
            </div>
          </div>
        </section>

        <section className="scout-section" aria-labelledby="scout-catch-title">
          <h3 id="scout-catch-title" className="scout-section__title">
            <Sparkles size={16} aria-hidden="true" /> How to catch
          </h3>
          <p className="scout-copy">
            Weaken {def.name} below 30% HP, then play a <strong>Capture Orb</strong> (1 Energy) or press{' '}
            <strong>Catch</strong>. A successful catch ends the battle at once.
          </p>
          {!canRecruit ? (
            <p className="scout-warning">This wildkin cannot be recruited.</p>
          ) : (
            <div className="scout-destination" data-destination={destination}>
              <span className="scout-destination__icon" aria-hidden="true">
                {joinsParty ? <Home size={17} /> : <ArrowRight size={17} />}
              </span>
              <div>
                <strong>
                  Joins {destinationLabel} <span className="scout-destination__tag">{joinsParty ? 'Party slot open' : 'Party full · reserve'}</span>
                </strong>
                <p>
                  {joinsParty
                    ? `Your party has ${run.party.length} of 3 wildkin, so ${def.name} joins the active party.`
                    : `Your party is full (${run.party.length} of 3), so ${def.name} joins your reserve.`}{' '}
                  It arrives at {caughtHp} HP and adds {catchCards.length} cards to your deck.
                </p>
              </div>
            </div>
          )}
        </section>

        {canRecruit ? (
          <section className="scout-section" aria-labelledby="scout-cards-title">
            <div className="scout-section__head">
              <h3 id="scout-cards-title" className="scout-section__title">
                <Swords size={16} aria-hidden="true" /> Catch cards
              </h3>
              <span className="scout-count">
                {catchCards.length} card{catchCards.length === 1 ? '' : 's'} added to your deck
              </span>
            </div>
            <p className="scout-copy">
              Catching {def.name} adds every card below to your deck for the rest of the run.
            </p>
            <div className="scout-cards">
              {catchCards.map((cardId) => (
                <div key={cardId} className="scout-card">
                  <CardView cardId={cardId} />
                </div>
              ))}
            </div>
          </section>
        ) : null}

        <p className="scout-foot">
          <Heart size={13} aria-hidden="true" />
          {canRecruit
            ? `${def.name} joins at ${caughtHp} HP. Current party: ${run.party.length}/3 · reserve: ${run.reserve.length}.`
            : 'Trainer partners and wardens cannot be caught.'}
        </p>
      </div>
    </Modal>
  );
}

export default ScoutModal;
