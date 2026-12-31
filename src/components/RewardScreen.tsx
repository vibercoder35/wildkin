import { useEffect, useState, type ReactNode } from 'react';
import { ArrowRight, Check, Coins, Heart, PawPrint, Sparkles } from 'lucide-react';
import { sfx } from '../audio/sound';
import { ElementIcon } from '../art/ElementIcon';
import { MonsterArt } from '../art/MonsterArt';
import { CatchBurst } from './CatchBurst';
import { RelicArt } from '../art/RelicArt';
import { CARDS } from '../data/cards';
import { MONSTERS } from '../data/monsters';
import { RELICS } from '../data/relics';
import { getCardDef, getCardStats, getMonsterDef, getRelicDef, ELEMENT_INFO } from '../game/rules';
import {
  BOND_CARD_LEVEL,
  BOND_EVOLVED_LEVEL,
  BOND_LEVEL_DESCRIPTIONS,
  BOND_LEVEL_NAMES,
  BOND_THRESHOLDS,
  getBondProgress,
  getEvolvedMonsterName,
  isBondableSpecies,
} from '../game/progression';
import {
  getRequestDef,
  getRequestOwnerName,
  getRequestProgressText,
} from '../game/requests';
import { getPactDef } from '../game/pacts';
import { getCardHelperInfo } from '../game/cardFit';
import {
  GAUNTLET_BETWEEN_HEAL_PERCENT,
  getGauntletCleared,
  getGauntletWarden,
} from '../game/gauntlet';
import type { MetaState, RunState } from '../game/types';
import type { RunScreenProps } from './ScreenProps';
import { CardView } from './CardView';
import { keywordHelpSuffix } from './KeywordText';
import { RunHud } from './RunHud';
import '../styles/followup-pacts-forge.css';
import '../styles/reward-relic-choice.css';
import '../styles/card-helpers.css';

export interface RewardScreenProps extends RunScreenProps {
  /** Meta bond totals, used to show live bond progress on the reward screen. */
  meta?: MetaState;
}

export interface GauntletRewardWording {
  round: number;
  total: number;
  final: boolean;
  kicker: string;
  title: string;
  description: string;
  healNote: string;
  buttonLabel: string;
  nextWardenName: string;
}

/** Gauntlet-aware wording for the reward screen between Warden rounds. Null for normal climbs. */
export function getGauntletRewardWording(run: RunState): GauntletRewardWording | null {
  const g = run.gauntlet;
  if (!g) return null;
  const total = Math.max(1, g.totalRounds);
  const round = Math.max(1, Math.min(total, g.round));
  const cleared = Math.max(getGauntletCleared(run), round);
  const final = cleared >= total;
  const wardenId = getGauntletWarden(run);
  const wardenName = wardenId ? getMonsterDef(wardenId).name : 'The Warden';
  const nextId = g.order?.[round];
  const nextWardenName = !final && nextId ? getMonsterDef(nextId).name : '';
  const healPct = Math.round(GAUNTLET_BETWEEN_HEAL_PERCENT * 100);
  const nextRound = round + 1;
  const description = final
    ? 'All three Grove Wardens are beaten. Gather your spoils, then see your gauntlet result.'
    : `One Warden down. Pick your spoils; each living party member heals ${healPct}% max HP before Round ${nextRound}${nextWardenName ? ` against ${nextWardenName}` : ''}.`;
  const healNote = final
    ? 'All three Wardens are defeated. Finish your picks to see your result.'
    : `Between rounds: each living party member heals ${healPct}% max HP. Then Round ${nextRound} of ${total}${nextWardenName ? ` begins against ${nextWardenName}` : ''}.`;
  return {
    round,
    total,
    final,
    kicker: `Warden Gauntlet · Round ${round}/${total}`,
    title: final ? 'The Gauntlet Is Cleared' : `${wardenName} Yields`,
    description,
    healNote,
    buttonLabel: final ? 'See your results' : 'Next Warden',
    nextWardenName,
  };
}

