/**
 * Wildkin balance simulator.
 *
 * Plays many seeded runs with simple policies through the real game engine and
 * prints balance data: win rates, average floors/scores, floor progression,
 * economy and event data, card/relic coverage, and a baseline guard for CI.
 *
 * Usage:
 *   npx tsx scripts/simulate.ts [runs=200] [--oath=0..10] [--starters=base|all|a,b,c]
 *                               [--profile=balanced|cautious|greedy] [--seed=base]
 *                               [--loadout=classic|alternate] [--challenge=ID|none] [--summit=N]
 *                               [--verbose]
 *   npx tsx scripts/simulate.ts --write-baseline
 *   npx tsx scripts/simulate.ts --check-baseline
 *
 * The same arguments always produce the same results.
 */

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EVENTS } from '../src/data/events';
import { CARDS } from '../src/data/cards';
import { BOSS_IDS, MONSTERS, STARTER_IDS } from '../src/data/monsters';
import { RELICS } from '../src/data/relics';
import { CHALLENGE_IDS, getChallenge } from '../src/game/challenges';
import { getSummitBoonChoices } from '../src/game/summit';
import {
  canPlayCard,
  findCaptureCardIndex,
  getActiveMonster,
  setTargetAction,
} from '../src/game/combat';
import { getAvailableNodes } from '../src/game/map';
import { oathLabel } from '../src/game/oath';
import {
  canCaptureEnemy,
  getCardDef,
  getCardStats,
  getEffectiveCardCost,
  getEffectiveness,
  getAliveEnemies,
  getEnemyIntent,
  getMonsterDef,
  getTargetEnemy,
  getTypeMatch,
  TYPE_MULTIPLIER,
  typeMatchMultiplier,
} from '../src/game/rules';
import * as runEngine from '../src/game/run';
import {
  acceptPact,
  buyCard,
  buyRelic,
  catchAction,
  chooseEventOption,
  chooseRewardCard,
  chooseRewardRelic,
  chooseSummitBoonAction,
  continueFromVictory,
  continueSummit,
  createRun,
  declinePacts,
  endTurnAction,
  finalizeRun,
  getEventOptionAvailable,
  getForgeCheck,
  getResultFloor,
  getShopCardPrice,
  getShopRelicPrice,
  getShopRemovalPrice,
  getSummitLeg,
  getSummitStopChoices,
  leaveEvent,
  leaveLandmark,
  leaveReward,
  leaveShop,
  leaveSummitStop,
  forgeRelic,
  playCardAction,
  resolveEnemyTurnAction,
  resolveLandmarkAction,
  resolveSummitStopAction,
  restHeal,
  restUpgrade,
  selectNode,
  shopRemoveCard,
  switchActiveAction,
} from '../src/game/run';
import { getLandmarkChoices } from '../src/game/landmarks';
import { FORGE_RECIPES } from '../src/game/forging';
import { getPactDef } from '../src/game/pacts';
import { createDefaultMeta } from '../src/game/save';
import type {
  Element,
  MysteryEventDef,
  MysteryOption,
  NodeType,
  RunState,
  StarterLoadoutId,
} from '../src/game/types';
import { MAX_OATH } from '../src/game/types';

/* ----------------------------- Profiles --------------------------- */

export const PROFILE_NAMES = ['balanced', 'cautious', 'greedy'] as const;
type ProfileName = (typeof PROFILE_NAMES)[number];

const PROFILE_NOTES: Record<ProfileName, string> = {
  balanced: 'rests below 65% HP, avoids elites at low HP, buys one relic with a 25-gold reserve',
  cautious: 'rests below 80% HP, avoids elites more, keeps a 45-gold reserve, prefers healing and defensive picks',
  greedy: 'rests below 45% HP, seeks elites/shops/events, spends gold freely, drafts and removes more aggressively',
};

/* ----------------------------- CLI options ------------------------ */

export interface CliOptions {
  runs: number;
  oath: number;
  starters: string[];
  baseSeed: number;
  verbose: boolean;
  profile: ProfileName;
  /** Starting deck for every run: classic or the bond-unlocked alternate. */
  loadout: StarterLoadoutId;
  /** Optional challenge id, or null for a standard climb. */
  challengeId: string | null;
  /** Number of Summit legs to keep climbing after the base Warden falls (0 = stop at base win). */
  summitLegs: number;
  writeBaseline: boolean;
  checkBaseline: boolean;
}

/** Largest Summit depth the simulator CLI and baseline accept. */
export const MAX_SIM_SUMMIT_LEGS = 3;

const USAGE = `Usage: npx tsx scripts/simulate.ts [runs=200] [options]
       npx tsx scripts/simulate.ts --write-baseline
       npx tsx scripts/simulate.ts --check-baseline

Options:
  --oath=N           Warden's Oath rank, 0..10 (default 0)
  --starters=LIST    base (default), all (includes Voltfin), or a comma list of starter ids
  --profile=STYLE    balanced (default), cautious, or greedy
  --seed=N           Base seed, uint32 (default 1000)
  --loadout=DECK     classic (default) or alternate (bond-unlocked opening deck)
  --challenge=ID     none (default) or ${CHALLENGE_IDS.join(', ')}
  --summit=N         Keep climbing this many Summit legs after a Warden win, 0..${MAX_SIM_SUMMIT_LEGS} (default 0)
  --verbose          Print one line per run
  -h, --help         Show this help

Profiles:
  balanced           ${PROFILE_NOTES.balanced}.
  cautious           ${PROFILE_NOTES.cautious}.
  greedy             ${PROFILE_NOTES.greedy}.

Baseline guard:
  --write-baseline   Run the fixed baseline matrix and write scripts/balance-baseline.json
  --check-baseline   Re-run the fixed baseline matrix, compare with the JSON file, and
                     exit non-zero if key metrics drift beyond their tolerances.

Examples:
  npm run simulate -- 200
  npm run simulate -- 200 --oath=3 --seed=2000 --profile=cautious
  npm run simulate -- 100 --starters=all --loadout=alternate
  npm run simulate -- 100 --challenge=mono_element --summit=1
  npm run simulate:check`;

function fail(message: string): never {
  console.error(`Error: ${message}`);
  console.error('');
  console.error(USAGE);
  process.exit(1);
}

export function parseStarterList(value: string): string[] {
  const baseStarters = ['emberkit', 'tidepaw', 'mossling'];
  let ids: string[];
  const mode = value.trim().toLowerCase();
  if (mode === 'base') ids = baseStarters;
  else if (mode === 'all') ids = [...STARTER_IDS];
  else ids = mode.split(',').map((part) => part.trim()).filter(Boolean);

  const unique: string[] = [];
  for (const id of ids) {
    const def = MONSTERS[id];
    if (!def || def.role !== 'starter') fail(`unknown starter "${id}".`);
    if (!unique.includes(id)) unique.push(id);
  }
  if (unique.length === 0) fail('no starters selected.');
  return unique;
}

export function parseProfile(value: string): ProfileName {
  const normalized = value.trim().toLowerCase();
  if ((PROFILE_NAMES as readonly string[]).includes(normalized)) return normalized as ProfileName;
  fail(`unknown profile "${value}". Use balanced, cautious, or greedy.`);
}

export function parseLoadout(value: string): StarterLoadoutId {
  const normalized = value.trim().toLowerCase();
  if (normalized === 'classic' || normalized === 'alternate') return normalized;
  fail(`unknown loadout "${value}". Use classic or alternate.`);
}

export function parseChallenge(value: string): string | null {
  const normalized = value.trim().toLowerCase();
  if (normalized === '' || normalized === 'none') return null;
  if (CHALLENGE_IDS.includes(normalized)) return normalized;
  fail(`unknown challenge "${value}". Use none or one of: ${CHALLENGE_IDS.join(', ')}.`);
}

export function parseSummitLegs(value: string): number {
  if (!/^\d+$/.test(value.trim())) fail('--summit must be a whole number.');
  const parsed = Number(value.trim());
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > MAX_SIM_SUMMIT_LEGS) {
    fail(`--summit must be a whole number from 0 to ${MAX_SIM_SUMMIT_LEGS}.`);
  }
  return parsed;
}

function parseUint32(value: string, flag: string): number {
  if (!/^\d+$/.test(value.trim())) fail(`${flag} must be a whole number.`);
  const parsed = Number(value.trim());
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 0xffffffff) fail(`${flag} must be between 0 and 4294967295.`);
  return parsed >>> 0;
}

export function parseArgs(argv: string[]): CliOptions {
  let runs = 200;
  let oath = 0;
  let starters = parseStarterList('base');
  let baseSeed = 1000;
  let verbose = false;
  let profile: ProfileName = 'balanced';
  let loadout: StarterLoadoutId = 'classic';
  let challengeId: string | null = null;
  let summitLegs = 0;
  let writeBaseline = false;
  let checkBaseline = false;
  const explicitOptions = new Set<string>();

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      console.log(USAGE);
      process.exit(0);
    }
    if (arg === '--verbose') {
      verbose = true;
      continue;
    }
    if (arg === '--write-baseline') {
      writeBaseline = true;
      continue;
    }
    if (arg === '--check-baseline') {
      checkBaseline = true;
      continue;
    }
    const eq = arg.indexOf('=');
    const flag = arg.startsWith('--') && eq > 0 ? arg.slice(0, eq) : arg;
    const takeValue = (): string => {
      if (eq > 0 && arg.startsWith('--')) return arg.slice(eq + 1);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) fail(`${flag} needs a value.`);
      i += 1;
      return next;
    };

    if (flag === '--oath' && (arg === '--oath' || arg.startsWith('--oath='))) {
      const value = Number(takeValue());
      if (!Number.isInteger(value) || value < 0 || value > MAX_OATH) {
        fail(`--oath must be a whole number from 0 to ${MAX_OATH}.`);
      }
      oath = value;
      explicitOptions.add('oath');
    } else if (flag === '--starters' && (arg === '--starters' || arg.startsWith('--starters='))) {
      starters = parseStarterList(takeValue());
      explicitOptions.add('starters');
    } else if (flag === '--seed' && (arg === '--seed' || arg.startsWith('--seed='))) {
      baseSeed = parseUint32(takeValue(), '--seed');
      explicitOptions.add('seed');
    } else if (flag === '--profile' && (arg === '--profile' || arg.startsWith('--profile='))) {
      profile = parseProfile(takeValue());
      explicitOptions.add('profile');
    } else if (flag === '--loadout' && (arg === '--loadout' || arg.startsWith('--loadout='))) {
      loadout = parseLoadout(takeValue());
      explicitOptions.add('loadout');
    } else if (flag === '--challenge' && (arg === '--challenge' || arg.startsWith('--challenge='))) {
      challengeId = parseChallenge(takeValue());
      explicitOptions.add('challenge');
    } else if (flag === '--summit' && (arg === '--summit' || arg.startsWith('--summit='))) {
      summitLegs = parseSummitLegs(takeValue());
      explicitOptions.add('summit');
    } else if (arg.startsWith('-')) {
      fail(`unknown option "${arg}".`);
    } else {
      if (!/^\d+$/.test(arg)) fail(`runs must be a whole number, got "${arg}".`);
      const value = Number(arg);
      if (!Number.isInteger(value) || value < 1 || value > 5000) fail('runs must be between 1 and 5000.');
      runs = value;
      explicitOptions.add('runs');
    }
  }

  if (writeBaseline && checkBaseline) fail('use --write-baseline or --check-baseline, not both.');
  if ((writeBaseline || checkBaseline) && explicitOptions.size > 0) {
    fail(
      'baseline modes use a fixed matrix; do not pass runs, --oath, --starters, --seed, --profile, --loadout, --challenge, or --summit.',
    );
  }

  return {
    runs,
    oath,
    starters,
    baseSeed,
    verbose,
    profile,
    loadout,
    challengeId,
    summitLegs,
    writeBaseline,
    checkBaseline,
  };
}

/* ----------------------------- Helpers ---------------------------- */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function formatSigned(value: number, digits = 2): string {
  const fixed = Math.abs(value).toFixed(digits);
  return value > 0 ? `+${fixed}` : value < 0 ? `-${fixed}` : fixed;
}

function emptyMeta() {
  return createDefaultMeta();
}

function increment(map: Map<string, number>, key: string, amount = 1): void {
  map.set(key, (map.get(key) ?? 0) + amount);
}

function starterName(starterId: string): string {
  return MONSTERS[starterId]?.name ?? starterId;
}

function cardName(cardId: string): string {
  return CARDS[cardId]?.name ?? cardId;
}

function listOrNone(names: string[]): string {
  return names.length > 0 ? names.join(', ') : '(none)';
}

/* ------------------------ Event engine bridge --------------------- */

