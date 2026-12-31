import { Backpack, CalendarDays, Coins, Crown, Layers, Menu as MenuIcon, Sparkles, Trophy, Volume2, VolumeX } from 'lucide-react';
import { describeActiveAssists, isAssistedRun } from '../game/assists';
import { RelicArt } from '../art/RelicArt';
import { getCurrentNode, getFloorNumber, getNodeLabel } from '../game/map';
import { clampOath, getActiveOathRules, oathLabel } from '../game/oath';
import { getMonsterDef, getRelicDef } from '../game/rules';
import { getGauntletCleared, getGauntletWarden } from '../game/gauntlet';
import { formatSeed } from '../game/seed';
import { getChallenge } from '../game/challenges';
import { getDailyRule } from '../game/daily';
import { describeActivePacts, getPactDef } from '../game/pacts';
import { getRunSummitModifier } from '../game/summitModifiers';
import type { RunState, SpirePactDef } from '../game/types';
import { ACT_ROWS } from '../game/types';
import '../styles/followup-landmarks.css';
import '../styles/summit-modifiers.css';

export interface RunHudProps {
  run: RunState;
  subtitle?: string;
  onDeck: () => void;
  onBag: () => void;
  onMenu: () => void;
  muted?: boolean;
  onMute?: () => void;
}

