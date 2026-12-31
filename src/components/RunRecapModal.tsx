import { CalendarDays, Crown, Hash, History, Layers, Package, PawPrint, Sparkles, Star, Swords, Trophy } from 'lucide-react';
import { CARDS } from '../data/cards';
import { MONSTERS } from '../data/monsters';
import { RELICS } from '../data/relics';
import { getChallenge } from '../game/challenges';
import { getStarterLoadout } from '../game/loadouts';
import { getNodeLabel } from '../game/map';
import { oathLabel } from '../game/oath';
import { formatLogOutcome } from '../game/records';
import { ELEMENT_INFO } from '../game/rules';
import { formatSeed } from '../game/seed';
import { getSummitModifierDef, getSummitModifierForLeg } from '../game/summitModifiers';
import { getBestCard } from '../game/runStats';
import type { RunLogEntry, RunRecapDeckCard } from '../game/types';
import { Modal } from './Modal';
import { RecapTimeline } from './RecapTimeline';
import '../styles/run-recap.css';

export interface RunRecapModalProps {
  entry: RunLogEntry;
  onClose: () => void;
}

interface DeckGroup {
  key: string;
  card: RunRecapDeckCard;
  count: number;
}

function formatDate(ms: number): string {
  if (!Number.isFinite(ms)) return '';
  const date = new Date(ms);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
}

function groupDeck(deck: RunRecapDeckCard[]): DeckGroup[] {
  const groups = new Map<string, DeckGroup>();
  for (const card of deck) {
    const path = card.upgradePath === 'b' ? 'b' : 'a';
    const key = `${card.cardId}|${card.upgraded ? '1' : '0'}|${path}`;
    const existing = groups.get(key);
    if (existing) existing.count += 1;
    else groups.set(key, { key, card, count: 1 });
  }
  return Array.from(groups.values()).sort((a, b) => {
    const nameA = CARDS[a.card.cardId]?.name ?? a.card.cardId;
    const nameB = CARDS[b.card.cardId]?.name ?? b.card.cardId;
    return nameA.localeCompare(nameB) || Number(b.card.upgraded) - Number(a.card.upgraded);
  });
}