/** Extra event-engine helpers added with conditional events; loaded at runtime when present. */
interface ExtendedRunEngine {
  getVisibleEventOptions?: (run: RunState, eventDef: MysteryEventDef) => MysteryOption[];
  getEventOptionAvailable?: (run: RunState, option: MysteryOption) => boolean;
}

interface ConditionalOptionFields {
  requiresSpecies?: string;
  requiresElement?: Element;
  requiresRelicId?: string;
  requiresChoice?: { eventId: string; optionId: string };
  minFloor?: number;
  maxFloor?: number;
}

function eventFloor(run: RunState): number {
  const node = run.currentNodeId ? run.map.nodes[run.currentNodeId] : null;
  const local = node ? node.row + 1 : run.path.length + 1;
  return Math.min(13, local) + ((run as RunState & { summitLeg?: number }).summitLeg ?? 0) * 13;
}

/** Fallback for an engine without conditional options; only used before the extended helpers load. */
function legacyOptionVisible(run: RunState, option: MysteryOption): boolean {
  const conditional = option as MysteryOption & ConditionalOptionFields;
  const owned = [...run.party, ...run.reserve];
  if (conditional.requiresSpecies && !owned.some((m) => m.speciesId === conditional.requiresSpecies)) return false;
  if (conditional.requiresElement) {
    if (!owned.some((m) => MONSTERS[m.speciesId]?.element === conditional.requiresElement)) return false;
  }
  if (conditional.requiresRelicId && !run.relics.includes(conditional.requiresRelicId)) return false;
  if (conditional.requiresChoice) {
    const choices = (run as RunState & { eventChoices?: Record<string, string> }).eventChoices;
    if (choices?.[conditional.requiresChoice.eventId] !== conditional.requiresChoice.optionId) return false;
  }
  if (conditional.minFloor !== undefined || conditional.maxFloor !== undefined) {
    const floor = eventFloor(run);
    if (conditional.minFloor !== undefined && floor < conditional.minFloor) return false;
    if (conditional.maxFloor !== undefined && floor > conditional.maxFloor) return false;
  }
  return true;
}

function visibleEventOptions(run: RunState, eventDef: MysteryEventDef): MysteryOption[] {
  const engine = runEngine as unknown as ExtendedRunEngine;
  if (typeof engine.getVisibleEventOptions === 'function') return engine.getVisibleEventOptions(run, eventDef);
  return eventDef.options.filter((option) => legacyOptionVisible(run, option));
}

function eventOptionAvailable(run: RunState, option: MysteryOption): boolean {
  const engine = runEngine as unknown as ExtendedRunEngine;
  if (typeof engine.getVisibleEventOptions === 'function' && typeof engine.getEventOptionAvailable === 'function') {
    return engine.getEventOptionAvailable(run, option);
  }
  return legacyOptionVisible(run, option) && getEventOptionAvailable(run, option.requiresGold);
}

/* ----------------------------- Policies --------------------------- */

function averagePartyHp(run: RunState): number {
  if (run.party.length === 0) return 0;
  let sum = 0;
  for (const m of run.party) sum += m.maxHp > 0 ? m.hp / m.maxHp : 0;
  return sum / run.party.length;
}

function baseNodeScore(type: NodeType, run: RunState, row: number): number {
  const ratio = averagePartyHp(run);
  const living = run.party.filter((m) => m.hp > 0).length;
  switch (type) {
    case 'boss':
      return 1000;
    case 'gatekeeper':
      return 58;
    case 'rest': {
      if (ratio < 0.5) return 120;
      if (ratio < 0.65) return 95;
      if (ratio < 0.85) return 45;
      return 25;
    }
    case 'shop': {
      if (run.gold >= 80) return 65;
      if (run.gold >= 55) return 45;
      if (run.gold >= 35) return 20;
      return 5;
    }
    case 'elite': {
      if (living < 2) return -20;
      if (ratio >= 0.8) return 62;
      if (ratio >= 0.65) return 48;
      if (ratio >= 0.5) return 25;
      return -10;
    }
    case 'event': {
      let score = 42;
      if (run.gold < 40) score += 4;
      if (row >= 5) score -= 6;
      return score;
    }
    case 'wild': {
      let score = 46;
      if (run.party.length < 3 && row <= 4) score += 12;
      if (ratio < 0.4) score -= 22;
      if (living <= 1 && ratio < 0.55) score -= 15;
      return score;
    }
    case 'nest':
      return run.party.length < 3 ? 78 : 58;
    case 'well':
      return ratio < 0.5 ? 40 : 52;
    case 'shrine':
      return 56;
  }
}

function nodeScore(type: NodeType, run: RunState, row: number, profile: ProfileName): number {
  const base = baseNodeScore(type, run, row);
  const living = run.party.filter((m) => m.hp > 0).length;
  switch (profile) {
    case 'cautious':
      switch (type) {
        case 'rest':
          return base + 18;
        case 'elite':
          return living < 2 ? base - 15 : base - 22;
        case 'event':
          return base - 6;
        case 'shop':
          return run.gold >= 80 ? base + 8 : base - 4;
        default:
          return base;
      }
    case 'greedy':
      switch (type) {
        case 'rest':
          return Math.round(base * 0.45);
        case 'elite':
          return living < 2 ? base : base + 22;
        case 'event':
          return base + 10;
        case 'shop':
          return run.gold >= 35 ? base + 18 : base + 4;
        default:
          return base;
      }
    default:
      return base;
  }
}

function stepMap(run: RunState, ctx: SimContext): RunState {
  const available = getAvailableNodes(run);
  if (available.length === 0) return run;
  let best = available[0];
  let bestScore = -Infinity;
  for (const node of available) {
    const score = nodeScore(node.type, run, node.row, ctx.profile);
    if (score > bestScore) {
      bestScore = score;
      best = node;
    }
  }
  return selectNode(run, best.id).run;
}

/** Rough static value of a card per Energy, used only for draft choices. */
function draftValue(cardId: string, profile: ProfileName): number {
  const def = CARDS[cardId];
  if (!def) return 0;
  const stats = getCardStats(def, false);
  const e = stats.effects;
  let damageMult = 1.1;
  let blockMult = 0.85;
  let statusMult = 1;
  let selfHarmMult = 1;
  let loseHpMult = 0.45;
  let healMult = 0.7;
  if (profile === 'cautious') {
    blockMult = 1.25;
    statusMult = 1.35;
    selfHarmMult = 1.6;
    loseHpMult = 0.8;
    healMult = 1.1;
  } else if (profile === 'greedy') {
    damageMult = 1.4;
    blockMult = 0.65;
    statusMult = 0.85;
    selfHarmMult = 0.55;
    loseHpMult = 0.2;
  }

  let value = 0;
  const aoeMult = e.allEnemies ? 1.6 : 1;
  if (e.damage) value += e.damage * Math.max(1, e.hits ?? 1) * damageMult * aoeMult;
  if (e.block) value += e.block * blockMult;
  if (e.draw) value += e.draw * (profile === 'greedy' ? 3.5 : 3);
  if (e.energy) value += e.energy * (profile === 'greedy' ? 6 : 5);
  if (e.heal) value += e.heal * healMult;
  if (e.applyEnemy) {
    let statusValue =
      (e.applyEnemy.burn ?? 0) * 2.5 + (e.applyEnemy.weak ?? 0) * 2.2 + (e.applyEnemy.vulnerable ?? 0) * 2.2;
    if (e.allEnemies) statusValue *= 1.4;
    value += statusValue * statusMult;
  }
  if (e.triggerVsStatus) {
    const t = e.triggerVsStatus;
    value += ((t.energy ?? 0) * 4.5 + (t.draw ?? 0) * 2.5 + (t.block ?? 0) * blockMult) * 0.55;
  }
  if (e.switchBonus) {
    const s = e.switchBonus;
    value +=
      ((s.damage ?? 0) * damageMult + (s.block ?? 0) * blockMult + (s.draw ?? 0) * 2.5 + (s.energy ?? 0) * 4.5) *
      0.6;
  }
  if (e.detonateStatus) value += e.detonateStatus.damagePerStack * 3 * 0.7 * damageMult;
  if (e.doubleStatus) value += 3 * 2.4 * statusMult * 0.7;
  if (e.switchNext) value += 1.5;
  if (e.applySelf?.strength) value += e.applySelf.strength * (profile === 'greedy' ? 3.8 : 3);
  if (e.applySelf) {
    value -=
      ((e.applySelf.burn ?? 0) + (e.applySelf.weak ?? 0) + (e.applySelf.vulnerable ?? 0)) * 2.5 * selfHarmMult;
  }
  if (e.loseHp) value -= e.loseHp * loseHpMult;
  if (e.capture) value = profile === 'cautious' ? 2.5 : 3;
  if (def.exhaust) value *= 0.85;
  value -= stats.cost * 1.2;
  return value / Math.max(1, stats.cost);
}

/** Score a held-item reward choice for the balanced and cautious policies. */
function rewardRelicScore(run: RunState, relicId: string): number {
  const def = RELICS[relicId];
  if (!def) return 0;
  const partyElements = new Set<Element>();
  for (const member of [...run.party, ...run.reserve]) {
    const element = MONSTERS[member.speciesId]?.element;
    if (element) partyElements.add(element);
  }
  let score = 0;
  for (const effect of [def.effect, ...(def.bonusEffects ?? [])]) {
    switch (effect.type) {
      case 'elementDamage':
        score += partyElements.has(effect.element) ? 10 + effect.amount : effect.amount * 0.5;
        break;
      case 'startStrength':
        score += 12;
        break;
      case 'firstCardDiscount':
        score += 10;
        break;
      case 'firstSkillDiscount':
        score += 7;
        break;
      case 'enemyBurnBonus':
        score += 6;
        break;
      case 'statusDamageBonus':
        score += 8;
        break;
      case 'extraCardChoice':
        score += 6;
        break;
      case 'turn1Energy':
        score += 8;
        break;
      case 'switchDraw':
      case 'switchHeal':
      case 'captureDiscount':
        score += 4;
        break;
      default:
        score += 3;
        break;
    }
  }
  return score;
}

/** Pick one held item from a reward choice (greedy takes the first, others use the score). */
function pickRewardRelic(run: RunState, choices: string[], profile: ProfileName): string {
  if (profile === 'greedy') return choices[0];
  let best = choices[0];
  let bestScore = -Infinity;
  for (const id of choices) {
    const score = rewardRelicScore(run, id);
    if (score > bestScore) {
      bestScore = score;
      best = id;
    }
  }
  return best;
}

function stepReward(run: RunState, ctx: SimContext): RunState {
  const reward = run.reward;
  if (!reward) return run;
  if (reward.pactOffer && !reward.pactOffer.resolved) {
    // Cautious declines every pact; balanced takes pacts with a direct, non-relic reward;
    // greedy takes the first offer to measure the full burden stack.
    let pactId: string | undefined;
    if (ctx.profile === 'greedy') {
      pactId = reward.pactOffer.ids[0];
    } else if (ctx.profile === 'balanced') {
      pactId = reward.pactOffer.ids.find((id) => {
        const def = getPactDef(id);
        return def !== null && def.reward.type !== 'grantRelic';
      });
    }
    return pactId ? acceptPact(run, pactId).run : declinePacts(run).run;
  }
  if (reward.relicChoices && reward.relicChoices.length > 0 && reward.relicChoiceMade === false) {
    for (const relicId of reward.relicChoices) increment(ctx.relicsOffered, relicId);
    const picked = pickRewardRelic(run, reward.relicChoices, ctx.profile);
    return chooseRewardRelic(run, picked).run;
  }
  if (!reward.cardChoiceMade) {
    for (const cardId of reward.cardChoices) increment(ctx.offered, cardId);
    if (reward.relicId) increment(ctx.relicsOffered, reward.relicId);
    const deckCap = ctx.profile === 'cautious' ? 24 : ctx.profile === 'greedy' ? 36 : 28;
    let choice: string | null = null;
    if (run.deck.length < deckCap && reward.cardChoices.length > 0) {
      // Draft policy: take the offered card with the best profile-weighted value score.
      let best = reward.cardChoices[0];
      let bestValue = -Infinity;
      for (const cardId of reward.cardChoices) {
        const value = draftValue(cardId, ctx.profile);
        if (value > bestValue) {
          bestValue = value;
          best = cardId;
        }
      }
      if (ctx.profile !== 'cautious' || bestValue > 0) choice = best;
    }
    if (choice) increment(ctx.picked, choice);
    return chooseRewardCard(run, choice).run;
  }
  return leaveReward(run).run;
}

