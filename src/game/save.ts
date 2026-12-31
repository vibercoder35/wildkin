import { CARDS } from '../data/cards';
import { EVENTS } from '../data/events';
import { BOSS_IDS, MONSTERS, STARTER_IDS } from '../data/monsters';
import { FORGED_RELIC_IDS, RELICS } from '../data/relics';
import { mixSeed } from './rng';
import { isValidSeed } from './seed';
import { getBossSpeciesForSeed, summitMapSeed } from './map';
import { getSummitBoon } from './summit';
import { getSummitModifierForLeg, isSummitModifierId } from './summitModifiers';
import { MAX_BATTLE_LOG } from './battleLog';
import { DAILY_HISTORY_LIMIT, RUN_HISTORY_LIMIT, SEED_RECORD_LIMIT, dateKeyToMs } from './records';
import { MILESTONE_IDS } from './milestones';
import { MAX_BOND_LEVEL, isBondableSpecies } from './progression';
import { RUN_STAT_MAX, sanitizeRunStats } from './runStats';
import {
  RECAP_DETAIL_MAX,
  RECAP_MAX_DECK,
  RECAP_MAX_ROUTE,
  RECAP_MAX_TURN_ENTRIES,
  RECAP_MAX_TURNS,
  RECAP_TEXT_MAX,
} from './runRecap';
import { REQUEST_IDS, getRequestDef } from './requests';
import { TIP_IDS } from './tips';
import { PACT_IDS } from './pacts';
import type {
  DailyResult,
  GameSettings,
  MetaState,
  NodeType,
  OathRecord,
  RunLogEntry,
  RunRecap,
  RunRecapDeckCard,
  RunRecapTurn,
  RunRecapTurnEntry,
  RunState,
  SeedRecord,
  StarterRecord,
} from './types';
import {
  ACTIVE_RUN_KEY,
  ACT_ROWS,
  MAX_FORGE_USES,
  MAX_OATH,
  MAX_PACTS,
  MAX_RUN_SLOTS,
  MAX_SUMMIT_LEG,
  META_KEY,
  RUNS_KEY,
  RUN_KEY,
  SAVE_VERSION,
} from './types';

/** Format marker for save files and save codes. */
export const SAVE_EXPORT_FORMAT = 'wildkin-save';

const DEFAULT_STARTERS = ['emberkit', 'tidepaw', 'mossling'];
const ACTIVE_PHASES = ['map', 'battle', 'victory', 'reward', 'rest', 'shop', 'event', 'landmark', 'summit_stop'];
const NODE_TYPES: readonly NodeType[] = ['wild', 'elite', 'rest', 'shop', 'event', 'boss', 'gatekeeper', 'nest', 'well', 'shrine', 'cache'];
const LANDMARK_KINDS = ['nest', 'well', 'shrine'] as const;
const BATTLE_KINDS = ['wild', 'elite', 'boss'] as const;
const BATTLE_PHASES = ['player', 'enemy', 'won', 'lost'] as const;
const STATUS_FIELDS = ['block', 'burn', 'weak', 'vulnerable', 'strength'] as const;
const BATTLE_LOG_KINDS = ['card', 'enemy', 'damage', 'block', 'heal', 'status', 'switch', 'system'] as const;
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