/** Read-only recap of one finished climb from the Field Guide Climb log. */
export function RunRecapModal({ entry, onClose }: RunRecapModalProps) {
  const def = MONSTERS[entry.starterId];
  const starterName = def?.name ?? entry.starterId;
  const starterElement = def ? ELEMENT_INFO[def.element].label : '';
  const outcome = formatLogOutcome(entry);
  const dateLabel = formatDate(entry.finishedAt);
  const challenge = getChallenge(entry.challengeId);
  const loadout = entry.starterLoadout === 'alternate' ? getStarterLoadout(entry.starterId, 'alternate') : null;
  const recap = entry.recap;
  const modifier = recap?.summitModifierId
    ? getSummitModifierDef(recap.summitModifierId)
    : entry.summitLeg > 0
      ? getSummitModifierForLeg(entry.seed, entry.summitLeg)
      : null;
  const deckGroups = recap ? groupDeck(recap.deck) : [];
  const stats = recap?.stats;
  const bestCard = getBestCard(stats);

  return (
    <Modal title={`Run recap · ${starterName}`} onClose={onClose} className="modal-panel--run-recap">
      <div className="run-recap" data-run-recap>
        <section className="run-recap__hero" aria-label="Run summary">
          <div className="run-recap__who">
            <span className="label">Starter</span>
            <h3>{starterName}</h3>
            <span className={`run-recap__outcome ${entry.won ? 'is-won' : ''}`}>{outcome}</span>
            {starterElement ? <span className="run-recap__element">{starterElement}</span> : null}
          </div>
          <div className="run-recap__score">
            <strong>{entry.score.toLocaleString('en-US')}</strong>
            <span>points</span>
          </div>
          <div className="run-recap__meta">
            <span>
              <Hash size={12} aria-hidden="true" /> Seed {formatSeed(entry.seed)}
            </span>
            {entry.oath > 0 ? (
              <span>
                <Crown size={12} aria-hidden="true" /> {oathLabel(entry.oath)}
              </span>
            ) : null}
            {dateLabel ? (
              <span>
                <CalendarDays size={12} aria-hidden="true" /> {dateLabel}
              </span>
            ) : null}
            {entry.isDaily && entry.dailyDate ? (
              <span>
                <CalendarDays size={12} aria-hidden="true" /> Daily {entry.dailyDate}
              </span>
            ) : null}
            {entry.dailyArchive ? <span className="run-recap__chip">Daily archive</span> : null}
            {entry.dailyPractice && !entry.dailyArchive ? <span className="run-recap__chip">Practice</span> : null}
            {entry.assisted ? (
              <span className="run-recap__chip">
                <Sparkles size={12} aria-hidden="true" /> Assisted
              </span>
            ) : null}
            {challenge ? (
              <span className="run-recap__chip">
                <Trophy size={12} aria-hidden="true" /> {challenge.name}
              </span>
            ) : null}
            {loadout ? <span className="run-recap__chip">{loadout.name} deck</span> : null}
            {entry.summitLeg > 0 ? <span className="run-recap__chip">Summit {entry.summitLeg}</span> : null}
          </div>
          {modifier ? (
            <p className="run-recap__modifier">
              <strong>Summit twist · {modifier.name}:</strong> {modifier.description}
            </p>
          ) : null}
        </section>

        {!recap ? (
          <p className="run-recap__notice">
            Detailed recap was not saved for this older climb. The summary above and the party and held items below come from
            your Climb log.
          </p>
        ) : null}

        <section className="run-recap__section" aria-label="Party and held items">
          <div className="run-recap__two-col">
            <div className="run-recap__card">
              <div className="run-recap__section-head">
                <PawPrint size={15} aria-hidden="true" />
                <h3>Party</h3>
                <span>{entry.partySize ?? entry.party.length} in party</span>
              </div>
              <ul className="run-recap__party">
                {entry.party.map((speciesId) => {
                  const member = MONSTERS[speciesId];
                  return (
                    <li key={speciesId}>
                      <span>{member?.name ?? speciesId}</span>
                      {member ? <small>{ELEMENT_INFO[member.element].label}</small> : null}
                    </li>
                  );
                })}
              </ul>
            </div>
            <div className="run-recap__card">
              <div className="run-recap__section-head">
                <Package size={15} aria-hidden="true" />
                <h3>Held items</h3>
                <span>{entry.relics.length}</span>
              </div>
              {entry.relics.length > 0 ? (
                <ul className="run-recap__relics">
                  {entry.relics.map((relicId) => (
                    <li key={relicId}>
                      <span>{RELICS[relicId]?.name ?? relicId}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="run-recap__empty">No held items at the end of this climb.</p>
              )}
            </div>
          </div>
        </section>

        {recap && stats ? (
          <section className="run-recap__section" aria-label="Climb report stats">
            <div className="run-recap__section-head">
              <Star size={15} aria-hidden="true" />
              <h3>Climb report</h3>
              <span>Whole climb, including Summit legs</span>
            </div>
            <div className="run-recap__stats">
              <div>
                <Swords size={15} aria-hidden="true" />
                <strong>{stats.damageDealt.toLocaleString('en-US')}</strong>
                <span>Damage dealt</span>
              </div>
              <div>
                <Layers size={15} aria-hidden="true" />
                <strong>{stats.cardsPlayed.toLocaleString('en-US')}</strong>
                <span>Cards played</span>
              </div>
              <div>
                <Star size={15} aria-hidden="true" />
                <strong>{bestCard ? bestCard.name : '—'}</strong>
                <span>{bestCard ? `Best card · ${bestCard.damage.toLocaleString('en-US')} damage` : 'Best card'}</span>
              </div>
              <div>
                <PawPrint size={15} aria-hidden="true" />
                <strong>{stats.bondEarned.toLocaleString('en-US')}</strong>
                <span>Bond earned</span>
              </div>
              {stats.damageTaken !== undefined ? (
                <div>
                  <History size={15} aria-hidden="true" />
                  <strong>{stats.damageTaken.toLocaleString('en-US')}</strong>
                  <span>Damage taken</span>
                </div>
              ) : null}
              {stats.biggestHitTaken ? (
                <div>
                  <Swords size={15} aria-hidden="true" />
                  <strong>{stats.biggestHitTaken.amount.toLocaleString('en-US')}</strong>
                  <span>Biggest hit · {stats.biggestHitTaken.source}</span>
                </div>
              ) : null}
            </div>
          </section>
        ) : null}

        {recap ? (
          <section className="run-recap__section" aria-label="Deck at the end">
            <div className="run-recap__section-head">
              <Layers size={15} aria-hidden="true" />
              <h3>Deck at the end</h3>
              <span>{recap.deck.length} cards</span>
            </div>
            <ul className="run-recap__deck">
              {deckGroups.map((group) => {
                const cardDef = CARDS[group.card.cardId];
                const upgradeLabel = group.card.upgraded
                  ? group.card.upgradePath === 'b'
                    ? 'Upgraded · Alt'
                    : 'Upgraded'
                  : '';
                return (
                  <li key={group.key} className={group.card.upgraded ? 'is-upgraded' : ''}>
                    <span className="run-recap__deck-name">
                      {cardDef?.name ?? group.card.cardId}
                      {group.count > 1 ? <strong> ×{group.count}</strong> : null}
                    </span>
                    {upgradeLabel ? <span className="run-recap__deck-tag">{upgradeLabel}</span> : null}
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        {recap && recap.route.length > 0 ? (
          <section className="run-recap__section" aria-label="Route">
            <div className="run-recap__section-head">
              <History size={15} aria-hidden="true" />
              <h3>Route</h3>
              <span>Latest climb leg</span>
            </div>
            <ol className="run-recap__route">
              {recap.route.map((type, index) => (
                <li key={`${index}-${type}`}>
                  <span>{index + 1}</span>
                  {getNodeLabel(type)}
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        {recap ? (
          recap.finalTurns.length > 0 ? (
            <section className="run-recap__section" aria-label="Final turns">
              <div className="run-recap__section-head">
                <History size={15} aria-hidden="true" />
                <h3>{entry.won ? 'Final turns' : 'Last turns before the fall'}</h3>
                <span>Oldest first</span>
              </div>
              <RecapTimeline turns={recap.finalTurns} />
            </section>
          ) : (
            <p className="run-recap__empty run-recap__empty--timeline">No turn-by-turn log was saved for the final battle.</p>
          )
        ) : null}
      </div>
    </Modal>
  );
}

export default RunRecapModal;
