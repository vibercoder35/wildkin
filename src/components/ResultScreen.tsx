import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  Coins,
  Crown,
  Flame,
  Footprints,
  Heart,
  HeartCrack,
  Layers,
  Lock,
  PawPrint,
  RotateCcw,
  Share2,
  Sparkles,
  Star,
  Swords,
  Trophy,
} from 'lucide-react';
import { sfx } from '../audio/sound';
import { ElementIcon } from '../art/ElementIcon';
import { MonsterArt } from '../art/MonsterArt';
import { OATH_RULES, oathLabel, oathRoman } from '../game/oath';
import { getCardDef, getMonsterDef, ELEMENT_INFO } from '../game/rules';
import { getClearedFloors, getResultFloor, getWardenDefeats } from '../game/run';
import { getChallenge } from '../game/challenges';
import { getDailyRule } from '../game/daily';
import { getSummitBoonChoices, getSummitBoonName } from '../game/summit';
import { getRunSummitModifier } from '../game/summitModifiers';
import { getStarterLoadout } from '../game/loadouts';
import { buildReplayOptions, formatSeed, formatShareText } from '../game/seed';
import { isAssistedRun } from '../game/assists';
import { getMilestoneDef } from '../game/milestones';
import { getBestCard } from '../game/runStats';
import { buildDefeatRecap, buildDefeatTimeline } from '../game/defeatRecap';
import {
  GAUNTLET_ROUNDS,
  buildGauntletReplayOptions,
  formatGauntletShareText,
  formatGauntletTime,
  getGauntletCleared,
  getGauntletScoreBreakdown,
  getGauntletTimeMs,
  getGauntletWarden,
} from '../game/gauntlet';
import { MAX_SUMMIT_LEG, type MetaState, type RunState, type StartRunOptions } from '../game/types';
import { RecapTimeline } from './RecapTimeline';
import '../styles/followup-result.css';
import '../styles/run-recap.css';

export interface ResultScreenProps {
  run: RunState;
  meta: MetaState;
  onTitle: () => void;
  onNewRun: (starterId: string, options?: StartRunOptions) => void;
  onSummit: () => void;
  /** Pick one Summit boon after a cleared Summit leg (wired to actions.chooseSummitBoon). */
  onChooseBoon?: (boonId: string) => void;
}

