import {
  CAPTURE_CARD_ID,
  CARDS,
  REWARD_CARD_IDS,
} from '../data/cards';
import { EVENTS } from '../data/events';
import {
  BOSS_IDS,
  ELITE_IDS,
  MONSTERS,
  STARTER_IDS,
  TRAINER_NAMES,
} from '../data/monsters';
import { RELICS, RELIC_IDS } from '../data/relics';
import {
  catchWithButton,
  createBattle,
  endPlayerTurn,
  playCard,
  resolveEnemyTurn,
  switchActive,
  type ActionResult,
} from './combat';
import {
  BOSS_NODE_ID,
  generateMap,
  generateSummitMap,
  getAvailableNodes,
  getMapBossSpecies,
  summitMapSeed,
} from './map';
import { appendBattleLog } from './battleLog';
import {
  GAUNTLET_BETWEEN_HEAL_PERCENT,
  GAUNTLET_ROUNDS,
  computeGauntletScore,
  getGauntletCleared,
  getGauntletCompanions,
  getGauntletOrder,
  getGauntletRoundHpMult,
  getGauntletTimeMs,
} from './gauntlet';
import {
  mixSeed,
  nextRandom,
  randomPick,
  randomRange,
  randomUniquePick,
} from './rng';
import {
  clampOath,
  oathExtraWardenTrait,
  oathGoldMultiplier,
  oathRestHealBase,
  oathRewardCardChoices,
  oathShopStockCounts,
  oathStartPactId,
} from './oath';
import { getUtcDateKey, isValidSeed, randomSeed } from './seed';
import {
  challengeAllowsRelics,
  challengeScoreMultiplier,
  clampChallengeId,
  pickChallengeStarter,
} from './challenges';
import {
  dailyEnemyHpMultiplier,
  dailyExtraCardChoice,
  dailyGoldMultiplier,
  dailyRestHealBonus,
  dailyShopDiscount,
  getDailySetup,
} from './daily';
import {
  getEnemyVariant,
  getSummitBoon,
  getSummitBoonChoices,
  getSummitCacheBoonChoices,
  type SummitBoonDef,
} from './summit';
import { getRunSummitModifier, getSummitModifierForLeg } from './summitModifiers';
import { isSignatureCardBondUpgraded } from './progression';
import { getUpgradeVariants } from './cardUpgrades';
import { isStoryContinuation } from './stories';
import {
  PACT_IDS,
  getPactDef,
  pactBattleGoldMultiplier,
  pactEnemyHpMultiplier,
  pactEnemyStartStrength,
  pactRestHealPenalty,
  pactShopPriceMultiplier,
} from './pacts';
import { canForgeRecipe, getForgeRecipe, isForgeRecipeId } from './forging';
import { createLandmarkVisit, resolveLandmarkOption } from './landmarks';
import { PACK_HP_MULT, pickPackSpecies, shouldMakeWildPack } from './battleEnemies';
import {
  applyRequestEvents,
  claimCompletedRequest,
  ensureActiveRequest,
  resetRequestForBattle,
} from './requests';
import {
  assistEnemyDamageMultiplier,
  assistPartyMaxHp,
  isAssistedRun,
  isUnscoredRun,
  normalizeAssists,
} from './assists';
import { getLoadoutDeck, resolveStarterLoadout } from './loadouts';
import { evaluateMilestones } from './milestones';
import { getWildPoolForNode } from './nodePreview';
import { partyRewardInfo } from './partyRewards';
import {
  GATEKEEPER_SCALE_ROW_OFFSET,
  getGatekeeperSpecies,
  getGatekeeperTrainerName,
} from './gatekeeper';
import {
  buildEnemy,
  cardRarityWeight,
  getCardDef,
  getCardStats,
  getMonsterDef,
  getRelicDef,
  getTargetEnemy,
  relicAmount,
} from './rules';
import { RUN_HISTORY_LIMIT, SEED_RECORD_LIMIT } from './records';
import { buildFinalTurns, buildRunRecap } from './runRecap';
import type {
  CardDef,
  CardInstance,
  CombatEvent,
  DailyResult,
  MetaState,
  MonsterInstance,
  MysteryEffect,
  MysteryEventDef,
  MysteryOption,
  NodeType,
  OathRecord,
  PactOffer,
  PactReward,
  PactRewardGain,
  Rarity,
  RewardState,
  RunLogEntry,
  RunState,
  SeedRecord,
  ShopStock,
  SpirePactDef,
  StartRunOptions,
  UpgradePathId,
} from './types';
import { ACT_ROWS, MAX_OATH, MAX_PACTS, MAX_SUMMIT_LEG, SAVE_VERSION, STARTING_GOLD } from './types';

/* ----------------------------- Helpers ---------------------------- */

function markCardSeen(run: RunState, cardId: string): void {
  if (!CARDS[cardId]) return;
  if (!run.seenCards) run.seenCards = [];
  if (!run.seenCards.includes(cardId)) run.seenCards.push(cardId);
}

function markRelicSeen(run: RunState, relicId: string): void {
  if (!RELICS[relicId]) return;
  if (!run.seenRelics) run.seenRelics = [];
  if (!run.seenRelics.includes(relicId)) run.seenRelics.push(relicId);
}

function addCardToDeck(run: RunState, cardId: string, upgraded = false, upgradePath: UpgradePathId = 'a'): CardInstance {
  const instance: CardInstance = {
    uid: `c${run.nextUid}`,
    cardId,
    upgraded,
    ...(upgraded && upgradePath === 'b' ? { upgradePath: 'b' as const } : {}),
  };
  run.nextUid += 1;
  run.deck.push(instance);
  markCardSeen(run, cardId);
  return instance;
}

/** Apply a chosen upgrade path to a card. Classic ('a') keeps the old upgraded shape. */
function markCardUpgraded(card: CardInstance, path: UpgradePathId = 'a'): void {
  card.upgraded = true;
  if (path === 'b') card.upgradePath = 'b';
  else delete card.upgradePath;
}

/** Build an enemy with all run modifiers (challenge, Daily rule, Summit variant, pacts). */
function buildRunEnemy(
  run: RunState,
  kind: 'wild' | 'elite' | 'boss',
  floorRow: number,
  speciesId: string,
  trainerName?: string,
  hpMult?: number,
) {
  const modifier = getRunSummitModifier(run);
  let modifierHpMult = 1;
  if (modifier) {
    modifierHpMult *= modifier.enemyHpMult ?? 1;
    if (kind === 'elite' || kind === 'boss') modifierHpMult *= modifier.eliteHpMult ?? 1;
    if (kind === 'boss') modifierHpMult *= modifier.wardenHpMult ?? 1;
  }
  const enemy = buildEnemy(kind, floorRow, speciesId, trainerName, run.oath, {
    challengeId: run.challengeId,
    dailyEnemyHpMultiplier: dailyEnemyHpMultiplier(run) * pactEnemyHpMultiplier(run),
    variant: getEnemyVariant(run, speciesId, kind),
    assistDamageMult: assistEnemyDamageMultiplier(run.assists),
    hpMult: (hpMult ?? 1) * modifierHpMult,
  });
  enemy.strength += pactEnemyStartStrength(run) + (modifier?.enemyStartStrength ?? 0);
  enemy.burn += modifier?.enemyStartBurn ?? 0;
  if (kind === 'boss') {
    const extraTrait = oathExtraWardenTrait(run.oath ?? 0, run.seed, speciesId);
    if (extraTrait) enemy.extraTraitSpeciesId = extraTrait;
  }
  return enemy;
}

function addMonster(run: RunState, speciesId: string, hpRatio = 1): MonsterInstance {
  const def = getMonsterDef(speciesId);
  const maxHp = assistPartyMaxHp(def.maxHp, run.assists);
  const hp = Math.max(1, Math.min(maxHp, Math.round(maxHp * hpRatio)));
  const inst: MonsterInstance = { uid: `m${run.nextUid}`, speciesId, hp, maxHp };
  run.nextUid += 1;
  return inst;
}

/** Enter one Warden fight of a gauntlet run on the reused boss map node. */
function startGauntletRound(run: RunState, round: number): void {
  const state = run.gauntlet;
  if (!state) return;
  const safeRound = Math.max(1, Math.min(state.totalRounds, Math.floor(round)));
  const warden = state.order[safeRound - 1] ?? BOSS_IDS[0] ?? 'gloomstag';
  run.gauntlet = { ...state, round: safeRound };
  markSeenSpecies(run, warden);
  const enemy = buildRunEnemy(run, 'boss', ACT_ROWS, warden, undefined, getGauntletRoundHpMult(safeRound));
  run.currentNodeId = null;
  run.reward = null;
  run.battle = createBattle(run, [enemy], BOSS_NODE_ID);
  run.phase = 'battle';
  appendBattleLog(run.battle, {
    turn: 1,
    kind: 'system',
    text: `Warden Gauntlet — Round ${safeRound} of ${state.totalRounds}: ${getMonsterDef(warden).name}.`,
  });
  if (state.lastHeal && state.lastHeal > 0) {
    appendBattleLog(run.battle, {
      turn: 1,
      kind: 'heal',
      text: `Gauntlet rest — the party healed up to ${state.lastHeal} HP before Round ${safeRound}.`,
    });
  }
}

/* ----------------------------- New run ---------------------------- */

