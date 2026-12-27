import { CARDS } from '../data/cards';
import { EVENTS } from '../data/events';
import { MONSTERS, STARTER_IDS } from '../data/monsters';
import { RELICS } from '../data/relics';
import { mixSeed } from './rng';
import { isValidSeed } from './seed';
import { DAILY_HISTORY_LIMIT, RUN_HISTORY_LIMIT, SEED_RECORD_LIMIT } from './records';
import type {
  DailyResult,
  MetaState,
  NodeType,
  OathRecord,
  RunLogEntry,
  RunState,
  SeedRecord,
  StarterRecord,
} from './types';
import { ACT_ROWS, MAX_OATH, MAX_SUMMIT_LEG, META_KEY, RUN_KEY, SAVE_VERSION } from './types';

/** Format marker for save files and save codes. */
export const SAVE_EXPORT_FORMAT = 'wildkin-save';

const DEFAULT_STARTERS = ['emberkit', 'tidepaw', 'mossling'];
const ACTIVE_PHASES = ['map', 'battle', 'reward', 'rest', 'shop', 'event'];
const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const NODE_TYPES: readonly NodeType[] = ['wild', 'elite', 'rest', 'shop', 'event', 'boss'];
const BATTLE_KINDS = ['wild', 'elite', 'boss'] as const;
const BATTLE_PHASES = ['player', 'enemy', 'won', 'lost'] as const;
const STATUS_FIELDS = ['block', 'burn', 'weak', 'vulnerable', 'strength'] as const;
const MAX_BATTLE_FLOOR_ROW = ACT_ROWS + MAX_SUMMIT_LEG * (ACT_ROWS + 1);

