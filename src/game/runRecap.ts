import { getRunSummitModifier } from './summitModifiers';
import type {
  BattleLogEntry,
  BattleLogKind,
  NodeType,
  RunRecap,
  RunRecapDeckCard,
  RunRecapTurn,
  RunRecapTurnEntry,
  RunState,
  RunStats,
} from './types';

/** Caps for one stored climb recap, keeping the Climb log compact in saves. */
export const RECAP_MAX_DECK = 100;
export const RECAP_MAX_ROUTE = 64;
export const RECAP_MAX_TURNS = 3;
export const RECAP_MAX_TURN_ENTRIES = 24;
export const RECAP_TEXT_MAX = 240;
export const RECAP_DETAIL_MAX = 300;

/** Short labels for battle log line kinds, shared by the result timeline and recap modal. */
export const RECAP_KIND_LABELS: Record<BattleLogKind, string> = {
  card: 'Card',
  enemy: 'Enemy',
  damage: 'Damage',
  block: 'Block',
  heal: 'Heal',
  status: 'Status',
  switch: 'Switch',
  system: 'System',
};

function cleanText(value: unknown, max: number): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  return trimmed.length > max ? `${trimmed.slice(0, max - 1)}…` : trimmed;
}

function cloneRecapStats(stats: RunStats | undefined): RunStats | undefined {
  if (!stats) return undefined;
  return {
    damageDealt: stats.damageDealt,
    cardsPlayed: stats.cardsPlayed,
    cardDamage: { ...stats.cardDamage },
    bondEarned: stats.bondEarned,
    ...(stats.damageTaken !== undefined ? { damageTaken: stats.damageTaken } : {}),
    ...(stats.biggestHitTaken !== undefined
      ? { biggestHitTaken: stats.biggestHitTaken ? { ...stats.biggestHitTaken } : null }
      : {}),
  };
}

/**
 * Extract the last few turns from a battle log, grouped by turn and kept in
 * chronological order. Entries and detail text are capped so recaps stay small.
 */
export function buildFinalTurns(
  log: readonly BattleLogEntry[] | undefined,
  maxTurns: number = RECAP_MAX_TURNS,
  maxEntries: number = RECAP_MAX_TURN_ENTRIES,
): RunRecapTurn[] {
  if (!Array.isArray(log) || log.length === 0) return [];
  const safeMaxTurns = Math.max(1, Math.floor(maxTurns));
  const safeMaxEntries = Math.max(1, Math.floor(maxEntries));

  const valid = log.filter((entry) => entry && Number.isFinite(entry.turn) && entry.turn >= 1 && cleanText(entry.text, RECAP_TEXT_MAX).length > 0);
  if (valid.length === 0) return [];
  const lastTurns = Array.from(new Set(valid.map((entry) => Math.floor(entry.turn))))
    .sort((a, b) => a - b)
    .slice(-safeMaxTurns);
  const included = new Set(lastTurns);

  // Group by turn using the original valid ordering, then trim to the newest entries overall.
  const grouped = new Map<number, RunRecapTurnEntry[]>();
  for (const turn of lastTurns) grouped.set(turn, []);
  for (const entry of valid) {
    const turn = Math.floor(entry.turn);
    if (!included.has(turn)) continue;
    const text = cleanText(entry.text, RECAP_TEXT_MAX);
    if (!text) continue;
    const detail = cleanText(entry.detail, RECAP_DETAIL_MAX);
    grouped.get(turn)?.push({ kind: entry.kind, text, ...(detail ? { detail } : {}) });
  }
  const allEntries: Array<{ turn: number; entry: RunRecapTurnEntry }> = [];
  for (const turn of lastTurns) {
    for (const entry of grouped.get(turn) ?? []) allEntries.push({ turn, entry });
  }
  const trimmed = allEntries.slice(-safeMaxEntries);
  const finalGroups = new Map<number, RunRecapTurnEntry[]>();
  for (const item of trimmed) {
    if (!finalGroups.has(item.turn)) finalGroups.set(item.turn, []);
    finalGroups.get(item.turn)?.push(item.entry);
  }
  return lastTurns
    .map((turn) => ({ turn, entries: finalGroups.get(turn) ?? [] }))
    .filter((turn) => turn.entries.length > 0);
}

/** Node types for completed stops plus the current stop on the final climb leg. */
export function buildRecapRoute(run: RunState): NodeType[] {
  const route: NodeType[] = [];
  const seen = new Set<string>();
  const addNode = (nodeId: string | null | undefined) => {
    if (!nodeId || seen.has(nodeId)) return;
    seen.add(nodeId);
    const type = run.map?.nodes?.[nodeId]?.type;
    if (typeof type === 'string') route.push(type);
  };
  for (const nodeId of run.path ?? []) addNode(nodeId);
  if (run.currentNodeId && !seen.has(run.currentNodeId)) addNode(run.currentNodeId);
  return route.slice(0, RECAP_MAX_ROUTE);
}

/** Deck card list for a stored recap. */
export function buildRecapDeck(run: Pick<RunState, 'deck'>): RunRecapDeckCard[] {
  const cards: RunRecapDeckCard[] = [];
  for (const card of run.deck ?? []) {
    if (cards.length >= RECAP_MAX_DECK) break;
    cards.push({
      cardId: card.cardId,
      upgraded: Boolean(card.upgraded),
      ...(card.upgraded && card.upgradePath === 'b' ? { upgradePath: 'b' as const } : {}),
    });
  }
  return cards;
}

/** Build the compact recap saved on a Climb log entry when a climb finishes. */
export function buildRunRecap(run: RunState): RunRecap {
  const stats = cloneRecapStats(run.stats);
  const modifier = run.summitLeg > 0 ? getRunSummitModifier(run) : null;
  const finalTurns = run.battle ? buildFinalTurns(run.battle.log) : (run.finalBattleTurns ?? []);
  return {
    deck: buildRecapDeck(run),
    route: buildRecapRoute(run),
    finalTurns,
    ...(stats ? { stats } : {}),
    ...(modifier ? { summitModifierId: modifier.id } : {}),
  };
}