export function createRun(starterId: string, options: StartRunOptions = {}): RunState {
  const isGauntlet = Boolean(options.gauntlet);
  const isDaily = !isGauntlet && Boolean(options.isDaily);
  const dailyDate = isDaily ? options.dailyDate ?? getUtcDateKey() : undefined;
  const dailySetup = dailyDate ? getDailySetup(dailyDate) : null;
  const challengeId = isGauntlet ? null : clampChallengeId(options.challengeId);
  let safeStarter = STARTER_IDS.includes(starterId) ? starterId : 'emberkit';
  const seed = isValidSeed(options.seed) ? options.seed : dailySetup?.seed ?? randomSeed();
  if (!isGauntlet && challengeId === 'random_starter') safeStarter = pickChallengeStarter(seed);
  const oath = isGauntlet ? 0 : clampOath(options.oath ?? dailySetup?.oath ?? 0);
  const map = generateMap(seed);
  const starterLoadout = resolveStarterLoadout({
    starterId: safeStarter,
    requested: options.loadout,
    bondLevel: options.bondLevels?.[safeStarter] ?? 0,
    forcedClassic: isDaily || (!isGauntlet && challengeId === 'random_starter'),
  });
  const assists = isDaily || isGauntlet ? normalizeAssists(undefined) : normalizeAssists(options.assists);
  const startedAt = Date.now();

  const run: RunState = {
    version: SAVE_VERSION,
    id: `run-${startedAt.toString(36)}-${seed.toString(36)}-${oath}${isGauntlet ? '-g' : ''}`,
    seed,
    oath,
    isDaily,
    ...(dailyDate ? { dailyDate } : {}),
    ...(isDaily && dailySetup ? { dailyRuleId: dailySetup.rule.id } : {}),
    challengeId,
    dailyPractice: Boolean(options.dailyPractice || options.dailyArchive),
    dailyArchive: Boolean(options.dailyArchive),
    starterLoadout,
    assists,
    requests: { active: null, completed: [], lastResult: null },
    recentBondGains: {},
    bondLevelUps: [],
    bondLevels: { ...(options.bondLevels ?? {}) },
    ...(isGauntlet
      ? {
          gauntlet: {
            round: 1,
            totalRounds: GAUNTLET_ROUNDS,
            order: getGauntletOrder(seed),
            startedAt,
            elapsedMs: 0,
            lastTickAt: startedAt,
            cleared: 0,
          },
        }
      : {}),
    summitLeg: 0,
    summitBoons: [],
    summitStop: null,
    pendingSummitBoon: false,
    eventChoices: {},
    pacts: [],
    forgedRelics: [],
    forgeUsed: false,
    landmarkVisit: null,
    rngState: mixSeed((seed ^ 0xa5a5a5a5) >>> 0),
    seenSpecies: [],
    caughtSpecies: [],
    seenCards: [],
    seenRelics: [],
    starterId: safeStarter,
    party: [],
    reserve: [],
    deck: [],
    relics: [],
    gold: STARTING_GOLD,
    map,
    path: [],
    currentNodeId: null,
    phase: 'map',
    battle: null,
    reward: null,
    shop: null,
    eventVisit: null,
    shops: {},
    seenEventIds: [],
    totalCaught: 0,
    battlesWon: 0,
    goldEarned: 0,
    startedAt,
    resultRecorded: false,
    nextUid: 1,
  };

  run.party.push(addMonster(run, safeStarter, 1));

  const starterDeck = getLoadoutDeck(safeStarter, starterLoadout);
  for (const entry of starterDeck) {
    for (let i = 0; i < entry.copies; i += 1) {
      if (CARDS[entry.cardId]) {
        addCardToDeck(run, entry.cardId, isSignatureCardBondUpgraded(run, entry.cardId));
      }
    }
  }
  if (isGauntlet) {
    for (const speciesId of getGauntletCompanions(seed)) {
      const def = MONSTERS[speciesId];
      if (!def) continue;
      run.party.push(addMonster(run, speciesId, 1));
      markSeenSpecies(run, speciesId);
      for (const cardId of def.signatureCards) {
        if (CARDS[cardId]) addCardToDeck(run, cardId, isSignatureCardBondUpgraded(run, cardId));
      }
    }
    startGauntletRound(run, 1);
    return run;
  }

  const startPactId = oathStartPactId(seed, oath);
  if (startPactId) run.pacts = [startPactId];
  ensureActiveRequest(run);

  return run;
}

/* --------------------------- Node entrance ------------------------ */

function markSeenSpecies(run: RunState, speciesId: string): void {
  if (!run.seenSpecies.includes(speciesId)) run.seenSpecies.push(speciesId);
}

/** Early wilds roam floors 1–5; late wilds roam floors 6–11 (floor 12 is always a rest row). */
function pickWildSpecies(run: RunState, row: number): string {
  return randomPick(run, getWildPoolForNode(run, row));
}

function createShopStock(run: RunState, nodeId: string): ShopStock {
  const counts = oathShopStockCounts(run.oath ?? 0);
  const relicIds = challengeAllowsRelics(run)
    ? randomUniquePick(run, RELIC_IDS.filter((id) => !run.relics.includes(id)), counts.relics)
    : [];
  const others = randomUniquePick(run, REWARD_CARD_IDS, counts.cards);
  const cardIds = [CAPTURE_CARD_ID, ...others];
  for (const id of relicIds) markRelicSeen(run, id);
  for (const id of cardIds) markCardSeen(run, id);
  return {
    nodeId,
    relicIds,
    cardIds,
    soldRelics: [],
    soldCards: [],
    removeCost: 50,
    removeUsed: false,
  };
}

/** Enter an available map node. Invalid choices return the run unchanged. */
export function selectNode(run: RunState, nodeId: string): ActionResult {
  if (run.gauntlet) return { run, events: [] };
  if (run.phase !== 'map') return { run, events: [] };
  const available = getAvailableNodes(run);
  if (!available.some((n) => n.id === nodeId)) return { run, events: [] };
  const next = structuredClone(run);
  const node = next.map.nodes[nodeId];
  if (!node) return { run, events: [] };
  next.currentNodeId = nodeId;
  next.recentBondGains = {};
  next.bondLevelUps = [];
  if (node.type === 'wild' || node.type === 'elite' || node.type === 'boss' || node.type === 'gatekeeper') {
    ensureActiveRequest(next);
    resetRequestForBattle(next);
  }
  // Summit legs keep scaling from the last base floor: floorRow continues past 12.
  const floorRow = node.row + getSummitLeg(next) * (ACT_ROWS + 1);

  switch (node.type) {
    case 'wild': {
      const speciesId = pickWildSpecies(next, node.row);
      markSeenSpecies(next, speciesId);
      const enemies = [buildRunEnemy(next, 'wild', floorRow, speciesId)];
      if (shouldMakeWildPack(next, nodeId, floorRow)) {
        const packmate = pickPackSpecies(next, nodeId, speciesId, node.row);
        if (packmate) {
          markSeenSpecies(next, packmate);
          enemies.push(buildRunEnemy(next, 'wild', floorRow, packmate, undefined, PACK_HP_MULT));
        }
      }
      next.battle = createBattle(next, enemies, nodeId);
      next.phase = 'battle';
      break;
    }
    case 'elite': {
      const speciesId = randomPick(next, ELITE_IDS);
      const trainerName = randomPick(next, TRAINER_NAMES);
      markSeenSpecies(next, speciesId);
      next.battle = createBattle(next, [buildRunEnemy(next, 'elite', floorRow, speciesId, trainerName)], nodeId);
      next.phase = 'battle';
      break;
    }
    case 'boss': {
      const bossSpeciesId = getMapBossSpecies(next.map);
      markSeenSpecies(next, bossSpeciesId);
      next.battle = createBattle(next, [buildRunEnemy(next, 'boss', floorRow, bossSpeciesId)], nodeId);
      next.phase = 'battle';
      break;
    }
    case 'gatekeeper': {
      const speciesId = getGatekeeperSpecies(next.seed);
      const trainerName = getGatekeeperTrainerName(next.seed, speciesId);
      markSeenSpecies(next, speciesId);
      // Mandatory stop: scale from a lower row so it is a little softer than a full elite here.
      const scaleRow = Math.max(0, floorRow - GATEKEEPER_SCALE_ROW_OFFSET);
      next.battle = createBattle(next, [buildRunEnemy(next, 'elite', scaleRow, speciesId, trainerName)], nodeId);
      next.phase = 'battle';
      break;
    }
    case 'rest': {
      next.phase = 'rest';
      break;
    }
    case 'event': {
      const chosen = selectEventForNode(next, node.row + 1);
      if (!next.seenEventIds.includes(chosen.id)) next.seenEventIds.push(chosen.id);
      next.eventVisit = { eventId: chosen.id, resolved: false };
      next.phase = 'event';
      break;
    }
    case 'shop': {
      const existing = next.shops[nodeId];
      const stock = existing ?? createShopStock(next, nodeId);
      next.shops[nodeId] = stock;
      next.shop = stock;
      next.phase = 'shop';
      break;
    }
    case 'nest':
    case 'well':
    case 'shrine': {
      next.landmarkVisit = createLandmarkVisit(next, nodeId, node.type);
      next.phase = 'landmark';
      break;
    }
    case 'cache': {
      next.summitStop = { nodeId, resolved: false };
      next.phase = 'summit_stop';
      break;
    }
  }

  return { run: next, events: [] };
}

/* --------------------------- Battle wrappers ---------------------- */