/** Compact persistent header for every in-run screen. */
export function RunHud({ run, subtitle, onDeck, onBag, onMenu, muted, onMute }: RunHudProps) {
  const floor = getFloorNumber(run);
  const summitLeg = run.summitLeg ?? 0;
  const gauntlet = run.gauntlet;
  const gauntletWardenId = gauntlet ? getGauntletWarden(run) : null;
  const gauntletWardenName = gauntletWardenId ? getMonsterDef(gauntletWardenId).name : '';
  const node = getCurrentNode(run);
  const place =
    subtitle ??
    (gauntlet
      ? `Round ${gauntlet.round} of ${gauntlet.totalRounds}${gauntletWardenName ? ` · ${gauntletWardenName}` : ''}`
      : node
        ? getNodeLabel(node.type)
        : run.phase === 'map'
          ? 'Choose your path'
          : 'Expedition');
  const relicPreview = run.relics.slice(0, 4);
  const oathRank = clampOath(run.oath ?? 0);
  const activeOathRules = getActiveOathRules(oathRank);
  const oathBadgeTitle =
    oathRank > 0
      ? `${oathLabel(oathRank)}: ${activeOathRules.map((rule) => `${rule.name} — ${rule.description}`).join(' ')}`
      : 'Standard climb';
  const dailyRule = run.isDaily ? getDailyRule(run.dailyRuleId) : null;
  const challenge = getChallenge(run.challengeId);
  const summitModifier = getRunSummitModifier(run);
  const dailyArchive = Boolean(run.dailyArchive);
  const dailyBadgeTitle = run.isDaily
    ? `${dailyArchive ? 'Daily archive' : 'Daily Spire'}${run.dailyDate ? ` · ${run.dailyDate}` : ''} · Seed ${formatSeed(run.seed)}${dailyRule ? ` · ${dailyRule.name}: ${dailyRule.description}` : ''}${dailyArchive ? ' · Archive replay, unscored practice' : run.dailyPractice ? ' · Practice attempt' : ''}`
    : 'Daily Spire';
  const assisted = isAssistedRun(run);
  const assistLabels = describeActiveAssists(run.assists);
  const assistBadgeTitle = `Assisted run: ${assistLabels.join(', ')}. Unscored.`;
  const activePactNames = describeActivePacts(run);
  const activePactIds = Array.from(new Set(run.pacts ?? []));
  const activePactDefs = activePactIds
    .map((id) => getPactDef(id))
    .filter((def): def is SpirePactDef => Boolean(def));
  const pactBadgeTitle = `Spire Pacts: ${activePactDefs.map((def) => `${def.name} — ${def.burdenLabel}`).join(' ')}`;
  const pactBadgeLabel = `${activePactNames.length} active Spire ${activePactNames.length === 1 ? 'pact' : 'pacts'}: ${activePactNames.join(', ')}`;

  return (
    <header className="run-hud">
      <div className="run-hud__brand">
        <div className="run-hud__mark" aria-hidden="true">
          W
        </div>
        <div className="run-hud__where">
          <span className="run-hud__floor">
            {gauntlet ? (
              <>
                Gauntlet{' '}
                <span style={{ opacity: 0.55, fontWeight: 500 }}>
                  {gauntlet.round}/{gauntlet.totalRounds}
                </span>
              </>
            ) : summitLeg > 0 ? (
              <>
                Summit {summitLeg}{' '}
                <span className="run-hud__floor-detail" style={{ opacity: 0.55, fontWeight: 500 }}>
                  · Floor {floor}
                </span>
              </>
            ) : (
              <>
                Floor {floor} <span style={{ opacity: 0.55, fontWeight: 500 }}>/ {ACT_ROWS + 1}</span>
              </>
            )}
          </span>
          <span className="run-hud__sub">{place}</span>
        </div>
      </div>

      <div className="run-hud__spacer" />

      <div className="run-hud__chips">
        {oathRank > 0 || run.isDaily || challenge || assisted || activePactNames.length > 0 || summitModifier || gauntlet ? (
          <div className="hud-badges" aria-label="Active climb modifiers">
            {gauntlet ? (
              <span
                className="hud-badge hud-badge--gauntlet"
                title={`Warden Gauntlet — Round ${gauntlet.round} of ${gauntlet.totalRounds}`}
                aria-label={`Warden Gauntlet, round ${gauntlet.round} of ${gauntlet.totalRounds}`}
              >
                <Crown size={12} aria-hidden="true" />
                Gauntlet {getGauntletCleared(run)}/{gauntlet.totalRounds}
              </span>
            ) : null}
            {oathRank > 0 ? (
              <span
                className="hud-badge hud-badge--oath"
                title={oathBadgeTitle}
                aria-label={`${oathLabel(oathRank)} active: ${activeOathRules.map((rule) => rule.name).join(', ')}`}
              >
                <Crown size={12} aria-hidden="true" />
                {oathLabel(oathRank)}
              </span>
            ) : null}
            {run.isDaily ? (
              <span
                className="hud-badge hud-badge--daily"
                title={dailyBadgeTitle}
                aria-label={`${dailyArchive ? 'Daily archive active' : 'Daily Spire active'}${run.dailyDate ? `, ${run.dailyDate}` : ''}${dailyRule ? `, rule ${dailyRule.name}` : ''}${run.dailyPractice ? ', practice' : ''}`}
              >
                <CalendarDays size={12} aria-hidden="true" />
                {dailyArchive ? 'Daily archive' : `Daily${run.dailyPractice ? ' practice' : ''}`}
              </span>
            ) : null}
            {challenge ? (
              <span
                className="hud-badge hud-badge--challenge"
                title={`${challenge.name}: ${challenge.description} (${challenge.bonusLabel})`}
                aria-label={`Challenge ${challenge.name}: ${challenge.description}`}
              >
                <Trophy size={12} aria-hidden="true" />
                {challenge.name}
              </span>
            ) : null}
            {summitModifier ? (
              <span
                className="hud-badge hud-badge--summit"
                title={`Summit twist — ${summitModifier.name}: ${summitModifier.description}`}
                aria-label={`Summit twist ${summitModifier.name}: ${summitModifier.description}`}
              >
                <Sparkles size={12} aria-hidden="true" />
                {summitModifier.name}
              </span>
            ) : null}
            {assisted ? (
              <span className="hud-badge hud-badge--assist" title={assistBadgeTitle} aria-label={assistBadgeTitle}>
                <Sparkles size={12} aria-hidden="true" />
                Assisted
              </span>
            ) : null}
            {activePactNames.length > 0 ? (
              <span className="hud-badge hud-badge--pact" title={pactBadgeTitle} aria-label={pactBadgeLabel}>
                <Sparkles size={12} aria-hidden="true" />
                {activePactNames.length === 1 ? '1 pact' : `${activePactNames.length} pacts`}
              </span>
            ) : null}
          </div>
        ) : null}
        {relicPreview.length > 0 ? (
          <div className="hud-relics hide-sm" aria-label="Held items">
            {relicPreview.map((id) => (
              <span key={id} className="hud-relic" title={getRelicDef(id).name}>
                <RelicArt relicId={id} />
              </span>
            ))}
          </div>
        ) : null}
        <span className="hud-chip" aria-label={`${run.gold} gold`}>
          <Coins size={15} strokeWidth={2.5} aria-hidden="true" />
          {run.gold}
        </span>
      </div>

      <div className="run-hud__actions">
        <button type="button" className="hud-chip" onClick={onDeck} aria-label={`Open deck, ${run.deck.length} cards`} title="Deck">
          <Layers size={15} strokeWidth={2.5} aria-hidden="true" />
          <span className="hide-xs">Deck</span>
          {run.deck.length}
        </button>
        <button type="button" className="icon-btn icon-btn--sm" onClick={onBag} aria-label="Party and held items" title="Party & held items">
          <Backpack size={18} strokeWidth={2.2} aria-hidden="true" />
        </button>
        {onMute ? (
          <button
            type="button"
            className="icon-btn icon-btn--sm hide-xs"
            onClick={onMute}
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            title={muted ? 'Unmute sound' : 'Mute sound'}
          >
            {muted ? <VolumeX size={18} aria-hidden="true" /> : <Volume2 size={18} aria-hidden="true" />}
          </button>
        ) : null}
        <button type="button" className="icon-btn icon-btn--sm" onClick={onMenu} aria-label="Open menu" title="Menu">
          <MenuIcon size={19} strokeWidth={2.4} aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}

export default RunHud;
