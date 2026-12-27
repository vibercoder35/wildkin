/**
 * Wildkin balance simulator.
 *
 * Plays many seeded runs with simple policies through the real game engine and
 * prints balance data: win rates, average floors/scores, catches, and card data.
 *
 * Usage:
 *   npx tsx scripts/simulate.ts [runs=200] [--oath=0..5] [--starters=base|all|a,b,c]
 *                               [--seed=base] [--verbose]
 *
 * The same arguments always produce the same results.
 */

import { EVENTS } from '../src/data/events';
import { CARDS } from '../src/data/cards';
import { MONSTERS, STARTER_IDS } from '../src/data/monsters';
import {
  canPlayCard,
  findCaptureCardIndex,
  getActiveMonster,
} from '../src/game/combat';
import { getAvailableNodes } from '../src/game/map';
import { oathLabel } from '../src/game/oath';
import {
  canCaptureEnemy,
  getCardDef,
  getCardStats,
  getEnemyIntent,
  getMonsterDef,
} from '../src/game/rules';
import {
  buyRelic,
  catchAction,
  chooseEventOption,
  chooseRewardCard,
  createRun,
  endTurnAction,
  finalizeRun,
  getEventOptionAvailable,
  getShopRelicPrice,
  leaveEvent,
  leaveReward,
  leaveShop,
  playCardAction,
  resolveEnemyTurnAction,
  restHeal,
  restUpgrade,
  selectNode,
  switchActiveAction,
} from '../src/game/run';
import type { MetaState, NodeType, RunState } from '../src/game/types';

/* ----------------------------- CLI options ------------------------ */

interface CliOptions {
  runs: number;
  oath: number;
  starters: string[];
  baseSeed: number;
  verbose: boolean;
}

const USAGE = `Usage: npx tsx scripts/simulate.ts [runs=200] [options]

Options:
  --oath=N           Warden's Oath rank, 0..5 (default 0)
  --starters=LIST    base (default), all, or a comma list of starter ids
  --seed=N           Base seed, uint32 (default 1000)
  --verbose          Print one line per run
  -h, --help         Show this help`;

function fail(message: string): never {
  console.error(`Error: ${message}`);
  console.error('');
  console.error(USAGE);
  process.exit(1);
}

function parseStarterList(value: string): string[] {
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

function parseUint32(value: string, flag: string): number {
  if (!/^\d+$/.test(value.trim())) fail(`${flag} must be a whole number.`);
  const parsed = Number(value.trim());
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 0xffffffff) fail(`${flag} must be between 0 and 4294967295.`);
  return parsed >>> 0;
}

function parseArgs(argv: string[]): CliOptions {
  let runs = 200;
  let oath = 0;
  let starters = parseStarterList('base');
  let baseSeed = 1000;
  let verbose = false;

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
      if (!Number.isInteger(value) || value < 0 || value > 5) fail('--oath must be a whole number from 0 to 5.');
      oath = value;
    } else if (flag === '--starters' && (arg === '--starters' || arg.startsWith('--starters='))) {
      starters = parseStarterList(takeValue());
    } else if (flag === '--seed' && (arg === '--seed' || arg.startsWith('--seed='))) {
      baseSeed = parseUint32(takeValue(), '--seed');
    } else if (arg.startsWith('-')) {
      fail(`unknown option "${arg}".`);
    } else {
      if (!/^\d+$/.test(arg)) fail(`runs must be a whole number, got "${arg}".`);
      const value = Number(arg);
      if (!Number.isInteger(value) || value < 1 || value > 5000) fail('runs must be between 1 and 5000.');
      runs = value;
    }
  }

  return { runs, oath, starters, baseSeed, verbose };
}

/* ----------------------------- Helpers ---------------------------- */

