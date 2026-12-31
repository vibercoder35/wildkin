import type { CombatEvent } from './types';

/**
 * Screen-reader announcements for battle changes.
 * Pure helpers keep the spoken text easy to test and reuse.
 */

export interface AnnounceContext {
  /** Name of the player's active wildkin. */
  playerName?: string;
  /** Name of the targeted enemy. */
  enemyName?: string;
  /** Energy left after the action, when known. */
  energyAfter?: number;
}

const STATUS_LABEL: Record<string, string> = {
  block: 'Block',
  burn: 'Burn',
  weak: 'Weak',
  vulnerable: 'Vulnerable',
  strength: 'Strength',
};

function statusWord(status: string): string {
  return STATUS_LABEL[status] ?? status.charAt(0).toUpperCase() + status.slice(1);
}

function withPeriod(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return '';
  return /[.!?…]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function targetName(target: 'enemy' | 'player', context: AnnounceContext): string {
  if (target === 'enemy') return context.enemyName?.trim() || 'The enemy';
  return context.playerName?.trim() || 'Your active wildkin';
}

function cardCount(count: number): string {
  return count === 1 ? '1 card' : `${count} cards`;
}

/** One readable sentence for a single combat event. Returns '' for events that should stay silent. */
export function formatCombatEvent(event: CombatEvent, context: AnnounceContext = {}): string {
  const enemy = targetName('enemy', context);
  const player = targetName('player', context);

  switch (event.type) {
    case 'cardPlayed': {
      const cost = event.cost > 0 ? ` for ${event.cost} Energy` : ' for 0 Energy';
      const left =
        context.energyAfter !== undefined && Number.isFinite(context.energyAfter)
          ? ` ${Math.max(0, Math.floor(context.energyAfter))} Energy left.`
          : '';
      return `Played ${event.cardName}${cost}.${left}`;
    }
    case 'damage': {
      const name = event.target === 'enemy' ? enemy : player;
      if (event.source === 'burn') {
        return `${name} takes ${event.amount} Burn damage.`;
      }
      if (event.source === 'self') {
        return `${name} loses ${event.amount} HP.`;
      }
      const parts: string[] = [`${name} takes ${event.amount} damage`];
      if (event.blocked > 0) parts.push(`${event.blocked} blocked by Block`);
      if (event.effectiveness === 'super') parts.push('super effective');
      else if (event.effectiveness === 'resisted') parts.push('resisted');
      return `${parts.join(', ')}.`;
    }
    case 'block':
      return `${event.target === 'enemy' ? enemy : player} gains ${event.amount} Block.`;
    case 'heal':
      return `${event.target === 'enemy' ? enemy : player} heals ${event.amount} HP.`;
    case 'status': {
      const name = event.target === 'enemy' ? enemy : player;
      const label = statusWord(event.status);
      if (event.amount < 0) return `${name} loses ${Math.abs(event.amount)} ${label}.`;
      return `${name} gains ${event.amount} ${label}.`;
    }
    case 'draw':
      return event.count > 0 ? `Drew ${cardCount(event.count)}.` : '';
    case 'discard':
      return event.count > 0 ? `Discarded ${cardCount(event.count)}.` : '';
    case 'energy':
      if (event.amount === 0) return '';
      return event.amount > 0 ? `Gained ${event.amount} Energy.` : `Lost ${Math.abs(event.amount)} Energy.`;
    case 'switch':
      return `${event.toName} steps in${event.automatic ? ' automatically' : ''}.`;
    case 'faint':
      return `${event.name} fainted.`;
    case 'capture':
      return event.success ? `${event.name} caught!` : `Capture failed on ${event.name}.`;
    case 'enemyMove':
      return `${event.monsterName} uses ${event.moveName}.`;
    case 'enrage':
      return `${event.name} is enraged!`;
    case 'relic':
      return withPeriod(event.text);
    case 'exhaust':
      return `${event.cardName} is exhausted.`;
    case 'victory':
      return event.reason === 'capture' ? 'Victory! Wildkin caught.' : 'Victory! Enemy defeated.';
    case 'defeat':
      return 'Defeat. The climb ends here.';
    case 'bond':
      // Bond gains are shown on the reward screen and would add noise in battle.
      return '';
    default:
      return '';
  }
}

/** Join readable sentences for a batch of combat events into one live-region message. */
export function formatCombatEvents(events: readonly CombatEvent[] | undefined, context: AnnounceContext = {}): string {
  if (!events || events.length === 0) return '';
  const parts: string[] = [];
  for (const event of events) {
    const line = formatCombatEvent(event, context);
    if (line) parts.push(line);
  }
  return joinAnnouncements(parts);
}

/** Spoken summary at the start of a player turn. */
export function formatTurnStart(
  turn: number,
  energy: number,
  context: Pick<AnnounceContext, 'playerName' | 'enemyName'> & { intentText?: string } = {},
): string {
  const who = context.playerName?.trim() ? `${context.playerName.trim()} is active. ` : '';
  const intent = context.intentText?.trim()
    ? `${context.enemyName?.trim() || 'The enemy'}: ${context.intentText.trim().replace(/[.!?]+$/, '')}.`
    : '';
  return joinAnnouncements([`Turn ${turn}.`, `${who}${energy} Energy.`, intent]);
}

/** Spoken summary when the player ends a turn. */
export function formatTurnEnd(enemyName?: string): string {
  const enemy = enemyName?.trim();
  return enemy ? `Turn ended. ${enemy} acts.` : 'Turn ended.';
}

/** Longest single live-region batch, in characters. */
export const ANNOUNCEMENT_BATCH_MAX = 1000;

/** Add one message to a pending announcement queue, preserving order and ignoring blanks. */
export function enqueueAnnouncement(pending: readonly string[], message: string | null | undefined): string[] {
  const clean = (message ?? '').replace(/\s+/g, ' ').trim();
  if (!clean) return pending.length > 0 ? [...pending] : [];
  return [...pending, clean];
}

/**
 * Take the next batch of queued messages that fits in one live-region update.
 * Messages stay in order; any that do not fit stay queued for the next batch.
 */
export function takeAnnouncementBatch(
  pending: readonly string[],
  maxLength = ANNOUNCEMENT_BATCH_MAX,
): { message: string; remaining: string[] } {
  const queue = pending
    .map((part) => part.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  if (queue.length === 0) return { message: '', remaining: [] };
  const limit = Math.max(1, Math.floor(maxLength));
  const taken: string[] = [];
  let length = 0;
  for (const part of queue) {
    const nextLength = length + (taken.length > 0 ? 1 : 0) + part.length;
    if (taken.length > 0 && nextLength > limit) break;
    taken.push(part);
    length = nextLength;
  }
  return { message: joinAnnouncements(taken, limit), remaining: queue.slice(taken.length) };
}

/** Join non-empty parts without runaway announcements. Trims at a sentence boundary when possible. */
export function joinAnnouncements(parts: ReadonlyArray<string | null | undefined>, maxLength = 1000): string {
  const text = parts
    .map((part) => (part ?? '').trim().replace(/\s+/g, ' '))
    .filter(Boolean)
    .join(' ');
  if (text.length <= maxLength) return text;
  const cut = text.slice(0, Math.max(1, maxLength));
  const sentenceEnd = cut.lastIndexOf('. ');
  if (sentenceEnd > Math.floor(maxLength * 0.2)) return cut.slice(0, sentenceEnd + 1);
  return `${cut.trimEnd()}…`;
}