/** Apply victory / defeat consequences after a combat action. Mutates `run` (already a clone). */
function finalizeBattleIfNeeded(run: RunState, events: CombatEvent[]): void {
  const b = run.battle;
  if (!b || run.phase !== 'battle') return;

  if (b.phase === 'lost') {
    run.phase = 'lost';
    run.endedAt = Date.now();
    run.reward = null;
    const defeatedBy = typeof b.defeatedBy === 'string' && b.defeatedBy.trim().length > 0 ? b.defeatedBy : null;
    run.defeatReason = defeatedBy ?? getMonsterDef(getTargetEnemy(b).speciesId).name;
    return;
  }

  if (b.phase === 'won') {
    grantBattleRewards(run, events);
  }
}

function rollRewardCardChoices(run: RunState, kind: 'wild' | 'elite' | 'boss', count: number, biasSpeciesId?: string): string[] {
  const picks: string[] = [];
  const chosen = new Set<string>();
  const safeCount = Math.max(1, Math.floor(count));

  const pickWeighted = (pool: string[]): string | null => {
    if (pool.length === 0) return null;
    const weights = pool.map((id) => {
      const rarity = CARDS[id]?.rarity;
      const base = rarity ? cardRarityWeight(rarity, kind) : 0;
      return base * partyRewardInfo(run, id).weightMult;
    });
    const total = weights.reduce((a, b) => a + b, 0);
    if (total <= 0) return null;
    let roll = nextRandom(run) * total;
    let selected = pool[pool.length - 1];
    for (let i = 0; i < pool.length; i += 1) {
      roll -= weights[i];
      if (roll < 0) {
        selected = pool[i];
        break;
      }
    }
    return selected;
  };

  // Caught wildkin bias: one of its signature cards is offered first.
  if (biasSpeciesId) {
    const species = MONSTERS[biasSpeciesId];
    const candidates = (species?.signatureCards ?? []).filter((id) => REWARD_CARD_IDS.includes(id));
    if (candidates.length > 0) {
      const pick = randomPick(run, candidates);
      picks.push(pick);
      chosen.add(pick);
    }
  }

  while (picks.length < safeCount) {
    const pool = REWARD_CARD_IDS.filter((id) => !chosen.has(id) && CARDS[id]);
    if (pool.length === 0) break;
    let candidates = pool;
    // Party fit: if no pick fits the party yet, the last pick comes from cards that do.
    if (safeCount - picks.length === 1 && !picks.some((id) => partyRewardInfo(run, id).relevant)) {
      const relevant = pool.filter((id) => partyRewardInfo(run, id).relevant);
      if (relevant.length > 0) candidates = relevant;
    }
    const selected = pickWeighted(candidates);
    if (!selected) break;
    picks.push(selected);
    chosen.add(selected);
  }
  for (const id of picks) markCardSeen(run, id);
  return picks;
}

function grantBattleRewards(run: RunState, events: CombatEvent[]): void {
  const b = run.battle;
  if (!b) return;
  const node = run.map.nodes[b.nodeId];
  const kind = b.kind;
  const row = b.floorRow;
  const isGauntlet = Boolean(run.gauntlet);
  let nodeType: NodeType = node?.type ?? (b.kind === 'wild' ? 'wild' : b.kind === 'elite' ? 'elite' : 'boss');
  let gauntletFinalRound = false;
  if (isGauntlet && run.gauntlet) {
    // A Warden win counts toward the gauntlet immediately, before the reward screen opens.
    const cleared = Math.max(run.gauntlet.cleared, run.gauntlet.round);
    run.gauntlet = { ...run.gauntlet, cleared };
    gauntletFinalRound = cleared >= run.gauntlet.totalRounds;
    // Intermediate round rewards use the normal reward look; the final round keeps the Warden result look.
    nodeType = gauntletFinalRound ? 'boss' : 'wild';
  }

  /* ---- Gold ---- */
  let baseGold: number;
  if (kind === 'wild') baseGold = 14 + row * 2 + randomRange(run, 0, 6);
  else if (kind === 'elite') baseGold = 34 + row * 3 + randomRange(run, 0, 8);
  else baseGold = 60;
  const goldBonus = relicAmount(run, 'goldBonusPercent');
  const summitModifier = getRunSummitModifier(run);
  const gold = Math.round(
    baseGold *
      (1 + goldBonus / 100) *
      oathGoldMultiplier(run.oath ?? 0) *
      dailyGoldMultiplier(run) *
      pactBattleGoldMultiplier(run) *
      (summitModifier?.goldMult ?? 1),
  );
  run.gold += gold;
  run.goldEarned += gold;

  /* ---- Capture: recruit + signature cards ---- */
  let caught: RewardState['caught'];
  if (b.captured) {
    const species = getMonsterDef(getTargetEnemy(b).speciesId);
    if (species.recruitable && species.signatureCards.length > 0) {
      const joinedParty = run.party.length < 3;
      const inst = addMonster(run, species.id, 0.5);
      if (joinedParty) run.party.push(inst);
      else run.reserve.push(inst);
      for (const cardId of species.signatureCards) {
        if (CARDS[cardId]) addCardToDeck(run, cardId, isSignatureCardBondUpgraded(run, cardId));
      }
      markSeenSpecies(run, species.id);
      run.totalCaught += 1;
      if (!run.caughtSpecies.includes(species.id)) run.caughtSpecies.push(species.id);
      caught = { speciesId: species.id, name: species.name, joinedParty };
    }
  }

  /* ---- Bond growth for recruited wildkin ---- */
  if (caught && MONSTERS[caught.speciesId]) {
    events.push({ type: 'bond', speciesId: caught.speciesId, amount: 2, label: 'New recruit' });
  }

  /* ---- Wildkin request payout for the battle that just ended ---- */
  const requestResult = claimCompletedRequest(run, events) ?? undefined;

  /* ---- Card choices ---- */
  const cardChoiceCount = Math.max(
    1,
    oathRewardCardChoices(run.oath ?? 0) +
      relicAmount(run, 'extraCardChoice') +
      dailyExtraCardChoice(run) +
      (getRunSummitModifier(run)?.extraCardChoice ?? 0),
  );
  const cardChoices = rollRewardCardChoices(run, kind, cardChoiceCount, caught?.speciesId);

  /* ---- Item reward: a pick-one choice for Wardens and the gatekeeper ---- */
  const isItemChoiceReward = nodeType === 'gatekeeper' || kind === 'boss';
  let relicChoices: string[] | undefined;
  if (isItemChoiceReward && challengeAllowsRelics(run)) {
    const unowned = RELIC_IDS.filter((id) => !run.relics.includes(id));
    if (unowned.length > 0) {
      relicChoices = randomUniquePick(run, unowned, Math.min(3, unowned.length));
    }
  }

  /* ---- Elite relic reward (not for the gatekeeper, which offers a choice) ---- */
  let relicId: string | undefined;
  if (kind === 'elite' && nodeType !== 'gatekeeper' && challengeAllowsRelics(run)) {
    const unowned = RELIC_IDS.filter((id) => !run.relics.includes(id));
    if (unowned.length > 0) {
      relicId = randomPick(run, unowned);
      run.relics.push(relicId);
      applyRelicPickup(run, relicId);
      events.push({ type: 'relic', relicId, text: `Found ${getRelicDef(relicId).name}` });
    }
  }

  /* ---- Post-battle heal (Dewdrop Moss) ---- */
  const healAmount = relicAmount(run, 'postBattleHeal');
  let maxHealed = 0;
  if (healAmount > 0) {
    for (const m of run.party) {
      if (m.hp > 0 && m.hp < m.maxHp) {
        const before = m.hp;
        m.hp = Math.min(m.maxHp, m.hp + healAmount);
        maxHealed = Math.max(maxHealed, m.hp - before);
      }
    }
  }

  run.battlesWon += 1;
  const pactOffer = rollPactOffer(run);
  run.reward = {
    nodeId: b.nodeId,
    nodeType,
    gold,
    cardChoices,
    relicId,
    healed: maxHealed > 0 ? maxHealed : undefined,
    caught,
    cardChoiceMade: false,
    chosenCardId: null,
    ...(relicChoices ? { relicChoices, relicChoiceMade: false, chosenRelicId: null } : {}),
    ...(requestResult ? { requestResult } : {}),
    ...(pactOffer ? { pactOffer } : {}),
  };
  // Pause on a short victory screen before the reward draft opens.
  run.phase = 'victory';
}

/** Unowned base held items a pact may grant right now, respecting the challenge. */
function getPactRelicCandidates(run: RunState, rarities: readonly Rarity[]): string[] {
  if (!challengeAllowsRelics(run)) return [];
  const allowed = new Set(rarities);
  return RELIC_IDS.filter((id) => {
    const def = RELICS[id];
    return Boolean(def && allowed.has(def.rarity) && !run.relics.includes(id));
  });
}

/** True when a pact's immediate reward can be fully delivered right now. */
function canDeliverPactReward(run: RunState, def: SpirePactDef): boolean {
  switch (def.reward.type) {
    case 'grantRelic':
      return getPactRelicCandidates(run, def.reward.rarities).length > 0;
    case 'upgradeRandomCards': {
      const needed = Math.max(1, Math.floor(def.reward.count));
      return run.deck.filter((card) => !card.upgraded).length >= needed;
    }
    default:
      return true;
  }
}

/** Offer pacts after battle 2, then every third battle while fewer than MAX_PACTS are active. */
function rollPactOffer(run: RunState): PactOffer | undefined {
  if (run.gauntlet) return undefined;
  if (run.battlesWon < 2 || (run.battlesWon - 2) % 3 !== 0) return undefined;
  const active = run.pacts ?? [];
  if (active.length >= MAX_PACTS) return undefined;
  const eligible = PACT_IDS.filter((id) => {
    if (active.includes(id)) return false;
    const def = getPactDef(id);
    return def !== null && canDeliverPactReward(run, def);
  });
  if (eligible.length === 0) return undefined;
  const ids = randomUniquePick(run, eligible, Math.min(2, eligible.length));
  return { ids, resolved: false };
}