function isValidDateKey(value: unknown): value is string {
  return typeof value === 'string' && dateKeyToMs(value) !== null;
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

function isRequestDefId(value: unknown): value is string {
  return typeof value === 'string' && REQUEST_IDS.includes(value);
}

function isMilestoneId(value: unknown): value is string {
  return typeof value === 'string' && MILESTONE_IDS.includes(value);
}

function isTipId(value: unknown): value is string {
  return typeof value === 'string' && (TIP_IDS as readonly string[]).includes(value);
}

function isBondMap(value: unknown): boolean {
  if (!isRecord(value)) return false;
  for (const [speciesId, amount] of Object.entries(value)) {
    if (!isSpeciesId(speciesId) || !isNonNegInt(amount)) return false;
  }
  return true;
}

/** Climb report stats: three counters plus total damage per card id. */
function isRunStats(value: unknown): boolean {
  if (!isRecord(value)) return false;
  if (
    !isNonNegInt(value.damageDealt, RUN_STAT_MAX) ||
    !isNonNegInt(value.cardsPlayed, RUN_STAT_MAX) ||
    !isNonNegInt(value.bondEarned, RUN_STAT_MAX)
  ) {
    return false;
  }
  if (!isRecord(value.cardDamage)) return false;
  for (const [cardId, amount] of Object.entries(value.cardDamage)) {
    if (!isCardId(cardId) || !isNonNegInt(amount, RUN_STAT_MAX)) return false;
  }
  if (value.damageTaken !== undefined && !isNonNegInt(value.damageTaken, RUN_STAT_MAX)) return false;
  if (value.biggestHitTaken !== undefined && value.biggestHitTaken !== null) {
    const hit = value.biggestHitTaken;
    if (!isRecord(hit) || !isNonNegInt(hit.amount, RUN_STAT_MAX) || typeof hit.source !== 'string' || hit.source.length > 80) {
      return false;
    }
  }
  return true;
}

function isBondLevelUps(value: unknown): boolean {
  if (!Array.isArray(value)) return false;
  return value.every((item) => {
    if (!isRecord(item) || !isSpeciesId(item.speciesId)) return false;
    if (!isNonNegInt(item.fromLevel, MAX_BOND_LEVEL) || !isNonNegInt(item.toLevel, MAX_BOND_LEVEL)) return false;
    return item.toLevel > item.fromLevel;
  });
}

function isRequestResultSummary(value: unknown): boolean {
  if (!isRecord(value) || !isRequestDefId(value.defId) || !isSpeciesId(value.speciesId)) return false;
  const def = getRequestDef(value.defId);
  if (!def || def.speciesId !== value.speciesId) return false;
  return typeof value.title === 'string' && typeof value.rewardText === 'string';
}

function isRequestState(value: unknown): boolean {
  if (!isRecord(value)) return false;
  if (value.active !== null) {
    const active = value.active;
    if (!isRecord(active) || !isRequestDefId(active.defId) || !isSpeciesId(active.speciesId)) return false;
    const def = getRequestDef(active.defId);
    if (!def || def.speciesId !== active.speciesId) return false;
    if (!isNonNegInt(active.progress) || !isNonNegInt(active.target) || active.target < 1) return false;
    if (active.progress > active.target || active.target !== def.target) return false;
    if (active.ready !== undefined && typeof active.ready !== 'boolean') return false;
  }
  if (!Array.isArray(value.completed) || !value.completed.every(isRequestDefId)) return false;
  if (new Set(value.completed as string[]).size !== value.completed.length) return false;
  if (value.active && isRecord(value.active) && (value.completed as string[]).includes(value.active.defId as string)) {
    return false;
  }
  if (value.lastResult !== null && value.lastResult !== undefined && !isRequestResultSummary(value.lastResult)) {
    return false;
  }
  return true;
}

function isBattleLog(value: unknown): boolean {
  if (value === undefined) return true;
  if (!Array.isArray(value) || value.length > MAX_BATTLE_LOG) return false;
  let previousId = -1;
  for (const item of value) {
    if (!isRecord(item)) return false;
    if (!isNonNegInt(item.id) || item.id <= previousId || !isNonNegInt(item.turn)) return false;
    if (!isOneOf(item.kind, BATTLE_LOG_KINDS) || !isNonEmptyString(item.text)) return false;
    if (item.detail !== undefined && typeof item.detail !== 'string') return false;
    previousId = item.id;
  }
  return true;
}

/* ----------------------------- Meta ------------------------------- */

export const DEFAULT_SETTINGS: GameSettings = {
  battleSpeed: 'normal',
  largeText: false,
  reducedMotion: false,
  volume: 0.75,
  musicEnabled: true,
  musicVolume: 0.45,
  highContrast: false,
  tipsEnabled: true,
};

export function normalizeSettings(raw: unknown): GameSettings {
  const record = isRecord(raw) ? raw : {};
  const speed = record.battleSpeed;
  const volume = typeof record.volume === 'number' && Number.isFinite(record.volume) ? Math.max(0, Math.min(1, record.volume)) : DEFAULT_SETTINGS.volume;
  const musicVolume =
    typeof record.musicVolume === 'number' && Number.isFinite(record.musicVolume)
      ? Math.max(0, Math.min(1, record.musicVolume))
      : DEFAULT_SETTINGS.musicVolume;
  return {
    battleSpeed: speed === 'fast' || speed === 'instant' || speed === 'normal' ? speed : DEFAULT_SETTINGS.battleSpeed,
    largeText: Boolean(record.largeText),
    reducedMotion: Boolean(record.reducedMotion),
    volume,
    musicEnabled: typeof record.musicEnabled === 'boolean' ? record.musicEnabled : DEFAULT_SETTINGS.musicEnabled,
    musicVolume,
    highContrast: typeof record.highContrast === 'boolean' ? record.highContrast : DEFAULT_SETTINGS.highContrast,
    tipsEnabled: typeof record.tipsEnabled === 'boolean' ? record.tipsEnabled : DEFAULT_SETTINGS.tipsEnabled,
  };
}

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
    scoredCaughtSpecies: [],
    starterRecords: {},
    oathUnlocked: 0,
    dailyResults: {},
    oathRecords: {},
    seedRecords: {},
    runHistory: [],
    bestSummitFloor: 0,
    settings: { ...DEFAULT_SETTINGS },
    tutorialDone: false,
    seenTips: [],
    milestones: {},
    bonds: {},
    seenCards: [],
    seenRelics: [],
    dailyAttempts: {},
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

function normalizeRunRecapTurns(raw: unknown): RunRecapTurn[] {
  if (!Array.isArray(raw)) return [];
  const turns: RunRecapTurn[] = [];
  let keptEntries = 0;
  for (const item of raw) {
    if (turns.length >= RECAP_MAX_TURNS) break;
    if (!isRecord(item) || !isNonNegInt(item.turn, 1_000_000) || !Array.isArray(item.entries)) continue;
    const entries: RunRecapTurnEntry[] = [];
    for (const entry of item.entries) {
      if (keptEntries >= RECAP_MAX_TURN_ENTRIES) break;
      if (!isRecord(entry)) continue;
      if (typeof entry.kind !== 'string' || !isOneOf(entry.kind, BATTLE_LOG_KINDS)) continue;
      if (typeof entry.text !== 'string') continue;
      const text = entry.text.trim().slice(0, RECAP_TEXT_MAX);
      if (!text) continue;
      const turnEntry: RunRecapTurnEntry = { kind: entry.kind, text };
      if (typeof entry.detail === 'string') {
        const detail = entry.detail.trim().slice(0, RECAP_DETAIL_MAX);
        if (detail) turnEntry.detail = detail;
      }
      entries.push(turnEntry);
      keptEntries += 1;
    }
    if (entries.length > 0) turns.push({ turn: item.turn, entries });
  }
  return turns;
}

/** Clean a stored climb recap. Returns undefined when damaged, so the log entry still loads. */
function normalizeRunRecap(raw: unknown): RunRecap | undefined {
  if (!isRecord(raw) || !Array.isArray(raw.deck)) return undefined;
  const deck: RunRecapDeckCard[] = [];
  for (const item of raw.deck) {
    if (deck.length >= RECAP_MAX_DECK) break;
    if (!isRecord(item) || !isCardId(item.cardId) || typeof item.upgraded !== 'boolean') continue;
    const card: RunRecapDeckCard = { cardId: item.cardId, upgraded: item.upgraded };
    if (item.upgraded && item.upgradePath === 'b') card.upgradePath = 'b';
    deck.push(card);
  }
  if (deck.length === 0) return undefined;
  const route: NodeType[] = [];
  if (Array.isArray(raw.route)) {
    for (const item of raw.route) {
      if (route.length >= RECAP_MAX_ROUTE) break;
      if (isOneOf(item, NODE_TYPES)) route.push(item);
    }
  }
  const finalTurns = normalizeRunRecapTurns(raw.finalTurns);
  const stats = sanitizeRunStats(raw.stats);
  const summitModifierId = isSummitModifierId(raw.summitModifierId) ? raw.summitModifierId : undefined;
  return {
    deck,
    route,
    finalTurns,
    ...(stats ? { stats } : {}),
    ...(summitModifierId ? { summitModifierId } : {}),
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
  if (raw.isDaily && isValidDateKey(raw.dailyDate)) {
    entry.dailyDate = raw.dailyDate;
  }
  if (raw.challengeId === null || isNonEmptyString(raw.challengeId)) {
    entry.challengeId = raw.challengeId as string | null;
  }
  if (raw.starterLoadout === 'classic' || raw.starterLoadout === 'alternate') {
    entry.starterLoadout = raw.starterLoadout;
  }
  if (
    isRecord(raw.assists) &&
    typeof raw.assists.extraHp === 'boolean' &&
    typeof raw.assists.softerEnemies === 'boolean'
  ) {
    entry.assists = { extraHp: raw.assists.extraHp, softerEnemies: raw.assists.softerEnemies };
  }
  if (raw.dailyPractice === true) entry.dailyPractice = true;
  if (raw.dailyArchive === true) entry.dailyArchive = true;
  if (raw.assisted === true) entry.assisted = true;
  if (isNonNegInt(raw.deckSize)) entry.deckSize = raw.deckSize;
  if (isNonNegInt(raw.partySize)) entry.partySize = raw.partySize;
  const recap = normalizeRunRecap(raw.recap);
  if (recap) entry.recap = recap;
  if (raw.gauntlet === true) {
    if (raw.floor > 3) return null;
    entry.gauntlet = true;
    if (isNonNegInt(raw.gauntletTimeMs)) entry.gauntletTimeMs = raw.gauntletTimeMs;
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
  const scoredCaughtSpecies =
    value.scoredCaughtSpecies === undefined
      ? caughtList
      : (Array.isArray(value.scoredCaughtSpecies) ? speciesList(value.scoredCaughtSpecies) : [])
          .filter(isRecruitableWild)
          .filter((id) => caughtList.includes(id));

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
      if (!isValidDateKey(key) || !isRecord(raw)) continue;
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

  const bonds: Record<string, number> = {};
  if (isRecord(value.bonds)) {
    for (const id of Object.keys(MONSTERS)) {
      const amount = nonNegativeInt(value.bonds[id]);
      if (amount > 0 && isBondableSpecies(id)) bonds[id] = amount;
    }
  }
  const seenCards = Array.isArray(value.seenCards) ? Array.from(new Set(value.seenCards.filter(isCardId))) : [];
  const seenRelics = Array.isArray(value.seenRelics) ? Array.from(new Set(value.seenRelics.filter(isRelicId))) : [];
  const dailyAttempts: Record<string, number> = {};
  if (isRecord(value.dailyAttempts)) {
    for (const [key, raw] of Object.entries(value.dailyAttempts)) {
      if (!isValidDateKey(key)) continue;
      const count = nonNegativeInt(raw);
      if (count > 0) dailyAttempts[key] = count;
    }
  }
  const seenTips = Array.isArray(value.seenTips) ? Array.from(new Set(value.seenTips.filter(isTipId))) : [];
  const milestones: Record<string, number> = {};
  if (isRecord(value.milestones)) {
    for (const id of MILESTONE_IDS) {
      const stamp = value.milestones[id];
      if (isNonNegInt(stamp)) milestones[id] = stamp;
    }
  }
  const equippedMilestone =
    typeof value.equippedMilestone === 'string' && milestones[value.equippedMilestone] !== undefined
      ? value.equippedMilestone
      : undefined;
  const gauntletBestScore = isNonNegInt(value.gauntletBestScore) ? value.gauntletBestScore : undefined;
  const gauntletBestTimeMs = isNonNegInt(value.gauntletBestTimeMs) ? value.gauntletBestTimeMs : undefined;
  const gauntletRuns = isNonNegInt(value.gauntletRuns) ? value.gauntletRuns : undefined;
  const gauntletClears = isNonNegInt(value.gauntletClears) ? value.gauntletClears : undefined;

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
    scoredCaughtSpecies,
    starterRecords,
    oathUnlocked,
    dailyResults,
    oathRecords,
    seedRecords,
    runHistory,
    bestSummitFloor: nonNegativeInt(value.bestSummitFloor, base.bestSummitFloor),
    ...(gauntletBestScore !== undefined ? { gauntletBestScore } : {}),
    ...(gauntletBestTimeMs !== undefined ? { gauntletBestTimeMs } : {}),
    ...(gauntletRuns !== undefined ? { gauntletRuns } : {}),
    ...(gauntletClears !== undefined ? { gauntletClears } : {}),
    settings: normalizeSettings(value.settings),
    tutorialDone: Boolean(value.tutorialDone),
    seenTips,
    milestones,
    ...(equippedMilestone ? { equippedMilestone } : {}),
    bonds,
    seenCards,
    seenRelics,
    dailyAttempts,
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
  bossSpeciesId?: string;
}

function isCardInstance(value: unknown): boolean {
  if (!isRecord(value)) return false;
  if (!isNonEmptyString(value.uid) || !isCardId(value.cardId) || typeof value.upgraded !== 'boolean') return false;
  // Classic ('a') upgrades omit upgradePath; only the alternative path is stored.
  if (value.upgradePath !== undefined && (value.upgradePath !== 'b' || !value.upgraded)) return false;
  return true;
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
  if (
    value.bossSpeciesId !== undefined &&
    (typeof value.bossSpeciesId !== 'string' || !BOSS_IDS.includes(value.bossSpeciesId))
  ) {
    return false;
  }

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

function isBattleEnemy(enemy: unknown): boolean {
  if (!isRecord(enemy) || !isSpeciesId(enemy.speciesId) || !isOneOf(enemy.kind, BATTLE_KINDS)) return false;
  if (enemy.trainerName !== undefined && typeof enemy.trainerName !== 'string') return false;
  if (!isFiniteNumber(enemy.hp) || !isFiniteNumber(enemy.maxHp) || enemy.maxHp <= 0 || enemy.hp < 0 || enemy.hp > enemy.maxHp) {
    return false;
  }
  if (!isNonNegInt(enemy.patternIndex) || typeof enemy.enraged !== 'boolean' || !isNonNegInt(enemy.floorRow, MAX_BATTLE_FLOOR_ROW)) {
    return false;
  }
  if (enemy.variant !== undefined && !isNonNegInt(enemy.variant, 3)) return false;
  if (
    enemy.assistDamageMult !== undefined &&
    (!isFiniteNumber(enemy.assistDamageMult) || enemy.assistDamageMult <= 0 || enemy.assistDamageMult > 1)
  ) {
    return false;
  }
  if (enemy.extraTraitSpeciesId !== undefined && !isSpeciesId(enemy.extraTraitSpeciesId)) return false;
  return isStatusRecord(enemy);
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

  if (!Array.isArray(value.enemies) || value.enemies.length < 1 || value.enemies.length > 3) return false;
  if (!value.enemies.every(isBattleEnemy)) return false;
  if (
    typeof value.targetIndex !== 'number' ||
    !Number.isInteger(value.targetIndex) ||
    value.targetIndex < 0 ||
    value.targetIndex >= value.enemies.length
  ) {
    return false;
  }
  if (value.turnFlags !== undefined) {
    const flags = value.turnFlags;
    if (
      !isRecord(flags) ||
      !isNonNegInt(flags.cardsPlayed) ||
      !isNonNegInt(flags.skillsPlayed) ||
      typeof flags.switched !== 'boolean'
    ) {
      return false;
    }
  }
  if (value.perkTriggers !== undefined) {
    if (
      !Array.isArray(value.perkTriggers) ||
      value.perkTriggers.length > 40 ||
      !value.perkTriggers.every((key) => typeof key === 'string' && key.length <= 80)
    ) {
      return false;
    }
  }
  if (value.defeatedBy !== undefined) {
    if (typeof value.defeatedBy !== 'string' || value.defeatedBy.length === 0 || value.defeatedBy.length > 80) {
      return false;
    }
  }
  if (!isBattleLog(value.log)) return false;
  return true;
}

function isPactOffer(value: unknown): boolean {
  if (!isRecord(value)) return false;
  if (!Array.isArray(value.ids) || value.ids.length < 1 || value.ids.length > 2) return false;
  if (!value.ids.every((id) => typeof id === 'string' && PACT_IDS.includes(id))) return false;
  if (new Set(value.ids as string[]).size !== value.ids.length) return false;
  if (typeof value.resolved !== 'boolean') return false;
  if (value.acceptedId !== undefined) {
    if (typeof value.acceptedId !== 'string' || !(value.ids as string[]).includes(value.acceptedId)) return false;
    if (!value.resolved) return false;
  }
  if (value.gain !== undefined) {
    if (value.acceptedId === undefined || !isRecord(value.gain)) return false;
    const gain = value.gain;
    if (gain.amount !== undefined && (!isFiniteNumber(gain.amount) || gain.amount <= 0)) return false;
    if (gain.relicId !== undefined && !isRelicId(gain.relicId)) return false;
    if (gain.cardUid !== undefined && !isNonEmptyString(gain.cardUid)) return false;
    if (gain.upgradedCardUids !== undefined) {
      if (
        !Array.isArray(gain.upgradedCardUids) ||
        gain.upgradedCardUids.length > 5 ||
        !gain.upgradedCardUids.every(isNonEmptyString) ||
        new Set(gain.upgradedCardUids as string[]).size !== gain.upgradedCardUids.length
      ) {
        return false;
      }
    }
  }
  return true;
}

function isReward(value: unknown, map: ValidMap): boolean {
  if (!isRecord(value)) return false;
  if (value.pactOffer !== undefined && !isPactOffer(value.pactOffer)) return false;
  if (!isNonEmptyString(value.nodeId) || !map.nodes[value.nodeId]) return false;
  if (!isOneOf(value.nodeType, NODE_TYPES)) return false;
  if (!isFiniteNumber(value.gold) || value.gold < 0) return false;
  if (!Array.isArray(value.cardChoices) || !value.cardChoices.every(isCardId)) return false;
  if (value.relicId !== undefined && !isRelicId(value.relicId)) return false;
  if (value.relicChoices !== undefined) {
    if (
      !Array.isArray(value.relicChoices) ||
      value.relicChoices.length < 1 ||
      value.relicChoices.length > 3 ||
      !value.relicChoices.every(isRelicId) ||
      new Set(value.relicChoices as string[]).size !== value.relicChoices.length
    ) {
      return false;
    }
  }
  if (value.relicChoiceMade !== undefined && typeof value.relicChoiceMade !== 'boolean') return false;
  if (value.chosenRelicId !== undefined && value.chosenRelicId !== null) {
    if (!isRelicId(value.chosenRelicId) || !(value.relicChoices as unknown[] | undefined)?.includes(value.chosenRelicId)) {
      return false;
    }
  }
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
  if (value.requestResult !== undefined && !isRequestResultSummary(value.requestResult)) return false;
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

function isLandmarkChoice(kind: string, chosenOptionId: string, wildkinOptions: unknown): boolean {
  if (kind === 'nest') {
    if (chosenOptionId === 'bond' || chosenOptionId === 'gold') return true;
    if (!chosenOptionId.startsWith('catch:')) return false;
    const speciesId = chosenOptionId.slice('catch:'.length);
    return (
      isSpeciesId(speciesId) &&
      isRecruitableWild(speciesId) &&
      Array.isArray(wildkinOptions) &&
      wildkinOptions.includes(speciesId)
    );
  }
  if (kind === 'well') return chosenOptionId === 'gold' || chosenOptionId === 'blood' || chosenOptionId === 'leave';
  if (kind === 'shrine') return chosenOptionId === 'duplicate' || chosenOptionId === 'transform';
  return false;
}

function isLandmarkVisit(value: unknown, map?: ValidMap, deckUids?: Set<string>): boolean {
  if (!isRecord(value)) return false;
  if (!isNonEmptyString(value.nodeId)) return false;
  if (!isOneOf(value.kind, LANDMARK_KINDS)) return false;
  if (typeof value.resolved !== 'boolean') return false;
  if (value.chosenOptionId !== undefined && typeof value.chosenOptionId !== 'string') return false;
  if (value.cardUid !== undefined && typeof value.cardUid !== 'string') return false;
  if (value.resultText !== undefined && typeof value.resultText !== 'string') return false;
  if (value.rewardCardId !== undefined && !isCardId(value.rewardCardId)) return false;
  if (value.wildkinOptions !== undefined) {
    if (!Array.isArray(value.wildkinOptions) || value.wildkinOptions.length < 1 || value.wildkinOptions.length > 3) {
      return false;
    }
    if (!value.wildkinOptions.every((id) => isSpeciesId(id) && isRecruitableWild(id))) return false;
    if (new Set(value.wildkinOptions as string[]).size !== value.wildkinOptions.length) return false;
  }
  if (value.kind === 'nest' && value.wildkinOptions === undefined) return false;
  if (value.resolved) {
    if (typeof value.chosenOptionId !== 'string') return false;
    if (!isLandmarkChoice(value.kind, value.chosenOptionId, value.wildkinOptions)) return false;
    if (!isNonEmptyString(value.resultText)) return false;
    if (value.kind === 'shrine' && !isNonEmptyString(value.cardUid)) return false;
  }
  if (map) {
    const node = map.nodes[value.nodeId];
    if (!node || node.type !== value.kind) return false;
  }
  if (deckUids && value.resolved && value.kind === 'shrine' && !deckUids.has(value.cardUid as string)) {
    return false;
  }
  return true;
}

function isSummitStopVisit(value: unknown): boolean {
  if (!isRecord(value)) return false;
  if (!isNonEmptyString(value.nodeId)) return false;
  if (typeof value.resolved !== 'boolean') return false;
  if (value.chosenBoonId !== undefined && (typeof value.chosenBoonId !== 'string' || !getSummitBoon(value.chosenBoonId))) {
    return false;
  }
  if (value.resultText !== undefined && typeof value.resultText !== 'string') return false;
  if (value.resolved) {
    if (!isNonEmptyString(value.chosenBoonId) || !isNonEmptyString(value.resultText)) return false;
  } else if (value.chosenBoonId !== undefined || value.resultText !== undefined) {
    return false;
  }
  return true;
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
  if (run.challengeId !== undefined && run.challengeId !== null && (typeof run.challengeId !== 'string' || run.challengeId.length > 40)) return false;
  if (run.dailyRuleId !== undefined && (typeof run.dailyRuleId !== 'string' || run.dailyRuleId.length > 40)) return false;
  if (run.dailyPractice !== undefined && typeof run.dailyPractice !== 'boolean') return false;
  if (run.dailyArchive !== undefined && typeof run.dailyArchive !== 'boolean') return false;
  if (run.starterLoadout !== undefined && run.starterLoadout !== 'classic' && run.starterLoadout !== 'alternate') return false;
  if (run.gauntlet !== undefined) {
    const g = run.gauntlet;
    if (!isRecord(g)) return false;
    if (!isNonNegInt(g.round, 3) || g.round < 1) return false;
    if (g.totalRounds !== 3) return false;
    if (!Array.isArray(g.order) || g.order.length !== 3 || new Set(g.order).size !== 3) return false;
    if (!g.order.every((id) => typeof id === 'string' && BOSS_IDS.includes(id))) return false;
    if (!isFiniteNumber(g.startedAt) || g.startedAt < 0) return false;
    if (g.elapsedMs !== undefined && (!isFiniteNumber(g.elapsedMs) || g.elapsedMs < 0 || g.elapsedMs > 24 * 60 * 60 * 1000)) return false;
    if (g.lastTickAt !== undefined && (!isFiniteNumber(g.lastTickAt) || g.lastTickAt < 0)) return false;
    if (!isNonNegInt(g.cleared, 3)) return false;
    if (g.lastHeal !== undefined && !isNonNegInt(g.lastHeal)) return false;
    if (run.oath !== 0 || run.isDaily || run.summitLeg !== 0) return false;
    if (run.challengeId !== null && run.challengeId !== undefined) return false;
    if (Array.isArray(run.pacts) && run.pacts.length > 0) return false;
    if (!['battle', 'victory', 'reward', 'won', 'lost'].includes(run.phase as string)) return false;
    if (run.currentNodeId !== null) return false;
    if (Array.isArray(run.path) && run.path.length > 0) return false;
  }
  if (run.assists !== undefined) {
    if (!isRecord(run.assists) || typeof run.assists.extraHp !== 'boolean' || typeof run.assists.softerEnemies !== 'boolean') {
      return false;
    }
  }
  if (run.requests !== undefined && !isRequestState(run.requests)) return false;
  if (!Array.isArray(run.pacts) || run.pacts.length > MAX_PACTS) return false;
  if (!run.pacts.every((id) => typeof id === 'string' && PACT_IDS.includes(id))) return false;
  if (new Set(run.pacts as string[]).size !== run.pacts.length) return false;
  if (!Array.isArray(run.forgedRelics) || run.forgedRelics.length > MAX_FORGE_USES) return false;
  if (!run.forgedRelics.every((id) => typeof id === 'string' && FORGED_RELIC_IDS.includes(id))) return false;
  if (new Set(run.forgedRelics as string[]).size !== run.forgedRelics.length) return false;
  if (typeof run.forgeUsed !== 'boolean') return false;
  if (run.recentBondGains !== undefined && !isBondMap(run.recentBondGains)) return false;
  if (run.bondLevelUps !== undefined && !isBondLevelUps(run.bondLevelUps)) return false;
  if (run.stats !== undefined && !isRunStats(run.stats)) return false;
  if (
    run.newMilestones !== undefined &&
    (!Array.isArray(run.newMilestones) || !run.newMilestones.every(isMilestoneId))
  ) {
    return false;
  }
  if (run.pendingSummitBoon !== undefined && typeof run.pendingSummitBoon !== 'boolean') return false;
  if (run.summitBoons !== undefined && (!Array.isArray(run.summitBoons) || !run.summitBoons.every((id) => typeof id === 'string' && id.length <= 40))) return false;
  if (run.summitModifierId !== undefined && !isSummitModifierId(run.summitModifierId)) return false;
  if (run.summitStop !== undefined && run.summitStop !== null && !isSummitStopVisit(run.summitStop)) return false;
  if (run.bondLevels !== undefined) {
    if (!isRecord(run.bondLevels)) return false;
    for (const [id, level] of Object.entries(run.bondLevels)) {
      if (!isSpeciesId(id) || !isNonNegInt(level, MAX_BOND_LEVEL)) return false;
    }
  }
  if (run.seenCards !== undefined && (!Array.isArray(run.seenCards) || !run.seenCards.every(isCardId))) return false;
  if (run.seenRelics !== undefined && (!Array.isArray(run.seenRelics) || !run.seenRelics.every(isRelicId))) return false;
  if (run.unlocks !== undefined && (!Array.isArray(run.unlocks) || !run.unlocks.every((id) => typeof id === 'string'))) return false;

  /* Party, reserve, deck, relics */
  if (!Array.isArray(run.party) || run.party.length === 0 || !run.party.every(isMonsterInstance)) return false;
  if (!Array.isArray(run.reserve) || !run.reserve.every(isMonsterInstance)) return false;
  if (!Array.isArray(run.deck) || run.deck.length === 0 || !run.deck.every(isCardInstance)) return false;
  if (!Array.isArray(run.relics) || !run.relics.every(isRelicId)) return false;
  if (new Set(run.relics as string[]).size !== run.relics.length) return false;
  const ownedRelics = run.relics as string[];
  const forgedRelics = run.forgedRelics as string[];
  if (run.forgeUsed !== (forgedRelics.length > 0)) return false;
  if (!forgedRelics.every((id) => ownedRelics.includes(id))) return false;
  const deckUids = new Set((run.deck as Array<{ uid: string }>).map((card) => card.uid));
  if (deckUids.size !== run.deck.length) return false;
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
  if (run.landmarkVisit !== null && !isLandmarkVisit(run.landmarkVisit, map, deckUids)) return false;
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
  if (run.phase === 'victory' && (!isRecord(run.battle) || run.battle.phase !== 'won' || !isRecord(run.reward))) {
    return false;
  }
  if (run.phase === 'reward' && !isRecord(run.reward)) return false;
  if (run.phase === 'shop' && !isRecord(run.shop)) return false;
  if (run.phase === 'event' && !isRecord(run.eventVisit)) return false;
  if (run.phase === 'landmark') {
    if (!isRecord(run.landmarkVisit) || run.currentNodeId !== run.landmarkVisit.nodeId) return false;
  } else if (run.landmarkVisit !== null) {
    return false;
  }
  if (run.phase === 'summit_stop') {
    if (!isRecord(run.summitStop) || run.currentNodeId !== run.summitStop.nodeId) return false;
    const stopNode = map.nodes[run.summitStop.nodeId as string];
    if (!stopNode || stopNode.type !== 'cache') return false;
  } else if (run.summitStop !== null && run.summitStop !== undefined) {
    return false;
  }
  const offer = isRecord(run.reward) && isRecord(run.reward.pactOffer) ? run.reward.pactOffer : null;
  if (offer) {
    const activePacts = run.pacts as string[];
    const acceptedId = typeof offer.acceptedId === 'string' ? offer.acceptedId : null;
    if (acceptedId !== null && !activePacts.includes(acceptedId)) return false;
    if ((offer.ids as string[]).some((id) => id !== acceptedId && activePacts.includes(id))) return false;
    const gain = isRecord(offer.gain) ? offer.gain : null;
    if (gain) {
      if (typeof gain.relicId === 'string' && !ownedRelics.includes(gain.relicId)) return false;
      if (typeof gain.cardUid === 'string' && !deckUids.has(gain.cardUid)) return false;
      if (
        Array.isArray(gain.upgradedCardUids) &&
        !(gain.upgradedCardUids as string[]).every((uid) => deckUids.has(uid))
      ) {
        return false;
      }
    }
  }

  return true;
}

/* ------------------------------ Run ------------------------------- */

/**
 * Validate a saved run and upgrade older versions to SAVE_VERSION.
 * Returns null when the data is damaged or from a newer version.
 *
 * v1 → v2 adds: oath, isDaily, rngState, seenSpecies, caughtSpecies.
 * v2 → v3 adds: summitLeg (0), eventChoices ({}).
 * v3 → v4 changes only the save format: up to three climbs and an active run id.
 * v4/v5 → v6 adds: Daily archive, loadouts, assists, Wildkin requests, visible bond
 * gains, milestones and the battle log.
 * v6 → v7 adds: Spire Pacts, forged held items, rare landmarks, branching upgrade
 * paths on cards and the victory phase.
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
    if (isRecord(run.battle)) {
      if (Array.isArray(run.battle.enemies)) {
        for (const enemy of run.battle.enemies) {
          if (isRecord(enemy) && isSpeciesId(enemy.speciesId)) seen.add(enemy.speciesId);
        }
      } else if (isRecord(run.battle.enemy) && isSpeciesId(run.battle.enemy.speciesId)) {
        seen.add(run.battle.enemy.speciesId);
      }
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
  if (run.dailyDate !== undefined && !isValidDateKey(run.dailyDate)) {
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

  // v3/v4 → v5: challenge, Daily rule, bond snapshot, Summit boons and codex lists.
  if (run.challengeId === undefined) run.challengeId = null;
  if (run.dailyPractice === undefined) run.dailyPractice = false;
  if (run.summitBoons === undefined) run.summitBoons = [];
  if (run.pendingSummitBoon === undefined) run.pendingSummitBoon = false;
  if (run.seenCards === undefined) run.seenCards = [];
  if (run.seenRelics === undefined) run.seenRelics = [];
  if (run.summitBankedCaught === undefined && Array.isArray(run.party)) {
    // Keep validation unchanged; the field is optional.
  }

  // v5 → v6: Daily archive, loadouts, assists, Wildkin requests, visible bond gains,
  // milestones and the battle log. Current-version runs already carry these fields.
  if (version < 6) {
    if (run.dailyArchive === undefined) run.dailyArchive = false;
    if (run.starterLoadout === undefined) run.starterLoadout = 'classic';
    if (run.assists === undefined) run.assists = { extraHp: false, softerEnemies: false };
    if (run.requests === undefined) run.requests = { active: null, completed: [], lastResult: null };
    if (run.recentBondGains === undefined) run.recentBondGains = {};
    if (run.bondLevelUps === undefined) run.bondLevelUps = [];
    if (run.newMilestones === undefined) run.newMilestones = [];
    if (isRecord(run.battle) && run.battle.log === undefined) run.battle.log = [];
  }

  // v6 → v7 fields: active Spire Pacts, forged held items, forge use and rare map landmark visits.
  // Backfill current-version saves too, in case a hand-edited copy omits them.
  if (run.pacts === undefined) run.pacts = [];
  if (run.forgedRelics === undefined) run.forgedRelics = [];
  if (run.forgeUsed === undefined) run.forgeUsed = false;
  if (run.landmarkVisit === undefined) run.landmarkVisit = null;
  if (run.summitStop === undefined) run.summitStop = null;
  if (run.finalBattleTurns !== undefined) {
    const turns = normalizeRunRecapTurns(run.finalBattleTurns);
    if (turns.length > 0) run.finalBattleTurns = turns;
    else delete run.finalBattleTurns;
  }
  if (isRecord(run.gauntlet)) {
    const g = run.gauntlet;
    if (g.elapsedMs !== undefined && (!isFiniteNumber(g.elapsedMs) || g.elapsedMs < 0 || g.elapsedMs > 24 * 60 * 60 * 1000)) {
      delete g.elapsedMs;
    }
    if (g.lastTickAt !== undefined && (!isFiniteNumber(g.lastTickAt) || g.lastTickAt < 0)) {
      delete g.lastTickAt;
    }
  }
  if (run.summitModifierId !== undefined && !isSummitModifierId(run.summitModifierId)) {
    delete run.summitModifierId;
  }
  if (run.summitModifierId === undefined) {
    const seed = typeof run.seed === 'number' && Number.isFinite(run.seed) ? run.seed : 0;
    const leg = typeof run.summitLeg === 'number' && Number.isFinite(run.summitLeg) ? run.summitLeg : 0;
    const modifier = leg > 0 ? getSummitModifierForLeg(seed, leg) : null;
    if (modifier) run.summitModifierId = modifier.id;
  }

  // Maps record which Grove Warden waits at the crown. Older maps pick one from the seed that built them.
  if (isRecord(run.map) && run.map.bossSpeciesId === undefined) {
    const seed = typeof run.seed === 'number' && Number.isFinite(run.seed) ? run.seed : 0;
    const leg = typeof run.summitLeg === 'number' && Number.isFinite(run.summitLeg) ? run.summitLeg : 0;
    run.map.bossSpeciesId = getBossSpeciesForSeed(leg > 0 ? summitMapSeed(seed, leg) : seed);
  }

  // Trainer partners and Grove Wardens no longer earn bond. Drop stale bond data for them from old saves.
  const isKnownNonBondable = (id: string): boolean => Boolean(MONSTERS[id] && !isBondableSpecies(id));
  if (isRecord(run.recentBondGains)) {
    for (const id of Object.keys(run.recentBondGains)) {
      if (isKnownNonBondable(id)) delete run.recentBondGains[id];
    }
  }
  if (Array.isArray(run.bondLevelUps)) {
    run.bondLevelUps = run.bondLevelUps.filter(
      (entry) =>
        !(isRecord(entry) && typeof entry.speciesId === 'string' && isKnownNonBondable(entry.speciesId)),
    );
  }
  if (isRecord(run.bondLevels)) {
    for (const id of Object.keys(run.bondLevels)) {
      if (isKnownNonBondable(id)) delete run.bondLevels[id];
    }
  }

  // Multi-enemy battles: old saves store one `enemy`; convert it to the enemies list.
  if (isRecord(run.battle)) {
    const battle = run.battle;
    if (!Array.isArray(battle.enemies) && isRecord(battle.enemy)) {
      battle.enemies = [battle.enemy];
      delete battle.enemy;
    }
    if (Array.isArray(battle.enemies)) {
      if (typeof battle.targetIndex !== 'number' || !Number.isFinite(battle.targetIndex)) battle.targetIndex = 0;
      if (battle.turnFlags === undefined) battle.turnFlags = { cardsPlayed: 0, skillsPlayed: 0, switched: false };
      // Perk trigger bookkeeping is optional. Old saves stay without it; damaged lists are dropped.
      if (
        battle.perkTriggers !== undefined &&
        (!Array.isArray(battle.perkTriggers) ||
          battle.perkTriggers.length > 40 ||
          !battle.perkTriggers.every((key) => typeof key === 'string' && key.length <= 80))
      ) {
        delete battle.perkTriggers;
      }
    }
  }

  // Climb report stats are optional. Old saves stay without them; damaged or
  // hand-edited stats are cleaned up or dropped instead of failing the save.
  if (run.stats !== undefined) {
    const cleanStats = sanitizeRunStats(run.stats);
    if (cleanStats) run.stats = cleanStats;
    else delete run.stats;
  }

  if (!validateRun(run)) return null;

  run.version = SAVE_VERSION;
  return run as unknown as RunState;
}

/** True when a run has the full shape the game needs, including valid ids. */
export function isValidRun(value: unknown): value is RunState {
  return migrateRun(value) !== null;
}

function isActiveRun(run: RunState): boolean {
  return run.phase !== 'won' && run.phase !== 'lost';
}

/** Validate, de-duplicate, and cap a list of stored climbs. Finished runs are dropped. */
function normalizeRunList(raw: unknown): RunState[] {
  if (!Array.isArray(raw)) return [];
  const runs: RunState[] = [];
  const seenIds = new Set<string>();
  for (const item of raw) {
    const migrated = migrateRun(item);
    if (!migrated || !isActiveRun(migrated) || seenIds.has(migrated.id)) continue;
    seenIds.add(migrated.id);
    runs.push(migrated);
    if (runs.length >= MAX_RUN_SLOTS) break;
  }
  return runs;
}

/**
 * Load up to MAX_RUN_SLOTS active climbs. A legacy single-run save under RUN_KEY
 * is read as the first climb until the app writes the multi-run key.
 */
export function loadRuns(): RunState[] {
  if (!storageAvailable()) return [];
  try {
    const raw = window.localStorage.getItem(RUNS_KEY);
    if (raw !== null) {
      try {
        return normalizeRunList(JSON.parse(raw));
      } catch {
        return [];
      }
    }
    const legacy = window.localStorage.getItem(RUN_KEY);
    if (!legacy) return [];
    const run = migrateRun(JSON.parse(legacy));
    // Keep an unrecorded finished legacy run so its result screen can still open once.
    return run && (isActiveRun(run) || !run.resultRecorded) ? [run] : [];
  } catch {
    return [];
  }
}

/**
 * Save all active climbs. RUN_KEY mirrors the active climb (or the first climb)
 * so older tools and single-run saves keep working.
 */
export function saveRuns(runs: RunState[], activeRunId?: string | null): void {
  if (!storageAvailable()) return;
  try {
    const clean = normalizeRunList(runs);
    if (clean.length === 0) {
      window.localStorage.removeItem(RUNS_KEY);
      window.localStorage.removeItem(RUN_KEY);
      return;
    }
    window.localStorage.setItem(RUNS_KEY, JSON.stringify(clean));
    const active = (activeRunId ? clean.find((run) => run.id === activeRunId) : null) ?? clean[0];
    window.localStorage.setItem(RUN_KEY, JSON.stringify(active));
  } catch {
    /* Ignore quota / privacy errors. */
  }
}

export function loadActiveRunId(): string | null {
  if (!storageAvailable()) return null;
  try {
    return window.localStorage.getItem(ACTIVE_RUN_KEY);
  } catch {
    return null;
  }
}

export function saveActiveRunId(runId: string | null): void {
  if (!storageAvailable()) return;
  try {
    if (runId) window.localStorage.setItem(ACTIVE_RUN_KEY, runId);
    else window.localStorage.removeItem(ACTIVE_RUN_KEY);
  } catch {
    /* ignore */
  }
}

/** Legacy single-run loader: returns the first saved climb, if any. */
export function loadRun(): RunState | null {
  return loadRuns()[0] ?? null;
}

/** Legacy single-run saver: replaces all climbs with one run (or clears them). */
export function saveRun(run: RunState | null): void {
  if (!run || !isActiveRun(run)) {
    saveRuns([]);
    return;
  }
  saveRuns([run], run.id);
}

/** Remove every saved climb, but keep meta records. */
export function clearRun(): void {
  if (!storageAvailable()) return;
  try {
    window.localStorage.removeItem(RUNS_KEY);
    window.localStorage.removeItem(RUN_KEY);
    window.localStorage.removeItem(ACTIVE_RUN_KEY);
  } catch {
    /* ignore */
  }
}

export function clearAllSaves(): void {
  clearRun();
  if (!storageAvailable()) return;
  try {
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
  /** First active climb, kept for readers of older backup files. */
  run: RunState | null;
  /** All active climbs, in slot order. */
  runs: RunState[];
}

/** One text code that holds meta records and all saved climbs (up to three). */
export function exportSaveText(meta: MetaState, runsOrRun: RunState | RunState[] | null): string {
  const rawRuns = Array.isArray(runsOrRun) ? runsOrRun : runsOrRun ? [runsOrRun] : [];
  const activeRuns = normalizeRunList(rawRuns);
  const payload: SaveExportFile = {
    format: SAVE_EXPORT_FORMAT,
    version: SAVE_VERSION,
    exportedAt: new Date().toISOString(),
    meta: normalizeMeta(meta),
    run: activeRuns[0] ?? null,
    runs: activeRuns,
  };
  return JSON.stringify(payload);
}

export type ImportedSaveResult =
  | { ok: true; meta: MetaState; run: RunState | null; runs: RunState[] }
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

  let list: unknown[] = [];
  let fromRunsField = false;
  if (parsed.runs !== undefined) {
    if (!Array.isArray(parsed.runs)) {
      return { ok: false, error: 'The saved climbs in this backup are damaged and cannot be restored.' };
    }
    if (parsed.runs.length > MAX_RUN_SLOTS) {
      return { ok: false, error: `This backup has more than ${MAX_RUN_SLOTS} saved climbs and cannot be restored here.` };
    }
    if (parsed.runs.length === 0 && parsed.run !== null && parsed.run !== undefined) {
      // Tolerate a hand-edited or legacy payload that only filled the single-run field.
      list = [parsed.run];
    } else {
      list = parsed.runs;
      fromRunsField = true;
    }
  } else if (parsed.run !== null && parsed.run !== undefined) {
    list = [parsed.run];
  }

  const runs: RunState[] = [];
  const seenIds = new Set<string>();
  for (const item of list) {
    const migrated = migrateRun(item);
    if (!migrated) {
      return {
        ok: false,
        error: fromRunsField
          ? 'A saved climb in this backup is damaged and cannot be restored.'
          : 'The active climb in this save is damaged and cannot be restored.',
      };
    }
    if (!isActiveRun(migrated)) continue;
    if (seenIds.has(migrated.id)) {
      return { ok: false, error: 'This backup lists the same saved climb twice and cannot be restored.' };
    }
    seenIds.add(migrated.id);
    runs.push(migrated);
  }

  return { ok: true, meta: normalizeMeta(parsed.meta), run: runs[0] ?? null, runs };
}