function storageAvailable(): boolean {
  try {
    return typeof window !== 'undefined' && Boolean(window.localStorage);
  } catch {
    return false;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

function isNonNegInt(value: unknown, max = Number.MAX_SAFE_INTEGER): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= max;
}

function isOneOf<T extends string>(value: unknown, list: readonly T[]): value is T {
  return typeof value === 'string' && (list as readonly string[]).includes(value);
}

function nonNegativeInt(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.floor(value) : fallback;
}

function isSpeciesId(value: unknown): value is string {
  return typeof value === 'string' && Boolean(MONSTERS[value]);
}

function isRecruitableWild(id: string): boolean {
  const def = MONSTERS[id];
  return Boolean(def && def.role === 'wild' && def.recruitable);
}

function isCardId(value: unknown): value is string {
  return typeof value === 'string' && Boolean(CARDS[value]);
}

function isRelicId(value: unknown): value is string {
  return typeof value === 'string' && Boolean(RELICS[value]);
}

function isEventId(value: unknown): value is string {
  return typeof value === 'string' && EVENTS.some((event) => event.id === value);
}

/* ----------------------------- Meta ------------------------------- */

export function createDefaultMeta(): MetaState {
  return {
    unlockedStarters: [...DEFAULT_STARTERS],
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
    oathRecords: {},
    seedRecords: {},
    runHistory: [],
    bestSummitFloor: 0,
  };
}

function readRecord(raw: unknown): StarterRecord {
  const record = isRecord(raw) ? raw : {};
  return {
    runs: nonNegativeInt(record.runs),
    wins: nonNegativeInt(record.wins),
    bestScore: nonNegativeInt(record.bestScore),
    bestFloor: nonNegativeInt(record.bestFloor),
  };
}

function normalizeRunLogEntry(raw: unknown): RunLogEntry | null {
  if (!isRecord(raw)) return null;
  if (!isNonEmptyString(raw.id) || !isFiniteNumber(raw.finishedAt) || raw.finishedAt < 0) return null;
  if (typeof raw.starterId !== 'string' || !STARTER_IDS.includes(raw.starterId)) return null;
  if (!isValidSeed(raw.seed)) return null;
  if (!isNonNegInt(raw.oath, MAX_OATH)) return null;
  if (typeof raw.isDaily !== 'boolean' || typeof raw.won !== 'boolean') return null;
  const maxFloor = (MAX_SUMMIT_LEG + 1) * (ACT_ROWS + 1);
  if (!isNonNegInt(raw.floor, maxFloor) || !isNonNegInt(raw.score) || !isNonNegInt(raw.caught)) return null;
  if (!isNonNegInt(raw.summitLeg, MAX_SUMMIT_LEG)) return null;
  const relics = Array.isArray(raw.relics) ? Array.from(new Set(raw.relics.filter(isRelicId))) : [];
  const party = Array.isArray(raw.party) ? Array.from(new Set(raw.party.filter(isSpeciesId))) : [];
  if (party.length === 0) return null;
  const entry: RunLogEntry = {
    id: raw.id,
    finishedAt: raw.finishedAt,
    starterId: raw.starterId,
    seed: raw.seed,
    oath: raw.oath,
    isDaily: raw.isDaily,
    won: raw.won,
    floor: raw.floor,
    score: raw.score,
    caught: raw.caught,
    relics,
    party,
    summitLeg: raw.summitLeg,
  };
  if (raw.isDaily && typeof raw.dailyDate === 'string' && DATE_KEY_PATTERN.test(raw.dailyDate)) {
    entry.dailyDate = raw.dailyDate;
  }
  return entry;
}

/**
 * Turn partial, old-version, or imported meta data into a complete MetaState.
 * Missing or damaged fields fall back to safe defaults, so v1 and v2 saves upgrade
 * without losing records.
 */
export function normalizeMeta(value: unknown): MetaState {
  const base = createDefaultMeta();
  if (!isRecord(value)) return base;

  const unlocked = Array.isArray(value.unlockedStarters)
    ? value.unlockedStarters.filter((id): id is string => typeof id === 'string' && STARTER_IDS.includes(id))
    : [];
  const unlockedStarters = Array.from(new Set([...DEFAULT_STARTERS, ...unlocked]));

  const speciesList = (raw: unknown): string[] => {
    if (!Array.isArray(raw)) return [];
    return Array.from(new Set(raw.filter(isSpeciesId)));
  };

  const caughtList = speciesList(value.caughtSpecies).filter(isRecruitableWild);
  const seenSpecies = Array.from(new Set([...speciesList(value.seenSpecies), ...caughtList]));
  const caughtSpecies = caughtList;

  const starterRecords: Record<string, StarterRecord> = {};
  if (isRecord(value.starterRecords)) {
    for (const id of STARTER_IDS) {
      const raw = value.starterRecords[id];
      if (!isRecord(raw)) continue;
      starterRecords[id] = readRecord(raw);
    }
  }

  const oathRecords: Record<string, OathRecord> = {};
  if (isRecord(value.oathRecords)) {
    for (let rank = 0; rank <= MAX_OATH; rank += 1) {
      const raw = value.oathRecords[String(rank)];
      if (!isRecord(raw)) continue;
      oathRecords[String(rank)] = readRecord(raw);
    }
  }

  const seedRecords: Record<string, SeedRecord> = {};
  if (isRecord(value.seedRecords)) {
    const maxFloor = (MAX_SUMMIT_LEG + 1) * (ACT_ROWS + 1);
    for (const [key, raw] of Object.entries(value.seedRecords)) {
      if (!/^\d+$/.test(key) || !isRecord(raw)) continue;
      const seed = Number(key);
      if (!isValidSeed(seed)) continue;
      if (typeof raw.starterId !== 'string' || !STARTER_IDS.includes(raw.starterId)) continue;
      seedRecords[String(seed)] = {
        seed,
        starterId: raw.starterId,
        oath: Math.max(0, Math.min(MAX_OATH, nonNegativeInt(raw.oath))),
        score: nonNegativeInt(raw.score),
        floor: Math.min(maxFloor, nonNegativeInt(raw.floor)),
        won: Boolean(raw.won),
        at: nonNegativeInt(raw.at),
      };
    }
    const ranked = Object.entries(seedRecords).sort((a, b) => b[1].at - a[1].at);
    for (const [key] of ranked.slice(SEED_RECORD_LIMIT)) delete seedRecords[key];
  }

  const runHistory: RunLogEntry[] = [];
  if (Array.isArray(value.runHistory)) {
    const seenIds = new Set<string>();
    const entries = value.runHistory
      .map(normalizeRunLogEntry)
      .filter((entry): entry is RunLogEntry => entry !== null)
      .sort((a, b) => b.finishedAt - a.finishedAt);
    for (const entry of entries) {
      if (seenIds.has(entry.id)) continue;
      seenIds.add(entry.id);
      runHistory.push(entry);
      if (runHistory.length >= RUN_HISTORY_LIMIT) break;
    }
  }

  const dailyResults: Record<string, DailyResult> = {};
  if (isRecord(value.dailyResults)) {
    for (const [key, raw] of Object.entries(value.dailyResults)) {
      if (!DATE_KEY_PATTERN.test(key) || !isRecord(raw)) continue;
      const starterId =
        typeof raw.starterId === 'string' && STARTER_IDS.includes(raw.starterId) ? raw.starterId : base.lastStarterId;
      dailyResults[key] = {
        date: key,
        starterId,
        score: nonNegativeInt(raw.score),
        floor: nonNegativeInt(raw.floor),
        won: Boolean(raw.won),
      };
    }
    const dateKeys = Object.keys(dailyResults).sort();
    while (dateKeys.length > DAILY_HISTORY_LIMIT) {
      const oldest = dateKeys.shift();
      if (oldest) delete dailyResults[oldest];
    }
  }

  const lastStarterId =
    typeof value.lastStarterId === 'string' && STARTER_IDS.includes(value.lastStarterId)
      ? value.lastStarterId
      : base.lastStarterId;

  const oathUnlocked = Math.max(0, Math.min(MAX_OATH, nonNegativeInt(value.oathUnlocked)));

  return {
    unlockedStarters,
    bestScore: nonNegativeInt(value.bestScore, base.bestScore),
    runsPlayed: nonNegativeInt(value.runsPlayed, base.runsPlayed),
    runsWon: nonNegativeInt(value.runsWon, base.runsWon),
    highestFloor: nonNegativeInt(value.highestFloor, base.highestFloor),
    totalCaught: nonNegativeInt(value.totalCaught, base.totalCaught),
    lastStarterId,
    muted: Boolean(value.muted),
    seenSpecies,
    caughtSpecies,
    starterRecords,
    oathUnlocked,
    dailyResults,
    oathRecords,
    seedRecords,
    runHistory,
    bestSummitFloor: nonNegativeInt(value.bestSummitFloor, base.bestSummitFloor),
  };
}

export function loadMeta(): MetaState {
  if (!storageAvailable()) return createDefaultMeta();
  try {
    const raw = window.localStorage.getItem(META_KEY);
    if (!raw) return createDefaultMeta();
    return normalizeMeta(JSON.parse(raw));
  } catch {
    return createDefaultMeta();
  }
}

export function saveMeta(meta: MetaState): void {
  if (!storageAvailable()) return;
  try {
    window.localStorage.setItem(META_KEY, JSON.stringify(meta));
  } catch {
    /* Storage may be full or blocked (private mode). The game still works in memory. */
  }
}

/* ------------------------- Run shape checks ----------------------- */

interface ValidMapNode extends Record<string, unknown> {
  id: string;
  row: number;
  col: number;
  type: NodeType;
  next: string[];
  prev: string[];
}

interface ValidMap extends Record<string, unknown> {
  rows: ValidMapNode[][];
  nodes: Record<string, ValidMapNode>;
  bossId: string;
}

function isCardInstance(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return isNonEmptyString(value.uid) && isCardId(value.cardId) && typeof value.upgraded === 'boolean';
}

function isCardList(value: unknown): value is unknown[] {
  return Array.isArray(value) && value.every(isCardInstance);
}

function isMonsterInstance(value: unknown): boolean {
  if (!isRecord(value)) return false;
  if (!isNonEmptyString(value.uid) || !isSpeciesId(value.speciesId)) return false;
  if (!isFiniteNumber(value.hp) || !isFiniteNumber(value.maxHp)) return false;
  return value.maxHp > 0 && value.hp >= 0 && value.hp <= value.maxHp;
}

function isStatusRecord(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return STATUS_FIELDS.every((field) => isFiniteNumber(value[field]));
}

function isMapNode(value: unknown): value is ValidMapNode {
  if (!isRecord(value)) return false;
  if (!isNonEmptyString(value.id) || !isNonNegInt(value.row) || !isNonNegInt(value.col)) return false;
  if (!isOneOf(value.type, NODE_TYPES)) return false;
  return (
    Array.isArray(value.next) &&
    value.next.every((id) => typeof id === 'string') &&
    Array.isArray(value.prev) &&
    value.prev.every((id) => typeof id === 'string')
  );
}

function isMap(value: unknown): value is ValidMap {
  if (!isRecord(value) || !Array.isArray(value.rows) || !isRecord(value.nodes)) return false;
  if (value.rows.length !== ACT_ROWS + 1 || typeof value.bossId !== 'string') return false;

  const nodes: Record<string, ValidMapNode> = {};
  for (const [id, raw] of Object.entries(value.nodes)) {
    if (!isMapNode(raw) || raw.id !== id) return false;
    nodes[id] = raw;
  }

  const rows: ValidMapNode[][] = [];
  for (let r = 0; r < value.rows.length; r += 1) {
    const rawRow = value.rows[r];
    if (!Array.isArray(rawRow) || rawRow.length === 0) return false;
    const row: ValidMapNode[] = [];
    for (const rawNode of rawRow) {
      if (!isMapNode(rawNode) || rawNode.row !== r) return false;
      const stored = nodes[rawNode.id];
      if (!stored || stored.type !== rawNode.type || stored.row !== r || stored.col !== rawNode.col) return false;
      row.push(rawNode);
    }
    rows.push(row);
  }

  if (!nodes[value.bossId]) return false;
  for (const node of Object.values(nodes)) {
    for (const id of [...node.next, ...node.prev]) {
      if (!nodes[id]) return false;
    }
  }
  return true;
}

function isValidPath(value: unknown, map: ValidMap): value is string[] {
  if (!Array.isArray(value) || value.length > ACT_ROWS + 1) return false;
  const firstRow = new Set(map.rows[0].map((node) => node.id));
  const seen = new Set<string>();
  let previousId: string | null = null;
  for (const id of value) {
    if (typeof id !== 'string' || seen.has(id) || !map.nodes[id]) return false;
    if (previousId === null) {
      if (!firstRow.has(id)) return false;
    } else if (!map.nodes[previousId].next.includes(id)) {
      return false;
    }
    seen.add(id);
    previousId = id;
  }
  return true;
}

function isBattle(value: unknown, partyUids: Set<string>, map: ValidMap): boolean {
  if (!isRecord(value)) return false;
  if (!isOneOf(value.kind, BATTLE_KINDS)) return false;
  if (!isNonEmptyString(value.nodeId) || !map.nodes[value.nodeId]) return false;
  if (!isNonNegInt(value.floorRow, MAX_BATTLE_FLOOR_ROW)) return false;
  if (!isNonEmptyString(value.activeUid) || !partyUids.has(value.activeUid)) return false;
  if (!isRecord(value.partyStatus)) return false;
  for (const [uid, status] of Object.entries(value.partyStatus)) {
    if (!partyUids.has(uid) || !isStatusRecord(status)) return false;
  }
  if (!isStatusRecord(value.partyStatus[value.activeUid])) return false;
  if (!isFiniteNumber(value.energy) || value.energy < 0) return false;
  if (!isFiniteNumber(value.maxEnergy) || value.maxEnergy < 0) return false;
  if (!isNonNegInt(value.turn) || value.turn < 1) return false;
  if (!isCardList(value.drawPile) || !isCardList(value.hand) || !isCardList(value.discardPile) || !isCardList(value.exhaustPile)) {
    return false;
  }
  if (!isFiniteNumber(value.cardsPlayed) || !isFiniteNumber(value.attacksPlayed)) return false;
  if (typeof value.captured !== 'boolean' || !isOneOf(value.phase, BATTLE_PHASES)) return false;

  const enemy = value.enemy;
  if (!isRecord(enemy) || !isSpeciesId(enemy.speciesId) || !isOneOf(enemy.kind, BATTLE_KINDS)) return false;
  if (enemy.trainerName !== undefined && typeof enemy.trainerName !== 'string') return false;
  if (!isFiniteNumber(enemy.hp) || !isFiniteNumber(enemy.maxHp) || enemy.maxHp <= 0 || enemy.hp < 0 || enemy.hp > enemy.maxHp) {
    return false;
  }
  if (!isNonNegInt(enemy.patternIndex) || typeof enemy.enraged !== 'boolean' || !isNonNegInt(enemy.floorRow, MAX_BATTLE_FLOOR_ROW)) {
    return false;
  }
  return isStatusRecord(enemy);
}

function isReward(value: unknown, map: ValidMap): boolean {
  if (!isRecord(value)) return false;
  if (!isNonEmptyString(value.nodeId) || !map.nodes[value.nodeId]) return false;
  if (!isOneOf(value.nodeType, NODE_TYPES)) return false;
  if (!isFiniteNumber(value.gold) || value.gold < 0) return false;
  if (!Array.isArray(value.cardChoices) || !value.cardChoices.every(isCardId)) return false;
  if (value.relicId !== undefined && !isRelicId(value.relicId)) return false;
  if (value.healed !== undefined && (!isFiniteNumber(value.healed) || value.healed < 0)) return false;
  if (value.caught !== undefined) {
    const caught = value.caught;
    if (!isRecord(caught) || !isSpeciesId(caught.speciesId) || typeof caught.name !== 'string' || typeof caught.joinedParty !== 'boolean') {
      return false;
    }
  }
  if (typeof value.cardChoiceMade !== 'boolean') return false;
  if (value.chosenCardId !== null) {
    if (!isCardId(value.chosenCardId) || !(value.cardChoices as unknown[]).includes(value.chosenCardId)) return false;
  }
  return true;
}

function isShopStock(value: unknown, map: ValidMap, expectedNodeId?: string): boolean {
  if (!isRecord(value)) return false;
  if (!isNonEmptyString(value.nodeId) || !map.nodes[value.nodeId]) return false;
  if (expectedNodeId !== undefined && value.nodeId !== expectedNodeId) return false;
  if (map.nodes[value.nodeId].type !== 'shop') return false;
  if (!Array.isArray(value.relicIds) || !value.relicIds.every(isRelicId)) return false;
  if (!Array.isArray(value.cardIds) || !value.cardIds.every(isCardId)) return false;
  if (!Array.isArray(value.soldRelics) || !value.soldRelics.every((id) => isRelicId(id) && (value.relicIds as unknown[]).includes(id))) {
    return false;
  }
  if (!Array.isArray(value.soldCards) || !value.soldCards.every((id) => isCardId(id) && (value.cardIds as unknown[]).includes(id))) {
    return false;
  }
  if (!isFiniteNumber(value.removeCost) || value.removeCost < 0) return false;
  return typeof value.removeUsed === 'boolean';
}

function isEventVisit(value: unknown): boolean {
  if (!isRecord(value) || !isEventId(value.eventId) || typeof value.resolved !== 'boolean') return false;
  if (value.chosenOptionId !== undefined && typeof value.chosenOptionId !== 'string') return false;
  if (value.resultText !== undefined && typeof value.resultText !== 'string') return false;
  if (value.resolved) {
    const def = EVENTS.find((event) => event.id === value.eventId);
    if (!def || typeof value.chosenOptionId !== 'string' || !def.options.some((option) => option.id === value.chosenOptionId)) {
      return false;
    }
  }
  return true;
}

/** Full validation of an upgraded run so an imported or corrupt save cannot crash the UI. */
function validateRun(run: Record<string, unknown>): boolean {
  if (!isNonEmptyString(run.id) || !isNonEmptyString(run.phase)) return false;
  if (!isOneOf(run.phase, [...ACTIVE_PHASES, 'won', 'lost'])) return false;
  if (typeof run.starterId !== 'string' || !STARTER_IDS.includes(run.starterId)) return false;
  if (!isValidSeed(run.seed)) return false;
  if (typeof run.rngState !== 'number' || !Number.isInteger(run.rngState) || Math.abs(run.rngState) > 0xffffffff) return false;
  if (!isNonNegInt(run.summitLeg, MAX_SUMMIT_LEG)) return false;
  if (!isNonNegInt(run.gold)) return false;
  if (!isNonNegInt(run.totalCaught) || !isNonNegInt(run.battlesWon) || !isNonNegInt(run.goldEarned)) return false;
  if (
    run.summitBankedCaught !== undefined &&
    (!isNonNegInt(run.summitBankedCaught) || run.summitBankedCaught > (run.totalCaught as number))
  ) {
    return false;
  }
  if (!isFiniteNumber(run.startedAt) || (run.endedAt !== undefined && !isFiniteNumber(run.endedAt))) return false;
  if (typeof run.resultRecorded !== 'boolean') return false;
  if (!isNonNegInt(run.nextUid) || run.nextUid < 1) return false;
  if (run.score !== undefined && !isFiniteNumber(run.score)) return false;
  if (run.defeatReason !== undefined && typeof run.defeatReason !== 'string') return false;
  if (run.newOath !== undefined && !isNonNegInt(run.newOath, MAX_OATH)) return false;
  if (run.unlocks !== undefined && (!Array.isArray(run.unlocks) || !run.unlocks.every((id) => typeof id === 'string'))) return false;

  /* Party, reserve, deck, relics */
  if (!Array.isArray(run.party) || run.party.length === 0 || !run.party.every(isMonsterInstance)) return false;
  if (!Array.isArray(run.reserve) || !run.reserve.every(isMonsterInstance)) return false;
  if (!Array.isArray(run.deck) || run.deck.length === 0 || !run.deck.every(isCardInstance)) return false;
  if (!Array.isArray(run.relics) || !run.relics.every(isRelicId)) return false;
  if (new Set(run.relics as string[]).size !== run.relics.length) return false;
  if (new Set((run.deck as Array<{ uid: string }>).map((card) => card.uid)).size !== run.deck.length) return false;
  const monsterUids = new Set(([...(run.party as Array<{ uid: string }>), ...(run.reserve as Array<{ uid: string }>)]).map((m) => m.uid));
  if (monsterUids.size !== run.party.length + run.reserve.length) return false;
  const partyUids = new Set((run.party as Array<{ uid: string }>).map((m) => m.uid));

  /* Species journals and events seen */
  if (!Array.isArray(run.seenSpecies) || !run.seenSpecies.every(isSpeciesId)) return false;
  if (!Array.isArray(run.caughtSpecies) || !run.caughtSpecies.every((id) => isSpeciesId(id) && isRecruitableWild(id))) return false;
  if (!Array.isArray(run.seenEventIds) || !run.seenEventIds.every(isEventId)) return false;
  if (!isRecord(run.eventChoices)) return false;
  for (const [eventId, optionId] of Object.entries(run.eventChoices)) {
    if (typeof optionId !== 'string') return false;
    const eventDef = EVENTS.find((event) => event.id === eventId);
    if (!eventDef || !eventDef.options.some((option) => option.id === optionId)) return false;
  }

  /* Map, path and current node */
  if (!isMap(run.map)) return false;
  const map = run.map;
  if (!isValidPath(run.path, map)) return false;
  if (run.currentNodeId !== null && (typeof run.currentNodeId !== 'string' || !map.nodes[run.currentNodeId])) return false;

  /* Shops */
  if (!isRecord(run.shops)) return false;
  for (const [nodeId, stock] of Object.entries(run.shops)) {
    if (!isShopStock(stock, map, nodeId)) return false;
  }

  /* Phase-specific and optional nested state */
  if (run.battle !== null && run.battle !== undefined && !isBattle(run.battle, partyUids, map)) return false;
  if (run.reward !== null && run.reward !== undefined && !isReward(run.reward, map)) return false;
  if (run.shop !== null && run.shop !== undefined && !isShopStock(run.shop, map)) return false;
  if (run.eventVisit !== null && run.eventVisit !== undefined && !isEventVisit(run.eventVisit)) return false;
  if (run.phase === 'battle' && !isRecord(run.battle)) return false;
  if (run.phase === 'reward' && !isRecord(run.reward)) return false;
  if (run.phase === 'shop' && !isRecord(run.shop)) return false;
  if (run.phase === 'event' && !isRecord(run.eventVisit)) return false;

  return true;
}

/* ------------------------------ Run ------------------------------- */

/**
 * Validate a saved run and upgrade older versions to SAVE_VERSION.
 * Returns null when the data is damaged or from a newer version.
 *
 * v1 → v2 adds: oath, isDaily, rngState, seenSpecies, caughtSpecies.
 * v2 → v3 adds: summitLeg (0), eventChoices ({}).
 */
export function migrateRun(value: unknown): RunState | null {
  if (!isRecord(value)) return null;
  const version = value.version;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1 || version > SAVE_VERSION) return null;

  const run: Record<string, unknown> = structuredClone(value);

  if (version === 1) {
    // v1 seeds were uint32 values. Keep any valid 7-character seed code as is.
    if (typeof run.seed === 'number') run.seed = isValidSeed(run.seed) ? run.seed : run.seed >>> 0;
    const seed = typeof run.seed === 'number' && Number.isFinite(run.seed) ? run.seed : 0;
    run.oath = 0;
    run.isDaily = false;
    run.rngState = mixSeed((seed ^ 0xa5a5a5a5) >>> 0);

    const seen = new Set<string>();
    const caught = new Set<string>();
    if (isRecord(run.battle) && isRecord(run.battle.enemy) && isSpeciesId(run.battle.enemy.speciesId)) {
      seen.add(run.battle.enemy.speciesId);
    }
    const collect = (list: unknown): void => {
      if (!Array.isArray(list)) return;
      for (const member of list) {
        if (!isRecord(member) || typeof member.speciesId !== 'string') continue;
        const def = MONSTERS[member.speciesId];
        if (!def || def.role === 'starter') continue;
        seen.add(def.id);
        if (def.role === 'wild' && def.recruitable) caught.add(def.id);
      }
    };
    collect(run.party);
    collect(run.reserve);
    run.seenSpecies = Array.from(seen);
    run.caughtSpecies = Array.from(caught);
    run.version = 2;
  }

  // Backfill fields added in v2, in case a hand-edited or partial save omits them.
  if (typeof run.oath !== 'number' || !Number.isFinite(run.oath)) run.oath = 0;
  run.oath = Math.max(0, Math.min(MAX_OATH, Math.floor(run.oath as number)));
  if (typeof run.isDaily !== 'boolean') run.isDaily = false;
  if (run.dailyDate !== undefined && (typeof run.dailyDate !== 'string' || !DATE_KEY_PATTERN.test(run.dailyDate))) {
    delete run.dailyDate;
  }
  if (run.isDaily && typeof run.dailyDate !== 'string') run.isDaily = false;
  if (typeof run.rngState !== 'number' || !Number.isFinite(run.rngState) || !Number.isInteger(run.rngState)) {
    const seed = typeof run.seed === 'number' && Number.isFinite(run.seed) ? run.seed : 0;
    run.rngState = mixSeed((seed ^ 0xa5a5a5a5) >>> 0);
  }
  const cleanSpecies = (raw: unknown): string[] =>
    Array.isArray(raw) ? Array.from(new Set(raw.filter(isSpeciesId))) : [];
  run.seenSpecies = cleanSpecies(run.seenSpecies);
  run.caughtSpecies = cleanSpecies(run.caughtSpecies).filter(isRecruitableWild);
  run.seenEventIds = Array.isArray(run.seenEventIds) ? Array.from(new Set(run.seenEventIds.filter(isEventId))) : [];
  if (typeof run.gold === 'number' && Number.isFinite(run.gold)) run.gold = Math.max(0, Math.floor(run.gold));

  // v2 → v3: Summit floor counter and earlier event choices. Newer saves must already have them.
  if (version < 3) {
    if (run.summitLeg === undefined) run.summitLeg = 0;
    if (run.eventChoices === undefined) run.eventChoices = {};
    run.version = 3;
  }

  if (!validateRun(run)) return null;

  run.version = SAVE_VERSION;
  return run as unknown as RunState;
}