function stepRest(run: RunState, ctx: SimContext): RunState {
  const threshold = ctx.profile === 'cautious' ? 0.8 : ctx.profile === 'greedy' ? 0.45 : 0.65;
  const hurt = run.party.some((m) => m.hp < m.maxHp * threshold);
  if (hurt) {
    const healed = restHeal(run).run;
    if (healed !== run) {
      ctx.restHeals += 1;
      return healed;
    }
  }
  const upgradeable = run.deck.find((c) => !c.upgraded);
  if (upgradeable) {
    // Exercise both branches: greedy always takes path B, balanced alternates by battle count.
    const useAlternative =
      ctx.profile === 'greedy' || (ctx.profile === 'balanced' && run.battlesWon % 2 === 0);
    const upgraded = restUpgrade(run, upgradeable.uid, useAlternative ? 'b' : 'a').run;
    if (upgraded !== run) {
      ctx.restUpgrades += 1;
      increment(ctx.cardsUpgraded, upgradeable.cardId);
      return upgraded;
    }
  }
  const healed = restHeal(run).run;
  if (healed !== run) {
    ctx.restHeals += 1;
    return healed;
  }
  return run;
}

function stepShop(run: RunState, ctx: SimContext): RunState {
  const shop = run.shop;
  if (!shop) return run;

  if (!ctx.shopVisited.has(shop.nodeId)) {
    ctx.shopVisited.add(shop.nodeId);
    ctx.shopVisits += 1;
    for (const id of shop.relicIds) increment(ctx.relicsOffered, id);
    for (const id of shop.cardIds) increment(ctx.offered, id);
  }

  const reserve = ctx.profile === 'cautious' ? 45 : ctx.profile === 'balanced' ? 25 : 0;
  const singleBuyOnly = ctx.profile !== 'greedy' && ctx.shopBought.has(shop.nodeId);
  const relicCandidates = shop.relicIds
    .filter((id) => !shop.soldRelics.includes(id) && !run.relics.includes(id))
    .map((id) => ({ id, price: getShopRelicPrice(run, id) }))
    .sort((a, b) => a.price - b.price || a.id.localeCompare(b.id));
  const relic = singleBuyOnly ? undefined : relicCandidates.find((c) => run.gold >= c.price + reserve);
  if (relic) {
    const bought = buyRelic(run, relic.id).run;
    if (bought !== run) {
      ctx.shopRelicsBought += 1;
      ctx.shopBought.add(shop.nodeId);
      ctx.shopGoldSpent += run.gold - bought.gold;
      return bought;
    }
  }

  if (ctx.profile === 'greedy') {
    const cardCandidates = shop.cardIds
      .filter((id) => !shop.soldCards.includes(id))
      .map((id) => ({ id, price: getShopCardPrice(run, id) }))
      .sort((a, b) => a.price - b.price || a.id.localeCompare(b.id));
    const card = cardCandidates.find((c) => run.gold >= c.price);
    if (card) {
      const bought = buyCard(run, card.id).run;
      if (bought !== run) {
        ctx.shopCardsBought += 1;
        increment(ctx.picked, card.id);
        ctx.shopGoldSpent += run.gold - bought.gold;
        return bought;
      }
    }

    const removePrice = getShopRemovalPrice(run);
    if (!shop.removeUsed && run.deck.length > 8 && run.gold >= removePrice) {
      const target = [...run.deck].sort((a, b) => {
        const upgradedOrder = Number(a.upgraded) - Number(b.upgraded);
        if (upgradedOrder !== 0) return upgradedOrder;
        const valueOrder = draftValue(a.cardId, ctx.profile) - draftValue(b.cardId, ctx.profile);
        if (valueOrder !== 0) return valueOrder;
        return a.uid.localeCompare(b.uid);
      })[0];
      if (target) {
        const removed = shopRemoveCard(run, target.uid).run;
        if (removed !== run) {
          ctx.shopRemovals += 1;
          ctx.shopGoldSpent += run.gold - removed.gold;
          return removed;
        }
      }
    }
  }

  // Forge the first available recipe once per run when its two ingredients are owned.
  if (!run.forgeUsed) {
    for (const recipe of FORGE_RECIPES) {
      if (getForgeCheck(run, recipe.id).ok) {
        const forged = forgeRelic(run, recipe.id).run;
        if (forged !== run) return forged;
      }
    }
  }

  return leaveShop(run).run;
}

function scoreEventOption(option: MysteryOption, profile: ProfileName): number {
  if (profile === 'balanced') return 0;
  const e = option.effects;
  const spend = option.requiresGold ?? 0;
  let score = 0;

  if (profile === 'cautious') {
    if (e.fullHealParty) score += 6;
    if (e.healPartyPercent) score += e.healPartyPercent * 0.12;
    if (e.healPartyFlat) score += e.healPartyFlat * 0.08;
    if (e.maxHpGain) score += e.maxHpGain * 0.15;
    if (e.hurtActivePercent) score -= e.hurtActivePercent * 0.35;
    if (e.addRandomCard) score += 1.2;
    if (e.upgradeRandomCards || e.upgradeCards) score += 1.8;
    if (e.grantRelicId) score += 2.2;
    if (e.gold !== undefined) score += e.gold > 0 ? e.gold * 0.02 : e.gold * 0.05;
    if (spend > 0) score -= 1.5;
    return score;
  }

  // greedy
  if (e.fullHealParty) score += 0.8;
  if (e.healPartyPercent) score += e.healPartyPercent * 0.04;
  if (e.healPartyFlat) score += e.healPartyFlat * 0.03;
  if (e.maxHpGain) score += e.maxHpGain * 0.1;
  if (e.hurtActivePercent) score += 0.4;
  if (e.addRandomCard) score += 2.5;
  if (e.upgradeRandomCards || e.upgradeCards) score += 3;
  if (e.grantRelicId) score += 3.5;
  if (e.gold !== undefined) score += e.gold > 0 ? e.gold * 0.06 : e.gold * 0.02;
  return score;
}

function stepEvent(run: RunState, ctx: SimContext): RunState {
  const visit = run.eventVisit;
  if (!visit) return run;
  if (visit.resolved) return leaveEvent(run).run;
  const def = EVENTS.find((e) => e.id === visit.eventId);
  if (!def) return run;

  increment(ctx.eventVisits, def.id);
  const visible = visibleEventOptions(run, def);
  for (const option of visible) {
    if (option.effects.grantRelicId) increment(ctx.relicsOffered, option.effects.grantRelicId);
  }
  const available = visible.filter((option) => eventOptionAvailable(run, option));
  if (available.length === 0) {
    ctx.stalled = `no available event option (${def.id})`;
    return run;
  }

  let option = available[0];
  if (ctx.profile !== 'balanced') {
    let bestScore = -Infinity;
    for (const candidate of available) {
      const score = scoreEventOption(candidate, ctx.profile);
      if (score > bestScore) {
        bestScore = score;
        option = candidate;
      }
    }
  }

  const next = chooseEventOption(run, option.id).run;
  if (next !== run) increment(ctx.eventChoices, `${def.id}:${option.id}`);
  return next;
}

function stepLandmark(run: RunState, ctx: SimContext): RunState {
  const visit = run.landmarkVisit;
  if (!visit) return run;
  if (visit.resolved) return leaveLandmark(run).run;
  const choices = getLandmarkChoices(run, visit).filter((choice) => choice.affordable);
  if (choices.length === 0) return run;
  const ratio = averagePartyHp(run);

  let optionId = choices[0].id;
  let cardUid: string | undefined;
  if (visit.kind === 'well') {
    const gold = choices.find((choice) => choice.id === 'gold');
    const blood = choices.find((choice) => choice.id === 'blood');
    const leave = choices.find((choice) => choice.id === 'leave');
    if (ctx.profile === 'greedy') optionId = blood?.id ?? gold?.id ?? leave?.id ?? optionId;
    else if (ctx.profile === 'balanced') optionId = gold?.id ?? leave?.id ?? optionId;
    else optionId = ratio > 0.85 && blood ? blood.id : leave?.id ?? optionId;
  } else if (visit.kind === 'shrine') {
    optionId = 'duplicate';
    const target = [...run.deck].sort((a, b) => {
      const value = draftValue(b.cardId, ctx.profile) - draftValue(a.cardId, ctx.profile);
      if (value !== 0) return value;
      return a.uid.localeCompare(b.uid);
    })[0];
    cardUid = target?.uid;
  }
  return resolveLandmarkAction(run, optionId, cardUid).run;
}

const MAX_BATTLE_TURNS = 40;
const MAX_PLAYS_PER_TURN = 30;

interface BattleTracker {
  nodeId: string;
  lastTurn: number;
  playsThisTurn: number;
  switchedThisTurn: boolean;
}

interface SimContext {
  profile: ProfileName;
  offered: Map<string, number>;
  picked: Map<string, number>;
  played: Map<string, number>;
  shopVisited: Set<string>;
  shopBought: Set<string>;
  battle: BattleTracker;
  stalled: string | null;
  relicsOffered: Map<string, number>;
  relicsAcquired: Map<string, number>;
  eventVisits: Map<string, number>;
  eventChoices: Map<string, number>;
  shopVisits: number;
  shopRelicsBought: number;
  shopCardsBought: number;
  shopRemovals: number;
  shopGoldSpent: number;
  restHeals: number;
  restUpgrades: number;
  cardsUpgraded: Map<string, number>;
  summitBoons: Map<string, number>;
}

function createSimContext(profile: ProfileName): SimContext {
  return {
    profile,
    offered: new Map(),
    picked: new Map(),
    played: new Map(),
    shopVisited: new Set(),
    shopBought: new Set(),
    battle: { nodeId: '', lastTurn: 0, playsThisTurn: 0, switchedThisTurn: false },
    stalled: null,
    relicsOffered: new Map(),
    relicsAcquired: new Map(),
    eventVisits: new Map(),
    eventChoices: new Map(),
    shopVisits: 0,
    shopRelicsBought: 0,
    shopCardsBought: 0,
    shopRemovals: 0,
    shopGoldSpent: 0,
    restHeals: 0,
    restUpgrades: 0,
    cardsUpgraded: new Map(),
    summitBoons: new Map(),
  };
}

/** Pick the best boon from a Summit boon choice list using the profile heuristic. */
function pickSummitBoon<T extends { id: string; effect: { type: string } }>(choices: T[], run: RunState, ctx: SimContext): T | null {
  if (choices.length === 0) return null;
  const ratio = averagePartyHp(run);
  let best = choices[0];
  let bestScore = -Infinity;
  for (const boon of choices) {
    let score = 0;
    switch (boon.effect.type) {
      case 'healPartyFlat':
        score = ratio < 0.75 ? (ctx.profile === 'cautious' ? 12 : 9) : 2;
        break;
      case 'maxHpGain':
        score = ctx.profile === 'cautious' ? 8 : 6;
        break;
      case 'gold':
        score = ctx.profile === 'greedy' ? 11 : 3;
        break;
      case 'upgradeRandomCards':
        score = ctx.profile === 'greedy' ? 5 : 7;
        break;
      case 'randomRelic':
        score = ctx.profile === 'greedy' ? 8 : 6;
        break;
    }
    // Ties keep the first offered boon so the choice stays deterministic.
    if (score > bestScore) {
      bestScore = score;
      best = boon;
    }
  }
  return best;
}

/** Choose one of the three Summit boons offered after a cleared leg. */
function stepSummitBoon(run: RunState, ctx: SimContext): RunState {
  const best = pickSummitBoon(getSummitBoonChoices(run), run, ctx);
  if (!best) return run;
  const next = chooseSummitBoonAction(run, best.id).run;
  if (next !== run) increment(ctx.summitBoons, best.id);
  return next;
}

/** Claim one gift at a Summit Warden's Cache stop, then return to the map. */
function stepSummitStop(run: RunState, ctx: SimContext): RunState {
  if (run.summitStop?.resolved) return leaveSummitStop(run).run;
  const best = pickSummitBoon(getSummitStopChoices(run), run, ctx);
  if (!best) return run;
  const claimed = resolveSummitStopAction(run, best.id).run;
  if (claimed === run) return run;
  increment(ctx.summitBoons, best.id);
  return leaveSummitStop(claimed).run;
}