/** Dismiss the short victory screen and open the reward draft. */
export function continueFromVictory(run: RunState): ActionResult {
  if (run.phase !== 'victory' || !run.battle || run.battle.phase !== 'won' || !run.reward) {
    return { run, events: [] };
  }
  const next = structuredClone(run);
  next.phase = 'reward';
  return { run: next, events: [] };
}

/** Advance requests from combat events, then resolve victory or defeat. */
function finishCombatAction(res: ActionResult): ActionResult {
  if (res.events.length > 0 && res.run.battle) {
    applyRequestEvents(res.run, res.events);
  }
  finalizeBattleIfNeeded(res.run, res.events);
  return res;
}

export function playCardAction(run: RunState, handIndex: number): ActionResult {
  return finishCombatAction(playCard(run, handIndex));
}

export function switchActiveAction(run: RunState, targetUid: string): ActionResult {
  return finishCombatAction(switchActive(run, targetUid));
}

export function catchAction(run: RunState): ActionResult {
  if (run.battle && run.challengeId === 'mono_element') {
    const enemyDef = getMonsterDef(getTargetEnemy(run.battle).speciesId);
    const starterElement = getMonsterDef(run.starterId).element;
    if (enemyDef.recruitable && enemyDef.element !== starterElement) return { run, events: [] };
  }
  return finishCombatAction(catchWithButton(run));
}

export function endTurnAction(run: RunState): ActionResult {
  return finishCombatAction(endPlayerTurn(run));
}

export function resolveEnemyTurnAction(run: RunState): ActionResult {
  return finishCombatAction(resolveEnemyTurn(run));
}

/* ----------------------------- Reward ----------------------------- */

/** Apply a pact reward and return the exact items it delivered. */
function applyPactReward(run: RunState, reward: PactReward, events: CombatEvent[]): PactRewardGain {
  switch (reward.type) {
    case 'grantRelic': {
      const unowned = getPactRelicCandidates(run, reward.rarities);
      if (unowned.length > 0) {
        const relicId = randomPick(run, unowned);
        run.relics.push(relicId);
        applyRelicPickup(run, relicId);
        events.push({ type: 'relic', relicId, text: `Found ${getRelicDef(relicId).name}` });
        return { relicId };
      }
      run.gold += 40;
      run.goldEarned += 40;
      return { amount: 40 };
    }
    case 'upgradeRandomCards': {
      const candidates = run.deck.filter((card) => !card.upgraded);
      const picks = randomUniquePick(run, candidates, Math.max(0, Math.floor(reward.count)));
      for (const card of picks) markCardUpgraded(card, 'a');
      return { upgradedCardUids: picks.map((card) => card.uid) };
    }
    case 'gold': {
      run.gold += reward.amount;
      run.goldEarned += reward.amount;
      return { amount: reward.amount };
    }
    case 'maxHpGain': {
      for (const member of run.party) {
        member.maxHp += reward.amount;
        member.hp = Math.min(member.maxHp, member.hp + reward.amount);
      }
      return { amount: reward.amount };
    }
    case 'addRandomCard': {
      const pool = REWARD_CARD_IDS.filter((id) => CARDS[id]?.rarity === reward.rarity);
      if (pool.length > 0) {
        const cardId = randomPick(run, pool);
        const card = addCardToDeck(run, cardId, isSignatureCardBondUpgraded(run, cardId));
        return { cardUid: card.uid };
      }
      return {};
    }
  }
}

/** Accept one optional Spire Pact offered on the reward screen. */
export function acceptPact(run: RunState, pactId: string): ActionResult {
  if (run.phase !== 'reward' || !run.reward?.pactOffer || run.reward.pactOffer.resolved) {
    return { run, events: [] };
  }
  const offer = run.reward.pactOffer;
  if (!offer.ids.includes(pactId)) return { run, events: [] };
  const def = getPactDef(pactId);
  if (!def) return { run, events: [] };
  const active = run.pacts ?? [];
  if (active.includes(pactId) || active.length >= MAX_PACTS) return { run, events: [] };

  const next = structuredClone(run);
  const events: CombatEvent[] = [];
  next.pacts = [...(next.pacts ?? []), pactId];
  const gain = applyPactReward(next, def.reward, events);
  next.reward!.pactOffer = { ...next.reward!.pactOffer!, resolved: true, acceptedId: pactId, gain };
  return { run: next, events };
}

/** Decline the current Spire Pact offer. */
export function declinePacts(run: RunState): ActionResult {
  if (run.phase !== 'reward' || !run.reward?.pactOffer || run.reward.pactOffer.resolved) {
    return { run, events: [] };
  }
  const next = structuredClone(run);
  next.reward!.pactOffer = { ...next.reward!.pactOffer!, resolved: true };
  return { run: next, events: [] };
}

export function chooseRewardCard(run: RunState, cardId: string | null): ActionResult {
  if (run.phase !== 'reward' || !run.reward || run.reward.cardChoiceMade) return { run, events: [] };
  if (cardId !== null && !run.reward.cardChoices.includes(cardId)) return { run, events: [] };
  const next = structuredClone(run);
  const reward = next.reward!;
  if (cardId !== null) {
    addCardToDeck(next, cardId, isSignatureCardBondUpgraded(next, cardId));
    reward.chosenCardId = cardId;
  } else {
    reward.chosenCardId = null;
  }
  reward.cardChoiceMade = true;
  return { run: next, events: [] };
}

/** Pick one held item offered by a Warden or gatekeeper reward, or pass (null). */
export function chooseRewardRelic(run: RunState, relicId: string | null): ActionResult {
  if (run.phase !== 'reward' || !run.reward) return { run, events: [] };
  const reward = run.reward;
  if (!reward.relicChoices || reward.relicChoices.length === 0 || reward.relicChoiceMade) {
    return { run, events: [] };
  }
  if (relicId !== null && (!reward.relicChoices.includes(relicId) || !RELICS[relicId])) {
    return { run, events: [] };
  }
  const next = structuredClone(run);
  const nextReward = next.reward!;
  if (relicId !== null && challengeAllowsRelics(next)) {
    next.relics.push(relicId);
    applyRelicPickup(next, relicId);
    nextReward.chosenRelicId = relicId;
  } else {
    nextReward.chosenRelicId = null;
  }
  nextReward.relicChoiceMade = true;
  return { run: next, events: [] };
}

export function leaveReward(run: RunState): ActionResult {
  if (run.phase !== 'reward' || !run.reward || !run.reward.cardChoiceMade) return { run, events: [] };
  if (run.reward.relicChoiceMade === false) return { run, events: [] };
  const next = structuredClone(run);
  const { nodeId } = next.reward!;
  const node = next.map.nodes[nodeId];
  // Keep the final battle's last turns before clearing the battle for the result screen.
  const finalTurns = buildFinalTurns(next.battle?.log);
  next.reward = null;
  next.battle = null;
  if (finalTurns.length > 0) next.finalBattleTurns = finalTurns;
  else delete next.finalBattleTurns;
  if (next.requests) next.requests.lastResult = null;

  if (next.gauntlet) {
    const g = next.gauntlet;
    const cleared = Math.max(g.cleared, g.round);
    if (cleared >= g.totalRounds) {
      next.gauntlet = { ...g, cleared };
      next.currentNodeId = null;
      next.phase = 'won';
      next.endedAt = Date.now();
      next.pendingSummitBoon = false;
    } else {
      let maxHealed = 0;
      for (const m of next.party) {
        if (m.hp <= 0) continue;
        const heal = Math.max(1, Math.round(m.maxHp * GAUNTLET_BETWEEN_HEAL_PERCENT));
        const before = m.hp;
        m.hp = Math.min(m.maxHp, m.hp + heal);
        maxHealed = Math.max(maxHealed, m.hp - before);
      }
      const nextRound = Math.min(g.totalRounds, g.round + 1);
      next.gauntlet = { ...g, cleared, round: nextRound, lastHeal: maxHealed };
      startGauntletRound(next, nextRound);
    }
    return { run: next, events: [] };
  }

  if (node?.type === 'boss') {
    next.path.push(nodeId);
    next.currentNodeId = null;
    next.phase = 'won';
    next.endedAt = Date.now();
    next.pendingSummitBoon = getSummitLeg(next) >= 1;
  } else {
    completeNodeInternal(next);
    ensureActiveRequest(next);
  }
  return { run: next, events: [] };
}

/* ------------------------------ Rest ------------------------------ */

export function getRestHealPercent(run: RunState): number {
  const base = Math.max(
    0.05,
    Math.min(
      1,
      oathRestHealBase(run.oath ?? 0) +
        relicAmount(run, 'restHealBonusPercent') / 100 +
        dailyRestHealBonus(run) -
        pactRestHealPenalty(run),
    ),
  );
  return Math.max(0.05, Math.min(1, base * (getRunSummitModifier(run)?.restHealMult ?? 1)));
}

export function restHeal(run: RunState): ActionResult {
  if (run.phase !== 'rest') return { run, events: [] };
  const next = structuredClone(run);
  const pct = getRestHealPercent(next);
  for (const m of next.party) {
    const heal = Math.max(1, Math.round(m.maxHp * pct));
    m.hp = Math.min(m.maxHp, m.hp + heal);
  }
  completeNodeInternal(next);
  return { run: next, events: [] };
}