function emptyMeta(): MetaState {
  return {
    unlockedStarters: ['emberkit', 'tidepaw', 'mossling'],
    bestScore: 0,
    runsPlayed: 0,
    runsWon: 0,
    highestFloor: 0,
    totalCaught: 0,
    lastStarterId: 'emberkit',
    muted: false,
    seenSpecies: [],
    caughtSpecies: [],
    starterRecords: {},
    oathUnlocked: 0,
    dailyResults: {},
  };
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

/* ----------------------------- Policies --------------------------- */

function averagePartyHp(run: RunState): number {
  if (run.party.length === 0) return 0;
  let sum = 0;
  for (const m of run.party) sum += m.maxHp > 0 ? m.hp / m.maxHp : 0;
  return sum / run.party.length;
}

function nodeScore(type: NodeType, run: RunState, row: number): number {
  const ratio = averagePartyHp(run);
  const living = run.party.filter((m) => m.hp > 0).length;
  switch (type) {
    case 'boss':
      return 1000;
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
  }
}

function stepMap(run: RunState): RunState {
  const available = getAvailableNodes(run);
  if (available.length === 0) return run;
  let best = available[0];
  let bestScore = -Infinity;
  for (const node of available) {
    const score = nodeScore(node.type, run, node.row);
    if (score > bestScore) {
      bestScore = score;
      best = node;
    }
  }
  return selectNode(run, best.id).run;
}

/** Rough static value of a card per Energy, used only for draft choices. */
function draftValue(cardId: string): number {
  const def = CARDS[cardId];
  if (!def) return 0;
  const stats = getCardStats(def, false);
  const e = stats.effects;
  let value = 0;
  if (e.damage) value += e.damage * Math.max(1, e.hits ?? 1) * 1.1;
  if (e.block) value += e.block * 0.85;
  if (e.draw) value += e.draw * 3;
  if (e.energy) value += e.energy * 5;
  if (e.heal) value += e.heal * 0.7;
  if (e.applyEnemy) {
    value += (e.applyEnemy.burn ?? 0) * 2.5 + (e.applyEnemy.weak ?? 0) * 2.2 + (e.applyEnemy.vulnerable ?? 0) * 2.2;
  }
  if (e.applySelf?.strength) value += e.applySelf.strength * 3;
  if (e.applySelf) {
    value -= ((e.applySelf.burn ?? 0) + (e.applySelf.weak ?? 0) + (e.applySelf.vulnerable ?? 0)) * 2.5;
  }
  if (e.loseHp) value -= e.loseHp * 0.45;
  if (e.capture) value = 3;
  if (def.exhaust) value *= 0.85;
  value -= stats.cost * 1.2;
  return value / Math.max(1, stats.cost);
}

function stepReward(run: RunState, ctx: SimContext): RunState {
  const reward = run.reward;
  if (!reward) return run;
  if (!reward.cardChoiceMade) {
    for (const cardId of reward.cardChoices) increment(ctx.offered, cardId);
    let choice: string | null = null;
    if (run.deck.length < 28 && reward.cardChoices.length > 0) {
      // Draft policy: take the offered card with the best simple value score.
      let best = reward.cardChoices[0];
      let bestValue = -Infinity;
      for (const cardId of reward.cardChoices) {
        const value = draftValue(cardId);
        if (value > bestValue) {
          bestValue = value;
          best = cardId;
        }
      }
      choice = best;
      increment(ctx.picked, choice);
    }
    return chooseRewardCard(run, choice).run;
  }
  return leaveReward(run).run;
}

function stepRest(run: RunState): RunState {
  const hurt = run.party.some((m) => m.hp < m.maxHp * 0.65);
  if (hurt) return restHeal(run).run;
  const upgradeable = run.deck.find((c) => !c.upgraded);
  if (upgradeable) {
    const upgraded = restUpgrade(run, upgradeable.uid).run;
    if (upgraded !== run) return upgraded;
  }
  return restHeal(run).run;
}

function stepShop(run: RunState, ctx: SimContext): RunState {
  const shop = run.shop;
  if (!shop) return run;
  if (!ctx.shopVisited.has(shop.nodeId)) {
    ctx.shopVisited.add(shop.nodeId);
    const candidates = shop.relicIds
      .filter((id) => !shop.soldRelics.includes(id) && !run.relics.includes(id))
      .map((id) => ({ id, price: getShopRelicPrice(run, id) }))
      .sort((a, b) => a.price - b.price);
    const affordable = candidates.find((c) => run.gold >= c.price + 25);
    if (affordable) {
      const bought = buyRelic(run, affordable.id).run;
      if (bought !== run) return bought;
    }
  }
  return leaveShop(run).run;
}

function stepEvent(run: RunState): RunState {
  const visit = run.eventVisit;
  if (!visit) return run;
  if (visit.resolved) return leaveEvent(run).run;
  const def = EVENTS.find((e) => e.id === visit.eventId);
  if (!def) return run;
  const option = def.options.find((o) => getEventOptionAvailable(run, o.requiresGold));
  if (!option) return run;
  return chooseEventOption(run, option.id).run;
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
  offered: Map<string, number>;
  picked: Map<string, number>;
  played: Map<string, number>;
  shopVisited: Set<string>;
  battle: BattleTracker;
  stalled: string | null;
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
    const intent = getEnemyIntent(battle.enemy, activeDef, activeStatus);
    incoming = intent.totalDamage ?? 0;
  } catch {
    incoming = 0;
  }
  const unblocked = Math.max(0, incoming - activeStatus.block);
  const lethalIncoming = unblocked >= active.hp;
  const canCatch = canCaptureEnemy(battle.enemy);

  let bestIndex = -1;
  let bestScore = 0;

  for (let i = 0; i < battle.hand.length; i += 1) {
    if (!canPlayCard(run, i)) continue;
    const inst = battle.hand[i];
    const def = getCardDef(inst.cardId);
    const stats = getCardStats(def, inst.upgraded);
    const e = stats.effects;
    let score = 0;

    if (e.capture) score += 1000;

    let rawDamage = 0;
    if (e.damage && e.damage > 0) {
      const hits = Math.max(1, e.hits ?? 1);
      let perHit = e.damage;
      if (e.bonusVsStatus) {
        const status = e.bonusVsStatus.status;
        if ((battle.enemy[status] ?? 0) > 0) perHit += e.bonusVsStatus.amount;
      }
      perHit += activeStatus.strength;
      rawDamage = perHit * hits;
      score += rawDamage * 2.2;

      const lethal = rawDamage >= battle.enemy.hp + battle.enemy.block;
      if (lethal) {
        // In capture range, hold lethal attacks to leave room for a Capture Orb.
        score += canCatch && battle.enemy.kind === 'wild' ? -25 : 80;
      }
    }

    if (e.block && e.block > 0) {
      if (unblocked > 0) score += Math.min(e.block, unblocked) * 2.4;
      if (lethalIncoming) score += 45;
    }

    if (e.heal && e.heal > 0) {
      const missing = active.maxHp - active.hp;
      score += Math.min(e.heal, missing) * 1.2;
    }

    if (e.draw && e.draw > 0) score += 4 + e.draw * 2;
    if (e.energy && e.energy > 0) score += 10 * e.energy;

    if (e.applyEnemy) {
      const burn = e.applyEnemy.burn ?? 0;
      const weak = e.applyEnemy.weak ?? 0;
      const vulnerable = e.applyEnemy.vulnerable ?? 0;
      // Burn keeps ticking even when the enemy is in capture range.
      if (burn > 0) score += (5 + burn * 3) * (canCatch ? 0.5 : 1);
      if (weak > 0 && incoming > 0) score += 3 + weak * 2.5;
      if (vulnerable > 0 && rawDamage > 0) score += 2 + vulnerable * 2.2;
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
    if (stats.cost > 0) score -= stats.cost * 0.6;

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

  // Catching is a core mechanic: always capture when possible.
  if (findCaptureCardIndex(run) >= 0) {
    const caught = catchAction(run);
    if (caught.run !== run) return caught.run;
  }

  // Swap out a badly hurt active wildkin when a healthy ally waits on the bench.
  if (!ctx.battle.switchedThisTurn && battle.energy >= 2) {
    const active = getActiveMonster(run);
    if (active && active.hp < active.maxHp * 0.25) {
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

interface RunOutcome {
  starterId: string;
  starter: string;
  seed: number;
  won: boolean;
  floor: number;
  score: number;
  caught: number;
  goldEarned: number;
  aborted: boolean;
  abortReason: string;
}

const MAX_STEPS_PER_RUN = 3000;

function simulateRun(starterId: string, seed: number, oath: number): { outcome: RunOutcome; ctx: SimContext } {
  const ctx: SimContext = {
    offered: new Map(),
    picked: new Map(),
    played: new Map(),
    shopVisited: new Set(),
    battle: { nodeId: '', lastTurn: 0, playsThisTurn: 0, switchedThisTurn: false },
    stalled: null,
  };

  let run = createRun(starterId, { seed, oath });
  let aborted = false;
  let abortReason = '';
  let steps = 0;

  try {
    while (run.phase !== 'won' && run.phase !== 'lost') {
      steps += 1;
      if (steps > MAX_STEPS_PER_RUN) {
        aborted = true;
        abortReason = `step cap (${MAX_STEPS_PER_RUN})`;
        break;
      }
      const phase = run.phase;
      let next = run;
      switch (phase) {
        case 'map':
          next = stepMap(run);
          break;
        case 'battle':
          next = stepBattle(run, ctx);
          break;
        case 'reward':
          next = stepReward(run, ctx);
          break;
        case 'rest':
          next = stepRest(run);
          break;
        case 'shop':
          next = stepShop(run, ctx);
          break;
        case 'event':
          next = stepEvent(run);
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
      run = next;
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

  return {
    outcome: {
      starterId,
      starter: starterName(starterId),
      seed,
      won: !aborted && run.phase === 'won',
      floor: run.path.length,
      score,
      caught: run.totalCaught,
      goldEarned: run.goldEarned,
      aborted,
      abortReason,
    },
    ctx,
  };
}

/* ----------------------------- Reporting -------------------------- */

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

function printCardReport(
  title: string,
  offered: Map<string, number>,
  picked: Map<string, number>,
  played: Map<string, number>,
  runs: number,
): void {
  const minOffers = runs >= 30 ? 5 : 1;
  const rows = [...offered.entries()]
    .filter(([, count]) => count >= minOffers)
    .map(([cardId, offerCount]) => {
      const pickCount = picked.get(cardId) ?? 0;
      return { cardId, offerCount, pickCount, rate: pickCount / offerCount };
    });

  const byRateDesc = [...rows].sort(
    (a, b) => b.rate - a.rate || b.pickCount - a.pickCount || cardName(a.cardId).localeCompare(cardName(b.cardId)),
  );
  const byRateAsc = [...rows].sort(
    (a, b) => a.rate - b.rate || a.pickCount - b.pickCount || cardName(a.cardId).localeCompare(cardName(b.cardId)),
  );

  console.log('');
  console.log(title);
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

  const playedRows = [...played.entries()].sort((a, b) => b[1] - a[1] || cardName(a[0]).localeCompare(cardName(b[0])));
  if (playedRows.length > 0) {
    console.log('  Most played cards:');
    const nameWidth = Math.min(26, Math.max(12, ...playedRows.slice(0, 8).map(([id]) => cardName(id).length)));
    for (const [cardId, count] of playedRows.slice(0, 8)) {
      console.log(`    ${padRight(cardName(cardId), nameWidth)}  x${count}`);
    }
  }
}

function main(): void {
  const options = parseArgs(process.argv.slice(2));
  const { runs, oath, starters, baseSeed, verbose } = options;

  const perStarter = new Map<string, Aggregate>();
  for (const id of starters) perStarter.set(id, newAggregate());
  const overall = newAggregate();
  const offered = new Map<string, number>();
  const picked = new Map<string, number>();
  const played = new Map<string, number>();
  const abortReasons = new Map<string, number>();

  for (let i = 0; i < runs; i += 1) {
    const starterId = starters[i % starters.length];
    const seed = (baseSeed + Math.imul(i, 2654435761)) >>> 0;
    const { outcome, ctx } = simulateRun(starterId, seed, oath);

    addOutcome(overall, outcome);
    const starterAgg = perStarter.get(starterId);
    if (starterAgg) addOutcome(starterAgg, outcome);
    for (const [cardId, count] of ctx.offered) increment(offered, cardId, count);
    for (const [cardId, count] of ctx.picked) increment(picked, cardId, count);
    for (const [cardId, count] of ctx.played) increment(played, cardId, count);
    if (outcome.aborted) increment(abortReasons, outcome.abortReason || 'unknown');

    if (verbose) {
      const status = outcome.aborted
        ? `ABORTED (${outcome.abortReason})`
        : outcome.won
          ? 'WON'
          : 'lost';
      console.log(
        `#${padLeft(i + 1, 3)}  ${padRight(outcome.starter, 9)} seed=${padLeft(outcome.seed, 10)}  ` +
          `${padRight(status, 12)} floor=${padLeft(outcome.floor, 2)} score=${padLeft(outcome.score, 5)} caught=${outcome.caught}`,
      );
    }
  }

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
    `Runs: ${runs} | Oath: ${oath} (${oathLabel(oath)}) | Base seed: ${baseSeed} | Starters: ${starters
      .map(starterName)
      .join(', ')}`,
  );
  console.log('');
  console.log(header);
  console.log(divider);
  for (const id of starters) {
    const agg = perStarter.get(id);
    if (agg) console.log(formatAggregateRow(starterName(id), agg));
  }
  console.log(divider);
  console.log(formatAggregateRow('Overall', overall));

  if (overall.aborted > 0) {
    console.log('');
    console.log(`Aborted / stalled runs: ${overall.aborted}`);
    for (const [reason, count] of [...abortReasons.entries()].sort((a, b) => b[1] - a[1])) {
      console.log(`  ${count} x ${reason}`);
    }
  } else {
    console.log('');
    console.log('Aborted / stalled runs: 0');
  }

  printCardReport('Card report (reward drafts)', offered, picked, played, runs);
}

main();