/** Pick the best playable card for the current hand, or -1 to end the turn. */
function pickBestCard(run: RunState): number {
  const battle = run.battle;
  if (!battle || battle.phase !== 'player') return -1;
  const active = getActiveMonster(run);
  if (!active) return -1;
  const activeDef = getMonsterDef(active.speciesId);
  const activeStatus = battle.partyStatus[active.uid] ?? {
    block: 0,
    burn: 0,
    weak: 0,
    vulnerable: 0,
    strength: 0,
  };

  let incoming = 0;
  try {
    incoming = getAliveEnemies(battle).reduce((sum, enemy) => {
      const intent = getEnemyIntent(enemy, activeDef, activeStatus);
      return sum + (intent.isAttack ? intent.totalDamage ?? 0 : 0);
    }, 0);
  } catch {
    incoming = 0;
  }
  const unblocked = Math.max(0, incoming - activeStatus.block);
  const lethalIncoming = unblocked >= active.hp;
  const targetEnemy = getTargetEnemy(battle);
  const aliveEnemies = getAliveEnemies(battle);
  const canCatch = canCaptureEnemy(targetEnemy);
  const enemyCount = Math.max(1, aliveEnemies.length);

  let bestIndex = -1;
  let bestScore = 0;

  for (let i = 0; i < battle.hand.length; i += 1) {
    if (!canPlayCard(run, i)) continue;
    const inst = battle.hand[i];
    const def = getCardDef(inst.cardId);
    const stats = getCardStats(def, inst.upgraded, inst.upgradePath);
    const e = stats.effects;
    let score = 0;

    if (e.capture) score += 1000;

    const switchedNow = Boolean(battle.turnFlags?.switched) || Boolean(e.switchNext);
    const switchBonus = switchedNow ? e.switchBonus : undefined;
    const switchDamage = switchBonus?.damage ?? 0;

    let targetRawDamage = 0;
    if (e.damage && e.damage > 0) {
      const hits = Math.max(1, e.hits ?? 1);
      const damageTargets = e.allEnemies ? aliveEnemies : [targetEnemy];
      let totalRaw = 0;
      let killsAll = true;
      for (const enemy of damageTargets) {
        let perHit = e.damage + switchDamage;
        if (e.bonusVsStatus) {
          const status = e.bonusVsStatus.status;
          if ((enemy[status] ?? 0) > 0) perHit += e.bonusVsStatus.amount;
        }
        perHit += activeStatus.strength;
        // Estimate the engine's real per-hit damage: type chart, same/off-type cards, Weak and Vulnerable.
        const enemyDef = getMonsterDef(enemy.speciesId);
        let multiplier =
          TYPE_MULTIPLIER[getEffectiveness(def.element, enemyDef.element)] *
          typeMatchMultiplier(getTypeMatch(activeDef.element, def.element));
        if (activeStatus.weak > 0) multiplier *= 0.75;
        if (enemy.vulnerable > 0) multiplier *= 1.5;
        const raw = Math.max(1, Math.floor(perHit * multiplier + 1e-9)) * hits;
        totalRaw += raw;
        if (enemy === targetEnemy) targetRawDamage = raw;
        if (raw < enemy.hp + enemy.block) killsAll = false;
      }
      score += totalRaw * 2.2;

      const lethal = targetRawDamage >= targetEnemy.hp + targetEnemy.block;
      if (lethal) {
        // In capture range, hold lethal attacks to leave room for a Capture Orb.
        score += canCatch && targetEnemy.kind === 'wild' ? -25 : 80;
      }
      if (e.allEnemies && enemyCount > 1 && killsAll) score += 60;
    }

    const totalBlock = (e.block ?? 0) + (switchBonus?.block ?? 0);
    if (totalBlock > 0) {
      if (unblocked > 0) score += Math.min(totalBlock, unblocked) * 2.4;
      if (lethalIncoming) score += 45;
    }

    if (e.heal && e.heal > 0) {
      const missing = active.maxHp - active.hp;
      score += Math.min(e.heal, missing) * 1.2;
    }

    const totalDraw = (e.draw ?? 0) + (switchBonus?.draw ?? 0);
    const totalEnergy = (e.energy ?? 0) + (switchBonus?.energy ?? 0);
    if (totalDraw > 0) score += 4 + totalDraw * 2;
    if (totalEnergy > 0) score += 10 * totalEnergy;

    if (e.triggerVsStatus) {
      const trigger = e.triggerVsStatus;
      if ((targetEnemy[trigger.status] ?? 0) > 0) {
        if (trigger.energy) score += 10 * trigger.energy;
        if (trigger.draw) score += 3 + trigger.draw * 2.5;
        if (trigger.block) {
          const need = Math.max(0, unblocked - totalBlock);
          score += Math.min(trigger.block, need) * 2.2;
        }
      }
    }

    if (e.applyEnemy) {
      const burn = e.applyEnemy.burn ?? 0;
      const weak = e.applyEnemy.weak ?? 0;
      const vulnerable = e.applyEnemy.vulnerable ?? 0;
      // Burn keeps ticking even when the enemy is in capture range.
      const statusCount = e.allEnemies ? enemyCount : 1;
      if (burn > 0) score += (5 + burn * 3) * (canCatch ? 0.5 : 1) * statusCount;
      if (weak > 0 && incoming > 0) score += (3 + weak * 2.5) * (e.allEnemies ? Math.min(2, enemyCount) : 1);
      if (vulnerable > 0 && (targetRawDamage > 0 || (e.damage ?? 0) > 0)) score += 2 + vulnerable * 2.2;
    }

    if (e.detonateStatus) {
      const stacks = targetEnemy[e.detonateStatus.status] ?? 0;
      if (stacks > 0) {
        const detonate = stacks * e.detonateStatus.damagePerStack;
        score += Math.min(detonate, targetEnemy.hp + targetEnemy.block) * 1.8;
        if (detonate >= targetEnemy.hp + targetEnemy.block) {
          score += canCatch && targetEnemy.kind === 'wild' ? -25 : 40;
        }
      }
    }
    if (e.doubleStatus) {
      const stacks = targetEnemy[e.doubleStatus] ?? 0;
      if (stacks > 0) score += stacks * (e.doubleStatus === 'burn' ? 2.5 : 2.2);
    }

    if (e.applySelf) {
      const strength = e.applySelf.strength ?? 0;
      if (strength > 0) score += 4 + strength * 4;
      const selfHarm = (e.applySelf.burn ?? 0) + (e.applySelf.weak ?? 0) + (e.applySelf.vulnerable ?? 0);
      score -= selfHarm * 4;
    }

    if (e.switchNext) score += 1;

    if (e.loseHp && e.loseHp > 0) {
      if (active.hp - e.loseHp <= 0) score -= 500;
      else score -= e.loseHp * (active.hp / active.maxHp < 0.35 ? 2.5 : 1);
    }

    if (score <= 0) continue;
    const effectiveCost = getEffectiveCardCost(run, battle, def, inst.upgraded, inst.upgradePath);
    if (effectiveCost > 0) score -= effectiveCost * 0.6;

    if (score > bestScore) {
      bestScore = score;
      bestIndex = i;
    }
  }

  return bestIndex;
}

function stepBattle(run: RunState, ctx: SimContext): RunState {
  const battle = run.battle;
  if (!battle) return run;

  if (ctx.battle.nodeId !== battle.nodeId) {
    ctx.battle = { nodeId: battle.nodeId, lastTurn: battle.turn, playsThisTurn: 0, switchedThisTurn: false };
  }
  if (battle.turn !== ctx.battle.lastTurn) {
    ctx.battle.lastTurn = battle.turn;
    ctx.battle.playsThisTurn = 0;
    ctx.battle.switchedThisTurn = false;
  }

  if (battle.phase === 'enemy') {
    return resolveEnemyTurnAction(run).run;
  }
  if (battle.phase !== 'player') return run;

  if (battle.turn > MAX_BATTLE_TURNS) {
    ctx.stalled = `battle turn cap (${MAX_BATTLE_TURNS})`;
    return run;
  }

  // Packs: target a catchable wildkin first, else the weakest living enemy.
  const aliveTargets = battle.enemies
    .map((enemy, index) => ({ enemy, index }))
    .filter(({ enemy }) => enemy.hp > 0);
  if (aliveTargets.length > 1) {
    const desired =
      aliveTargets.find(({ enemy }) => canCaptureEnemy(enemy)) ??
      [...aliveTargets].sort((a, b) => a.enemy.hp - b.enemy.hp || a.index - b.index)[0];
    if (desired && desired.index !== battle.targetIndex) {
      const retargeted = setTargetAction(run, desired.index);
      if (retargeted.run !== run) return retargeted.run;
    }
  }

  // Catching is a core mechanic: always capture when possible.
  if (findCaptureCardIndex(run) >= 0) {
    const caught = catchAction(run);
    if (caught.run !== run) return caught.run;
  }

  // Swap out a badly hurt active wildkin when a healthy ally waits on the bench.
  const switchBelow = ctx.profile === 'cautious' ? 0.4 : ctx.profile === 'greedy' ? 0.2 : 0.25;
  if (!ctx.battle.switchedThisTurn && battle.energy >= 2) {
    const active = getActiveMonster(run);
    if (active && active.hp < active.maxHp * switchBelow) {
      const bench = run.party
        .filter((m) => m.uid !== battle.activeUid && m.hp > m.maxHp * 0.5)
        .sort((a, b) => b.hp / b.maxHp - a.hp / a.maxHp);
      const target = bench[0];
      if (target) {
        ctx.battle.switchedThisTurn = true;
        const swapped = switchActiveAction(run, target.uid);
        if (swapped.run !== run) return swapped.run;
      }
    }
  }

  if (ctx.battle.playsThisTurn < MAX_PLAYS_PER_TURN) {
    const index = pickBestCard(run);
    if (index >= 0) {
      const cardId = battle.hand[index]?.cardId;
      const played = playCardAction(run, index);
      if (played.run !== run) {
        ctx.battle.playsThisTurn += 1;
        if (cardId) increment(ctx.played, cardId);
        return played.run;
      }
    }
  }

  return endTurnAction(run).run;
}

/* ----------------------------- One run ---------------------------- */

export interface WardenFightOutcome {
  speciesId: string;
  stage: 'base' | 'summit';
  won: boolean;
}

export interface RunOutcome {
  starterId: string;
  starter: string;
  seed: number;
  /** True when the run cleared its target: the base Warden, or every requested Summit leg. */
  won: boolean;
  /** True when the base Spire Warden was defeated (even if the run later fell in the Summit). */
  baseWon: boolean;
  /** Floors cleared across the base Spire and Summit legs, matching the summary table. */
  floor: number;
  /** Floor reached, counting the floor where a lost run ended (1..13 base, higher in the Summit). */
  reachedFloor: number;
  score: number;
  caught: number;
  goldEarned: number;
  aborted: boolean;
  abortReason: string;
  /** True when the run entered at least one Summit leg. */
  summitReached: boolean;
  /** Number of Summit legs entered (0 for a base-only run). */
  summitLegsEntered: number;
  /** Number of Summit legs cleared. */
  summitLegsCleared: number;
  /** Every Warden fight in this run, base and Summit, in order. */
  wardenFights: WardenFightOutcome[];
}

const MAX_STEPS_PER_RUN = 3000;
const FLOORS_PER_LEG = 13;

export interface SimRunOptions {
  starterId: string;
  seed: number;
  oath: number;
  profile: ProfileName;
  loadout: StarterLoadoutId;
  challengeId: string | null;
  summitLegs: number;
}

