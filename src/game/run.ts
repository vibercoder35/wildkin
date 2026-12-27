import {
  CAPTURE_CARD_ID,
  CARDS,
  REWARD_CARD_IDS,
} from '../data/cards';
import { EVENTS } from '../data/events';
import {
  BOSS_ID,
  EARLY_WILD_IDS,
  ELITE_IDS,
  LATE_WILD_IDS,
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
  generateMap,
  getAvailableNodes,
} from './map';
import {
  mixSeed,
  nextRandom,
  randomPick,
  randomRange,
  randomUniquePick,
} from './rng';
import { clampOath, oathGoldMultiplier, oathRestHealBase } from './oath';
import { getUtcDateKey, isValidSeed, randomSeed } from './seed';
import {
  buildEnemy,
  cardRarityWeight,
  getCardDef,
  getCardStats,
  getMonsterDef,
  getRelicDef,
  relicAmount,
} from './rules';
import { RUN_HISTORY_LIMIT, SEED_RECORD_LIMIT } from './records';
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
  Rarity,
  RewardState,
  RunLogEntry,
  RunState,
  SeedRecord,
  ShopStock,
  StartRunOptions,
} from './types';
import { ACT_ROWS, MAX_OATH, MAX_SUMMIT_LEG, SAVE_VERSION, STARTING_GOLD } from './types';

/* ----------------------------- Helpers ---------------------------- */

function addCardToDeck(run: RunState, cardId: string, upgraded = false): CardInstance {
  const instance: CardInstance = { uid: `c${run.nextUid}`, cardId, upgraded };
  run.nextUid += 1;
  run.deck.push(instance);
  return instance;
}

function addMonster(run: RunState, speciesId: string, hpRatio = 1): MonsterInstance {
  const def = getMonsterDef(speciesId);
  const maxHp = def.maxHp;
  const hp = Math.max(1, Math.min(maxHp, Math.round(maxHp * hpRatio)));
  const inst: MonsterInstance = { uid: `m${run.nextUid}`, speciesId, hp, maxHp };
  run.nextUid += 1;
  return inst;
}

/* ----------------------------- New run ---------------------------- */

export function createRun(starterId: string, options: StartRunOptions = {}): RunState {
  const safeStarter = STARTER_IDS.includes(starterId) ? starterId : 'emberkit';
  const def = getMonsterDef(safeStarter);
  const seed = isValidSeed(options.seed) ? options.seed : randomSeed();
  const oath = clampOath(options.oath ?? 0);
  const isDaily = Boolean(options.isDaily);
  const dailyDate = isDaily ? options.dailyDate ?? getUtcDateKey() : undefined;
  const map = generateMap(seed);

  const run: RunState = {
    version: SAVE_VERSION,
    id: `run-${Date.now().toString(36)}-${seed.toString(36)}-${oath}`,
    seed,
    oath,
    isDaily,
    ...(dailyDate ? { dailyDate } : {}),
    summitLeg: 0,
    eventChoices: {},
    rngState: mixSeed((seed ^ 0xa5a5a5a5) >>> 0),
    seenSpecies: [],
    caughtSpecies: [],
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
    startedAt: Date.now(),
    resultRecorded: false,
    nextUid: 1,
  };

  run.party.push(addMonster(run, safeStarter, 1));

  const starterDeck = def.starterDeck ?? [];
  for (const entry of starterDeck) {
    for (let i = 0; i < entry.copies; i += 1) {
      if (CARDS[entry.cardId]) addCardToDeck(run, entry.cardId, false);
    }
  }

  return run;
}

/* --------------------------- Node entrance ------------------------ */

function markSeenSpecies(run: RunState, speciesId: string): void {
  if (!run.seenSpecies.includes(speciesId)) run.seenSpecies.push(speciesId);
}