export function restUpgrade(run: RunState, cardUid: string, upgradePath: UpgradePathId = 'a'): ActionResult {
  if (run.phase !== 'rest') return { run, events: [] };
  if (upgradePath !== 'a' && upgradePath !== 'b') return { run, events: [] };
  const card = run.deck.find((c) => c.uid === cardUid);
  if (!card || card.upgraded) return { run, events: [] };
  const next = structuredClone(run);
  const target = next.deck.find((c) => c.uid === cardUid);
  if (!target) return { run, events: [] };
  markCardUpgraded(target, upgradePath);
  completeNodeInternal(next);
  return { run: next, events: [] };
}

/* ------------------------------ Shop ------------------------------ */

const CARD_BASE_PRICES: Record<Rarity, number> = {
  starter: 30,
  common: 45,
  uncommon: 65,
  rare: 90,
  special: 40,
};

export function getShopPrice(run: RunState, basePrice: number): number {
  const discount = relicAmount(run, 'shopDiscountPercent') + dailyShopDiscount(run) * 100;
  return Math.max(
    1,
    Math.round(basePrice * (1 - discount / 100) * pactShopPriceMultiplier(run) * (getRunSummitModifier(run)?.shopPriceMult ?? 1)),
  );
}

export function getShopRelicPrice(run: RunState, relicId: string): number {
  return getShopPrice(run, getRelicDef(relicId).price);
}

export function getShopCardPrice(run: RunState, cardId: string): number {
  const def = getCardDef(cardId);
  return getShopPrice(run, CARD_BASE_PRICES[def.rarity]);
}

function syncShop(next: RunState): ShopStock | null {
  const stock = next.shop;
  if (!stock) return null;
  next.shops[stock.nodeId] = stock;
  return stock;
}

export function buyRelic(run: RunState, relicId: string): ActionResult {
  if (run.phase !== 'shop' || !run.shop || !challengeAllowsRelics(run)) return { run, events: [] };
  const stock = run.shop;
  if (!stock.relicIds.includes(relicId) || stock.soldRelics.includes(relicId)) return { run, events: [] };
  if (run.relics.includes(relicId)) return { run, events: [] };
  const price = getShopRelicPrice(run, relicId);
  if (run.gold < price) return { run, events: [] };

  const next = structuredClone(run);
  const nextStock = syncShop(next)!;
  next.gold -= price;
  next.relics.push(relicId);
  nextStock.soldRelics.push(relicId);
  applyRelicPickup(next, relicId);
  return { run: next, events: [] };
}

export function buyCard(run: RunState, cardId: string): ActionResult {
  if (run.phase !== 'shop' || !run.shop) return { run, events: [] };
  const stock = run.shop;
  if (!stock.cardIds.includes(cardId) || stock.soldCards.includes(cardId)) return { run, events: [] };
  const price = getShopCardPrice(run, cardId);
  if (run.gold < price) return { run, events: [] };

  const next = structuredClone(run);
  const nextStock = syncShop(next)!;
  next.gold -= price;
  nextStock.soldCards.push(cardId);
  addCardToDeck(next, cardId, isSignatureCardBondUpgraded(next, cardId));
  return { run: next, events: [] };
}

export function getShopRemovalPrice(run: RunState): number {
  return run.shop ? getShopPrice(run, run.shop.removeCost) : 0;
}

export function shopRemoveCard(run: RunState, cardUid: string): ActionResult {
  if (run.phase !== 'shop' || !run.shop) return { run, events: [] };
  const stock = run.shop;
  if (stock.removeUsed) return { run, events: [] };
  if (run.deck.length <= 5) return { run, events: [] };
  const price = getShopRemovalPrice(run);
  if (run.gold < price) return { run, events: [] };
  if (!run.deck.some((c) => c.uid === cardUid)) return { run, events: [] };

  const next = structuredClone(run);
  const nextStock = syncShop(next)!;
  next.gold -= price;
  next.deck = next.deck.filter((c) => c.uid !== cardUid);
  nextStock.removeUsed = true;
  return { run: next, events: [] };
}

export function getForgeCheck(run: RunState, recipeId: string): { ok: boolean; reason?: string } {
  if (!isForgeRecipeId(recipeId)) return { ok: false, reason: 'Unknown forge recipe' };
  if (!challengeAllowsRelics(run)) return { ok: false, reason: 'Held items are disabled in this challenge' };
  return canForgeRecipe(run, recipeId);
}

/** Forge two related held items into an evolved item; once per run at any shop. */
export function forgeRelic(run: RunState, recipeId: string): ActionResult {
  if (run.phase !== 'shop' || !run.shop) return { run, events: [] };
  if (!getForgeCheck(run, recipeId).ok) return { run, events: [] };
  const recipe = getForgeRecipe(recipeId);
  if (!recipe) return { run, events: [] };
  const next = structuredClone(run);
  next.relics = next.relics.filter((id) => !recipe.ingredients.includes(id));
  next.relics.push(recipe.resultRelicId);
  next.forgedRelics = Array.from(new Set([...(next.forgedRelics ?? []), recipe.resultRelicId]));
  next.forgeUsed = true;
  applyRelicPickup(next, recipe.resultRelicId);
  const def = getRelicDef(recipe.resultRelicId);
  return { run: next, events: [{ type: 'relic', relicId: recipe.resultRelicId, text: `Forged ${def.name}` }] };
}

export function leaveShop(run: RunState): ActionResult {
  if (run.phase !== 'shop') return { run, events: [] };
  const next = structuredClone(run);
  syncShop(next);
  next.shop = null;
  completeNodeInternal(next);
  return { run: next, events: [] };
}

/* ------------------------------ Event ----------------------------- */

/** Local floor number (1–13) of the current event node. */
function eventFloor(run: RunState): number {
  const node = run.currentNodeId ? run.map.nodes[run.currentNodeId] : undefined;
  if (node) return node.row + 1;
  return Math.min(ACT_ROWS, run.path.length) + 1;
}

/** True when the species is in the active party or the reserve. */
function ownsSpecies(run: RunState, speciesId: string): boolean {
  return run.party.some((m) => m.speciesId === speciesId) || run.reserve.some((m) => m.speciesId === speciesId);
}

/** True when the party or reserve has a wildkin of this element. */
function ownsElement(run: RunState, element: string): boolean {
  return [...run.party, ...run.reserve].some((m) => MONSTERS[m.speciesId]?.element === element);
}

/** Non-gold conditions for an option (species, element, relic, earlier choice, floor window). */
function optionConditionMet(run: RunState, option: MysteryOption, floor = eventFloor(run)): boolean {
  if (option.requiresSpecies && !ownsSpecies(run, option.requiresSpecies)) return false;
  if (option.requiresElement && !ownsElement(run, option.requiresElement)) return false;
  if (option.requiresRelicId && !run.relics.includes(option.requiresRelicId)) return false;
  if (option.requiresChoice && run.eventChoices?.[option.requiresChoice.eventId] !== option.requiresChoice.optionId) {
    return false;
  }
  if (option.minFloor !== undefined && floor < option.minFloor) return false;
  if (option.maxFloor !== undefined && floor > option.maxFloor) return false;
  return true;
}

/** Options to show for an event. Gold costs stay visible and locked; other unmet conditions hide the option. */
export function getVisibleEventOptions(run: RunState, eventDef: MysteryEventDef): MysteryOption[] {
  const floor = eventFloor(run);
  return eventDef.options.filter((option) => optionConditionMet(run, option, floor));
}

/**
 * Check whether an option can be chosen.
 * Pass an option to check every condition, or a gold cost / undefined for the old gold-only check.
 */
export function getEventOptionAvailable(run: RunState, optionOrGold?: MysteryOption | number): boolean {
  if (optionOrGold === undefined || typeof optionOrGold === 'number') {
    return optionOrGold === undefined || run.gold >= optionOrGold;
  }
  const option = optionOrGold;
  if (!optionConditionMet(run, option)) return false;
  return option.requiresGold === undefined || run.gold >= option.requiresGold;
}

function eventEligible(run: RunState, eventDef: MysteryEventDef, floor: number): boolean {
  if (eventDef.speciesId && !ownsSpecies(run, eventDef.speciesId)) return false;
  if (eventDef.requiresChoice && run.eventChoices?.[eventDef.requiresChoice.eventId] !== eventDef.requiresChoice.optionId) {
    return false;
  }
  if (eventDef.minFloor !== undefined && floor < eventDef.minFloor) return false;
  if (eventDef.maxFloor !== undefined && floor > eventDef.maxFloor) return false;
  return eventDef.options.some((option) => optionConditionMet(run, option, floor));
}

/**
 * Pick the event for an event node. Eligible active story leads come first,
 * then unseen species encounters, then unseen story starters, then other unseen
 * standard events, and finally repeats of standalone events.
 */
function selectEventForNode(run: RunState, floor: number): MysteryEventDef {
  const unseen = EVENTS.filter((eventDef) => !run.seenEventIds.includes(eventDef.id));
  const eligibleUnseen = unseen.filter((eventDef) => eventEligible(run, eventDef, floor));
  const leads = eligibleUnseen.filter((eventDef) => isStoryContinuation(eventDef));
  if (leads.length > 0) return randomPick(run, leads);
  const speciesQuests = eligibleUnseen.filter((eventDef) => eventDef.speciesId);
  if (speciesQuests.length > 0) return randomPick(run, speciesQuests);
  const storyStarters = eligibleUnseen.filter((eventDef) => eventDef.story && !eventDef.requiresChoice);
  if (storyStarters.length > 0) return randomPick(run, storyStarters);
  const standard = eligibleUnseen.filter((eventDef) => !eventDef.speciesId && !eventDef.story);
  if (standard.length > 0) return randomPick(run, standard);
  if (eligibleUnseen.length > 0) return randomPick(run, eligibleUnseen);
  const standalone = EVENTS.filter((eventDef) => !eventDef.speciesId && !eventDef.story);
  const seenEligible = standalone.filter((eventDef) => run.seenEventIds.includes(eventDef.id));
  const pool = seenEligible.length > 0 ? seenEligible : standalone;
  return randomPick(run, pool);
}