function simulateRun(options: SimRunOptions): { outcome: RunOutcome; ctx: SimContext } {
  const { starterId, seed, oath, profile, loadout, challengeId, summitLegs } = options;
  const ctx = createSimContext(profile);

  // Alternate loadouts unlock at Bond Lv 2, so pass that bond level for every starter.
  const bondLevels =
    loadout === 'alternate'
      ? Object.fromEntries(STARTER_IDS.map((id) => [id, 2]))
      : undefined;
  let run = createRun(starterId, {
    seed,
    oath,
    challengeId,
    loadout,
    ...(bondLevels ? { bondLevels } : {}),
  });
  let aborted = false;
  let abortReason = '';
  let steps = 0;
  const wardenFights: WardenFightOutcome[] = [];
  const stepCap = MAX_STEPS_PER_RUN * (1 + summitLegs);

  try {
    while (true) {
      if (run.phase === 'lost') break;
      if (run.phase === 'won') {
        if (run.pendingSummitBoon) {
          const next = stepSummitBoon(run, ctx);
          if (next === run) {
            aborted = true;
            abortReason = 'no Summit boon could be picked';
            break;
          }
          run = next;
          continue;
        }
        if (getSummitLeg(run) < summitLegs) {
          const next = continueSummit(run).run;
          if (next === run) {
            aborted = true;
            abortReason = 'could not continue into the Summit';
            break;
          }
          run = next;
          continue;
        }
        break;
      }
      steps += 1;
      if (steps > stepCap) {
        aborted = true;
        abortReason = `step cap (${stepCap})`;
        break;
      }
      const phase = run.phase;
      let next = run;
      switch (phase) {
        case 'map':
          next = stepMap(run, ctx);
          break;
        case 'battle':
          next = stepBattle(run, ctx);
          break;
        case 'victory':
          next = continueFromVictory(run).run;
          break;
        case 'reward':
          next = stepReward(run, ctx);
          break;
        case 'rest':
          next = stepRest(run, ctx);
          break;
        case 'shop':
          next = stepShop(run, ctx);
          break;
        case 'event':
          next = stepEvent(run, ctx);
          break;
        case 'landmark':
          next = stepLandmark(run, ctx);
          break;
        case 'summit_stop':
          next = stepSummitStop(run, ctx);
          break;
        default:
          break;
      }
      if (ctx.stalled) {
        aborted = true;
        abortReason = ctx.stalled;
        break;
      }
      if (next === run) {
        aborted = true;
        abortReason = `no progress in phase "${phase}"`;
        break;
      }
      for (const relicId of next.relics) {
        if (!run.relics.includes(relicId)) increment(ctx.relicsAcquired, relicId);
      }
      run = next;
      // A boss fight just ended: log the Warden and whether the party won.
      if (phase === 'battle' && run.phase !== 'battle' && run.battle?.kind === 'boss') {
        const speciesId = run.battle.enemies[0]?.speciesId ?? run.map.bossSpeciesId;
        if (speciesId) {
          wardenFights.push({
            speciesId,
            stage: run.summitLeg > 0 ? 'summit' : 'base',
            won: run.phase !== 'lost',
          });
        }
      }
    }
  } catch (error) {
    aborted = true;
    abortReason = error instanceof Error ? `error: ${error.message}` : 'unknown error';
  }

  let score = 0;
  if (!aborted) {
    try {
      const fin = finalizeRun(run, emptyMeta());
      score = fin.run.score ?? 0;
    } catch (error) {
      aborted = true;
      abortReason = error instanceof Error ? `finalize error: ${error.message}` : 'finalize error';
    }
  }

  const finalWon = !aborted && run.phase === 'won';
  const baseWon = wardenFights.some((fight) => fight.stage === 'base' && fight.won);
  const summitLeg = getSummitLeg(run);
  const summitLegsCleared = finalWon ? summitLeg : Math.max(0, summitLeg - 1);
  const floor = summitLeg > 0 ? summitLeg * FLOORS_PER_LEG + run.path.length : run.path.length;

  return {
    outcome: {
      starterId: run.starterId,
      starter: starterName(run.starterId),
      seed,
      won: finalWon,
      baseWon,
      floor,
      reachedFloor: getResultFloor(run),
      score,
      caught: run.totalCaught,
      goldEarned: run.goldEarned,
      aborted,
      abortReason,
      summitReached: summitLeg > 0,
      summitLegsEntered: summitLeg,
      summitLegsCleared,
      wardenFights,
    },
    ctx,
  };
}

/* --------------------------- Aggregation -------------------------- */

interface Aggregate {
  runs: number;
  wins: number;
  floors: number;
  score: number;
  caught: number;
  goldEarned: number;
  aborted: number;
}

function newAggregate(): Aggregate {
  return { runs: 0, wins: 0, floors: 0, score: 0, caught: 0, goldEarned: 0, aborted: 0 };
}

function addOutcome(agg: Aggregate, outcome: RunOutcome): void {
  agg.runs += 1;
  if (outcome.won) agg.wins += 1;
  if (outcome.aborted) agg.aborted += 1;
  agg.floors += outcome.floor;
  agg.score += outcome.score;
  agg.caught += outcome.caught;
  agg.goldEarned += outcome.goldEarned;
}

interface FloorRow {
  floor: number;
  reached: number;
  losses: number;
  lossRatePct: number;
}

export interface WardenRow {
  speciesId: string;
  name: string;
  baseFought: number;
  baseWins: number;
  baseLosses: number;
  baseWinRatePct: number;
  summitFought: number;
  summitWins: number;
  summitLosses: number;
  summitWinRatePct: number;
}

export interface SummitStats {
  runsReached: number;
  runsClearedAny: number;
  legsEntered: number;
  legsCleared: number;
  wardenFights: number;
  wardenWins: number;
  wardenLosses: number;
}

export interface BaselineMetrics {
  runs: number;
  wins: number;
  winRatePct: number;
  avgFloor: number;
  avgScore: number;
  avgCaught: number;
  avgGold: number;
  bossReached: number;
  bossWins: number;
  bossReachRatePct: number;
  bossWinRatePct: number;
  aborted: number;
  lossRateByFloorPct: number[];
}

export interface SimReport {
  config: {
    profile: ProfileName;
    oath: number;
    runs: number;
    baseSeed: number;
    starters: string[];
    loadout: StarterLoadoutId;
    challengeId: string | null;
    summitLegs: number;
  };
  outcomes: RunOutcome[];
  perStarter: Map<string, Aggregate>;
  overall: Aggregate;
  floorRows: FloorRow[];
  bossReached: number;
  bossWins: number;
  bossWinRatePct: number;
  wardenRows: WardenRow[];
  summitStats: SummitStats;
  summitBoons: Map<string, number>;
  offered: Map<string, number>;
  picked: Map<string, number>;
  played: Map<string, number>;
  relicsOffered: Map<string, number>;
  relicsAcquired: Map<string, number>;
  eventVisits: Map<string, number>;
  eventChoices: Map<string, number>;
  shopVisits: number;
  shopRelicsBought: number;
  shopCardsBought: number;
  shopRemovals: number;
  shopGoldSpent: number;
  restHeals: number;
  restUpgrades: number;
  cardsUpgraded: Map<string, number>;
  abortReasons: Map<string, number>;
  metrics: BaselineMetrics;
}

export interface SimulationOptions {
  runs: number;
  oath: number;
  starters: string[];
  baseSeed: number;
  profile: ProfileName;
  verbose: boolean;
  loadout?: StarterLoadoutId;
  challengeId?: string | null;
  summitLegs?: number;
}

const FLOORS_PER_CLIMB = 13;

export function runSimulation(options: SimulationOptions): SimReport {
  const { runs, oath, starters, baseSeed, profile, verbose } = options;
  const loadout = options.loadout ?? 'classic';
  const challengeId = options.challengeId ?? null;
  const summitLegs = options.summitLegs ?? 0;

  const perStarter = new Map<string, Aggregate>();
  for (const id of starters) perStarter.set(id, newAggregate());
  const overall = newAggregate();
  const offered = new Map<string, number>();
  const picked = new Map<string, number>();
  const played = new Map<string, number>();
  const relicsOffered = new Map<string, number>();
  const relicsAcquired = new Map<string, number>();
  const eventVisits = new Map<string, number>();
  const eventChoices = new Map<string, number>();
  const cardsUpgraded = new Map<string, number>();
  const abortReasons = new Map<string, number>();
  const summitBoons = new Map<string, number>();
  const outcomes: RunOutcome[] = [];

  let shopVisits = 0;
  let shopRelicsBought = 0;
  let shopCardsBought = 0;
  let shopRemovals = 0;
  let shopGoldSpent = 0;
  let restHeals = 0;
  let restUpgrades = 0;

  for (let i = 0; i < runs; i += 1) {
    const starterId = starters[i % starters.length];
    const seed = (baseSeed + Math.imul(i, 2654435761)) >>> 0;
    const { outcome, ctx } = simulateRun({ starterId, seed, oath, profile, loadout, challengeId, summitLegs });

    outcomes.push(outcome);
    addOutcome(overall, outcome);
    // Wild Card picks its starter from the seed, so key the per-starter table by the real starter.
    let starterAgg = perStarter.get(outcome.starterId);
    if (!starterAgg) {
      starterAgg = newAggregate();
      perStarter.set(outcome.starterId, starterAgg);
    }
    addOutcome(starterAgg, outcome);

    for (const [key, count] of ctx.offered) increment(offered, key, count);
    for (const [key, count] of ctx.picked) increment(picked, key, count);
    for (const [key, count] of ctx.played) increment(played, key, count);
    for (const [key, count] of ctx.relicsOffered) increment(relicsOffered, key, count);
    for (const [key, count] of ctx.relicsAcquired) increment(relicsAcquired, key, count);
    for (const [key, count] of ctx.eventVisits) increment(eventVisits, key, count);
    for (const [key, count] of ctx.eventChoices) increment(eventChoices, key, count);
    for (const [key, count] of ctx.cardsUpgraded) increment(cardsUpgraded, key, count);
    for (const [key, count] of ctx.summitBoons) increment(summitBoons, key, count);
    shopVisits += ctx.shopVisits;
    shopRelicsBought += ctx.shopRelicsBought;
    shopCardsBought += ctx.shopCardsBought;
    shopRemovals += ctx.shopRemovals;
    shopGoldSpent += ctx.shopGoldSpent;
    restHeals += ctx.restHeals;
    restUpgrades += ctx.restUpgrades;

    if (outcome.aborted) increment(abortReasons, outcome.abortReason || 'unknown');

    if (verbose) {
      const status = outcome.aborted
        ? `ABORTED (${outcome.abortReason})`
        : outcome.won
          ? 'WON'
          : 'lost';
      console.log(
        `#${padLeft(i + 1, 3)}  ${padRight(outcome.starter, 9)} seed=${padLeft(outcome.seed, 10)}  ` +
          `${padRight(status, 12)} floor=${padLeft(outcome.floor, 2)} reached=${padLeft(outcome.reachedFloor, 2)} ` +
          `score=${padLeft(outcome.score, 5)} caught=${outcome.caught}`,
      );
    }
  }

  const finished = outcomes.filter((outcome) => !outcome.aborted);
  const bossWins = finished.filter((outcome) => outcome.baseWon).length;
  const bossReached = finished.filter((outcome) => outcome.reachedFloor >= FLOORS_PER_CLIMB).length;
  const bossWinRatePct = bossReached > 0 ? round2((bossWins / bossReached) * 100) : 0;

  const wardenMap = new Map<string, WardenRow>();
  for (const speciesId of BOSS_IDS) {
    wardenMap.set(speciesId, {
      speciesId,
      name: MONSTERS[speciesId]?.name ?? speciesId,
      baseFought: 0,
      baseWins: 0,
      baseLosses: 0,
      baseWinRatePct: 0,
      summitFought: 0,
      summitWins: 0,
      summitLosses: 0,
      summitWinRatePct: 0,
    });
  }
  for (const outcome of finished) {
    for (const fight of outcome.wardenFights) {
      let row = wardenMap.get(fight.speciesId);
      if (!row) {
        row = {
          speciesId: fight.speciesId,
          name: MONSTERS[fight.speciesId]?.name ?? fight.speciesId,
          baseFought: 0,
          baseWins: 0,
          baseLosses: 0,
          baseWinRatePct: 0,
          summitFought: 0,
          summitWins: 0,
          summitLosses: 0,
          summitWinRatePct: 0,
        };
        wardenMap.set(fight.speciesId, row);
      }
      if (fight.stage === 'base') {
        row.baseFought += 1;
        if (fight.won) row.baseWins += 1;
        else row.baseLosses += 1;
      } else {
        row.summitFought += 1;
        if (fight.won) row.summitWins += 1;
        else row.summitLosses += 1;
      }
    }
  }
  const wardenRows = [...wardenMap.values()].map((row) => ({
    ...row,
    baseWinRatePct: row.baseFought > 0 ? round2((row.baseWins / row.baseFought) * 100) : 0,
    summitWinRatePct: row.summitFought > 0 ? round2((row.summitWins / row.summitFought) * 100) : 0,
  }));

  const summitStats: SummitStats = {
    runsReached: finished.filter((outcome) => outcome.summitReached).length,
    runsClearedAny: finished.filter((outcome) => outcome.summitLegsCleared > 0).length,
    legsEntered: finished.reduce((sum, outcome) => sum + outcome.summitLegsEntered, 0),
    legsCleared: finished.reduce((sum, outcome) => sum + outcome.summitLegsCleared, 0),
    wardenFights: finished.reduce(
      (sum, outcome) => sum + outcome.wardenFights.filter((fight) => fight.stage === 'summit').length,
      0,
    ),
    wardenWins: finished.reduce(
      (sum, outcome) =>
        sum + outcome.wardenFights.filter((fight) => fight.stage === 'summit' && fight.won).length,
      0,
    ),
    wardenLosses: finished.reduce(
      (sum, outcome) =>
        sum + outcome.wardenFights.filter((fight) => fight.stage === 'summit' && !fight.won).length,
      0,
    ),
  };

  const floorRows: FloorRow[] = [];
  for (let floor = 1; floor <= FLOORS_PER_CLIMB; floor += 1) {
    const reached = finished.filter((outcome) => outcome.reachedFloor >= floor).length;
    const losses = finished.filter((outcome) => !outcome.won && outcome.reachedFloor === floor).length;
    floorRows.push({
      floor,
      reached,
      losses,
      lossRatePct: reached > 0 ? round2((losses / reached) * 100) : 0,
    });
  }

  const avg = (total: number): number => (overall.runs > 0 ? total / overall.runs : 0);
  const metrics: BaselineMetrics = {
    runs: overall.runs,
    wins: overall.wins,
    winRatePct: overall.runs > 0 ? round2((overall.wins / overall.runs) * 100) : 0,
    avgFloor: round2(avg(overall.floors)),
    avgScore: round2(avg(overall.score)),
    avgCaught: round2(avg(overall.caught)),
    avgGold: round2(avg(overall.goldEarned)),
    bossReached,
    bossWins,
    bossReachRatePct: overall.runs > 0 ? round2((bossReached / overall.runs) * 100) : 0,
    bossWinRatePct,
    aborted: overall.aborted,
    lossRateByFloorPct: floorRows.map((row) => row.lossRatePct),
  };

  return {
    config: { profile, oath, runs, baseSeed, starters, loadout, challengeId, summitLegs },
    outcomes,
    perStarter,
    overall,
    floorRows,
    bossReached,
    bossWins,
    bossWinRatePct,
    wardenRows,
    summitStats,
    summitBoons,
    offered,
    picked,
    played,
    relicsOffered,
    relicsAcquired,
    eventVisits,
    eventChoices,
    shopVisits,
    shopRelicsBought,
    shopCardsBought,
    shopRemovals,
    shopGoldSpent,
    restHeals,
    restUpgrades,
    cardsUpgraded,
    abortReasons,
    metrics,
  };
}

