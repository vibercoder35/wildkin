import type { BattleLogEntry, BattleLogKind, BattleState } from './types';

/** Keep the most recent entries so long battles never grow the save without limit. */
export const MAX_BATTLE_LOG = 80;

export interface BattleLogDraft {
  turn: number;
  kind: BattleLogKind;
  text: string;
  detail?: string;
}

/** Append one or more entries, assign ids and cap the stored log. */
export function appendBattleLog(battle: BattleState, entries: BattleLogDraft | BattleLogDraft[]): void {
  const drafts = Array.isArray(entries) ? entries : [entries];
  if (drafts.length === 0) return;
  const existing = battle.log ?? [];
  let nextId = existing.reduce((max, entry) => Math.max(max, entry.id), 0) + 1;
  const next: BattleLogEntry[] = [...existing];
  for (const draft of drafts) {
    if (!draft.text) continue;
    const entry: BattleLogEntry = {
      id: nextId,
      turn: Math.max(1, Math.floor(draft.turn)),
      kind: draft.kind,
      text: draft.text,
    };
    if (draft.detail) entry.detail = draft.detail;
    next.push(entry);
    nextId += 1;
  }
  battle.log = next.slice(-MAX_BATTLE_LOG);
}