/** Upgrade matching cards for an event effect; grant fallback gold when nothing can be upgraded. */
function applyCardUpgradeEffect(next: RunState, spec: NonNullable<MysteryEffect['upgradeCards']>): void {
  const count = Math.max(1, Math.floor(spec.count ?? 1));
  const speciesSignature =
    spec.speciesId !== undefined ? new Set(MONSTERS[spec.speciesId]?.signatureCards ?? []) : null;
  const candidates = next.deck.filter((card) => {
    if (card.upgraded) return false;
    const def = CARDS[card.cardId];
    if (!def) return false;
    if (spec.cardId !== undefined && card.cardId !== spec.cardId) return false;
    if (spec.element !== undefined && def.element !== spec.element) return false;
    if (spec.speciesId !== undefined && !(speciesSignature?.has(card.cardId) || def.monsterId === spec.speciesId)) {
      return false;
    }
    return true;
  });
  const picks = randomUniquePick(next, candidates, count);
  if (picks.length === 0) {
    const fallback = Math.max(0, Math.floor(spec.fallbackGold ?? 0));
    if (fallback > 0) {
      next.gold += fallback;
      next.goldEarned += fallback;
    }
    return;
  }
  const uids = new Set(picks.map((card) => card.uid));
  for (const card of next.deck) {
    if (uids.has(card.uid)) markCardUpgraded(card, 'a');
  }
}

export function chooseEventOption(run: RunState, optionId: string): ActionResult {
  if (run.phase !== 'event' || !run.eventVisit || run.eventVisit.resolved) return { run, events: [] };
  const eventDef = EVENTS.find((e) => e.id === run.eventVisit?.eventId);
  const option = eventDef?.options.find((o) => o.id === optionId);
  if (!eventDef || !option) return { run, events: [] };
  if (!getVisibleEventOptions(run, eventDef).some((visible) => visible.id === option.id)) return { run, events: [] };
  if (!getEventOptionAvailable(run, option)) return { run, events: [] };

  const next = structuredClone(run);
  const eff = option.effects;

  if (eff.gold) {
    next.gold = Math.max(0, next.gold + eff.gold);
    if (eff.gold > 0) next.goldEarned += eff.gold;
  }

  if (eff.fullHealParty) {
    for (const m of next.party) m.hp = m.maxHp;
  } else if (eff.healPartyPercent || eff.healPartyFlat) {
    for (const m of next.party) {
      const pctHeal = eff.healPartyPercent ? Math.round((m.maxHp * eff.healPartyPercent) / 100) : 0;
      const add = pctHeal + (eff.healPartyFlat ?? 0);
      if (add > 0) m.hp = Math.min(m.maxHp, m.hp + add);
    }
  }

  if (eff.hurtActivePercent && eff.hurtActivePercent > 0) {
    const target = next.party.find((m) => m.hp > 0) ?? next.party[0];
    if (target) {
      const dmg = Math.max(1, Math.round((target.maxHp * eff.hurtActivePercent) / 100));
      target.hp = Math.max(1, target.hp - dmg);
    }
  }

  if (eff.maxHpGain && eff.maxHpGain > 0) {
    for (const m of next.party) {
      m.maxHp += eff.maxHpGain;
      m.hp = Math.min(m.maxHp, m.hp + eff.maxHpGain);
    }
  }

  if (eff.upgradeRandomCards && eff.upgradeRandomCards > 0) {
    const candidates = next.deck.filter((c) => !c.upgraded);
    const picks = randomUniquePick(next, candidates, eff.upgradeRandomCards);
    const uids = new Set(picks.map((c) => c.uid));
    for (const c of next.deck) {
      if (uids.has(c.uid)) markCardUpgraded(c, 'a');
    }
  }

  if (eff.upgradeCards) {
    applyCardUpgradeEffect(next, eff.upgradeCards);
  }

  if (eff.addRandomCard) {
    const pool = REWARD_CARD_IDS.filter((id) => CARDS[id]?.rarity === eff.addRandomCard);
    if (pool.length > 0) {
      const cardId = randomPick(next, pool);
      addCardToDeck(next, cardId, isSignatureCardBondUpgraded(next, cardId));
    }
  }

  if (eff.grantRelicId) {
    const relicId = eff.grantRelicId;
    if (RELICS[relicId]) {
      if (!challengeAllowsRelics(next) || next.relics.includes(relicId)) {
        next.gold += 20;
        next.goldEarned += 20;
      } else {
        next.relics.push(relicId);
        applyRelicPickup(next, relicId);
      }
    }
  }

  next.eventChoices = { ...(next.eventChoices ?? {}), [eventDef.id]: option.id };
  next.eventVisit = {
    eventId: eventDef.id,
    resolved: true,
    chosenOptionId: option.id,
    resultText: option.resultText,
  };
  return { run: next, events: [] };
}

export function leaveEvent(run: RunState): ActionResult {
  if (run.phase !== 'event' || !run.eventVisit?.resolved) return { run, events: [] };
  const next = structuredClone(run);
  next.eventVisit = null;
  completeNodeInternal(next);
  return { run: next, events: [] };
}

/* ---------------------------- Landmarks ---------------------------- */

/** Resolve a choice at a rare map landmark (nest, well or shrine). */
export function resolveLandmarkAction(run: RunState, optionId: string, cardUid?: string): ActionResult {
  return resolveLandmarkOption(run, optionId, cardUid);
}

/** Leave a resolved landmark and return to the map. */
export function leaveLandmark(run: RunState): ActionResult {
  if (run.phase !== 'landmark' || !run.landmarkVisit?.resolved) return { run, events: [] };
  const next = structuredClone(run);
  next.landmarkVisit = null;
  completeNodeInternal(next);
  return { run: next, events: [] };
}

/* --------------------------- Node completion ---------------------- */

function completeNodeInternal(next: RunState): void {
  if (next.currentNodeId) {
    next.path.push(next.currentNodeId);
  }
  next.currentNodeId = null;
  next.phase = 'map';
  next.battle = null;
  next.reward = null;
  next.shop = null;
  next.eventVisit = null;
  next.landmarkVisit = null;
  next.summitStop = null;
}

/* --------------------------- Relic pickup ------------------------- */

function applyRelicPickup(run: RunState, relicId: string): void {
  const def = RELICS[relicId];
  if (!def) return;
  markRelicSeen(run, relicId);
  const effects = [def.effect, ...(def.bonusEffects ?? [])];
  for (const effect of effects) {
    if (effect.type === 'maxHp' && effect.amount > 0) {
      for (const m of run.party) {
        m.maxHp += effect.amount;
        m.hp = Math.min(m.maxHp, m.hp + effect.amount);
      }
    }
  }
}

/* ------------------------- Score and meta ------------------------- */

/** Summit legs completed before the current climb leg (0 = base Spire). */
export function getSummitLeg(run: RunState): number {
  const leg = run.summitLeg ?? 0;
  return Number.isFinite(leg) ? Math.max(0, Math.min(MAX_SUMMIT_LEG, Math.floor(leg))) : 0;
}

/** Total fully cleared floors across the base Spire and any Summit legs. */
export function getClearedFloors(run: RunState): number {
  if (run.gauntlet) return getGauntletCleared(run);
  return getSummitLeg(run) * (ACT_ROWS + 1) + run.path.length;
}

/** Warden defeats counted for the score bonus. In a gauntlet, the Wardens cleared. */
export function getWardenDefeats(run: RunState): number {
  if (run.gauntlet) return getGauntletCleared(run);
  return getSummitLeg(run) + (run.phase === 'won' ? 1 : 0);
}

/**
 * Floor reached when a run ends. A win completed every floor; a loss counts the
 * floor where the climb ended (the battle that was lost), not only cleared floors.
 * Summit floors continue past 13: 14 is the first floor of the first Summit leg.
 */
export function getResultFloor(run: RunState): number {
  if (run.gauntlet) return getGauntletCleared(run);
  const leg = getSummitLeg(run);
  const climbFloors = ACT_ROWS + 1;
  if (run.phase === 'won') return leg * climbFloors + run.path.length;
  if (leg > 0) return leg * climbFloors + run.path.length + 1;
  return Math.min(climbFloors, run.path.length + 1);
}

export function computeRunScore(run: RunState): number {
  if (run.gauntlet) return computeGauntletScore(run);
  const floors = getClearedFloors(run);
  const winBonus = 300 * getWardenDefeats(run);
  const base = floors * 30 + run.battlesWon * 10 + run.totalCaught * 25 + run.relics.length * 15 + winBonus + Math.floor(run.gold / 2);
  return Math.round(base * challengeScoreMultiplier(run.challengeId));
}

export interface FinalizeResult {
  run: RunState;
  meta: MetaState;
  newlyUnlocked: string[];
}

function isBetterSeedResult(candidate: SeedRecord, current: SeedRecord | undefined): boolean {
  if (!current) return true;
  if (candidate.score !== current.score) return candidate.score > current.score;
  if (candidate.won !== current.won) return candidate.won;
  if (candidate.floor !== current.floor) return candidate.floor > current.floor;
  return candidate.at >= current.at;
}