/* ----------------------------- Reporting -------------------------- */

function padRight(text: string, width: number): string {
  return text.length >= width ? text : text + ' '.repeat(width - text.length);
}

function padLeft(text: string | number, width: number): string {
  const value = String(text);
  return value.length >= width ? value : ' '.repeat(width - value.length) + value;
}

function formatAggregateRow(label: string, agg: Aggregate): string {
  const winRate = agg.runs > 0 ? `${((agg.wins / agg.runs) * 100).toFixed(1)}%` : '-';
  const avg = (total: number): string => (agg.runs > 0 ? (total / agg.runs).toFixed(1) : '-');
  return [
    padRight(label, 10),
    padLeft(agg.runs, 5),
    padLeft(agg.wins, 5),
    padLeft(winRate, 7),
    padLeft(avg(agg.floors), 10),
    padLeft(avg(agg.score), 10),
    padLeft(avg(agg.caught), 11),
    padLeft(avg(agg.goldEarned), 9),
  ].join('  ');
}

function printCardReport(report: SimReport): void {
  const minOffers = report.overall.runs >= 30 ? 5 : 1;
  const rows = [...report.offered.entries()]
    .filter(([, count]) => count >= minOffers)
    .map(([cardId, offerCount]) => {
      const pickCount = report.picked.get(cardId) ?? 0;
      return { cardId, offerCount, pickCount, rate: pickCount / offerCount };
    });

  const byRateDesc = [...rows].sort(
    (a, b) => b.rate - a.rate || b.pickCount - a.pickCount || cardName(a.cardId).localeCompare(cardName(b.cardId)),
  );
  const byRateAsc = [...rows].sort(
    (a, b) => a.rate - b.rate || a.pickCount - b.pickCount || cardName(a.cardId).localeCompare(cardName(b.cardId)),
  );

  console.log('');
  console.log('Card report (offers from reward drafts and shop stock)');
  if (rows.length === 0) {
    console.log('  (no card offers recorded)');
  } else {
    const nameWidth = Math.min(26, Math.max(12, ...rows.map((r) => cardName(r.cardId).length)));
    const top = byRateDesc.slice(0, 8);
    console.log(`  Highest pick rate (cards offered at least ${minOffers} times):`);
    for (const row of top) {
      const rate = `${Math.round(row.rate * 100)}%`.padStart(4);
      console.log(`    ${padRight(cardName(row.cardId), nameWidth)}  ${rate}  (${row.pickCount}/${row.offerCount})`);
    }
    const bottom = byRateAsc.slice(0, 5);
    console.log('  Lowest pick rate:');
    for (const row of bottom) {
      const rate = `${Math.round(row.rate * 100)}%`.padStart(4);
      console.log(`    ${padRight(cardName(row.cardId), nameWidth)}  ${rate}  (${row.pickCount}/${row.offerCount})`);
    }
  }

  const playedRows = [...report.played.entries()].sort(
    (a, b) => b[1] - a[1] || cardName(a[0]).localeCompare(cardName(b[0])),
  );
  if (playedRows.length > 0) {
    console.log('  Most played cards:');
    const nameWidth = Math.min(26, Math.max(12, ...playedRows.slice(0, 8).map(([id]) => cardName(id).length)));
    for (const [cardId, count] of playedRows.slice(0, 8)) {
      console.log(`    ${padRight(cardName(cardId), nameWidth)}  x${count}`);
    }
  }
}

function printFloorReport(report: SimReport): void {
  console.log('');
  console.log('Floor progression (base climb)');
  const header = [
    padRight('Floor', 12),
    padLeft('Reached', 8),
    padLeft('Reached %', 10),
    padLeft('Losses', 7),
    padLeft('Loss rate', 10),
  ].join('  ');
  console.log(header);
  console.log('-'.repeat(header.length));
  for (const row of report.floorRows) {
    const reachedPct =
      report.overall.runs > 0 ? `${((row.reached / report.overall.runs) * 100).toFixed(1)}%` : '-';
    const lossRate = row.reached > 0 ? `${row.lossRatePct.toFixed(1)}%` : '-';
    console.log(
      [
        padRight(row.floor === FLOORS_PER_CLIMB ? '13 (Warden)' : String(row.floor), 12),
        padLeft(row.reached, 8),
        padLeft(reachedPct, 10),
        padLeft(row.losses, 7),
        padLeft(lossRate, 10),
      ].join('  '),
    );
  }
  console.log(
    `Boss: reached floor 13 in ${report.bossReached}/${report.overall.runs} runs | ` +
      `won ${report.bossWins} | win rate after reaching floor 13: ${report.bossReached > 0 ? `${report.bossWinRatePct.toFixed(1)}%` : '-'}`,
  );
}

function printWardenReport(report: SimReport): void {
  console.log('');
  console.log('Warden report (per Warden, base Spire and Summit)');
  const header = [
    padRight('Warden', 12),
    padLeft('Base', 6),
    padLeft('Won', 5),
    padLeft('Lost', 5),
    padLeft('Win %', 7),
    padLeft('Summit', 7),
    padLeft('Won', 5),
    padLeft('Lost', 5),
    padLeft('Win %', 7),
  ].join('  ');
  console.log(header);
  console.log('-'.repeat(header.length));
  for (const row of report.wardenRows) {
    console.log(
      [
        padRight(row.name, 12),
        padLeft(row.baseFought, 6),
        padLeft(row.baseWins, 5),
        padLeft(row.baseLosses, 5),
        padLeft(row.baseFought > 0 ? `${row.baseWinRatePct.toFixed(1)}%` : '-', 7),
        padLeft(row.summitFought, 7),
        padLeft(row.summitWins, 5),
        padLeft(row.summitLosses, 5),
        padLeft(row.summitFought > 0 ? `${row.summitWinRatePct.toFixed(1)}%` : '-', 7),
      ].join('  '),
    );
  }
}