/** Post-battle rewards: plunder, new bonds, relic drops and a 3-card draft. */
export function RewardScreen({ run, actions, muted, onMute, onDeck, onBag, onMenu, meta }: RewardScreenProps) {
  const reward = run.reward;
  const [picked, setPicked] = useState<string | null>(null);
  const [showUpgrades, setShowUpgrades] = useState(false);
  const rewardNodeId = reward?.nodeId ?? '';

  useEffect(() => {
    setShowUpgrades(false);
  }, [rewardNodeId]);

  useEffect(() => {
    if (!reward) return;
    // The victory screen has already played the victory/capture sting.
    const timers: number[] = [];
    const rewardDelay = 180;
    if (reward.relicId) {
      timers.push(window.setTimeout(() => sfx.play('relic'), rewardDelay));
    } else {
      timers.push(window.setTimeout(() => sfx.play('gold'), rewardDelay));
    }
    return () => timers.forEach((timer) => window.clearTimeout(timer));
    // Only re-run when a different battle's reward opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rewardNodeId]);

  if (!reward) return null;

  const gauntletWording = getGauntletRewardWording(run);
  const isGauntlet = Boolean(gauntletWording);
  const isBoss = reward.nodeType === 'boss';
  const isGatekeeper = reward.nodeType === 'gatekeeper';
  const relicChoices = (reward.relicChoices ?? []).filter((id) => Boolean(RELICS[id]));
  const relicChoicePending = relicChoices.length > 0 && reward.relicChoiceMade === false;
  const chosenRelicDef =
    reward.chosenRelicId && RELICS[reward.chosenRelicId] ? getRelicDef(reward.chosenRelicId) : null;
  const caughtDef = reward.caught ? getMonsterDef(reward.caught.speciesId) : null;
  const caughtInfo = caughtDef ? ELEMENT_INFO[caughtDef.element] : null;
  const relic = reward.relicId ? getRelicDef(reward.relicId) : null;
  const pickedDef = picked ? getCardDef(picked) : null;
  const chosenDef = reward.chosenCardId ? getCardDef(reward.chosenCardId) : null;
  const cardChoiceMade = reward.cardChoiceMade;

  /* ---- Optional Spire Pacts offered after some battles ---- */
  const pactOffer = reward.pactOffer;
  const offeredPacts = pactOffer
    ? pactOffer.ids.map((id) => getPactDef(id)).filter((pact): pact is NonNullable<typeof pact> => pact !== null)
    : [];
  const acceptedPactDef = pactOffer?.acceptedId ? getPactDef(pactOffer.acceptedId) : null;
  /* Name the exact reward the accepted pact delivered, not its generic label. */
  const pactGain = ((): ReactNode => {
    if (!acceptedPactDef) return null;
    const reward = acceptedPactDef.reward;
    const gain = pactOffer?.gain;
    const cardNameForUid = (uid: string | undefined): string | null => {
      if (!uid) return null;
      const card = run.deck.find((item) => item.uid === uid);
      const def = card ? CARDS[card.cardId] : undefined;
      if (!card || !def) return null;
      return getCardStats(def, card.upgraded, card.upgradePath ?? 'a').name;
    };
    switch (reward.type) {
      case 'grantRelic': {
        const relicDef = gain?.relicId ? RELICS[gain.relicId] : null;
        if (relicDef) {
          return (
            <>
              Held item gained: <strong>{relicDef.name}</strong>.
            </>
          );
        }
        break;
      }
      case 'addRandomCard': {
        const name = cardNameForUid(gain?.cardUid);
        if (name) {
          const rarity = reward.rarity.charAt(0).toUpperCase() + reward.rarity.slice(1);
          return (
            <>
              {rarity} card added to your deck: <strong>{name}</strong>.
            </>
          );
        }
        break;
      }
      case 'upgradeRandomCards': {
        const names = (gain?.upgradedCardUids ?? [])
          .map(cardNameForUid)
          .filter((name): name is string => name !== null);
        if (names.length > 0) {
          return (
            <>
              {names.length === 1 ? 'Card upgraded: ' : 'Cards upgraded: '}
              {names.map((name, index) => (
                <span key={`${index}-${name}`}>
                  {index > 0 ? ', ' : ''}
                  <strong>{name}</strong>
                </span>
              ))}
              .
            </>
          );
        }
        break;
      }
      case 'gold': {
        const amount = gain?.amount ?? reward.amount;
        return (
          <>
            Gained <strong>{amount} gold</strong>.
          </>
        );
      }
      case 'maxHpGain': {
        const amount = gain?.amount ?? reward.amount;
        return (
          <>
            Every party member gained <strong>+{amount} max HP</strong> and healed {amount} HP.
          </>
        );
      }
    }
    return acceptedPactDef.rewardLabel;
  })();

  /* ---- Visible bond growth and Wildkin requests ---- */
  const bondLevelUps = (run.bondLevelUps ?? []).filter((entry) => isBondableSpecies(entry.speciesId));
  const hasBondTotals = Boolean(meta?.bonds);
  const recentBondEntries = Object.entries(run.recentBondGains ?? {}).flatMap(([speciesId, amount]) => {
    const def = MONSTERS[speciesId];
    if (!def || !isBondableSpecies(speciesId) || amount <= 0) return [];
    // Prefer live meta totals. If the shell has not supplied meta yet, fall back
    // to the level reached in this run so the level-up still reads correctly.
    let totalPoints: number;
    if (hasBondTotals) {
      totalPoints = meta?.bonds?.[speciesId] ?? 0;
    } else {
      const snapshotLevel = run.bondLevels?.[speciesId] ?? 0;
      const runLevel = bondLevelUps
        .filter((entry) => entry.speciesId === speciesId)
        .reduce((best, entry) => Math.max(best, entry.toLevel), 0);
      const level = Math.max(0, Math.min(BOND_THRESHOLDS.length - 1, Math.max(snapshotLevel, runLevel)));
      totalPoints = BOND_THRESHOLDS[level];
    }
    const progress = getBondProgress(totalPoints);
    const pct = progress.maxLevel
      ? 100
      : Math.max(0, Math.min(100, Math.round((progress.current / Math.max(1, progress.next ?? 1)) * 100)));
    return [{ speciesId, def, amount: Math.floor(amount), totalPoints, progress, pct, hasTotals: hasBondTotals }];
  });
  const showBondPanel = recentBondEntries.length > 0 || bondLevelUps.length > 0;
  const requestResult = reward.requestResult ?? null;
  const activeRequest = run.requests?.active ?? null;
  const activeRequestDef = activeRequest ? getRequestDef(activeRequest.defId) : null;
  const requestResultSpecies = requestResult
    ? MONSTERS[requestResult.speciesId]?.name ?? requestResult.speciesId
    : '';
  const activeRequestPct = activeRequest
    ? Math.max(0, Math.min(100, Math.round((activeRequest.progress / Math.max(1, activeRequest.target)) * 100)))
    : 0;

  const handleTake = () => {
    if (!picked) return;
    const before = run.deck.length;
    const res = actions.chooseReward(picked);
    if (res.run && res.run.deck.length > before) sfx.play('card');
    else sfx.play('error');
  };

  const handleSkip = () => {
    sfx.play('click');
    actions.chooseReward(null);
  };

  const handleAcceptPact = (pactId: string) => {
    const alreadyActive = run.pacts?.includes(pactId) ?? false;
    const res = actions.acceptPact(pactId);
    const accepted = !!res.run && !alreadyActive && (res.run.pacts?.includes(pactId) ?? false);
    sfx.play(accepted ? 'relic' : 'error');
  };

  const handleDeclinePacts = () => {
    const wasOpen = Boolean(pactOffer && !pactOffer.resolved);
    actions.declinePacts();
    sfx.play(wasOpen ? 'click' : 'error');
  };

  const handlePickRewardRelic = (relicId: string | null) => {
    const hadPending = relicChoicePending;
    const before = run.relics.length;
    const res = actions.chooseRewardRelic(relicId);
    const picked = Boolean(
      res.run && res.run.reward?.relicChoiceMade === true && hadPending && (relicId === null || res.run.relics.length > before),
    );
    sfx.play(picked ? (relicId ? 'relic' : 'click') : 'error');
  };

  const handleContinue = () => {
    sfx.play('click');
    actions.leaveReward();
  };

  return (
    <div className="sub-screen reward-screen">
      <div className="sub-glow sub-glow--gold" aria-hidden="true" />
      <RunHud
        run={run}
        subtitle={gauntletWording ? `Round ${gauntletWording.round} spoils` : 'Battle spoils'}
        onDeck={onDeck}
        onBag={onBag}
        onMenu={onMenu}
        muted={muted}
        onMute={onMute}
      />

      <main className="sub-content reward-content">
        <header className="sub-hero reward-hero">
          <div>
            <span className="sub-kicker">
              {gauntletWording
                ? gauntletWording.kicker
                : reward.caught
                  ? 'A new bond'
                  : isBoss
                    ? 'The crown is quiet'
                    : isGatekeeper
                      ? 'The gate stands open'
                      : 'Battle won'}
            </span>
            <h1>
              {gauntletWording
                ? gauntletWording.title
                : isBoss
                  ? 'The Warden Yields'
                  : isGatekeeper
                    ? 'The Gatekeeper Falls'
                    : reward.caught
                      ? 'Caught in the Act'
                      : 'Spoils of the Wild'}
            </h1>
            <p>
              {gauntletWording
                ? gauntletWording.description
                : isBoss
                  ? 'The Grove Warden rests at last. The Verdant Spire takes a long, deep breath.'
                  : isGatekeeper
                    ? 'The trial is passed. Choose one held item from the gatekeeper’s cache before the road climbs on.'
                    : reward.caught
                      ? 'Your new ally is already chattering about the road ahead.'
                      : 'The brush settles. Gather what the Spire left behind and pick a card for the climb.'}
            </p>
          </div>
          <div className="reward-gold paper" aria-label={`Earned ${reward.gold} gold`}>
            <Coins size={22} strokeWidth={2.4} aria-hidden="true" />
            <div>
              <strong>+{reward.gold}</strong>
              <span>gold · {run.gold} total</span>
            </div>
          </div>
        </header>

        {gauntletWording ? (
          <p className="reward-heal-note reward-gauntlet-note">
            <Heart size={15} aria-hidden="true" />
            {gauntletWording.healNote}
          </p>
        ) : null}

        {relicChoices.length > 0 ? (
          <section
            className={`reward-relic-choice surface anim-rise ${relicChoicePending ? 'is-open' : 'is-resolved'}`}
            aria-label="Held item reward"
            data-relic-choice-state={relicChoicePending ? 'open' : 'resolved'}
          >
            <div className="sub-section-head">
              <div>
                <span className="label" style={{ color: '#f6c453' }}>
                  {isGatekeeper ? 'Gatekeeper cache' : 'Warden reward'}
                </span>
                <h2>
                  {relicChoicePending
                    ? 'Choose a held item'
                    : reward.chosenRelicId
                      ? 'Held item claimed'
                      : 'Held item left behind'}
                </h2>
                {relicChoicePending ? (
                  <p>Pick one held item to keep for the rest of the climb, or leave all three.</p>
                ) : null}
              </div>
              {relicChoicePending ? <span className="chip chip--gold">Pick one</span> : null}
            </div>
            {relicChoicePending ? (
              <>
                <div className="reward-relic-choice__grid" role="group" aria-label="Held item choices">
                  {relicChoices.map((relicId) => {
                    const option = getRelicDef(relicId);
                    return (
                      <button
                        key={relicId}
                        type="button"
                        className="reward-relic-choice__card"
                        data-relic-id={relicId}
                        onClick={() => handlePickRewardRelic(relicId)}
                        aria-label={`Take ${option.name}: ${option.description}`}
                      >
                        <span className="reward-relic-choice__art" aria-hidden="true">
                          <RelicArt relicId={relicId} />
                        </span>
                        <span className="reward-relic-choice__body">
                          <strong>{option.name}</strong>
                          <small>{option.description}</small>
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="reward-relic-choice__foot">
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => handlePickRewardRelic(null)}>
                    Leave all three
                  </button>
                </div>
              </>
            ) : (
              <div className="reward-relic-choice__done" role="status">
                {chosenRelicDef ? (
                  <div className="reward-relic-choice__picked">
                    <span className="reward-relic-choice__art" aria-hidden="true">
                      <RelicArt relicId={chosenRelicDef.id} />
                    </span>
                    <div>
                      <strong>{chosenRelicDef.name}</strong>
                      <p>{chosenRelicDef.description}</p>
                    </div>
                  </div>
                ) : (
                  <p className="reward-relic-choice__skipped">No held item added. Your pack stays light.</p>
                )}
              </div>
            )}
          </section>
        ) : null}

        {pactOffer && (offeredPacts.length > 0 || pactOffer.resolved) ? (
          <section
            className={`reward-pacts surface anim-rise ${pactOffer.resolved ? 'is-resolved' : 'is-open'}`}
            aria-label="Spire Pacts"
            data-pact-offer-state={pactOffer.resolved ? 'resolved' : 'open'}
          >
            <div className="reward-pacts__head">
              <span className="reward-pacts__icon" aria-hidden="true">
                <Sparkles size={19} />
              </span>
              <div className="reward-pacts__intro">
                <span className="label" style={{ color: '#f6c453' }}>
                  Spire Pacts
                </span>
                <h2>
                  {pactOffer.resolved
                    ? acceptedPactDef
                      ? `${acceptedPactDef.name} is active`
                      : 'You declined the offer'
                    : 'A bargain in the dark'}
                </h2>
                {!pactOffer.resolved ? (
                  <p>
                    Optional bargains. Each burden lasts the rest of this climb. Each reward is immediate. Take one, or
                    leave them both.
                  </p>
                ) : null}
              </div>
              {!pactOffer.resolved ? <span className="reward-pacts__tag">Optional</span> : null}
            </div>

            {!pactOffer.resolved ? (
              <>
                <div className="reward-pacts__grid" role="group" aria-label="Available Spire Pacts">
                  {offeredPacts.map((pact) => (
                    <article key={pact.id} className="reward-pact" data-pact-id={pact.id}>
                      <div className="reward-pact__top">
                        <h3>{pact.name}</h3>
                      </div>
                      <p className="reward-pact__desc">{pact.description}</p>
                      <div className="reward-pact__terms">
                        <div className="reward-pact__term reward-pact__term--burden">
                          <span className="label">Lasting burden</span>
                          <p>{pact.burdenLabel}</p>
                        </div>
                        <div className="reward-pact__term reward-pact__term--reward">
                          <span className="label">Immediate reward</span>
                          <p>
                            <strong>{pact.rewardLabel}</strong>
                          </p>
                          <small>{pact.rewardText}</small>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-gold btn-block reward-pact__accept"
                        onClick={() => handleAcceptPact(pact.id)}
                        aria-label={`Accept ${pact.name}. Burden: ${pact.burdenLabel} Reward: ${pact.rewardLabel}`}
                      >
                        Accept · {pact.name}
                      </button>
                    </article>
                  ))}
                </div>
                <div className="reward-pacts__foot">
                  <span className="reward-pacts__note">
                    Burdens apply for the rest of this climb, including the Summit. Rewards apply at once.
                  </span>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={handleDeclinePacts}>
                    {offeredPacts.length > 1 ? 'Decline both' : 'Decline'}
                  </button>
                </div>
              </>
            ) : (
              <div className="reward-pacts__done" role="status">
                {acceptedPactDef ? (
                  <>
                    <p className="reward-pacts__done-line">
                      <Check size={15} strokeWidth={3} aria-hidden="true" />
                      <span>
                        <strong>{acceptedPactDef.name}</strong> is now in your pack.
                      </span>
                    </p>
                    <p className="reward-pacts__done-reward">
                      <span className="label">Reward received</span> {pactGain}
                    </p>
                    <p className="reward-pacts__done-burden">
                      <span className="label">Lasting burden</span> {acceptedPactDef.burdenLabel}
                    </p>
                  </>
                ) : (
                  <p className="reward-pacts__done-line reward-pacts__done-line--declined">
                    <span>
                      <strong>Offer declined.</strong> No pact burden was added to this climb.
                    </span>
                  </p>
                )}
              </div>
            )}
          </section>
        ) : null}

        {caughtDef && caughtInfo ? (
          <section className="reward-catch paper anim-rise" aria-label={`Caught ${caughtDef.name}`}>
            <div
              className="reward-catch__art"
              style={{
                background: `radial-gradient(circle at 50% 42%, ${caughtInfo.soft}, ${caughtInfo.color}66 66%, transparent 88%)`,
              }}
            >
              <MonsterArt monsterId={caughtDef.id} />
              <CatchBurst />
              <span className="reward-stamp">Caught!</span>
            </div>
            <div className="reward-catch__body">
              <span className="label" style={{ color: 'rgba(24,41,31,.58)' }}>
                {reward.caught?.joinedParty ? 'Joined your party' : 'Sent to reserve · party full'}
              </span>
              <h2>
                {caughtDef.name} <span>{caughtDef.title}</span>
              </h2>
              <p className="reward-catch__line">
                <span className="reward-el-tag" style={{ background: `${caughtInfo.color}33`, borderColor: `${caughtInfo.color}` }}>
                  <ElementIcon element={caughtDef.element} /> {caughtInfo.label}
                </span>
                {reward.caught?.joinedParty
                  ? 'Your new party member joins at half health. The reserve can be checked from the bag at any time.'
                  : 'Your party is full, so it waits safely in reserve. Its cards still join your deck.'}
              </p>
              <div className="reward-catch__cards">
                <span className="label" style={{ color: 'rgba(24,41,31,.55)' }}>
                  +4 signature cards
                </span>
                <div className="starter-card-chips">
                  {caughtDef.signatureCards.map((id) => {
                    const card = getCardDef(id);
                    return (
                      <span className="starter-card-chip" key={id}>
                        <ElementIcon element={card.element} />
                        {card.name}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        ) : null}

        {showBondPanel ? (
          <section className="reward-bonds surface anim-rise" aria-label="Bond growth">
            <div className="reward-bonds__head">
              <span className="reward-bonds__icon" aria-hidden="true">
                <Sparkles size={19} />
              </span>
              <div>
                <span className="label" style={{ color: '#f6c453' }}>
                  Bond growth
                </span>
                <h2>Bonds grow</h2>
                <p>Fighting beside your wildkin builds trust. Higher bonds unlock stronger signature cards and new forms in future runs.</p>
              </div>
            </div>

            {bondLevelUps.length > 0 ? (
              <div className="reward-bond-ups" role="status">
                {bondLevelUps.map((up, index) => {
                  const def = MONSTERS[up.speciesId];
                  if (!def) return null;
                  const level = Math.max(0, Math.min(BOND_LEVEL_NAMES.length - 1, up.toLevel));
                  return (
                    <div
                      key={`${up.speciesId}-${up.fromLevel}-${up.toLevel}-${index}`}
                      className="reward-bond-up"
                      data-species-id={up.speciesId}
                      data-bond-level={level}
                    >
                      <span className="reward-bond-up__icon" aria-hidden="true">
                        <Sparkles size={15} />
                      </span>
                      <span className="reward-bond-up__art" aria-hidden="true">
                        <MonsterArt monsterId={def.id} evolved={level >= BOND_EVOLVED_LEVEL} />
                      </span>
                      <div className="reward-bond-up__body">
                        <strong>
                          {def.name} reached {BOND_LEVEL_NAMES[level]}!
                        </strong>
                        <p>{BOND_LEVEL_DESCRIPTIONS[level]}</p>
                        {level === BOND_CARD_LEVEL ? (
                          <small>Future runs start with {def.name}’s signature cards upgraded.</small>
                        ) : null}
                        {level >= BOND_EVOLVED_LEVEL ? (
                          <small>
                            New look unlocked: {getEvolvedMonsterName(def)} — shown in the Field Guide and title screen.
                          </small>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : null}

            {recentBondEntries.length > 0 ? (
              <ul className="reward-bond-list">
                {recentBondEntries.map(({ speciesId, def, amount, totalPoints, progress, pct, hasTotals }) => {
                  const info = ELEMENT_INFO[def.element];
                  return (
                    <li key={speciesId} className="reward-bond" data-species-id={speciesId}>
                      <span
                        className="reward-bond__art"
                        style={{ background: `radial-gradient(circle at 50% 42%, ${info.soft}, ${info.color}55 68%, transparent 90%)` }}
                        aria-hidden="true"
                      >
                        <MonsterArt monsterId={def.id} />
                      </span>
                      <div className="reward-bond__body">
                        <div className="reward-bond__top">
                          <strong>{def.name}</strong>
                          <span className="reward-bond__gain">+{amount} bond</span>
                          <span className="reward-bond__level">
                            {progress.levelName}
                            {progress.maxLevel ? ' · max' : ` · ${progress.current}/${progress.next} to next`}
                          </span>
                        </div>
                        <div
                          className="reward-bond__bar"
                          role="progressbar"
                          aria-label={`${def.name} bond progress`}
                          aria-valuemin={0}
                          aria-valuemax={progress.maxLevel ? 1 : progress.next ?? 1}
                          aria-valuenow={progress.maxLevel ? 1 : progress.current}
                        >
                          <span style={{ width: `${pct}%` }} />
                        </div>
                        <span className="reward-bond__total">
                          {!hasTotals
                            ? `Bond Lv ${progress.level} reached`
                            : progress.maxLevel
                              ? `${totalPoints} bond points · max level`
                              : `${totalPoints} bond points in total`}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </section>
        ) : null}

        {requestResult || (activeRequest && activeRequestDef) ? (
          <section
            className={`reward-request ${requestResult ? 'is-complete' : 'is-active'}`}
            aria-label={requestResult ? 'Wildkin request complete' : 'Wildkin request'}
          >
            {requestResult ? (
              <>
                <span className="reward-request__icon" aria-hidden="true">
                  <PawPrint size={20} />
                </span>
                <div className="reward-request__body">
                  <span className="label">Wildkin request complete</span>
                  <h3>
                    {requestResultSpecies}: {requestResult.title}
                  </h3>
                  <p>Reward claimed — {requestResult.rewardText}.</p>
                </div>
                <span className="reward-request__badge">
                  <Check size={13} strokeWidth={3} aria-hidden="true" /> Complete
                </span>
              </>
            ) : activeRequest && activeRequestDef ? (
              <>
                <span className="reward-request__icon" aria-hidden="true">
                  <PawPrint size={20} />
                </span>
                <div className="reward-request__body">
                  <span className="label">Wildkin request · in progress</span>
                  <h3>
                    {getRequestOwnerName(activeRequestDef)}: {activeRequestDef.title}
                  </h3>
                  <p>
                    {activeRequestDef.description} <strong>Reward: {activeRequestDef.rewardLabel}.</strong>
                  </p>
                  <div className="reward-request__progress-row">
                    <div
                      className="reward-request__bar"
                      role="progressbar"
                      aria-label="Wildkin request progress"
                      aria-valuemin={0}
                      aria-valuemax={activeRequest.target}
                      aria-valuenow={Math.min(activeRequest.target, activeRequest.progress)}
                    >
                      <span style={{ width: `${activeRequestPct}%` }} />
                    </div>
                    <span className="reward-request__count">{getRequestProgressText(activeRequest)}</span>
                  </div>
                  <small>Progress resets each battle. Win a battle with the goal met to claim the reward.</small>
                </div>
              </>
            ) : null}
          </section>
        ) : null}

        {relic || reward.healed ? (
          <div className="reward-extras">
            {relic ? (
              <section className="reward-relic surface anim-rise" aria-label={`Held item found: ${relic.name}`}>
                <span className="reward-relic__art">
                  <RelicArt relicId={relic.id} />
                </span>
                <div>
                  <span className="label" style={{ color: '#f6c453' }}>
                    Held item found
                  </span>
                  <h3>{relic.name}</h3>
                  <p>{relic.description}</p>
                </div>
              </section>
            ) : null}
            {reward.healed ? (
              <p className="reward-heal-note">
                <Heart size={15} aria-hidden="true" />
                Dewdrop Moss mended up to {reward.healed} HP on each conscious party member.
              </p>
            ) : null}
          </div>
        ) : null}

        <section className="reward-draft" aria-label="Card reward">
          {!cardChoiceMade ? (
            <>
              <div className="sub-section-head">
                <div>
                  <h2>Choose a card</h2>
                  <p>
                    One of these joins your deck for the rest of {isGauntlet ? 'the gauntlet' : 'the run'}.
                  </p>
                </div>
                <div className="card-helper-head">
                  <button
                    type="button"
                    className={`card-helper-toggle ${showUpgrades ? 'is-active' : ''}`}
                    aria-pressed={showUpgrades}
                    title="Preview the classic upgraded version of each card"
                    onClick={() => {
                      setShowUpgrades((value) => !value);
                      sfx.play('click');
                    }}
                  >
                    <Sparkles size={13} aria-hidden="true" /> {showUpgrades ? 'Showing upgrades' : 'Show upgrades'}
                  </button>
                  <span className="chip chip--gold hide-xs">
                    <Sparkles size={14} aria-hidden="true" /> Draft reward
                  </span>
                </div>
              </div>
              <div className="reward-cards" role="group" aria-label="Card choices">
                {reward.cardChoices.map((cardId) => {
                  const def = getCardDef(cardId);
                  const selected = picked === cardId;
                  const helper = getCardHelperInfo(run, cardId, showUpgrades);
                  const previewStats = getCardStats(def, showUpgrades, 'a');
                  return (
                    <button
                      key={cardId}
                      type="button"
                      className={`card-btn reward-card-btn ${selected ? 'is-chosen' : ''} ${showUpgrades ? 'is-upgrade-preview' : ''}`}
                      onClick={() => {
                        if (picked !== cardId) {
                          setPicked(cardId);
                          sfx.play('select');
                        }
                      }}
                      aria-pressed={selected}
                      aria-label={`${showUpgrades ? 'Upgraded preview. ' : ''}${previewStats.name}, ${def.element}. ${previewStats.text}${keywordHelpSuffix(previewStats.text)} ${helper.ownedLabel}. Tags: ${helper.tags.join(', ')}. ${helper.fit.detail}`}
                    >
                      <CardView cardId={cardId} upgraded={showUpgrades} keywordsInButton />
                      {selected ? (
                        <span className="reward-card-check" aria-hidden="true">
                          <Check size={16} strokeWidth={3.2} />
                        </span>
                      ) : null}
                      <div className={`card-helper reward-card-helper ${showUpgrades ? 'is-upgrade-preview' : ''}`}>
                        <div className="card-helper__row">
                          <span className={`card-helper__owned ${helper.isNew ? 'is-new' : ''}`}>{helper.ownedLabel}</span>
                          <span className={`card-helper__fit card-helper__fit--${helper.fit.kind}`} title={helper.fit.detail}>
                            {helper.fit.label}
                          </span>
                        </div>
                        <div className="card-helper__tags">
                          {helper.tags.map((tag) => (
                            <span key={tag} className="card-helper__tag">
                              {tag}
                            </span>
                          ))}
                        </div>
                        <p className="card-helper__note">{helper.fit.detail}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
              {reward.cardChoices.length > 1 ? (
                <p className="reward-swipe-hint">Swipe to see all {reward.cardChoices.length} cards.</p>
              ) : null}
            </>
          ) : (
            <div className="reward-choice-done anim-pop">
              {chosenDef ? (
                <>
                  <div className="sub-section-head">
                    <div>
                      <h2>Added to your deck</h2>
                      <p>{chosenDef.name} is ready for the next battle.</p>
                    </div>
                  </div>
                  <div className="reward-chosen-card">
                    <CardView cardId={chosenDef.id} />
                  </div>
                </>
              ) : (
                <div className="reward-skipped">
                  <span className="reward-skipped__icon" aria-hidden="true">
                    <Check size={20} />
                  </span>
                  <div>
                    <h2>Card reward skipped</h2>
                    <p>A lighter deck draws its best cards more often. Your deck stays at {run.deck.length} cards.</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </main>

      <div className="sticky-actions-wrap">
        <div className="sticky-actions">
          {relicChoicePending ? (
            <span className="sticky-actions__note sticky-actions__note--relic">
              Pick a held item above, or leave all three, to continue.
            </span>
          ) : !cardChoiceMade ? (
            <>
              <button type="button" className="btn btn-ghost" onClick={handleSkip}>
                Skip cards
              </button>
              <button type="button" className="btn btn-primary" onClick={handleTake} disabled={!picked}>
                {pickedDef ? `Take ${pickedDef.name}` : 'Take card'}
                <ArrowRight size={17} aria-hidden="true" />
              </button>
            </>
          ) : (
            <>
              <span className="sticky-actions__note hide-xs">
                {gauntletWording
                  ? gauntletWording.final
                    ? 'Gauntlet complete'
                    : `Next: Round ${gauntletWording.round + 1}${gauntletWording.nextWardenName ? ` · ${gauntletWording.nextWardenName}` : ''}`
                  : chosenDef
                    ? `Added ${chosenDef.name}`
                    : 'No card added'}
              </span>
              <button type="button" className="btn btn-gold" onClick={handleContinue}>
                {gauntletWording ? gauntletWording.buttonLabel : isBoss ? 'See your results' : 'Continue climb'}
                <ArrowRight size={17} aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default RewardScreen;