function pruneSeedRecords(records: Record<string, SeedRecord>): Record<string, SeedRecord> {
  const entries = Object.entries(records).sort((a, b) => b[1].at - a[1].at);
  if (entries.length <= SEED_RECORD_LIMIT) return records;
  return Object.fromEntries(entries.slice(0, SEED_RECORD_LIMIT));
}

function upsertRunHistory(meta: MetaState, entry: RunLogEntry): void {
  const rest = meta.runHistory.filter((item) => item.id !== entry.id);
  meta.runHistory = [entry, ...rest].sort((a, b) => b.finishedAt - a.finishedAt).slice(0, RUN_HISTORY_LIMIT);
}

/**
 * Record a finished run into meta progression exactly once.
 * Defeating the boss unlocks Voltfin as a playable starter.
 * A Summit run updates the history entry and best records from its base run without
 * counting as another run or win.
 */
export function finalizeRun(run: RunState, meta: MetaState): FinalizeResult {
  if ((run.phase !== 'won' && run.phase !== 'lost') || run.resultRecorded) {
    return { run, meta, newlyUnlocked: [] };
  }
  const nextRun = structuredClone(run);
  let nextMeta = structuredClone(meta);
  const leg = getSummitLeg(nextRun);
  const isSummit = leg > 0;
  const isGauntlet = Boolean(nextRun.gauntlet);
  if (!Array.isArray(nextMeta.runHistory)) nextMeta.runHistory = [];

  /* ---- Warden Gauntlet: separate local bests, never normal Spire records/unlocks/milestones ---- */
  if (isGauntlet && nextRun.gauntlet) {
    const finishedAt = nextRun.endedAt ?? Date.now();
    const wonGauntlet = nextRun.phase === 'won';
    const cleared = getGauntletCleared(nextRun);
    nextRun.gauntlet = { ...nextRun.gauntlet, cleared };
    nextRun.endedAt = finishedAt;
    nextRun.resultRecorded = true;
    const score = computeGauntletScore(nextRun);
    nextRun.score = score;
    const elapsed = getGauntletTimeMs(nextRun);
    const gauntletEntry: RunLogEntry = {
      id: nextRun.id,
      finishedAt,
      starterId: nextRun.starterId,
      seed: nextRun.seed,
      oath: 0,
      isDaily: false,
      won: wonGauntlet,
      floor: cleared,
      score,
      caught: nextRun.totalCaught,
      relics: [...nextRun.relics],
      party: Array.from(new Set(nextRun.party.map((member) => member.speciesId))),
      summitLeg: 0,
      starterLoadout: nextRun.starterLoadout ?? 'classic',
      deckSize: nextRun.deck.length,
      partySize: nextRun.party.length,
      gauntlet: true,
      ...(wonGauntlet ? { gauntletTimeMs: elapsed } : {}),
      recap: buildRunRecap(nextRun),
    };
    nextMeta.gauntletRuns = (nextMeta.gauntletRuns ?? 0) + 1;
    nextMeta.gauntletBestScore = Math.max(nextMeta.gauntletBestScore ?? 0, score);
    if (wonGauntlet) {
      nextMeta.gauntletClears = (nextMeta.gauntletClears ?? 0) + 1;
      nextMeta.gauntletBestTimeMs =
        nextMeta.gauntletBestTimeMs === undefined
          ? elapsed
          : Math.min(nextMeta.gauntletBestTimeMs, elapsed);
    }
    upsertRunHistory(nextMeta, gauntletEntry);
    nextRun.unlocks = [];
    nextRun.newMilestones = [];
    delete nextRun.newOath;
    return { run: nextRun, meta: nextMeta, newlyUnlocked: [] };
  }

  if (!nextMeta.oathRecords) nextMeta.oathRecords = {};
  if (!nextMeta.seedRecords) nextMeta.seedRecords = {};
  if (!Array.isArray(nextMeta.runHistory)) nextMeta.runHistory = [];
  nextMeta.bestSummitFloor = Math.max(0, nextMeta.bestSummitFloor ?? 0);

  const score = computeRunScore(nextRun);
  const reachedFloor = getResultFloor(nextRun);
  const beatWarden = nextRun.phase === 'won' || isSummit;
  const finishedAt = nextRun.endedAt ?? Date.now();
  nextRun.score = score;
  nextRun.resultRecorded = true;
  if (nextRun.endedAt === undefined) nextRun.endedAt = finishedAt;

  const oathRank = clampOath(nextRun.oath ?? 0);
  const assisted = isAssistedRun(nextRun);
  const historyBase: RunLogEntry = {
    id: nextRun.id,
    finishedAt,
    starterId: nextRun.starterId,
    seed: nextRun.seed,
    oath: oathRank,
    isDaily: Boolean(nextRun.isDaily),
    ...(nextRun.isDaily && nextRun.dailyDate ? { dailyDate: nextRun.dailyDate } : {}),
    won: nextRun.phase === 'won',
    floor: reachedFloor,
    score,
    caught: nextRun.totalCaught,
    relics: [...nextRun.relics],
    party: Array.from(new Set(nextRun.party.map((member) => member.speciesId))),
    summitLeg: leg,
    ...(nextRun.challengeId ? { challengeId: nextRun.challengeId } : {}),
    starterLoadout: nextRun.starterLoadout ?? 'classic',
    ...(assisted && nextRun.assists ? { assists: normalizeAssists(nextRun.assists) } : {}),
    deckSize: nextRun.deck.length,
    partySize: nextRun.party.length,
    recap: buildRunRecap(nextRun),
  };

  /* ---- Daily practice and Assisted runs: keep the run log, never touch scored records ---- */
  if (isUnscoredRun(nextRun)) {
    const unscoredEntry: RunLogEntry = {
      ...historyBase,
      ...(nextRun.dailyPractice ? { dailyPractice: true } : {}),
      ...(nextRun.dailyArchive ? { dailyArchive: true } : {}),
      ...(assisted ? { assisted: true } : {}),
    };
    upsertRunHistory(nextMeta, unscoredEntry);
    nextRun.unlocks = [];
    nextRun.newMilestones = [];
    delete nextRun.newOath;
    return { run: nextRun, meta: nextMeta, newlyUnlocked: [] };
  }

  const previousEntry = nextMeta.runHistory.find((item) => item.id === nextRun.id);

  nextMeta.bestScore = Math.max(nextMeta.bestScore, score);
  nextMeta.highestFloor = Math.max(nextMeta.highestFloor, reachedFloor);
  if (isSummit) nextMeta.bestSummitFloor = Math.max(nextMeta.bestSummitFloor, reachedFloor);
  nextMeta.lastStarterId = nextRun.starterId;

  /* ---- Field Guide discoveries ---- */
  if (!Array.isArray(nextMeta.seenSpecies)) nextMeta.seenSpecies = [];
  if (!Array.isArray(nextMeta.caughtSpecies)) nextMeta.caughtSpecies = [];
  for (const id of nextRun.seenSpecies ?? []) {
    if (!nextMeta.seenSpecies.includes(id)) nextMeta.seenSpecies.push(id);
  }
  for (const id of nextRun.caughtSpecies ?? []) {
    if (!nextMeta.caughtSpecies.includes(id)) nextMeta.caughtSpecies.push(id);
  }
  const scoredCaught = new Set(nextMeta.scoredCaughtSpecies ?? nextMeta.caughtSpecies);
  for (const id of nextRun.caughtSpecies ?? []) {
    if (MONSTERS[id]) scoredCaught.add(id);
  }
  nextMeta.scoredCaughtSpecies = Array.from(scoredCaught);

  /* ---- Run counts and caught total ---- */
  if (isSummit) {
    // The base run and earlier Summit legs were already counted. Only add new catches.
    // Fall back to the catches banked when the leg began if the climb-log row is missing.
    const previousCaught = previousEntry
      ? previousEntry.caught
      : Math.min(nextRun.totalCaught, nextRun.summitBankedCaught ?? 0);
    nextMeta.totalCaught += Math.max(0, nextRun.totalCaught - previousCaught);
  } else {
    nextMeta.runsPlayed += 1;
    nextMeta.totalCaught += nextRun.totalCaught;
  }

  /* ---- Per-starter records ---- */
  if (!nextMeta.starterRecords) nextMeta.starterRecords = {};
  const previousRecord = nextMeta.starterRecords[nextRun.starterId];
  const starterRecord = {
    runs: previousRecord?.runs ?? 0,
    wins: previousRecord?.wins ?? 0,
    bestScore: previousRecord?.bestScore ?? 0,
    bestFloor: previousRecord?.bestFloor ?? 0,
  };
  if (!isSummit) {
    starterRecord.runs += 1;
    if (nextRun.phase === 'won') starterRecord.wins += 1;
  }
  starterRecord.bestScore = Math.max(starterRecord.bestScore, score);
  starterRecord.bestFloor = Math.max(starterRecord.bestFloor, reachedFloor);
  nextMeta.starterRecords[nextRun.starterId] = starterRecord;

  /* ---- Per-Oath records (same counters as starter records, keyed by rank) ---- */
  const oathKey = String(oathRank);
  const previousOath: OathRecord | undefined = nextMeta.oathRecords[oathKey];
  const oathRecord: OathRecord = {
    runs: previousOath?.runs ?? 0,
    wins: previousOath?.wins ?? 0,
    bestScore: previousOath?.bestScore ?? 0,
    bestFloor: previousOath?.bestFloor ?? 0,
  };
  if (!isSummit) {
    oathRecord.runs += 1;
    if (nextRun.phase === 'won') oathRecord.wins += 1;
  }
  oathRecord.bestScore = Math.max(oathRecord.bestScore, score);
  oathRecord.bestFloor = Math.max(oathRecord.bestFloor, reachedFloor);
  nextMeta.oathRecords[oathKey] = oathRecord;

  /* ---- Seed records (best result per seed code) ---- */
  const seedKey = String(nextRun.seed);
  const seedCandidate: SeedRecord = {
    seed: nextRun.seed,
    starterId: nextRun.starterId,
    oath: oathRank,
    score,
    floor: reachedFloor,
    won: beatWarden,
    at: finishedAt,
  };
  if (isBetterSeedResult(seedCandidate, nextMeta.seedRecords[seedKey])) {
    nextMeta.seedRecords[seedKey] = seedCandidate;
  }
  nextMeta.seedRecords = pruneSeedRecords(nextMeta.seedRecords);

  /* ---- Daily Spire record (best result for the UTC date) ---- */
  if (nextRun.isDaily && nextRun.dailyDate) {
    if (!nextMeta.dailyResults) nextMeta.dailyResults = {};
    const previousDaily = nextMeta.dailyResults[nextRun.dailyDate];
    const entry: DailyResult = {
      date: nextRun.dailyDate,
      starterId: nextRun.starterId,
      score,
      floor: reachedFloor,
      won: beatWarden,
    };
    const isBetter =
      !previousDaily || entry.score > previousDaily.score || (entry.score === previousDaily.score && entry.won && !previousDaily.won);
    if (isBetter) nextMeta.dailyResults[nextRun.dailyDate] = entry;
    const dateKeys = Object.keys(nextMeta.dailyResults).sort();
    while (dateKeys.length > 60) {
      const oldest = dateKeys.shift();
      if (oldest) delete nextMeta.dailyResults[oldest];
    }
  }

  /* ---- Unlocks: base Spire victory only ---- */
  const newlyUnlocked: string[] = [];
  if (!isSummit && nextRun.phase === 'won') {
    nextMeta.runsWon += 1;
    if (!nextMeta.unlockedStarters.includes('voltfin')) {
      nextMeta.unlockedStarters.push('voltfin');
      newlyUnlocked.push('voltfin');
    }
    const unlockedOath = Math.min(MAX_OATH, oathRank + 1);
    if (unlockedOath > (nextMeta.oathUnlocked ?? 0)) {
      nextMeta.oathUnlocked = unlockedOath;
      nextRun.newOath = unlockedOath;
    }
  }
  if (isSummit) delete nextRun.newOath;
  nextRun.unlocks = newlyUnlocked;

  /* ---- Climb log and local milestones ---- */
  upsertRunHistory(nextMeta, historyBase);
  const milestoneResult = evaluateMilestones(nextMeta, finishedAt);
  nextMeta = milestoneResult.meta;
  nextRun.newMilestones = milestoneResult.newlyUnlocked;

  return { run: nextRun, meta: nextMeta, newlyUnlocked };
}