function printSummitReport(report: SimReport): void {
  if (report.config.summitLegs <= 0 && report.summitStats.runsReached === 0) return;
  const stats = report.summitStats;
  const winRate = stats.wardenFights > 0 ? `${((stats.wardenWins / stats.wardenFights) * 100).toFixed(1)}%` : '-';
  console.log('');
  console.log('Summit report');
  console.log(
    `  Runs reached: ${stats.runsReached}/${report.overall.runs} | Cleared 1+ leg: ${stats.runsClearedAny} | ` +
      `Legs entered: ${stats.legsEntered} | Legs cleared: ${stats.legsCleared}`,
  );
  console.log(
    `  Summit Warden fights: ${stats.wardenFights} | Won: ${stats.wardenWins} | Lost: ${stats.wardenLosses} | ` +
      `Win rate: ${winRate}`,
  );
  const boons = [...report.summitBoons.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  console.log(
    `  Boons picked: ${boons.length > 0 ? boons.map(([id, count]) => `${id} x${count}`).join(', ') : '(none)'}`,
  );
}

function printRelicReport(report: SimReport): void {
  console.log('');
  console.log('Relic report (offered / acquired)');
  const rows = Object.values(RELICS)
    .map((relic) => ({
      name: relic.name,
      offered: report.relicsOffered.get(relic.id) ?? 0,
      acquired: report.relicsAcquired.get(relic.id) ?? 0,
    }))
    .sort((a, b) => b.acquired - a.acquired || b.offered - a.offered || a.name.localeCompare(b.name));
  const nameWidth = Math.max(14, ...rows.map((row) => row.name.length));
  for (const row of rows) {
    console.log(`  ${padRight(row.name, nameWidth)}  offered ${padLeft(row.offered, 4)}  acquired ${padLeft(row.acquired, 4)}`);
  }
}

function printEconomyReport(report: SimReport): void {
  console.log('');
  console.log('Shop report');
  console.log(
    `  Visits: ${report.shopVisits} | Relic buys: ${report.shopRelicsBought} | Card buys: ${report.shopCardsBought} | ` +
      `Removals: ${report.shopRemovals} | Gold spent: ${report.shopGoldSpent}`,
  );

  console.log('');
  console.log('Rest report');
  const resolved = report.restHeals + report.restUpgrades;
  console.log(`  Resolved: ${resolved} | Heal: ${report.restHeals} | Upgrade: ${report.restUpgrades}`);
  const upgraded = [...report.cardsUpgraded.entries()].sort(
    (a, b) => b[1] - a[1] || cardName(a[0]).localeCompare(cardName(b[0])),
  );
  console.log(
    `  Cards upgraded: ${upgraded.length > 0 ? upgraded.map(([id, count]) => `${cardName(id)} x${count}`).join(', ') : '(none)'}`,
  );
}

function printEventReport(report: SimReport): void {
  console.log('');
  console.log('Event report');
  const visitedEvents = EVENTS.filter((event) => (report.eventVisits.get(event.id) ?? 0) > 0).sort(
    (a, b) =>
      (report.eventVisits.get(b.id) ?? 0) - (report.eventVisits.get(a.id) ?? 0) || a.title.localeCompare(b.title),
  );
  if (visitedEvents.length === 0) {
    console.log('  (no events visited)');
    return;
  }
  const titleWidth = Math.max(12, ...visitedEvents.map((event) => event.title.length));
  for (const event of visitedEvents) {
    const visits = report.eventVisits.get(event.id) ?? 0;
    const prefix = `${event.id}:`;
    const picks = [...report.eventChoices.entries()]
      .filter(([key]) => key.startsWith(prefix))
      .map(([key, count]) => ({ optionId: key.slice(prefix.length), count }))
      .sort((a, b) => b.count - a.count || a.optionId.localeCompare(b.optionId));
    const pickText = picks.length > 0 ? picks.map((pick) => `${pick.optionId} x${pick.count}`).join(', ') : '(none)';
    console.log(`  ${padRight(event.title, titleWidth)}  visits ${padLeft(visits, 4)}  choices: ${pickText}`);
  }
}

function printCoverage(report: SimReport): void {
  console.log('');
  console.log('Content coverage');
  const cards = Object.values(CARDS);
  const neverOfferedCards = cards
    .filter((card) => !(report.offered.get(card.id) ?? 0))
    .map((card) => card.name)
    .sort((a, b) => a.localeCompare(b));
  const offeredNeverPickedCards = cards
    .filter((card) => (report.offered.get(card.id) ?? 0) > 0 && !(report.picked.get(card.id) ?? 0))
    .map((card) => card.name)
    .sort((a, b) => a.localeCompare(b));
  const neverPlayedCards = cards
    .filter((card) => !(report.played.get(card.id) ?? 0))
    .map((card) => card.name)
    .sort((a, b) => a.localeCompare(b));

  const relics = Object.values(RELICS);
  const neverOfferedRelics = relics
    .filter((relic) => !(report.relicsOffered.get(relic.id) ?? 0))
    .map((relic) => relic.name)
    .sort((a, b) => a.localeCompare(b));
  const offeredNeverAcquiredRelics = relics
    .filter((relic) => (report.relicsOffered.get(relic.id) ?? 0) > 0 && !(report.relicsAcquired.get(relic.id) ?? 0))
    .map((relic) => relic.name)
    .sort((a, b) => a.localeCompare(b));

  const neverSeenEvents = EVENTS.filter((event) => !(report.eventVisits.get(event.id) ?? 0))
    .map((event) => event.title)
    .sort((a, b) => a.localeCompare(b));
  const seenNoChoiceEvents = EVENTS.filter((event) => {
    if (!(report.eventVisits.get(event.id) ?? 0)) return false;
    const prefix = `${event.id}:`;
    return ![...report.eventChoices.keys()].some((key) => key.startsWith(prefix));
  })
    .map((event) => event.title)
    .sort((a, b) => a.localeCompare(b));

  console.log(`  Cards never offered: ${listOrNone(neverOfferedCards)}`);
  console.log(`  Cards offered but never picked: ${listOrNone(offeredNeverPickedCards)}`);
  console.log(`  Cards never played: ${listOrNone(neverPlayedCards)}`);
  console.log(`  Relics never offered: ${listOrNone(neverOfferedRelics)}`);
  console.log(`  Relics offered but never acquired: ${listOrNone(offeredNeverAcquiredRelics)}`);
  console.log(`  Events never seen: ${listOrNone(neverSeenEvents)}`);
  console.log(`  Events seen but no choice recorded: ${listOrNone(seenNoChoiceEvents)}`);
}

function printReport(report: SimReport): void {
  const { runs, oath, profile, baseSeed, starters, loadout, challengeId, summitLegs } = report.config;
  const header = [
    padRight('Starter', 10),
    padLeft('Runs', 5),
    padLeft('Wins', 5),
    padLeft('Win %', 7),
    padLeft('Avg floor', 10),
    padLeft('Avg score', 10),
    padLeft('Avg caught', 11),
    padLeft('Avg gold', 9),
  ].join('  ');
  const divider = '-'.repeat(header.length);

  console.log('Wildkin balance simulator');
  console.log(
    `Runs: ${runs} | Oath: ${oath} (${oathLabel(oath)}) | Profile: ${profile} | Base seed: ${baseSeed} | Starters: ${starters
      .map(starterName)
      .join(', ')}`,
  );
  console.log(`Policy (${profile}): ${PROFILE_NOTES[profile]}.`);
  const extras: string[] = [];
  if (loadout !== 'classic') extras.push(`Loadout: ${loadout}`);
  if (challengeId) extras.push(`Challenge: ${getChallenge(challengeId)?.name ?? challengeId}`);
  if (summitLegs > 0) extras.push(`Summit legs: ${summitLegs}`);
  if (extras.length > 0) console.log(extras.join(' | '));
  console.log('');
  console.log(header);
  console.log(divider);
  for (const [id, agg] of report.perStarter) {
    if (agg.runs === 0) continue;
    console.log(formatAggregateRow(starterName(id), agg));
  }
  console.log(divider);
  console.log(formatAggregateRow('Overall', report.overall));

  if (report.overall.aborted > 0) {
    console.log('');
    console.log(`Aborted / stalled runs: ${report.overall.aborted}`);
    for (const [reason, count] of [...report.abortReasons.entries()].sort((a, b) => b[1] - a[1])) {
      console.log(`  ${count} x ${reason}`);
    }
  } else {
    console.log('');
    console.log('Aborted / stalled runs: 0');
  }

  printFloorReport(report);
  printWardenReport(report);
  printSummitReport(report);
  printCardReport(report);
  printRelicReport(report);
  printEconomyReport(report);
  printEventReport(report);
  printCoverage(report);
}

/* -------------------------- Baseline guard ------------------------ */

const BASELINE_FORMAT = 'wildkin-balance-baseline';
const BASELINE_VERSION = 1;
const BASELINE_PATH = fileURLToPath(new URL('./balance-baseline.json', import.meta.url));
const BASELINE_DISPLAY_PATH = 'scripts/balance-baseline.json';

export interface BaselineConfigSpec {
  name: string;
  profile: ProfileName;
  oath: number;
  runs: number;
  baseSeed: number;
  starters: 'base' | 'all';
  loadout: StarterLoadoutId;
  challengeId: string | null;
  summitLegs: number;
}

export const BASELINE_CONFIGS: BaselineConfigSpec[] = [
  // Base profiles and Oath baseline (kept from the original matrix).
  { name: 'balanced-oath0', profile: 'balanced', oath: 0, runs: 200, baseSeed: 1000, starters: 'base', loadout: 'classic', challengeId: null, summitLegs: 0 },
  { name: 'cautious-oath0', profile: 'cautious', oath: 0, runs: 200, baseSeed: 1000, starters: 'base', loadout: 'classic', challengeId: null, summitLegs: 0 },
  { name: 'greedy-oath0', profile: 'greedy', oath: 0, runs: 200, baseSeed: 1000, starters: 'base', loadout: 'classic', challengeId: null, summitLegs: 0 },
  { name: 'balanced-oath3', profile: 'balanced', oath: 3, runs: 150, baseSeed: 2000, starters: 'base', loadout: 'classic', challengeId: null, summitLegs: 0 },
  // Whole-roster coverage including Voltfin, plus bond-unlocked alternate loadouts.
  { name: 'all-starters-oath0', profile: 'balanced', oath: 0, runs: 120, baseSeed: 3000, starters: 'all', loadout: 'classic', challengeId: null, summitLegs: 0 },
  { name: 'alt-loadouts-oath0', profile: 'balanced', oath: 0, runs: 120, baseSeed: 4000, starters: 'all', loadout: 'alternate', challengeId: null, summitLegs: 0 },
  // High Oath ranks: VII adds a starting Pact burden; X adds the second Warden habit.
  { name: 'balanced-oath7', profile: 'balanced', oath: 7, runs: 80, baseSeed: 5000, starters: 'base', loadout: 'classic', challengeId: null, summitLegs: 0 },
  { name: 'balanced-oath10', profile: 'balanced', oath: 10, runs: 80, baseSeed: 6000, starters: 'base', loadout: 'classic', challengeId: null, summitLegs: 0 },
  // Every challenge twist.
  { name: 'challenge-wildcard', profile: 'balanced', oath: 0, runs: 80, baseSeed: 7000, starters: 'all', loadout: 'classic', challengeId: 'random_starter', summitLegs: 0 },
  { name: 'challenge-empty-paws', profile: 'balanced', oath: 0, runs: 80, baseSeed: 8000, starters: 'all', loadout: 'classic', challengeId: 'no_relics', summitLegs: 0 },
  { name: 'challenge-one-note', profile: 'balanced', oath: 0, runs: 80, baseSeed: 9000, starters: 'all', loadout: 'classic', challengeId: 'mono_element', summitLegs: 0 },
  { name: 'challenge-iron-champions', profile: 'balanced', oath: 0, runs: 80, baseSeed: 10000, starters: 'all', loadout: 'classic', challengeId: 'strong_elites', summitLegs: 0 },
  // Endgame: climb one Summit leg after a base Warden win, including a Summit boon pick.
  { name: 'balanced-summit1', profile: 'balanced', oath: 0, runs: 100, baseSeed: 11000, starters: 'all', loadout: 'classic', challengeId: null, summitLegs: 1 },
];

export const BASELINE_TOLERANCES = {
  winRatePct: 4.0,
  avgFloor: 0.4,
  avgScorePct: 5.0,
  avgCaught: 0.35,
  avgGoldPct: 8.0,
  bossReachRatePct: 5.0,
  bossWinRatePct: 5.0,
  maxFloorLossRatePct: 6.0,
  aborted: 0,
};

type BaselineTolerances = typeof BASELINE_TOLERANCES;
const TOLERANCE_KEYS = Object.keys(BASELINE_TOLERANCES) as Array<keyof BaselineTolerances>;

export interface BaselineConfigEntry extends BaselineConfigSpec {
  metrics: BaselineMetrics;
}

export interface BaselineFile {
  format: string;
  version: number;
  tolerances: BaselineTolerances;
  configs: BaselineConfigEntry[];
}

function cloneMetrics(metrics: BaselineMetrics): BaselineMetrics {
  return { ...metrics, lossRateByFloorPct: [...metrics.lossRateByFloorPct] };
}

function describeBaselineConfig(config: BaselineConfigSpec): string {
  const extras: string[] = [];
  if (config.starters !== 'base') extras.push(`starters=${config.starters}`);
  if (config.loadout !== 'classic') extras.push(`loadout=${config.loadout}`);
  if (config.challengeId) extras.push(`challenge=${config.challengeId}`);
  if (config.summitLegs > 0) extras.push(`summit=${config.summitLegs}`);
  return extras.length > 0 ? `, ${extras.join(', ')}` : '';
}

function runBaselineConfig(config: BaselineConfigSpec): BaselineConfigEntry {
  console.log(
    `[baseline] ${config.name}: ${config.runs} runs, profile=${config.profile}, Oath=${config.oath}, seed=${config.baseSeed}${describeBaselineConfig(config)}`,
  );
  const report = runSimulation({
    runs: config.runs,
    oath: config.oath,
    starters: parseStarterList(config.starters),
    baseSeed: config.baseSeed,
    profile: config.profile,
    loadout: config.loadout,
    challengeId: config.challengeId,
    summitLegs: config.summitLegs,
    verbose: false,
  });
  return { ...config, metrics: cloneMetrics(report.metrics) };
}

export function runBaselineConfigs(): BaselineConfigEntry[] {
  return BASELINE_CONFIGS.map((config) => runBaselineConfig(config));
}

function writeBaseline(): void {
  console.log('Writing Wildkin balance baseline');
  console.log('');
  const entries = runBaselineConfigs();
  const file: BaselineFile = {
    format: BASELINE_FORMAT,
    version: BASELINE_VERSION,
    tolerances: { ...BASELINE_TOLERANCES },
    configs: entries,
  };
  writeFileSync(BASELINE_PATH, `${JSON.stringify(file, null, 2)}\n`, 'utf8');
  console.log('');
  console.log(`Wrote ${BASELINE_DISPLAY_PATH}`);
  const nameWidth = Math.max(16, ...entries.map((entry) => entry.name.length));
  for (const entry of entries) {
    const m = entry.metrics;
    console.log(
      `  ${padRight(entry.name, nameWidth)} win ${padLeft(m.winRatePct.toFixed(2), 6)}%  avg floor ${padLeft(m.avgFloor.toFixed(2), 5)}  ` +
        `avg score ${padLeft(m.avgScore.toFixed(2), 7)}  boss ${padLeft(m.bossWinRatePct.toFixed(2), 6)}%`,
    );
  }
}

function isProfileName(value: unknown): value is ProfileName {
  return typeof value === 'string' && (PROFILE_NAMES as readonly string[]).includes(value);
}

function validateBaselineMetrics(raw: unknown, context: string): BaselineMetrics {
  if (!isRecord(raw)) throw new Error(`${context}: metrics missing.`);
  const numberField = (key: string): number => {
    const value = raw[key];
    if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`${context}: metric "${key}" is not a number.`);
    return value;
  };
  const rates = raw.lossRateByFloorPct;
  if (!Array.isArray(rates) || rates.length !== FLOORS_PER_CLIMB || !rates.every((value) => typeof value === 'number' && Number.isFinite(value))) {
    throw new Error(`${context}: metric "lossRateByFloorPct" must have ${FLOORS_PER_CLIMB} numbers.`);
  }
  return {
    runs: numberField('runs'),
    wins: numberField('wins'),
    winRatePct: numberField('winRatePct'),
    avgFloor: numberField('avgFloor'),
    avgScore: numberField('avgScore'),
    avgCaught: numberField('avgCaught'),
    avgGold: numberField('avgGold'),
    bossReached: numberField('bossReached'),
    bossWins: numberField('bossWins'),
    bossReachRatePct: numberField('bossReachRatePct'),
    bossWinRatePct: numberField('bossWinRatePct'),
    aborted: numberField('aborted'),
    lossRateByFloorPct: rates.map((value) => value as number),
  };
}