/** True when a run has the full shape the game needs, including valid ids. */
export function isValidRun(value: unknown): value is RunState {
  return migrateRun(value) !== null;
}

export function loadRun(): RunState | null {
  if (!storageAvailable()) return null;
  try {
    const raw = window.localStorage.getItem(RUN_KEY);
    if (!raw) return null;
    return migrateRun(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveRun(run: RunState | null): void {
  if (!storageAvailable()) return;
  try {
    if (!run) {
      window.localStorage.removeItem(RUN_KEY);
      return;
    }
    window.localStorage.setItem(RUN_KEY, JSON.stringify(run));
  } catch {
    /* Ignore quota / privacy errors. */
  }
}

export function clearRun(): void {
  if (!storageAvailable()) return;
  try {
    window.localStorage.removeItem(RUN_KEY);
  } catch {
    /* ignore */
  }
}

export function clearAllSaves(): void {
  if (!storageAvailable()) return;
  try {
    window.localStorage.removeItem(RUN_KEY);
    window.localStorage.removeItem(META_KEY);
  } catch {
    /* ignore */
  }
}

/* ------------------------ Export / import ------------------------- */

export interface SaveExportFile {
  format: typeof SAVE_EXPORT_FORMAT;
  version: number;
  exportedAt: string;
  meta: MetaState;
  run: RunState | null;
}

/** One text code that holds meta records and the active climb (if any). */
export function exportSaveText(meta: MetaState, run: RunState | null): string {
  const activeRun = run && run.phase !== 'won' && run.phase !== 'lost' ? migrateRun(run) : null;
  const payload: SaveExportFile = {
    format: SAVE_EXPORT_FORMAT,
    version: SAVE_VERSION,
    exportedAt: new Date().toISOString(),
    meta: normalizeMeta(meta),
    run: activeRun,
  };
  return JSON.stringify(payload);
}

export type ImportedSaveResult =
  | { ok: true; meta: MetaState; run: RunState | null }
  | { ok: false; error: string };

/** Parse a pasted save code or uploaded save file. Never throws. */
export function parseImportedSave(raw: string): ImportedSaveResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw.trim());
  } catch {
    return { ok: false, error: 'This is not a Wildkin save code. Paste the full code or choose a save file.' };
  }
  if (!isRecord(parsed) || parsed.format !== SAVE_EXPORT_FORMAT) {
    return { ok: false, error: 'This is not a Wildkin save file.' };
  }
  if (typeof parsed.version !== 'number' || parsed.version < 1 || parsed.version > SAVE_VERSION) {
    return { ok: false, error: 'This save comes from a different version of Wildkin and cannot be restored here.' };
  }
  if (!isRecord(parsed.meta)) {
    return { ok: false, error: 'This save file is missing its records.' };
  }

  let run: RunState | null = null;
  if (parsed.run !== null && parsed.run !== undefined) {
    const migrated = migrateRun(parsed.run);
    if (!migrated) {
      return { ok: false, error: 'The active climb in this save is damaged and cannot be restored.' };
    }
    run = migrated.phase === 'won' || migrated.phase === 'lost' ? null : migrated;
  }

  return { ok: true, meta: normalizeMeta(parsed.meta), run };
}