/** Early wilds roam floors 1–5; late wilds roam floors 6–12. */
function pickWildSpecies(run: RunState, row: number): string {
  return randomPick(run, row <= 4 ? EARLY_WILD_IDS : LATE_WILD_IDS);
}

function createShopStock(run: RunState, nodeId: string): ShopStock {
  const unownedRelics = RELIC_IDS.filter((id) => !run.relics.includes(id));
  const relicIds = randomUniquePick(run, unownedRelics, 3);
  const others = randomUniquePick(run, REWARD_CARD_IDS, 2);
  return {
    nodeId,
    relicIds,
    cardIds: [CAPTURE_CARD_ID, ...others],
    soldRelics: [],
    soldCards: [],
    removeCost: 50,
    removeUsed: false,
  };
}

/** Enter an available map node. Invalid choices return the run unchanged. */
export function selectNode(run: RunState, nodeId: string): ActionResult {
  if (run.phase !== 'map') return { run, events: [] };
  const available = getAvailableNodes(run);
  if (!available.some((n) => n.id === nodeId)) return { run, events: [] };
  const next = structuredClone(run);
  const node = next.map.nodes[nodeId];
  if (!node) return { run, events: [] };
  next.currentNodeId = nodeId;
  // Summit legs keep scaling from the last base floor: floorRow continues past 12.
  const floorRow = node.row + getSummitLeg(next) * (ACT_ROWS + 1);

  switch (node.type) {
    case 'wild': {
      const speciesId = pickWildSpecies(next, node.row);
      markSeenSpecies(next, speciesId);
      next.battle = createBattle(next, buildEnemy('wild', floorRow, speciesId, undefined, next.oath), nodeId);
      next.phase = 'battle';
      break;
    }
    case 'elite': {
      const speciesId = randomPick(next, ELITE_IDS);
      const trainerName = randomPick(next, TRAINER_NAMES);
      markSeenSpecies(next, speciesId);
      next.battle = createBattle(next, buildEnemy('elite', floorRow, speciesId, trainerName, next.oath), nodeId);
      next.phase = 'battle';
      break;
    }
    case 'boss': {
      markSeenSpecies(next, BOSS_ID);
      next.battle = createBattle(next, buildEnemy('boss', floorRow, BOSS_ID, undefined, next.oath), nodeId);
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
    run.defeatReason = getMonsterDef(b.enemy.speciesId).name;
    return;
  }

  if (b.phase === 'won') {
    grantBattleRewards(run, events);
  }
}

function rollRewardCardChoices(run: RunState, kind: 'wild' | 'elite' | 'boss', count: number, biasSpeciesId?: string): string[] {
  const picks: string[] = [];
  const chosen = new Set<string>();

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

  while (picks.length < count) {
    const pool = REWARD_CARD_IDS.filter((id) => !chosen.has(id) && CARDS[id]);
    if (pool.length === 0) break;
    const weights = pool.map((id) => cardRarityWeight(CARDS[id].rarity, kind));
    const total = weights.reduce((a, b) => a + b, 0);
    if (total <= 0) break;
    let roll = nextRandom(run) * total;
    let selected = pool[pool.length - 1];
    for (let i = 0; i < pool.length; i += 1) {
      roll -= weights[i];
      if (roll < 0) {
        selected = pool[i];
        break;
      }
    }
    picks.push(selected);
    chosen.add(selected);
  }
  return picks;
}

function grantBattleRewards(run: RunState, events: CombatEvent[]): void {
  const b = run.battle;
  if (!b) return;
  const node = run.map.nodes[b.nodeId];
  const nodeType: NodeType = node?.type ?? (b.kind === 'wild' ? 'wild' : b.kind === 'elite' ? 'elite' : 'boss');
  const kind = b.kind;
  const row = b.floorRow;

  /* ---- Gold ---- */
  let baseGold: number;
  if (kind === 'wild') baseGold = 14 + row * 2 + randomRange(run, 0, 6);
  else if (kind === 'elite') baseGold = 34 + row * 3 + randomRange(run, 0, 8);
  else baseGold = 60;
  const goldBonus = relicAmount(run, 'goldBonusPercent');
  const gold = Math.round(baseGold * (1 + goldBonus / 100) * oathGoldMultiplier(run.oath ?? 0));
  run.gold += gold;
  run.goldEarned += gold;

  /* ---- Capture: recruit + signature cards ---- */
  let caught: RewardState['caught'];
  if (b.captured) {
    const species = getMonsterDef(b.enemy.speciesId);
    if (species.recruitable && species.signatureCards.length > 0) {
      const joinedParty = run.party.length < 3;
      const inst = addMonster(run, species.id, 0.5);
      if (joinedParty) run.party.push(inst);
      else run.reserve.push(inst);
      for (const cardId of species.signatureCards) {
        if (CARDS[cardId]) addCardToDeck(run, cardId, false);
      }
      run.totalCaught += 1;
      if (!run.caughtSpecies.includes(species.id)) run.caughtSpecies.push(species.id);
      caught = { speciesId: species.id, name: species.name, joinedParty };
    }
  }

  /* ---- Card choices ---- */
  const cardChoices = rollRewardCardChoices(run, kind, 3, caught?.speciesId);

  /* ---- Elite relic reward ---- */
  let relicId: string | undefined;
  if (kind === 'elite') {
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
  };
  run.phase = 'reward';
}

export function playCardAction(run: RunState, handIndex: number): ActionResult {
  const res = playCard(run, handIndex);
  finalizeBattleIfNeeded(res.run, res.events);
  return res;
}

export function switchActiveAction(run: RunState, targetUid: string): ActionResult {
  const res = switchActive(run, targetUid);
  finalizeBattleIfNeeded(res.run, res.events);
  return res;
}

export function catchAction(run: RunState): ActionResult {
  const res = catchWithButton(run);
  finalizeBattleIfNeeded(res.run, res.events);
  return res;
}

export function endTurnAction(run: RunState): ActionResult {
  const res = endPlayerTurn(run);
  finalizeBattleIfNeeded(res.run, res.events);
  return res;
}

export function resolveEnemyTurnAction(run: RunState): ActionResult {
  const res = resolveEnemyTurn(run);
  finalizeBattleIfNeeded(res.run, res.events);
  return res;
}

/* ----------------------------- Reward ----------------------------- */

export function chooseRewardCard(run: RunState, cardId: string | null): ActionResult {
  if (run.phase !== 'reward' || !run.reward || run.reward.cardChoiceMade) return { run, events: [] };
  if (cardId !== null && !run.reward.cardChoices.includes(cardId)) return { run, events: [] };
  const next = structuredClone(run);
  const reward = next.reward!;
  if (cardId !== null) {
    addCardToDeck(next, cardId, false);
    reward.chosenCardId = cardId;
  } else {
    reward.chosenCardId = null;
  }
  reward.cardChoiceMade = true;
  return { run: next, events: [] };
}

export function leaveReward(run: RunState): ActionResult {
  if (run.phase !== 'reward' || !run.reward || !run.reward.cardChoiceMade) return { run, events: [] };
  const next = structuredClone(run);
  const { nodeId } = next.reward!;
  const node = next.map.nodes[nodeId];
  next.reward = null;
  next.battle = null;

  if (node?.type === 'boss') {
    next.path.push(nodeId);
    next.currentNodeId = null;
    next.phase = 'won';
    next.endedAt = Date.now();
  } else {
    completeNodeInternal(next);
  }
  return { run: next, events: [] };
}

/* ------------------------------ Rest ------------------------------ */

export function getRestHealPercent(run: RunState): number {
  return Math.min(1, oathRestHealBase(run.oath ?? 0) + relicAmount(run, 'restHealBonusPercent') / 100);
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

export function restUpgrade(run: RunState, cardUid: string): ActionResult {
  if (run.phase !== 'rest') return { run, events: [] };
  const card = run.deck.find((c) => c.uid === cardUid);
  if (!card || card.upgraded) return { run, events: [] };
  const next = structuredClone(run);
  const target = next.deck.find((c) => c.uid === cardUid);
  if (!target) return { run, events: [] };
  target.upgraded = true;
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
  const discount = relicAmount(run, 'shopDiscountPercent');
  return Math.max(1, Math.round(basePrice * (1 - discount / 100)));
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
  if (run.phase !== 'shop' || !run.shop) return { run, events: [] };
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
  addCardToDeck(next, cardId, false);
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
  if (eventDef.minFloor !== undefined && floor < eventDef.minFloor) return false;
  if (eventDef.maxFloor !== undefined && floor > eventDef.maxFloor) return false;
  return eventDef.options.some((option) => optionConditionMet(run, option, floor));
}

/**
 * Pick the event for an event node. Eligible unseen species encounters come first,
 * then unseen standard events, then repeats of standard events.
 */
function selectEventForNode(run: RunState, floor: number): MysteryEventDef {
  const unseen = EVENTS.filter((eventDef) => !run.seenEventIds.includes(eventDef.id));
  const eligibleUnseen = unseen.filter((eventDef) => eventEligible(run, eventDef, floor));
  const speciesQuests = eligibleUnseen.filter((eventDef) => eventDef.speciesId);
  if (speciesQuests.length > 0) return randomPick(run, speciesQuests);
  const standard = eligibleUnseen.filter((eventDef) => !eventDef.speciesId);
  if (standard.length > 0) return randomPick(run, standard);
  if (eligibleUnseen.length > 0) return randomPick(run, eligibleUnseen);
  const seenEligible = EVENTS.filter((eventDef) => !eventDef.speciesId && run.seenEventIds.includes(eventDef.id));
  const pool = seenEligible.length > 0 ? seenEligible : EVENTS.filter((eventDef) => !eventDef.speciesId);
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
    if (uids.has(card.uid)) card.upgraded = true;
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
      if (uids.has(c.uid)) c.upgraded = true;
    }
  }

  if (eff.upgradeCards) {
    applyCardUpgradeEffect(next, eff.upgradeCards);
  }

  if (eff.addRandomCard) {
    const pool = REWARD_CARD_IDS.filter((id) => CARDS[id]?.rarity === eff.addRandomCard);
    if (pool.length > 0) addCardToDeck(next, randomPick(next, pool), false);
  }

  if (eff.grantRelicId) {
    const relicId = eff.grantRelicId;
    if (RELICS[relicId]) {
      if (next.relics.includes(relicId)) {
        next.gold += 20;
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
}

/* --------------------------- Relic pickup ------------------------- */

function applyRelicPickup(run: RunState, relicId: string): void {
  const def = RELICS[relicId];
  if (!def) return;
  if (def.effect.type === 'maxHp' && def.effect.amount > 0) {
    for (const m of run.party) {
      m.maxHp += def.effect.amount;
      m.hp = Math.min(m.maxHp, m.hp + def.effect.amount);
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
  return getSummitLeg(run) * (ACT_ROWS + 1) + run.path.length;
}

/** Warden defeats counted for the score bonus: base Spire plus each cleared Summit leg. */
export function getWardenDefeats(run: RunState): number {
  return getSummitLeg(run) + (run.phase === 'won' ? 1 : 0);
}

/**
 * Floor reached when a run ends. A win completed every floor; a loss counts the
 * floor where the climb ended (the battle that was lost), not only cleared floors.
 * Summit floors continue past 13: 14 is the first floor of the first Summit leg.
 */
export function getResultFloor(run: RunState): number {
  const leg = getSummitLeg(run);
  const climbFloors = ACT_ROWS + 1;
  if (run.phase === 'won') return leg * climbFloors + run.path.length;
  if (leg > 0) return leg * climbFloors + run.path.length + 1;
  return Math.min(climbFloors, run.path.length + 1);
}

export function computeRunScore(run: RunState): number {
  const floors = getClearedFloors(run);
  const winBonus = 300 * getWardenDefeats(run);
  return floors * 30 + run.battlesWon * 10 + run.totalCaught * 25 + run.relics.length * 15 + winBonus + Math.floor(run.gold / 2);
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
  const nextMeta = structuredClone(meta);
  const leg = getSummitLeg(nextRun);
  const isSummit = leg > 0;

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
  const oathRank = clampOath(nextRun.oath ?? 0);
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

  /* ---- Climb log ---- */
  const historyEntry: RunLogEntry = {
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
  };
  upsertRunHistory(nextMeta, historyEntry);

  return { run: nextRun, meta: nextMeta, newlyUnlocked };
}

/* --------------------------- Summit mode -------------------------- */

/** Deterministic map seed for a Summit leg; the base seed always gives the same Summit. */
export function summitMapSeed(seed: number, leg: number): number {
  const safeLeg = Math.max(1, Math.floor(leg));
  const mixed = ((Number(seed) >>> 0) ^ Math.imul(safeLeg, 0x7f4a7c15)) >>> 0;
  return mixSeed(mixed);
}

/**
 * After beating the Warden, keep the same party, deck, items and gold and climb a new,
 * harder map. The run id stays the same, so the climb log entry is updated when the Summit ends.
 */
export function continueSummit(run: RunState): ActionResult {
  if (run.phase !== 'won') return { run, events: [] };
  const leg = getSummitLeg(run) + 1;
  if (leg > MAX_SUMMIT_LEG) return { run, events: [] };
  const next = structuredClone(run);
  next.summitLeg = leg;
  next.summitBankedCaught = run.totalCaught;
  next.map = generateMap(summitMapSeed(next.seed, leg));
  next.path = [];
  next.currentNodeId = null;
  next.phase = 'map';
  next.battle = null;
  next.reward = null;
  next.shop = null;
  next.eventVisit = null;
  next.shops = {};
  next.endedAt = undefined;
  next.score = undefined;
  next.resultRecorded = false;
  next.unlocks = [];
  delete next.newOath;
  delete next.defeatReason;
  return { run: next, events: [] };
}

/**
 * Copy species seen or caught during an active run into meta right away so the
 * Field Guide updates during play (and keeps catches from abandoned runs).
 * Returns the same meta object when there is nothing new.
 */
export function mergeDiscoveries(meta: MetaState, run: RunState): MetaState {
  const seen = run.seenSpecies ?? [];
  const caught = run.caughtSpecies ?? [];
  const newSeen = seen.filter((id) => !meta.seenSpecies.includes(id));
  const newCaught = caught.filter((id) => !meta.caughtSpecies.includes(id));
  if (newSeen.length === 0 && newCaught.length === 0) return meta;
  return {
    ...meta,
    seenSpecies: newSeen.length > 0 ? [...meta.seenSpecies, ...newSeen] : meta.seenSpecies,
    caughtSpecies: newCaught.length > 0 ? [...meta.caughtSpecies, ...newCaught] : meta.caughtSpecies,
  };
}

/* ---------------------- Run management helpers -------------------- */

/** True when the player can safely abandon the current run. */
export function canAbandon(run: RunState | null): boolean {
  return Boolean(run && run.phase !== 'won' && run.phase !== 'lost');
}

/** Upgrade preview helper for UI lists. */
export function previewUpgrade(run: RunState, card: CardInstance): { before: string; after: string; beforeCost: number; afterCost: number; name: string } {
  const def: CardDef = getCardDef(card.cardId);
  const before = getCardStats(def, false);
  const after = getCardStats(def, true);
  return { before: before.text, after: after.text, beforeCost: before.cost, afterCost: after.cost, name: def.name };
}

export { getCardDef, getMonsterDef, getRelicDef };