/* --------------------------- Summit mode -------------------------- */

/**
 * After beating the Warden, keep the same party, deck, items and gold and climb a new,
 * harder map. The run id stays the same, so the climb log entry is updated when the Summit ends.
 */
export function continueSummit(run: RunState): ActionResult {
  if (run.gauntlet) return { run, events: [] };
  if (run.phase !== 'won' || run.pendingSummitBoon) return { run, events: [] };
  const leg = getSummitLeg(run) + 1;
  if (leg > MAX_SUMMIT_LEG) return { run, events: [] };
  const next = structuredClone(run);
  next.summitLeg = leg;
  const modifier = getSummitModifierForLeg(next.seed, leg);
  if (modifier) next.summitModifierId = modifier.id;
  else delete next.summitModifierId;
  next.summitBankedCaught = run.totalCaught;
  next.pendingSummitBoon = false;
  next.map = generateSummitMap(summitMapSeed(next.seed, leg));
  next.path = [];
  next.currentNodeId = null;
  next.phase = 'map';
  next.battle = null;
  delete next.finalBattleTurns;
  next.reward = null;
  next.shop = null;
  next.eventVisit = null;
  next.landmarkVisit = null;
  next.summitStop = null;
  next.shops = {};
  next.endedAt = undefined;
  next.score = undefined;
  next.resultRecorded = false;
  next.unlocks = [];
  next.newMilestones = [];
  next.recentBondGains = {};
  next.bondLevelUps = [];
  if (next.requests) next.requests.lastResult = null;
  ensureActiveRequest(next);
  delete next.newOath;
  delete next.defeatReason;
  return { run: next, events: [] };
}

/** Apply one Summit boon effect to a cloned run. Shared by leg boons and the Warden's Cache stop. */
function applySummitBoonEffect(next: RunState, effect: SummitBoonDef['effect']): void {
  switch (effect.type) {
    case 'healPartyFlat': {
      for (const m of next.party) m.hp = Math.min(m.maxHp, m.hp + effect.amount);
      break;
    }
    case 'maxHpGain': {
      for (const m of next.party) {
        m.maxHp += effect.amount;
        m.hp = Math.min(m.maxHp, m.hp + effect.heal);
      }
      break;
    }
    case 'gold': {
      next.gold += effect.amount;
      next.goldEarned += effect.amount;
      break;
    }
    case 'upgradeRandomCards': {
      const candidates = next.deck.filter((card) => !card.upgraded);
      const picks = randomUniquePick(next, candidates, effect.count);
      for (const card of picks) markCardUpgraded(card, 'a');
      break;
    }
    case 'randomRelic': {
      const unowned = challengeAllowsRelics(next) ? RELIC_IDS.filter((id) => !next.relics.includes(id)) : [];
      if (unowned.length > 0) {
        const relicId = randomPick(next, unowned);
        next.relics.push(relicId);
        applyRelicPickup(next, relicId);
      } else {
        next.gold += 25;
        next.goldEarned += 25;
      }
      break;
    }
  }
}

/**
 * Claim one of the three Summit boons offered after a cleared Summit leg.
 * Only valid while the won run is waiting for a Summit boon pick.
 */
export function chooseSummitBoonAction(run: RunState, boonId: string): ActionResult {
  if (run.phase !== 'won' || !run.pendingSummitBoon) return { run, events: [] };
  if (!getSummitBoonChoices(run).some((boon) => boon.id === boonId)) return { run, events: [] };
  const boon = getSummitBoon(boonId);
  if (!boon) return { run, events: [] };

  const next = structuredClone(run);
  applySummitBoonEffect(next, boon.effect);
  next.summitBoons = [...(next.summitBoons ?? []), boon.id];
  next.pendingSummitBoon = false;
  return { run: next, events: [] };
}

/* ------------------------ Warden's Cache stop --------------------- */

/** Boon choices at an unresolved Summit Warden's Cache stop. */
export function getSummitStopChoices(run: RunState): SummitBoonDef[] {
  if (run.phase !== 'summit_stop' || !run.summitStop || run.summitStop.resolved) return [];
  return getSummitCacheBoonChoices(run);
}

/** Pick one gift at a Warden's Cache stop. Applies its boon once and marks the stop resolved. */
export function resolveSummitStopAction(run: RunState, boonId: string): ActionResult {
  if (run.phase !== 'summit_stop' || !run.summitStop || run.summitStop.resolved) return { run, events: [] };
  if (!getSummitCacheBoonChoices(run).some((boon) => boon.id === boonId)) return { run, events: [] };
  const boon = getSummitBoon(boonId);
  if (!boon) return { run, events: [] };

  const next = structuredClone(run);
  applySummitBoonEffect(next, boon.effect);
  next.summitStop = {
    nodeId: run.summitStop.nodeId,
    resolved: true,
    chosenBoonId: boon.id,
    resultText: `${boon.name}: ${boon.description}`,
  };
  return { run: next, events: [] };
}

/** Leave a resolved Warden's Cache stop and return to the Summit map. */
export function leaveSummitStop(run: RunState): ActionResult {
  if (run.phase !== 'summit_stop' || !run.summitStop?.resolved) return { run, events: [] };
  const next = structuredClone(run);
  next.summitStop = null;
  completeNodeInternal(next);
  return { run: next, events: [] };
}

/* ---------------------- Run management helpers -------------------- */

/** True when the player can safely abandon the current run. */
export function canAbandon(run: RunState | null): boolean {
  return Boolean(run && run.phase !== 'won' && run.phase !== 'lost');
}

export interface UpgradePreviewOption {
  path: UpgradePathId;
  label: string;
  summary: string;
  name: string;
  before: string;
  after: string;
  beforeCost: number;
  afterCost: number;
}

export interface UpgradePreview extends UpgradePreviewOption {
  paths: UpgradePreviewOption[];
}

/** Upgrade preview helper for UI lists; includes both branching paths. */
export function previewUpgrade(
  run: RunState,
  card: CardInstance,
  path: UpgradePathId = 'a',
): UpgradePreview {
  const def: CardDef = getCardDef(card.cardId);
  const before = getCardStats(def, false);
  const variants = getUpgradeVariants(def);
  const paths: UpgradePreviewOption[] = variants.map((variant) => ({
    path: variant.path,
    label: variant.label,
    summary: variant.summary,
    name: def.name,
    before: before.text,
    after: variant.text,
    beforeCost: before.cost,
    afterCost: variant.cost,
  }));
  const chosen = paths.find((item) => item.path === path) ?? paths[0];
  return { ...chosen, paths };
}

export { getCardDef, getMonsterDef, getRelicDef };