export function parseBaselineFile(raw: string): BaselineFile {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(`${BASELINE_DISPLAY_PATH} is not valid JSON.`);
  }
  if (!isRecord(parsed) || parsed.format !== BASELINE_FORMAT) {
    throw new Error(`${BASELINE_DISPLAY_PATH} is not a Wildkin balance baseline file.`);
  }
  if (parsed.version !== BASELINE_VERSION) {
    throw new Error(`${BASELINE_DISPLAY_PATH} has version ${String(parsed.version)}; expected ${BASELINE_VERSION}.`);
  }
  const tolerances: BaselineTolerances = { ...BASELINE_TOLERANCES };
  if (isRecord(parsed.tolerances)) {
    for (const key of TOLERANCE_KEYS) {
      const value = parsed.tolerances[key];
      if (value === undefined) continue;
      if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
        throw new Error(`${BASELINE_DISPLAY_PATH}: tolerance "${key}" must be a non-negative number.`);
      }
      tolerances[key] = value;
    }
  }
  if (!Array.isArray(parsed.configs) || parsed.configs.length === 0) {
    throw new Error(`${BASELINE_DISPLAY_PATH} has no baseline configs.`);
  }
  const configs: BaselineConfigEntry[] = parsed.configs.map((entry, index) => {
    const context = `${BASELINE_DISPLAY_PATH} config #${index + 1}`;
    if (!isRecord(entry)) throw new Error(`${context} is not an object.`);
    if (typeof entry.name !== 'string' || entry.name.length === 0) throw new Error(`${context} has no name.`);
    if (!isProfileName(entry.profile)) throw new Error(`${context} has an unknown profile.`);
    if (typeof entry.oath !== 'number' || !Number.isInteger(entry.oath) || entry.oath < 0 || entry.oath > MAX_OATH) {
      throw new Error(`${context} has an invalid Oath rank.`);
    }
    if (typeof entry.runs !== 'number' || !Number.isInteger(entry.runs) || entry.runs < 1) {
      throw new Error(`${context} has an invalid run count.`);
    }
    if (typeof entry.baseSeed !== 'number' || !Number.isInteger(entry.baseSeed) || entry.baseSeed < 0 || entry.baseSeed > 0xffffffff) {
      throw new Error(`${context} has an invalid base seed.`);
    }
    const starters = entry.starters === undefined ? 'base' : entry.starters;
    if (starters !== 'base' && starters !== 'all') {
      throw new Error(`${context} must use starters="base" or "all".`);
    }
    const loadout = entry.loadout === undefined ? 'classic' : entry.loadout;
    if (loadout !== 'classic' && loadout !== 'alternate') {
      throw new Error(`${context} has an invalid loadout.`);
    }
    const challengeId = entry.challengeId === undefined ? null : entry.challengeId;
    if (challengeId !== null && (typeof challengeId !== 'string' || !CHALLENGE_IDS.includes(challengeId))) {
      throw new Error(`${context} has an invalid challenge id.`);
    }
    const summitLegs = entry.summitLegs === undefined ? 0 : entry.summitLegs;
    if (
      typeof summitLegs !== 'number' ||
      !Number.isInteger(summitLegs) ||
      summitLegs < 0 ||
      summitLegs > MAX_SIM_SUMMIT_LEGS
    ) {
      throw new Error(`${context} has an invalid Summit leg count.`);
    }
    return {
      name: entry.name,
      profile: entry.profile,
      oath: entry.oath,
      runs: entry.runs,
      baseSeed: entry.baseSeed,
      starters,
      loadout,
      challengeId,
      summitLegs,
      metrics: validateBaselineMetrics(entry.metrics, context),
    };
  });
  return { format: BASELINE_FORMAT, version: BASELINE_VERSION, tolerances, configs };
}

function relativeDeltaPct(current: number, baseline: number): number | null {
  if (baseline === 0) return current === 0 ? 0 : null;
  return ((current - baseline) / Math.abs(baseline)) * 100;
}

function formatRelativeDelta(current: number, baseline: number): string {
  const delta = relativeDeltaPct(current, baseline);
  if (delta === null) return 'new vs 0';
  return `${formatSigned(delta, 1)}%`;
}

interface BaselineCheckRow {
  config: string;
  metric: string;
  baseline: string;
  current: string;
  delta: string;
  tolerance: string;
  pass: boolean;
}

function buildBaselineChecks(entries: BaselineConfigEntry[], baseline: BaselineFile, toleranceSource: BaselineTolerances): BaselineCheckRow[] {
  const rows: BaselineCheckRow[] = [];
  const baselineByName = new Map(baseline.configs.map((config) => [config.name, config]));
  const tol = toleranceSource;

  for (const currentEntry of entries) {
    const baselineEntry = baselineByName.get(currentEntry.name);
    if (!baselineEntry) throw new Error(`Baseline file is missing config "${currentEntry.name}". Run npm run simulate:baseline.`);
    const b = baselineEntry.metrics;
    const c = currentEntry.metrics;
    const configName = currentEntry.name;
    const eps = 1e-9;

    const add = (
      metric: string,
      baselineText: string,
      currentText: string,
      deltaText: string,
      toleranceText: string,
      pass: boolean,
    ): void => {
      rows.push({ config: configName, metric, baseline: baselineText, current: currentText, delta: deltaText, tolerance: toleranceText, pass });
    };

    const winDelta = round2(c.winRatePct - b.winRatePct);
    add(
      'Win rate %',
      b.winRatePct.toFixed(2),
      c.winRatePct.toFixed(2),
      `${formatSigned(winDelta)}pp`,
      `±${tol.winRatePct.toFixed(2)}pp`,
      Math.abs(winDelta) <= tol.winRatePct + eps,
    );

    const floorDelta = round2(c.avgFloor - b.avgFloor);
    add(
      'Avg floor',
      b.avgFloor.toFixed(2),
      c.avgFloor.toFixed(2),
      formatSigned(floorDelta),
      `±${tol.avgFloor.toFixed(2)}`,
      Math.abs(floorDelta) <= tol.avgFloor + eps,
    );

    const scoreDeltaPct = relativeDeltaPct(c.avgScore, b.avgScore);
    add(
      'Avg score',
      b.avgScore.toFixed(2),
      c.avgScore.toFixed(2),
      formatRelativeDelta(c.avgScore, b.avgScore),
      `±${tol.avgScorePct.toFixed(1)}%`,
      scoreDeltaPct !== null && Math.abs(scoreDeltaPct) <= tol.avgScorePct + eps,
    );

    const caughtDelta = round2(c.avgCaught - b.avgCaught);
    add(
      'Avg caught',
      b.avgCaught.toFixed(2),
      c.avgCaught.toFixed(2),
      formatSigned(caughtDelta),
      `±${tol.avgCaught.toFixed(2)}`,
      Math.abs(caughtDelta) <= tol.avgCaught + eps,
    );

    const goldDeltaPct = relativeDeltaPct(c.avgGold, b.avgGold);
    add(
      'Avg gold',
      b.avgGold.toFixed(2),
      c.avgGold.toFixed(2),
      formatRelativeDelta(c.avgGold, b.avgGold),
      `±${tol.avgGoldPct.toFixed(1)}%`,
      goldDeltaPct !== null && Math.abs(goldDeltaPct) <= tol.avgGoldPct + eps,
    );

    const bossReachDelta = round2(c.bossReachRatePct - b.bossReachRatePct);
    add(
      'Boss reach rate %',
      b.bossReachRatePct.toFixed(2),
      c.bossReachRatePct.toFixed(2),
      `${formatSigned(bossReachDelta)}pp`,
      `±${tol.bossReachRatePct.toFixed(2)}pp`,
      Math.abs(bossReachDelta) <= tol.bossReachRatePct + eps,
    );

    const bossWinDelta = round2(c.bossWinRatePct - b.bossWinRatePct);
    add(
      'Boss win rate %',
      b.bossWinRatePct.toFixed(2),
      c.bossWinRatePct.toFixed(2),
      `${formatSigned(bossWinDelta)}pp`,
      `±${tol.bossWinRatePct.toFixed(2)}pp`,
      Math.abs(bossWinDelta) <= tol.bossWinRatePct + eps,
    );

    let worstDelta = 0;
    let worstFloor = 1;
    for (let index = 0; index < FLOORS_PER_CLIMB; index += 1) {
      const delta = Math.abs((c.lossRateByFloorPct[index] ?? 0) - (b.lossRateByFloorPct[index] ?? 0));
      if (delta > worstDelta) {
        worstDelta = delta;
        worstFloor = index + 1;
      }
    }
    worstDelta = round2(worstDelta);
    const maxBaselineLoss = b.lossRateByFloorPct.length > 0 ? Math.max(...b.lossRateByFloorPct) : 0;
    const maxCurrentLoss = c.lossRateByFloorPct.length > 0 ? Math.max(...c.lossRateByFloorPct) : 0;
    add(
      'Max floor loss rate %',
      maxBaselineLoss.toFixed(2),
      maxCurrentLoss.toFixed(2),
      worstDelta > 0 ? `F${worstFloor} ${formatSigned(worstDelta)}pp` : '0.00pp',
      `±${tol.maxFloorLossRatePct.toFixed(2)}pp`,
      worstDelta <= tol.maxFloorLossRatePct + eps,
    );

    add(
      'Aborted runs',
      String(b.aborted),
      String(c.aborted),
      formatSigned(c.aborted - b.aborted, 0),
      String(tol.aborted),
      c.aborted === 0 && c.aborted === b.aborted,
    );
  }

  return rows;
}

function formatBaselineChecks(rows: BaselineCheckRow[]): void {
  const configWidth = Math.max(6, ...rows.map((row) => row.config.length));
  const metricWidth = Math.max(6, ...rows.map((row) => row.metric.length));
  const header = [
    padRight('Config', configWidth),
    padRight('Metric', metricWidth),
    padLeft('Baseline', 10),
    padLeft('Current', 10),
    padLeft('Delta', 24),
    padLeft('Tolerance', 13),
    padLeft('Result', 6),
  ].join('  ');
  console.log(header);
  console.log('-'.repeat(header.length));
  for (const row of rows) {
    console.log(
      [
        padRight(row.config, configWidth),
        padRight(row.metric, metricWidth),
        padLeft(row.baseline, 10),
        padLeft(row.current, 10),
        padLeft(row.delta, 24),
        padLeft(row.tolerance, 13),
        padLeft(row.pass ? 'PASS' : 'FAIL', 6),
      ].join('  '),
    );
  }
}

function checkBaseline(): boolean {
  let baseline: BaselineFile;
  try {
    if (!existsSync(BASELINE_PATH)) {
      throw new Error(`${BASELINE_DISPLAY_PATH} was not found. Run npm run simulate:baseline first.`);
    }
    baseline = parseBaselineFile(readFileSync(BASELINE_PATH, 'utf8'));
  } catch (error) {
    console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
    return false;
  }

  // The code's matrix and the file's matrix must match.
  const baselineByName = new Map(baseline.configs.map((config) => [config.name, config]));
  for (const spec of BASELINE_CONFIGS) {
    const stored = baselineByName.get(spec.name);
    if (!stored) {
      console.error(`Error: ${BASELINE_DISPLAY_PATH} is missing config "${spec.name}". Run npm run simulate:baseline to refresh it.`);
      return false;
    }
    if (
      stored.profile !== spec.profile ||
      stored.oath !== spec.oath ||
      stored.runs !== spec.runs ||
      stored.baseSeed !== spec.baseSeed ||
      stored.starters !== spec.starters ||
      stored.loadout !== spec.loadout ||
      stored.challengeId !== spec.challengeId ||
      stored.summitLegs !== spec.summitLegs
    ) {
      console.error(
        `Error: ${BASELINE_DISPLAY_PATH} config "${spec.name}" does not match the simulator matrix. ` +
          'Run npm run simulate:baseline to refresh it.',
      );
      return false;
    }
  }
  if (baseline.configs.length !== BASELINE_CONFIGS.length) {
    console.error(
      `Error: ${BASELINE_DISPLAY_PATH} has ${baseline.configs.length} configs; the simulator matrix has ${BASELINE_CONFIGS.length}. ` +
        'Run npm run simulate:baseline to refresh it.',
    );
    return false;
  }

  console.log('Wildkin balance baseline check');
  console.log(`Baseline: ${BASELINE_DISPLAY_PATH}`);
  console.log('');
  const entries = runBaselineConfigs();
  console.log('');

  let rows: BaselineCheckRow[];
  try {
    rows = buildBaselineChecks(entries, baseline, baseline.tolerances);
  } catch (error) {
    console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
    return false;
  }
  formatBaselineChecks(rows);

  const passed = rows.filter((row) => row.pass).length;
  const failed = rows.length - passed;
  console.log('');
  console.log(
    `Summary: ${rows.length} checks, ${passed} passed, ${failed} failed — ${failed === 0 ? 'PASS' : 'FAIL'}. ` +
      `To accept an intended balance change, run npm run simulate:baseline.`,
  );
  return failed === 0;
}

/* ------------------------------- Main ----------------------------- */

function main(): void {
  const options = parseArgs(process.argv.slice(2));

  if (options.writeBaseline) {
    writeBaseline();
    return;
  }
  if (options.checkBaseline) {
    if (!checkBaseline()) process.exitCode = 1;
    return;
  }

  const report = runSimulation({
    runs: options.runs,
    oath: options.oath,
    starters: options.starters,
    baseSeed: options.baseSeed,
    profile: options.profile,
    loadout: options.loadout,
    challengeId: options.challengeId,
    summitLegs: options.summitLegs,
    verbose: options.verbose,
  });
  printReport(report);
}

const isDirectRun =
  process.argv[1] !== undefined && fileURLToPath(import.meta.url) === resolve(process.argv[1]);
if (isDirectRun) main();