/** End-of-run summary: victory or defeat, score breakdown and unlocks. */
export function ResultScreen({ run, meta, onTitle, onNewRun, onSummit, onChooseBoon }: ResultScreenProps) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle');
  const copyTimerRef = useRef<number | null>(null);

  const won = run.phase === 'won';
  const summitLeg = run.summitLeg ?? 0;
  const isSummit = summitLeg > 0;
  const summitCapped = summitLeg >= MAX_SUMMIT_LEG;
  const starterDef = getMonsterDef(run.starterId);
  const starterInfo = ELEMENT_INFO[starterDef.element];
  const scorer = run.party[0]?.speciesId ?? run.starterId;
  const score = run.score ?? 0;
  const gauntlet = run.gauntlet ?? null;
  const isGauntlet = Boolean(gauntlet);
  const gauntletCleared = isGauntlet ? getGauntletCleared(run) : 0;
  const gauntletTotal = gauntlet?.totalRounds ?? GAUNTLET_ROUNDS;
  const gauntletRound = gauntlet?.round ?? 1;
  const gauntletTimeMs = isGauntlet ? getGauntletTimeMs(run) : 0;
  const gauntletWardenId = isGauntlet ? getGauntletWarden(run) : null;
  const gauntletWardenName = gauntletWardenId ? getMonsterDef(gauntletWardenId).name : '';
  const gauntletBestScore = meta.gauntletBestScore ?? 0;
  const gauntletBestTimeMs = meta.gauntletBestTimeMs;
  const gauntletNewBestScore = isGauntlet && score > 0 && score >= gauntletBestScore;
  const gauntletNewBestTime =
    isGauntlet && won && (gauntletBestTimeMs === undefined || gauntletTimeMs <= gauntletBestTimeMs);
  const assisted = isAssistedRun(run);
  const archivedPractice = Boolean(run.dailyArchive);
  const isBest = !isGauntlet && !run.dailyPractice && !assisted && score > 0 && score >= meta.bestScore;
  const newMilestoneDefs = (run.newMilestones ?? [])
    .map((id) => getMilestoneDef(id))
    .filter((def): def is NonNullable<typeof def> => Boolean(def));
  const challenge = getChallenge(run.challengeId);
  const dailyRule = run.isDaily ? getDailyRule(run.dailyRuleId) : null;
  const pendingBoon = Boolean(won && run.pendingSummitBoon && !summitCapped);
  const boonChoices = pendingBoon ? getSummitBoonChoices(run) : [];
  const summitModifier = getRunSummitModifier(run);
  const unlockedVoltfin = run.unlocks?.includes('voltfin') ?? false;
  const voltfin = getMonsterDef('voltfin');
  const voltfinInfo = ELEMENT_INFO[voltfin.element];
  const oathRank = run.oath ?? 0;
  const oathRecord = meta.oathRecords?.[String(oathRank)];
  const newOathRule = run.newOath ? OATH_RULES.find((rule) => rule.rank === run.newOath) : undefined;
  const clearedFloors = getClearedFloors(run);
  const climbStats = run.stats;
  const bestCard = getBestCard(climbStats);
  const defeatRecap = won || isGauntlet ? null : buildDefeatRecap(run);
  const gauntletDefeatTimeline = isGauntlet && !won ? buildDefeatTimeline(run.battle?.log) : [];
  const wardenDefeats = getWardenDefeats(run);
  const reachedFloor = getResultFloor(run);
  const shareText = isGauntlet
    ? formatGauntletShareText({
        starterId: run.starterId,
        seed: run.seed,
        score,
        cleared: gauntletCleared,
        total: gauntletTotal,
        won,
        timeMs: won ? gauntletTimeMs : undefined,
        starterLoadout: run.starterLoadout,
      })
    : formatShareText({
        starterName: starterDef.name,
        seed: run.seed,
        score,
        floor: reachedFloor,
        won,
        oath: oathRank,
        isDaily: run.isDaily,
        dailyDate: run.dailyDate,
        summitLeg,
        assisted,
        dailyPractice: Boolean(run.dailyPractice),
        challengeName: challenge?.name,
        loadoutName:
          run.starterLoadout === 'alternate' ? getStarterLoadout(run.starterId, 'alternate').name : undefined,
      });

  const heroKicker = isGauntlet
    ? won
      ? 'Gauntlet cleared'
      : `Gauntlet · Round ${gauntletRound} ended`
    : won
      ? isSummit
        ? `Summit ${summitLeg} cleared`
        : 'Run complete'
      : isSummit
        ? `Summit ${summitLeg} ended`
        : 'Run ended';
  const heroTitle = isGauntlet
    ? won
      ? 'All Three Crowns Fall'
      : 'The Gauntlet Ends Here'
    : won
      ? isSummit
        ? 'The Summit Blooms Again'
        : 'The Spire Blooms for You'
      : isSummit
        ? 'The Summit Claims You'
        : 'The Climb Ends Here';
  const heroBody = isGauntlet
    ? won
      ? `${starterDef.name} and the party topple all three Grove Wardens in ${formatGauntletTime(gauntletTimeMs)}. The gauntlet record is yours.`
      : `${starterDef.name} and the party clear ${gauntletCleared} of ${gauntletTotal} Grove Wardens before ${gauntletWardenName || 'the next Warden'} stops the run in Round ${gauntletRound}. The gauntlet waits for another try.`
    : won
      ? isSummit
        ? `${starterDef.name} and the party topple the Warden of Summit ${summitLeg}. The air grows thinner above the crown, and a higher path unfolds.`
        : `${starterDef.name} and the party stand at the crown of the Verdant Spire as the old Warden rests. The forest will remember this climb.`
      : isSummit
        ? `${starterDef.name} and the party fall on floor ${reachedFloor} of Summit ${summitLeg}. They beat the Warden below, and the Summit waits for another try.`
        : `${starterDef.name} and the party retreat to mend their hurts. The Verdant Spire waits, patient as ever, for the next climb.`;

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      sfx.play(won ? 'victory' : 'defeat');
    }, 220);
    return () => window.clearTimeout(timer);
    // Play once for this finished run.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run.id]);

  const floors = clearedFloors;
  const goldBonus = Math.floor(run.gold / 2);
  const gauntletRowIcons = {
    wardens: Crown,
    clear: Trophy,
    upgrades: Sparkles,
    relics: Layers,
    health: Heart,
    gold: Coins,
  } as const;
  const breakdown = isGauntlet
    ? getGauntletScoreBreakdown(run).map((row) => ({
        icon: gauntletRowIcons[row.key],
        label: row.label,
        detail: row.detail,
        points: row.points,
      }))
    : [
        { icon: Footprints, label: 'Floors climbed', detail: `${floors} × 30`, points: floors * 30 },
        { icon: Swords, label: 'Battles won', detail: `${run.battlesWon} × 10`, points: run.battlesWon * 10 },
        { icon: PawPrint, label: 'Wildkin caught', detail: `${run.totalCaught} × 25`, points: run.totalCaught * 25 },
        { icon: Layers, label: 'Held items', detail: `${run.relics.length} × 15`, points: run.relics.length * 15 },
        { icon: Coins, label: 'Gold carried', detail: `${run.gold} ÷ 2`, points: goldBonus },
      ];
  if (!isGauntlet && wardenDefeats > 0) {
    breakdown.push({
      icon: Crown,
      label: wardenDefeats > 1 ? 'Wardens defeated' : 'Warden defeated',
      detail: wardenDefeats > 1 ? `${wardenDefeats} × 300` : 'Victory bonus',
      points: wardenDefeats * 300,
    });
  }
  if (!isGauntlet && challenge) {
    const baseTotal = breakdown.reduce((sum, row) => sum + row.points, 0);
    breakdown.push({
      icon: Trophy,
      label: `${challenge.name} challenge`,
      detail: challenge.bonusLabel,
      points: Math.max(0, score - baseTotal),
    });
  }

  const copyShareText = async (): Promise<void> => {
    let ok = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(shareText);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) {
      try {
        const area = document.createElement('textarea');
        area.value = shareText;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.top = '0';
        area.style.left = '0';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.focus();
        area.select();
        ok = document.execCommand('copy');
        document.body.removeChild(area);
      } catch {
        ok = false;
      }
    }
    sfx.play(ok ? 'click' : 'error');
    setCopyState(ok ? 'copied' : 'error');
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopyState('idle'), 2000);
  };

  return (
    <div className={`sub-screen result-screen ${won ? 'result-screen--won' : 'result-screen--lost'}`}>
      <div className="sub-glow sub-glow--result" aria-hidden="true" />
      <div className="result-rays" aria-hidden="true" />

      <main className="sub-content result-content">
        <header className="result-hero">
          <div className="result-orb paper" aria-hidden="true">
            <div
              className="result-orb__art"
              style={{ background: `radial-gradient(circle at 50% 42%, ${starterInfo.soft}, ${starterInfo.color}55 68%, transparent 88%)` }}
            >
              <MonsterArt monsterId={scorer} />
            </div>
            <span className="result-orb__badge">{won ? <Crown size={20} /> : <HeartCrack size={20} />}</span>
          </div>
          <span className="sub-kicker">{heroKicker}</span>
          <h1>{heroTitle}</h1>
          <p>{heroBody}</p>
        </header>

        <section className="result-score paper anim-rise" aria-label="Run score">
          <div className="result-score__main">
            <span className="label" style={{ color: 'rgba(24,41,31,.58)' }}>
              Final score
            </span>
            <strong>{score.toLocaleString()}</strong>
            {isGauntlet ? (
              <div className="result-gauntlet-bests" aria-label="Gauntlet records">
                <span className={`gauntlet-best-badge ${gauntletNewBestScore ? 'is-new' : ''}`}>
                  <Star size={14} aria-hidden="true" />{' '}
                  {gauntletNewBestScore ? 'New best score' : `Best score: ${gauntletBestScore.toLocaleString()}`}
                </span>
                {won || gauntletBestTimeMs !== undefined ? (
                  <span className={`gauntlet-best-badge ${gauntletNewBestTime ? 'is-new' : ''}`}>
                    <Sparkles size={14} aria-hidden="true" />{' '}
                    {gauntletNewBestTime
                      ? `New best clear · ${formatGauntletTime(gauntletTimeMs)}`
                      : `Best clear: ${gauntletBestTimeMs !== undefined ? formatGauntletTime(gauntletBestTimeMs) : '—'}`}
                  </span>
                ) : null}
              </div>
            ) : isBest ? (
              <span className="result-best">
                <Star size={14} aria-hidden="true" /> Personal best
              </span>
            ) : (
              <span className="result-best result-best--muted">
                <Trophy size={14} aria-hidden="true" /> Best: {meta.bestScore.toLocaleString()}
              </span>
            )}
          </div>
          <div className="result-score__side">
            {won ? <span className="result-stamp result-stamp--win">Victory</span> : <span className="result-stamp result-stamp--loss">Defeat</span>}
            <span className="result-score__meta">
              {starterDef.name} · Seed {formatSeed(run.seed)}
              {isGauntlet ? ' · Warden Gauntlet' : ''}
              {oathRank > 0 ? ` · ${oathLabel(oathRank)}` : ''}
              {run.isDaily && run.dailyDate ? ` · Daily ${run.dailyDate}` : ''}
              {run.isDaily && run.dailyPractice ? ' (Practice)' : ''}
              {challenge ? ` · ${challenge.name}` : ''}
              {isSummit ? ` · Summit ${summitLeg}` : ''}
            </span>
            {isGauntlet ? (
              <>
                <span className="result-score__meta">
                  Wardens defeated: <strong>{gauntletCleared} / {gauntletTotal}</strong> · Time:{' '}
                  <strong>{formatGauntletTime(gauntletTimeMs)}</strong>
                </span>
                <span className="result-score__meta">
                  Local best: <strong>{gauntletBestScore.toLocaleString()} pts</strong>
                  {gauntletBestTimeMs !== undefined ? (
                    <>
                      {' '}
                      · <strong>{formatGauntletTime(gauntletBestTimeMs)}</strong> best clear
                    </>
                  ) : null}
                </span>
              </>
            ) : null}
            {dailyRule ? (
              <span className="result-score__meta">
                Daily rule: <strong>{dailyRule.name}</strong> — {dailyRule.description}
              </span>
            ) : null}
            {challenge ? (
              <span className="result-score__meta">
                Challenge: <strong>{challenge.name}</strong> — {challenge.description} ({challenge.bonusLabel})
              </span>
            ) : null}
            {assisted ? (
              <span className="result-score__meta result-score__meta--assist">
                Assisted run — no records, best scores or unlocks changed.
              </span>
            ) : null}
            {archivedPractice ? (
              <span className="result-score__meta result-score__meta--archive">
                Daily archive practice — streaks, records and attempts were not changed.
              </span>
            ) : run.dailyPractice ? (
              <span className="result-score__meta">
                Practice attempt — this Daily was already scored today, so no records changed.
              </span>
            ) : null}
            {summitModifier ? (
              <span className="result-score__meta">
                Summit twist: <strong>{summitModifier.name}</strong> — {summitModifier.description}
              </span>
            ) : null}
            {run.summitBoons && run.summitBoons.length > 0 ? (
              <span className="result-score__meta">
                Summit boons: {run.summitBoons.map((id) => getSummitBoonName(id)).join(', ')}
              </span>
            ) : null}
            {!isGauntlet ? (
              <>
                <span className="result-score__meta">
                  {meta.runsWon} win{meta.runsWon === 1 ? '' : 's'} in {meta.runsPlayed} run{meta.runsPlayed === 1 ? '' : 's'}
                </span>
                {oathRecord && oathRecord.runs > 0 ? (
                  <span className="result-score__meta result-score__meta--oath">
                    Best at {oathLabel(oathRank)}: {oathRecord.bestScore.toLocaleString()}
                  </span>
                ) : null}
              </>
            ) : null}
          </div>
        </section>

        <section className="result-share" aria-label="Share result">
          <div className="result-share__text">
            <span className="label">{isGauntlet ? 'Share this gauntlet' : 'Share this climb'}</span>
            <code className="result-share__preview">{shareText}</code>
          </div>
          <button
            type="button"
            className={`btn btn-ghost result-copy ${copyState === 'copied' ? 'is-copied' : ''}`}
            onClick={() => {
              void copyShareText();
            }}
            aria-live="polite"
          >
            {copyState === 'copied' ? <Check size={17} aria-hidden="true" /> : <Share2 size={17} aria-hidden="true" />}
            {copyState === 'copied' ? 'Copied!' : 'Copy result'}
          </button>
          {copyState === 'error' ? (
            <span className="result-share__error" role="alert">
              Copy did not work. Select the text above and copy it by hand.
            </span>
          ) : null}
        </section>

        <div className="result-grid">
          <section className="surface result-breakdown" aria-label="Score breakdown">
            <h2 className="panel-heading">{isGauntlet ? 'How the gauntlet score added up' : 'How the score added up'}</h2>
            <ul className="result-rows">
              {breakdown.map((row) => (
                <li key={row.label}>
                  <span className="result-rows__icon" aria-hidden="true">
                    <row.icon size={16} />
                  </span>
                  <span className="result-rows__label">
                    <strong>{row.label}</strong>
                    <small>{row.detail}</small>
                  </span>
                  <span className="result-rows__points">+{row.points}</span>
                </li>
              ))}
            </ul>
            <div className="result-total">
              <span>Total</span>
              <strong>{score.toLocaleString()}</strong>
            </div>
          </section>

          <section className="surface result-stats" aria-label="Run statistics">
            <h2 className="panel-heading">{isGauntlet ? 'The gauntlet in numbers' : 'The climb in numbers'}</h2>
            {isGauntlet ? (
              <div className="result-stats__grid">
                <div>
                  <Crown size={17} aria-hidden="true" />
                  <strong>
                    {gauntletCleared}/{gauntletTotal}
                  </strong>
                  <span>Wardens defeated</span>
                </div>
                <div>
                  <Sparkles size={17} aria-hidden="true" />
                  <strong>{formatGauntletTime(gauntletTimeMs)}</strong>
                  <span>Time</span>
                </div>
                <div>
                  <Swords size={17} aria-hidden="true" />
                  <strong>{run.battlesWon}</strong>
                  <span>Warden fights won</span>
                </div>
                <div>
                  <Layers size={17} aria-hidden="true" />
                  <strong>{run.deck.length}</strong>
                  <span>Cards in deck</span>
                </div>
                <div>
                  <Heart size={17} aria-hidden="true" />
                  <strong>{run.relics.length}</strong>
                  <span>Held items</span>
                </div>
                <div>
                  <Coins size={17} aria-hidden="true" />
                  <strong>{run.goldEarned}</strong>
                  <span>Gold earned</span>
                </div>
              </div>
            ) : (
              <div className="result-stats__grid">
                <div>
                  <Footprints size={17} aria-hidden="true" />
                  <strong>{floors}</strong>
                  <span>Floors climbed</span>
                </div>
                <div>
                  <Swords size={17} aria-hidden="true" />
                  <strong>{run.battlesWon}</strong>
                  <span>Battles won</span>
                </div>
                <div>
                  <PawPrint size={17} aria-hidden="true" />
                  <strong>{run.totalCaught}</strong>
                  <span>Wildkin caught</span>
                </div>
                <div>
                  <Coins size={17} aria-hidden="true" />
                  <strong>{run.goldEarned}</strong>
                  <span>Gold earned</span>
                </div>
                <div>
                  <Layers size={17} aria-hidden="true" />
                  <strong>{run.deck.length}</strong>
                  <span>Cards in deck</span>
                </div>
                <div>
                  <Heart size={17} aria-hidden="true" />
                  <strong>{run.relics.length}</strong>
                  <span>Held items</span>
                </div>
              </div>
            )}
            <p className="result-flavor">
              <Sparkles size={14} aria-hidden="true" />
              {isGauntlet
                ? `Best gauntlet score: ${gauntletBestScore.toLocaleString()} pts${
                    gauntletBestTimeMs !== undefined ? ` · Best clear: ${formatGauntletTime(gauntletBestTimeMs)}` : ''
                  }. Normal Spire records did not change.`
                : won
                  ? `Highest floor reached: ${meta.highestFloor}. Total wildkin caught across all runs: ${meta.totalCaught}.`
                  : `Highest floor reached: ${meta.highestFloor}. Best score: ${meta.bestScore.toLocaleString()}.`}
            </p>
          </section>
        </div>

        {defeatRecap ? (
          <section className="surface result-defeat-recap" aria-label="How the run ended" data-defeat-recap>
            <h2 className="panel-heading">
              How the run ended
              <span>What stopped this climb</span>
            </h2>
            <ul className="result-defeat-recap__lines">
              {defeatRecap.lines.map((line, index) => (
                <li key={index}>{line}</li>
              ))}
            </ul>
            {defeatRecap.timeline.length > 0 ? (
              <div className="result-defeat-timeline" data-defeat-timeline>
                <h3 className="result-defeat-timeline__title">Last turns</h3>
                <RecapTimeline turns={defeatRecap.timeline} />
              </div>
            ) : null}
          </section>
        ) : null}

        {isGauntlet && !won ? (
          <section className="surface result-defeat-recap result-gauntlet-recap" aria-label="How the gauntlet ended" data-gauntlet-recap>
            <h2 className="panel-heading">
              How the gauntlet ended
              <span>What stopped this run</span>
            </h2>
            <ul className="result-defeat-recap__lines">
              <li>
                Fell to {gauntletWardenName || 'the Warden'} in Round {gauntletRound} of {gauntletTotal}.
              </li>
              <li>
                Cleared {gauntletCleared} of {gauntletTotal} Grove Wardens.
              </li>
              <li>Time: {formatGauntletTime(gauntletTimeMs)}.</li>
            </ul>
            {gauntletDefeatTimeline.length > 0 ? (
              <div className="result-defeat-timeline" data-defeat-timeline>
                <h3 className="result-defeat-timeline__title">Last turns</h3>
                <RecapTimeline turns={gauntletDefeatTimeline} />
              </div>
            ) : null}
          </section>
        ) : null}

        {climbStats ? (
          <section className="surface result-climb-report" aria-label="Climb report" data-climb-report>
            <h2 className="panel-heading">
              {isGauntlet ? 'Gauntlet report' : 'Climb report'}
              <span>How the party fought</span>
            </h2>
            <div className="result-climb-report__grid">
              <div className="result-climb-report__tile" data-stat="damage">
                <span className="result-climb-report__icon" aria-hidden="true">
                  <Flame size={17} />
                </span>
                <span className="result-climb-report__body">
                  <strong>{climbStats.damageDealt.toLocaleString()}</strong>
                  <span>Damage dealt</span>
                </span>
              </div>
              <div className="result-climb-report__tile" data-stat="cards">
                <span className="result-climb-report__icon" aria-hidden="true">
                  <Layers size={17} />
                </span>
                <span className="result-climb-report__body">
                  <strong>{climbStats.cardsPlayed.toLocaleString()}</strong>
                  <span>Cards played</span>
                </span>
              </div>
              <div className="result-climb-report__tile" data-stat="best-card">
                <span className="result-climb-report__icon" aria-hidden="true">
                  <Star size={17} />
                </span>
                <span className="result-climb-report__body">
                  <strong>{bestCard ? bestCard.name : '—'}</strong>
                  <span>{bestCard ? `Best card · ${bestCard.damage.toLocaleString()} damage` : 'Best card'}</span>
                </span>
              </div>
              {!isGauntlet ? (
                <>
                  <div className="result-climb-report__tile" data-stat="caught">
                    <span className="result-climb-report__icon" aria-hidden="true">
                      <PawPrint size={17} />
                    </span>
                    <span className="result-climb-report__body">
                      <strong>{run.totalCaught}</strong>
                      <span>Wildkin caught</span>
                    </span>
                  </div>
                  <div className="result-climb-report__tile" data-stat="bond">
                    <span className="result-climb-report__icon" aria-hidden="true">
                      <Sparkles size={17} />
                    </span>
                    <span className="result-climb-report__body">
                      <strong>{climbStats.bondEarned > 0 ? `+${climbStats.bondEarned.toLocaleString()}` : '0'}</strong>
                      <span>Bond earned</span>
                    </span>
                  </div>
                </>
              ) : null}
            </div>
          </section>
        ) : null}

        {!isGauntlet && newMilestoneDefs.length > 0 ? (
          <section className="surface result-milestones" aria-label="Milestones unlocked">
            <h2 className="panel-heading">Milestones unlocked</h2>
            <p className="result-milestones__intro">
              New local milestones reached. Pick one of these profile titles to wear in the Field Guide.
            </p>
            <ul className="result-milestones__list">
              {newMilestoneDefs.map((def) => (
                <li key={def.id} className="result-milestone" data-milestone-id={def.id}>
                  <span className="result-milestone__icon" aria-hidden="true">
                    <Award size={17} />
                  </span>
                  <span className="result-milestone__body">
                    <strong>{def.name}</strong>
                    <small>{def.description}</small>
                    <span className="result-milestone__title">Title: {def.title}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {!isGauntlet && pendingBoon ? (
          <section className="surface result-breakdown" aria-label="Choose a Summit boon">
            <h2 className="panel-heading">Choose a Summit boon</h2>
            <p className="result-flavor">
              Summit {summitLeg} is cleared. Pick one bonus before you climb into Summit {summitLeg + 1}.
            </p>
            <div className="result-boons" style={{ display: 'grid', gap: '0.6rem', marginTop: '0.75rem' }}>
              {boonChoices.map((boon) => (
                <button
                  key={boon.id}
                  type="button"
                  className="btn btn-ghost"
                  disabled={!onChooseBoon}
                  onClick={() => {
                    if (!onChooseBoon) return;
                    sfx.play('relic');
                    onChooseBoon(boon.id);
                  }}
                  style={{ justifyContent: 'flex-start', textAlign: 'left', whiteSpace: 'normal', height: 'auto', padding: '0.7rem 0.9rem' }}
                >
                  <span>
                    <strong>{boon.name}</strong>
                    <br />
                    <small>{boon.description}</small>
                  </span>
                </button>
              ))}
            </div>
          </section>
        ) : null}

        {!isGauntlet && unlockedVoltfin ? (
          <section className="result-unlock paper anim-pop" aria-label="New starter unlocked: Voltfin">
            <div
              className="result-unlock__art"
              style={{ background: `radial-gradient(circle at 50% 42%, ${voltfinInfo.soft}, ${voltfinInfo.color}66 68%, transparent 90%)` }}
            >
              <MonsterArt monsterId={voltfin.id} />
            </div>
            <div className="result-unlock__body">
              <span className="label" style={{ color: 'rgba(24,41,31,.58)' }}>
                New starter unlocked
              </span>
              <h2>
                {voltfin.name} <span>{voltfin.title}</span>
              </h2>
              <p>
                {voltfin.flavor} Voltfin joins Emberkit, Tidepaw and Mossling on the title screen, ready to lead a new climb
                with its own four signature cards.
              </p>
              <div className="starter-card-chips">
                {voltfin.signatureCards.map((id) => {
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
          </section>
        ) : !isGauntlet && !won && !meta.unlockedStarters.includes('voltfin') ? (
          <section className="result-locked surface" aria-label="Locked starter: Voltfin">
            <span className="result-locked__art" aria-hidden="true">
              <MonsterArt monsterId={voltfin.id} />
              <span className="result-locked__icon">
                <Lock size={18} />
              </span>
            </span>
            <div>
              <span className="label" style={{ color: '#f6c453' }}>
                Still waiting in the reeds
              </span>
              <h3>Defeat a Grove Warden to unlock Voltfin</h3>
              <p>{voltfin.name}, {voltfin.title.toLowerCase()}, becomes a playable starter when you win a run at the crown of the Spire.</p>
            </div>
          </section>
        ) : null}

        {!isGauntlet && run.newOath && newOathRule ? (
          <section
            className="result-unlock result-oath-unlock paper anim-pop"
            aria-label={`New challenge unlocked: Warden's Oath ${oathRoman(run.newOath)}`}
          >
            <div
              className="result-unlock__art result-oath-unlock__art"
              aria-hidden="true"
              style={{ background: 'radial-gradient(circle at 50% 42%, #fff0c9, #f0a23f66 66%, transparent 90%)' }}
            >
              <Crown />
            </div>
            <div className="result-unlock__body">
              <span className="label" style={{ color: 'rgba(24,41,31,.58)' }}>
                New challenge unlocked
              </span>
              <h2>
                Warden’s Oath {oathRoman(run.newOath)} <span>{newOathRule.name}</span>
              </h2>
              <p>
                {newOathRule.description} Oath rules stack, and you can pick any unlocked Oath rank on the title screen
                before your next climb.
              </p>
            </div>
          </section>
        ) : null}

        <div className="result-actions">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              sfx.play('click');
              onTitle();
            }}
          >
            Return to title
          </button>
          {isGauntlet ? (
            <button
              type="button"
              className={won ? 'btn btn-gold btn-lg result-gauntlet-again' : 'btn btn-primary btn-lg result-gauntlet-again'}
              onClick={() => {
                sfx.play('click');
                onNewRun(run.starterId, buildGauntletReplayOptions(run));
              }}
            >
              <RotateCcw size={19} aria-hidden="true" />
              Run gauntlet again
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-ghost result-replay"
                onClick={() => {
                  sfx.play('click');
                  onNewRun(run.starterId, buildReplayOptions(run));
                }}
              >
                <RotateCcw size={17} aria-hidden="true" />
                Replay this seed
              </button>
              <button
                type="button"
                className={won ? 'btn btn-ghost' : 'btn btn-primary btn-lg'}
                onClick={() => {
                  sfx.play('click');
                  onNewRun(run.starterId);
                }}
              >
                {won ? <Sparkles size={17} aria-hidden="true" /> : <RotateCcw size={19} aria-hidden="true" />}
                {won ? 'Start a new climb' : `Try again with ${starterDef.name}`}
                {won ? null : <ArrowRight size={18} aria-hidden="true" />}
              </button>
              {won && !summitCapped ? (
                <button
                  type="button"
                  className="btn btn-primary btn-lg result-summit"
                  disabled={pendingBoon || !onSummit}
                  onClick={() => {
                    sfx.play('click');
                    onSummit();
                  }}
                  aria-label={pendingBoon ? 'Pick a Summit boon first' : `Keep climbing into Summit ${summitLeg + 1}`}
                >
                  <Crown size={19} aria-hidden="true" />
                  {pendingBoon ? 'Pick a Summit boon first' : `Keep climbing · Summit ${summitLeg + 1}`}
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              ) : null}
            </>
          )}
        </div>
        <p className="result-footnote">
          {isGauntlet
            ? 'Your gauntlet bests are saved on this device. Normal Spire records and unlocks were not changed.'
            : assisted
              ? 'Assisted run — kept in the climb log only. Records, best scores and unlocks were not changed.'
              : archivedPractice
                ? 'Daily archive practice — streaks, records and attempts were not changed.'
                : isSummit
                  ? summitCapped
                    ? `Summit ${MAX_SUMMIT_LEG} cleared — the true top of the Spire.`
                    : 'Your Summit record is saved on this device. The climb always has one more floor.'
                  : 'Your score and unlocks are saved on this device. The Spire is always here for another climb.'}
        </p>
      </main>
    </div>
  );
}

export default ResultScreen;
