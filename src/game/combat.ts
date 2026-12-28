import type {
  BattleEnemy,
  BattleState,
  CardEffects,
  CardInstance,
  CombatEvent,
  CombatantStatus,
  Effectiveness,
  Element,
  MonsterInstance,
  RunState,
  StatusName,
} from './types';
import { BASE_ENERGY, HAND_SIZE } from './types';
import { MONSTERS } from '../data/monsters';
import { randomShuffle } from './rng';
import { dailyStartBlock } from './daily';
import { pactFirstTurnEnergyPenalty } from './pacts';
import { getEnemyPattern } from './summit';
import { appendBattleLog, type BattleLogDraft } from './battleLog';
import {
  calcAttackDamage,
  calcPlayerCardHit,
  canCaptureEnemy,
  ELEMENT_INFO,
  elementDamageBonus,
  emptyStatus,
  enemyMoveBaseDamage,
  getCardDef,
  getCardStats,
  getCurrentMove,
  getMonsterDef,
  relicAmount,
  scaleEnemyAmount,
} from './rules';

export interface ActionResult {
  run: RunState;
  events: CombatEvent[];
}

/* ----------------------------- Helpers ---------------------------- */

export function getActiveMonster(run: RunState): MonsterInstance | null {
  const battle = run.battle;
  if (!battle) return null;
  return run.party.find((m) => m.uid === battle.activeUid) ?? null;
}

function mustActive(run: RunState): MonsterInstance {
  const active = getActiveMonster(run);
  if (!active) throw new Error('Battle has no active monster');
  return active;
}

function ensureStatus(battle: BattleState, uid: string): CombatantStatus {
  if (!battle.partyStatus[uid]) battle.partyStatus[uid] = emptyStatus();
  return battle.partyStatus[uid];
}

const STATUS_LABEL: Record<StatusName, string> = {
  burn: 'Burn',
  weak: 'Weak',
  vulnerable: 'Vulnerable',
  strength: 'Strength',
};

interface EventLogOptions {
  skipSwitch?: boolean;
}

/** Convert events into readable log lines. Damage events are logged separately with math. */
function eventLogDrafts(events: CombatEvent[], fromIndex: number, turn: number, opts: EventLogOptions = {}): BattleLogDraft[] {
  const out: BattleLogDraft[] = [];
  for (let i = Math.max(0, fromIndex); i < events.length; i += 1) {
    const ev = events[i];
    switch (ev.type) {
      case 'switch':
        if (!opts.skipSwitch) {
          out.push({ turn, kind: 'switch', text: ev.automatic ? `${ev.toName} steps in.` : `Switched to ${ev.toName}.` });
        }
        break;
      case 'block':
        out.push({ turn, kind: 'block', text: ev.target === 'enemy' ? `Enemy gains ${ev.amount} Block.` : `Gains ${ev.amount} Block.` });
        break;
      case 'heal':
        out.push({ turn, kind: 'heal', text: ev.target === 'enemy' ? `Enemy heals ${ev.amount} HP.` : `Heals ${ev.amount} HP.` });
        break;
      case 'status':
        out.push({
          turn,
          kind: 'status',
          text:
            ev.target === 'enemy'
              ? `${STATUS_LABEL[ev.status]} +${ev.amount} on enemy.`
              : `${STATUS_LABEL[ev.status]} +${ev.amount} on active wildkin.`,
        });
        break;
      case 'energy':
        out.push({ turn, kind: 'system', text: `Gained ${ev.amount} Energy.` });
        break;
      case 'draw':
        out.push({ turn, kind: 'system', text: `Drew ${ev.count} card${ev.count === 1 ? '' : 's'}.` });
        break;
      case 'discard':
        out.push({ turn, kind: 'system', text: `Discarded ${ev.count} card${ev.count === 1 ? '' : 's'}.` });
        break;
      case 'exhaust':
        out.push({ turn, kind: 'system', text: `${ev.cardName} is exhausted.` });
        break;
      case 'relic':
        out.push({ turn, kind: 'system', text: `${ev.text}.` });
        break;
      case 'faint':
        out.push({ turn, kind: 'system', text: `${ev.name} fainted!` });
        break;
      case 'enrage':
        out.push({ turn, kind: 'status', text: `${ev.name} is enraged! +2 Strength.` });
        break;
      case 'enemyMove':
        out.push({ turn, kind: 'enemy', text: `${ev.monsterName} uses ${ev.moveName}!` });
        break;
      case 'capture':
        out.push({ turn, kind: 'system', text: `${ev.name} is caught!` });
        break;
      default:
        break;
    }
  }
  return out;
}

function signed(value: number): string {
  return value >= 0 ? `+ ${value}` : `− ${Math.abs(value)}`;
}

function playerHitDetail(input: {
  effects: CardEffects;
  upgradedHitBonus: number;
  elementBonus: number;
  cardElement: Element | 'none';
  activeStatus: CombatantStatus;
  enemyStatus: CombatantStatus;
  calc: { base: number; amount: number; effectiveness: Effectiveness };
  hits: number;
}): string {
  const pieces = [`Base ${input.effects.damage ?? 0}`];
  const bonus = input.effects.bonusVsStatus;
  if (bonus && (input.enemyStatus[bonus.status] ?? 0) > 0) {
    pieces.push(`+ ${bonus.amount} vs ${STATUS_LABEL[bonus.status]}`);
  }
  if (input.upgradedHitBonus > 0) pieces.push(`+ ${input.upgradedHitBonus} Keen Fang`);
  if (input.elementBonus > 0) pieces.push(`+ ${input.elementBonus} ${ELEMENT_INFO[input.cardElement].label} relic`);
  if (input.activeStatus.strength !== 0) pieces.push(`${signed(input.activeStatus.strength)} Strength`);
  const parts = [`${pieces.join(' ')} = ${input.calc.base} base`];
  if (input.activeStatus.weak > 0) parts.push('Weak ×0.75');
  if (input.enemyStatus.vulnerable > 0) parts.push('Vulnerable ×1.5');
  if (input.calc.effectiveness === 'super') parts.push('super effective ×1.5');
  if (input.calc.effectiveness === 'resisted') parts.push('resisted ×0.75');
  let text = `${parts.join('; ')} → ${input.calc.amount} per hit`;
  if (input.hits > 1) text += ` × ${input.hits} hits = ${input.calc.amount * input.hits} before Block`;
  return `${text}.`;
}

function enemyHitDetail(input: {
  scaled: number;
  base: number;
  assistMult?: number;
  strength: number;
  weak: boolean;
  vulnerable: boolean;
  calc: { amount: number; effectiveness: Effectiveness };
  hits: number;
}): string {
  const assist = input.assistMult !== undefined && input.assistMult > 0 && input.assistMult < 1 ? ` × ${input.assistMult} Assisted` : '';
  const baseText = input.base !== input.scaled ? `Base ${input.scaled}${assist} = ${input.base}` : `Base ${input.scaled}${assist}`;
  const pieces = [baseText];
  if (input.strength !== 0) pieces.push(`${signed(input.strength)} Strength`);
  const parts = [pieces.join(' ')];
  if (input.weak) parts.push('enemy Weak ×0.75');
  if (input.vulnerable) parts.push('Vulnerable ×1.5');
  if (input.calc.effectiveness === 'super') parts.push('super effective ×1.5');
  if (input.calc.effectiveness === 'resisted') parts.push('resisted ×0.75');
  let text = `${parts.join('; ')} → ${input.calc.amount} per hit`;
  if (input.hits > 1) text += ` × ${input.hits} hits = ${input.calc.amount * input.hits} before Block`;
  return `${text}.`;
}

/** Next living party member after `currentUid`, cycling through the party. */
export function findNextLivingUid(party: MonsterInstance[], currentUid: string): string | null {
  const idx = party.findIndex((m) => m.uid === currentUid);
  if (idx < 0) {
    const firstAlive = party.find((m) => m.hp > 0);
    return firstAlive ? firstAlive.uid : null;
  }
  for (let step = 1; step < party.length; step += 1) {
    const candidate = party[(idx + step) % party.length];
    if (candidate.hp > 0) return candidate.uid;
  }
  return null;
}

/** Draw cards for the battle on `run`; reshuffles discard into draw when needed. */
export function drawCards(run: RunState, count: number, events?: CombatEvent[]): number {
  const b = run.battle;
  if (!b) return 0;
  let drawn = 0;
  for (let i = 0; i < count; i += 1) {
    if (b.drawPile.length === 0) {
      if (b.discardPile.length === 0) break;
      b.drawPile = randomShuffle(run, b.discardPile);
      b.discardPile = [];
    }
    const card = b.drawPile.shift();
    if (!card) break;
    b.hand.push(card);
    drawn += 1;
  }
  if (drawn > 0 && events) events.push({ type: 'draw', count: drawn });
  return drawn;
}

function returnPlayedCard(card: CardInstance, defExhaust: boolean, battle: BattleState, events: CombatEvent[]): void {
  if (defExhaust) {
    battle.exhaustPile.push(card);
    const def = getCardDef(card.cardId);
    events.push({ type: 'exhaust', cardName: getCardStats(def, card.upgraded, card.upgradePath).name });
  } else {
    battle.discardPile.push(card);
  }
}

/* --------------------------- Battle start ------------------------- */

/**
 * Build the battle state for a new fight.
 * - Draw pile is a fresh shuffle of the full deck.
 * - Energy is 3 (+1 with First Spark Battery).
 * - Start-of-battle relics apply immediately.
 */
export function createBattle(run: RunState, enemy: BattleEnemy, nodeId: string): BattleState {
  const active = run.party.find((m) => m.hp > 0) ?? run.party[0];
  const partyStatus: Record<string, CombatantStatus> = {};
  for (const m of run.party) partyStatus[m.uid] = emptyStatus();

  const energyBonus = relicAmount(run, 'turn1Energy');
  const firstTurnEnergy = Math.max(0, BASE_ENERGY + energyBonus - pactFirstTurnEnergyPenalty(run));
  const startBlock = relicAmount(run, 'startBlock') + dailyStartBlock(run);
  if (startBlock > 0 && active) partyStatus[active.uid].block = startBlock;

  const battle: BattleState = {
    kind: enemy.kind,
    nodeId,
    floorRow: enemy.floorRow,
    activeUid: active.uid,
    partyStatus,
    energy: firstTurnEnergy,
    maxEnergy: BASE_ENERGY,
    turn: 1,
    drawPile: randomShuffle(run, run.deck.map((c) => ({ ...c }))),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    enemy,
    phase: 'player',
    cardsPlayed: 0,
    attacksPlayed: 0,
    captured: false,
    log: [],
  };
  appendBattleLog(battle, {
    turn: 1,
    kind: 'system',
    text: `Battle start — ${getMonsterDef(enemy.speciesId).name} appears.`,
  });

  const firstDraw = HAND_SIZE + relicAmount(run, 'turn1Draw');
  // Draw directly from the battle state before it is attached to the run.
  let drawn = 0;
  for (let i = 0; i < firstDraw; i += 1) {
    if (battle.drawPile.length === 0) {
      if (battle.discardPile.length === 0) break;
      battle.drawPile = randomShuffle(run, battle.discardPile);
      battle.discardPile = [];
    }
    const card = battle.drawPile.shift();
    if (!card) break;
    battle.hand.push(card);
    drawn += 1;
  }
  if (drawn > 0) battle.hand = [...battle.hand]; // keep hand in draw order
  return battle;
}

/* --------------------------- Play validation ---------------------- */

export function canPlayCardInstance(run: RunState, instance: CardInstance): boolean {
  const b = run.battle;
  if (!b || b.phase !== 'player') return false;
  const def = getCardDef(instance.cardId);
  const stats = getCardStats(def, instance.upgraded, instance.upgradePath);
  if (stats.cost > b.energy) return false;
  if (stats.effects.capture) return canCaptureEnemy(b.enemy);
  return true;
}

export function canPlayCard(run: RunState, handIndex: number): boolean {
  const b = run.battle;
  if (!b) return false;
  const inst = b.hand[handIndex];
  if (!inst) return false;
  return canPlayCardInstance(run, inst);
}

/** Index of a playable Capture card in hand, or -1. */
export function findCaptureCardIndex(run: RunState): number {
  const b = run.battle;
  if (!b || b.phase !== 'player' || !canCaptureEnemy(b.enemy)) return -1;
  return b.hand.findIndex((inst) => {
    const stats = getCardStats(getCardDef(inst.cardId), inst.upgraded, inst.upgradePath);
    return Boolean(stats.effects.capture) && canPlayCardInstance(run, inst);
  });
}

/* ---------------------------- Switching --------------------------- */

function switchTo(
  run: RunState,
  battle: BattleState,
  targetUid: string,
  events: CombatEvent[],
  opts: { automatic: boolean; triggerRelic: boolean },
): boolean {
  if (targetUid === battle.activeUid) return false;
  const target = run.party.find((m) => m.uid === targetUid);
  if (!target || target.hp <= 0) return false;
  battle.activeUid = targetUid;
  events.push({
    type: 'switch',
    toUid: targetUid,
    toName: getMonsterDef(target.speciesId).name,
    automatic: opts.automatic,
  });
  if (opts.triggerRelic) {
    const bonus = relicAmount(run, 'blockOnSwitch');
    if (bonus > 0) {
      const status = ensureStatus(battle, targetUid);
      status.block += bonus;
      events.push({ type: 'block', target: 'player', amount: bonus });
    }
  }
  return true;
}

/**
 * Manual swap during the player's turn. Costs 1 Energy (no card needed).
 * Swap Bell grants Block to the incoming monster.
 */
export function switchActive(run: RunState, targetUid: string): ActionResult {
  const battle = run.battle;
  if (!battle || battle.phase !== 'player') return { run, events: [] };
  if (targetUid === battle.activeUid) return { run, events: [] };
  const target = run.party.find((m) => m.uid === targetUid);
  if (!target || target.hp <= 0 || battle.energy < 1) return { run, events: [] };

  const next = structuredClone(run);
  const nextBattle = next.battle!;
  const events: CombatEvent[] = [];
  nextBattle.energy -= 1;
  const switchStart = events.length;
  switchTo(next, nextBattle, targetUid, events, { automatic: false, triggerRelic: true });
  const log: BattleLogDraft[] = [
    { turn: nextBattle.turn, kind: 'switch', text: `Switched to ${getMonsterDef(target.speciesId).name} (1 Energy).` },
    ...eventLogDrafts(events, switchStart, nextBattle.turn, { skipSwitch: true }),
  ];
  appendBattleLog(nextBattle, log);
  return { run: next, events };
}

/* ------------------------------ Damage ---------------------------- */

function applyEnemyDamage(
  battle: BattleState,
  amount: number,
  effectiveness: Effectiveness,
  source: 'attack' | 'burn' | 'self',
  events: CombatEvent[],
  label?: string,
): number {
  const enemy = battle.enemy;
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  const hpLoss = Math.min(enemy.hp, amount - blocked);
  enemy.hp -= hpLoss;
  events.push({
    type: 'damage',
    target: 'enemy',
    amount: hpLoss,
    blocked,
    effectiveness,
    source,
    label,
  });
  return hpLoss;
}

/* ----------------------------- Play card -------------------------- */

/**
 * Resolve playing the card at `handIndex`.
 * Order: switchNext → damage hits → applyEnemy → applySelf → block / heal /
 * energy / draw / loseHp. Capture cards end the battle immediately.
 */
export function playCard(run: RunState, handIndex: number): ActionResult {
  const battle = run.battle;
  if (!battle || battle.phase !== 'player') return { run, events: [] };
  const instance = battle.hand[handIndex];
  if (!instance || !canPlayCardInstance(run, instance)) return { run, events: [] };

  const next = structuredClone(run);
  const b = next.battle!;
  const card = b.hand[handIndex];
  const def = getCardDef(card.cardId);
  const stats = getCardStats(def, card.upgraded, card.upgradePath);
  const effects: CardEffects = stats.effects;
  const events: CombatEvent[] = [];
  const turn = b.turn;

  b.energy -= stats.cost;
  b.hand.splice(handIndex, 1);
  b.cardsPlayed += 1;

  events.push({
    type: 'cardPlayed',
    cardId: card.cardId,
    cardName: stats.name,
    cost: stats.cost,
    element: def.element,
    cardType: def.type,
    ...(def.monsterId ? { monsterId: def.monsterId } : {}),
    upgraded: card.upgraded,
  });

  const log: BattleLogDraft[] = [
    { turn, kind: 'card', text: `Played ${stats.name}${stats.cost > 0 ? ` (${stats.cost} Energy)` : ''}.` },
  ];

  /* ---- Bond growth: playing a card builds trust with its species ---- */
  const bondActor = mustActive(next);
  const bondSpeciesId = def.monsterId && MONSTERS[def.monsterId] ? def.monsterId : bondActor.speciesId;
  events.push({ type: 'bond', speciesId: bondSpeciesId, amount: 1, label: stats.name });

  /* ---- Capture ends the battle on the spot ---- */
  if (effects.capture) {
    const enemy = b.enemy;
    const enemyDef = getMonsterDef(enemy.speciesId);
    b.captured = true;
    b.phase = 'won';
    b.discardPile.push(card);
    events.push({ type: 'capture', success: true, name: enemyDef.name, speciesId: enemyDef.id });
    events.push({ type: 'victory', reason: 'capture' });
    events.push({ type: 'bond', speciesId: bondActor.speciesId, amount: 2 });
    log.push({ turn, kind: 'system', text: `${enemyDef.name} is caught! Battle won.` });
    appendBattleLog(b, log);
    return { run: next, events };
  }

  /* ---- Optional free switch before everything else ---- */
  if (effects.switchNext) {
    const switchMark = events.length;
    const targetUid = findNextLivingUid(next.party, b.activeUid);
    if (targetUid) {
      switchTo(next, b, targetUid, events, { automatic: false, triggerRelic: true });
    }
    log.push(...eventLogDrafts(events, switchMark, turn));
  }

  let active = mustActive(next);
  let activeStatus = ensureStatus(b, active.uid);

  /* ---- Damage hits ---- */
  if (effects.damage && effects.damage > 0) {
    const hits = Math.max(1, effects.hits ?? 1);
    const keenFang = cardTypeIsAttack(def.type) && b.attacksPlayed === 0 ? relicAmount(next, 'firstAttackBonus') : 0;
    const elementBonus = elementDamageBonus(next, def.element);
    const enemyDef = getMonsterDef(b.enemy.speciesId);
    const enemyHpStart = b.enemy.hp;
    const enemyBlockStart = b.enemy.block;
    let totalBlocked = 0;
    let totalHpLoss = 0;
    let hitsLanded = 0;
    let lastCalc: ReturnType<typeof calcPlayerCardHit> | null = null;
    let lastActiveStatus: CombatantStatus | null = null;
    let lastEnemyStatus: CombatantStatus | null = null;
    for (let h = 0; h < hits; h += 1) {
      if (b.enemy.hp <= 0) break;
      activeStatus = ensureStatus(b, b.activeUid);
      const enemyStatusSnapshot: CombatantStatus = { ...b.enemy };
      const calc = calcPlayerCardHit({
        run: next,
        cardDef: def,
        effects,
        upgradedHitBonus: keenFang,
        activeStatus,
        enemyStatus: b.enemy,
        enemyElement: enemyDef.element,
        keenFangActive: keenFang > 0,
      });
      const blockedBefore = Math.min(b.enemy.block, calc.amount);
      const hpLoss = applyEnemyDamage(b, calc.amount, calc.effectiveness, 'attack', events, stats.name);
      totalBlocked += blockedBefore;
      totalHpLoss += hpLoss;
      hitsLanded += 1;
      lastCalc = calc;
      lastActiveStatus = { ...activeStatus };
      lastEnemyStatus = enemyStatusSnapshot;
    }
    if (cardTypeIsAttack(def.type)) b.attacksPlayed += 1;
    if (hitsLanded > 0 && lastCalc && lastActiveStatus && lastEnemyStatus) {
      const dmgText =
        hitsLanded > 1
          ? `${lastCalc.amount} × ${hitsLanded} = ${lastCalc.amount * hitsLanded} damage`
          : `${lastCalc.amount} damage`;
      let text = `${stats.name} deals ${dmgText} to ${enemyDef.name}`;
      if (enemyBlockStart > 0 || totalBlocked > 0) {
        text += ` (${totalBlocked} absorbed by Block, ${totalHpLoss} HP lost)`;
      }
      text += `. Enemy HP ${enemyHpStart} → ${b.enemy.hp}.`;
      if (b.enemy.hp <= 0) text += ' Defeated!';
      const math = playerHitDetail({
        effects,
        upgradedHitBonus: keenFang,
        elementBonus,
        cardElement: def.element,
        activeStatus: lastActiveStatus,
        enemyStatus: lastEnemyStatus,
        calc: lastCalc,
        hits: hitsLanded,
      });
      const detail = `${math} Enemy Block absorbed ${totalBlocked}; ${totalHpLoss} HP lost; HP ${enemyHpStart} → ${b.enemy.hp}.`;
      log.push({ turn, kind: 'damage', text, detail });
    }
  }

  if (b.enemy.hp <= 0) {
    b.enemy.hp = 0;
    b.phase = 'won';
    const returnMark = events.length;
    returnPlayedCard(card, Boolean(def.exhaust), b, events);
    events.push({ type: 'victory', reason: 'defeat' });
    events.push({ type: 'bond', speciesId: mustActive(next).speciesId, amount: 2 });
    log.push(...eventLogDrafts(events, returnMark, turn));
    log.push({ turn, kind: 'system', text: `${getMonsterDef(b.enemy.speciesId).name} is defeated. Battle won.` });
    appendBattleLog(b, log);
    return { run: next, events };
  }

  /* ---- Apply statuses to the enemy ---- */
  if (effects.applyEnemy) {
    const before = events.length;
    const burnBonus = relicAmount(next, 'burnBonus');
    (['burn', 'weak', 'vulnerable'] as const).forEach((key) => {
      const base = effects.applyEnemy?.[key] ?? 0;
      if (base > 0) {
        const value = key === 'burn' ? base + burnBonus : base;
        b.enemy[key] += value;
        events.push({ type: 'status', target: 'enemy', status: key, amount: value });
      }
    });
    log.push(...eventLogDrafts(events, before, turn));
  }

  /* ---- Apply statuses to the active monster ---- */
  if (effects.applySelf) {
    const before = events.length;
    active = mustActive(next);
    activeStatus = ensureStatus(b, active.uid);
    (['burn', 'weak', 'vulnerable', 'strength'] as const).forEach((key) => {
      const value = effects.applySelf?.[key] ?? 0;
      if (value > 0) {
        activeStatus[key] += value;
        events.push({ type: 'status', target: 'player', status: key, amount: value });
      }
    });
    log.push(...eventLogDrafts(events, before, turn));
  }

  /* ---- Block ---- */
  if (effects.block && effects.block > 0) {
    const before = events.length;
    active = mustActive(next);
    activeStatus = ensureStatus(b, active.uid);
    activeStatus.block += effects.block;
    events.push({ type: 'block', target: 'player', amount: effects.block });
    log.push(...eventLogDrafts(events, before, turn));
  }

  /* ---- Heal active ---- */
  if (effects.heal && effects.heal > 0) {
    const before = events.length;
    active = mustActive(next);
    const healed = Math.min(active.maxHp - active.hp, effects.heal);
    if (healed > 0) {
      active.hp += healed;
      events.push({ type: 'heal', target: 'player', amount: healed });
      log.push(...eventLogDrafts(events, before, turn));
    } else {
      log.push({ turn, kind: 'heal', text: 'Heal had no effect (already at full HP).' });
    }
  }

  /* ---- Energy ---- */
  if (effects.energy && effects.energy > 0) {
    const before = events.length;
    b.energy += effects.energy;
    events.push({ type: 'energy', amount: effects.energy });
    log.push(...eventLogDrafts(events, before, turn));
  }

  /* ---- Draw ---- */
  if (effects.draw && effects.draw > 0) {
    const before = events.length;
    drawCards(next, effects.draw, events);
    log.push(...eventLogDrafts(events, before, turn));
  }

  /* ---- Self HP cost (ignores Block, never drops below 1) ---- */
  if (effects.loseHp && effects.loseHp > 0) {
    active = mustActive(next);
    const activeName = getMonsterDef(active.speciesId).name;
    const hpBefore = active.hp;
    const loss = Math.max(0, Math.min(effects.loseHp, active.hp - 1));
    if (loss > 0) {
      active.hp -= loss;
      events.push({
        type: 'damage',
        target: 'player',
        amount: loss,
        blocked: 0,
        effectiveness: 'neutral',
        source: 'self',
      });
      log.push({
        turn,
        kind: 'damage',
        text: `${activeName} loses ${loss} HP.`,
        detail: `Self HP costs ignore Block and cannot drop HP below 1. ${activeName} HP ${hpBefore} → ${active.hp}.`,
      });
    } else {
      log.push({
        turn,
        kind: 'damage',
        text: `${activeName} loses 0 HP (cannot drop below 1).`,
        detail: 'Self HP costs ignore Block and cannot drop HP below 1. HP stays at 1.',
      });
    }
  }

  const beforeReturn = events.length;
  returnPlayedCard(card, Boolean(def.exhaust), b, events);
  log.push(...eventLogDrafts(events, beforeReturn, turn));
  appendBattleLog(b, log);
  return { run: next, events };
}

function cardTypeIsAttack(type: string): boolean {
  return type === 'attack';
}

/** Catch button: plays the first playable Capture card in hand, if any. */
export function catchWithButton(run: RunState): ActionResult {
  const index = findCaptureCardIndex(run);
  if (index < 0) return { run, events: [] };
  return playCard(run, index);
}

/* --------------------------- Faint handling ----------------------- */

function handleActiveFaint(run: RunState, battle: BattleState, events: CombatEvent[]): boolean {
  const active = run.party.find((m) => m.uid === battle.activeUid);
  if (!active || active.hp > 0) return true; // nobody fainted
  events.push({ type: 'faint', name: getMonsterDef(active.speciesId).name });
  const nextUid = findNextLivingUid(run.party, battle.activeUid);
  if (!nextUid) {
    battle.phase = 'lost';
    events.push({ type: 'defeat' });
    return false;
  }
  switchTo(run, battle, nextUid, events, { automatic: true, triggerRelic: false });
  return true;
}

/* --------------------------- End player turn ---------------------- */

/**
 * End the player's turn:
 * discard hand → tick active Burn (ignores Block) → tick Weak/Vulnerable →
 * faint check (free auto-switch) → enemy phase starts.
 */
export function endPlayerTurn(run: RunState): ActionResult {
  const battle = run.battle;
  if (!battle || battle.phase !== 'player') return { run, events: [] };

  const next = structuredClone(run);
  const b = next.battle!;
  const events: CombatEvent[] = [];
  const active = mustActive(next);
  const activeName = getMonsterDef(active.speciesId).name;
  const status = ensureStatus(b, active.uid);
  const turn = b.turn;
  const log: BattleLogDraft[] = [{ turn, kind: 'system', text: `Turn ${turn} ended.` }];

  if (b.hand.length > 0) {
    const count = b.hand.length;
    b.discardPile.push(...b.hand);
    b.hand = [];
    events.push({ type: 'discard', count });
    log.push({ turn, kind: 'system', text: `Discarded ${count} card${count === 1 ? '' : 's'}.` });
  }

  // Burn: end-of-turn damage that ignores Block, then Burn drops by 1.
  if (status.burn > 0) {
    const burnBefore = status.burn;
    const hpBefore = active.hp;
    const dmg = Math.min(active.hp, status.burn);
    if (dmg > 0) {
      active.hp -= dmg;
      events.push({
        type: 'damage',
        target: 'player',
        amount: dmg,
        blocked: 0,
        effectiveness: 'neutral',
        source: 'burn',
      });
      log.push({
        turn,
        kind: 'damage',
        text: `${activeName} takes ${dmg} Burn damage.`,
        detail: `Burn ${burnBefore} ignores Block and drops to ${burnBefore - 1}. ${activeName} HP ${hpBefore} → ${active.hp}.`,
      });
    }
    status.burn -= 1;
  }

  // Weak / Vulnerable tick down at the end of the affected monster's turn.
  const weakBefore = status.weak;
  const vulnerableBefore = status.vulnerable;
  if (status.weak > 0) status.weak -= 1;
  if (status.vulnerable > 0) status.vulnerable -= 1;
  if (weakBefore > 0) log.push({ turn, kind: 'status', text: `Weak on ${activeName} drops to ${status.weak}.` });
  if (vulnerableBefore > 0) {
    log.push({ turn, kind: 'status', text: `Vulnerable on ${activeName} drops to ${status.vulnerable}.` });
  }

  const faintMark = events.length;
  const alive = handleActiveFaint(next, b, events);
  log.push(...eventLogDrafts(events, faintMark, turn));
  if (!alive) {
    log.push({ turn, kind: 'system', text: 'Your party has no wildkin left able to fight.' });
    appendBattleLog(b, log);
    return { run: next, events };
  }

  b.phase = 'enemy';
  appendBattleLog(b, log);
  return { run: next, events };
}

/* --------------------------- Enemy turn --------------------------- */

/**
 * Resolve the enemy's telegraphed move, end-of-enemy-turn effects, and the
 * start of the player's next turn (energy refill, Block reset, draw 5).
 */
export function resolveEnemyTurn(run: RunState): ActionResult {
  const battle = run.battle;
  if (!battle || battle.phase !== 'enemy') return { run, events: [] };

  const next = structuredClone(run);
  const b = next.battle!;
  const events: CombatEvent[] = [];
  const enemy = b.enemy;
  const enemyDef = getMonsterDef(enemy.speciesId);
  const move = getCurrentMove(enemy);
  const turn = b.turn;
  const log: BattleLogDraft[] = [];

  // Enemy Block from its previous turn expires now.
  enemy.block = 0;

  events.push({ type: 'enemyMove', moveName: move.name, monsterName: enemyDef.name });
  log.push({ turn, kind: 'enemy', text: `${enemyDef.name} uses ${move.name}!` });

  const active = mustActive(next);
  const status = ensureStatus(b, active.uid);

  /* ---- Attack hits ---- */
  if (move.damage && move.damage > 0) {
    const hits = Math.max(1, move.hits ?? 1);
    const rawScaled = scaleEnemyAmount(move.damage, enemy.kind, enemy.floorRow);
    const base = enemyMoveBaseDamage(enemy, move);
    const element = move.element ?? enemyDef.element;
    const activeName = getMonsterDef(active.speciesId).name;
    const activeDef = getMonsterDef(active.speciesId);
    const hpStart = active.hp;
    const blockStart = status.block;
    const vulnerable = status.vulnerable > 0;
    let totalBlocked = 0;
    let totalHpLoss = 0;
    let hitsLanded = 0;
    let lastCalc: ReturnType<typeof calcAttackDamage> | null = null;
    for (let h = 0; h < hits; h += 1) {
      if (active.hp <= 0) break;
      const calc = calcAttackDamage({
        base,
        attackerStrength: enemy.strength,
        attackerWeak: enemy.weak > 0,
        defenderVulnerable: vulnerable,
        attackElement: element,
        defenderElement: activeDef.element,
      });
      const blocked = Math.min(status.block, calc.amount);
      status.block -= blocked;
      const hpLoss = Math.min(active.hp, calc.amount - blocked);
      active.hp -= hpLoss;
      totalBlocked += blocked;
      totalHpLoss += hpLoss;
      hitsLanded += 1;
      lastCalc = calc;
      events.push({
        type: 'damage',
        target: 'player',
        amount: hpLoss,
        blocked,
        effectiveness: calc.effectiveness,
        source: 'attack',
        label: move.name,
      });
    }
    if (hitsLanded > 0 && lastCalc) {
      const dmgText =
        hitsLanded > 1
          ? `${lastCalc.amount} × ${hitsLanded} = ${lastCalc.amount * hitsLanded} damage`
          : `${lastCalc.amount} damage`;
      let text = `${move.name} deals ${dmgText} to ${activeName}`;
      if (blockStart > 0 || totalBlocked > 0) {
        text += ` (${totalBlocked} absorbed by Block, ${totalHpLoss} HP lost)`;
      }
      text += `. ${activeName} HP ${hpStart} → ${active.hp}.`;
      if (active.hp <= 0) text += ` ${activeName} faints!`;
      const math = enemyHitDetail({
        scaled: rawScaled,
        base,
        assistMult: enemy.assistDamageMult,
        strength: enemy.strength,
        weak: enemy.weak > 0,
        vulnerable,
        calc: lastCalc,
        hits: hitsLanded,
      });
      const detail = `${math} Block absorbed ${totalBlocked}; ${totalHpLoss} HP lost; HP ${hpStart} → ${active.hp}.`;
      log.push({ turn, kind: 'damage', text, detail });
    }
  }

  /* ---- Self block ---- */
  if (move.block && move.block > 0) {
    const before = events.length;
    const amount = scaleEnemyAmount(move.block, enemy.kind, enemy.floorRow);
    enemy.block += amount;
    events.push({ type: 'block', target: 'enemy', amount });
    log.push(...eventLogDrafts(events, before, turn));
  }

  /* ---- Self heal ---- */
  if (move.heal && move.heal > 0) {
    const before = events.length;
    const amount = scaleEnemyAmount(move.heal, enemy.kind, enemy.floorRow);
    const healed = Math.min(enemy.maxHp - enemy.hp, amount);
    if (healed > 0) {
      enemy.hp += healed;
      events.push({ type: 'heal', target: 'enemy', amount: healed });
      log.push(...eventLogDrafts(events, before, turn));
    }
  }

  /* ---- Strength buff ---- */
  if (move.strength && move.strength > 0) {
    const before = events.length;
    enemy.strength += move.strength;
    events.push({ type: 'status', target: 'enemy', status: 'strength', amount: move.strength });
    log.push(...eventLogDrafts(events, before, turn));
  }

  /* ---- Statuses inflicted on the player's active monster ---- */
  if (move.applyPlayer) {
    const before = events.length;
    (['burn', 'weak', 'vulnerable'] as const).forEach((key) => {
      const value = move.applyPlayer?.[key] ?? 0;
      if (value > 0) {
        status[key] += value;
        events.push({ type: 'status', target: 'player', status: key, amount: value });
      }
    });
    log.push(...eventLogDrafts(events, before, turn));
  }

  /* ---- Advance the telegraphed move ---- */
  const patternLen = Math.max(1, getEnemyPattern(enemyDef, enemy.variant).length);
  enemy.patternIndex = (enemy.patternIndex + 1) % patternLen;

  /* ---- Boss enrage at half HP ---- */
  if (enemy.kind === 'boss' && !enemy.enraged && enemy.hp > 0 && enemy.hp * 2 <= enemy.maxHp) {
    const before = events.length;
    enemy.enraged = true;
    enemy.strength += 2;
    events.push({ type: 'enrage', name: enemyDef.name });
    events.push({ type: 'status', target: 'enemy', status: 'strength', amount: 2 });
    log.push(...eventLogDrafts(events, before, turn));
  }

  /* ---- Faint check. No living ally = defeat. ---- */
  const faintMark = events.length;
  const alive = handleActiveFaint(next, b, events);
  log.push(...eventLogDrafts(events, faintMark, turn));
  if (!alive) {
    log.push({ turn, kind: 'system', text: 'Your party has no wildkin left able to fight.' });
    appendBattleLog(b, log);
    return { run: next, events };
  }

  /* ---- End of enemy turn: Burn, then Weak / Vulnerable tick down ---- */
  if (enemy.burn > 0 && enemy.hp > 0) {
    const burnBefore = enemy.burn;
    const hpBefore = enemy.hp;
    const dmg = Math.min(enemy.hp, enemy.burn);
    if (dmg > 0) {
      enemy.hp -= dmg;
      events.push({
        type: 'damage',
        target: 'enemy',
        amount: dmg,
        blocked: 0,
        effectiveness: 'neutral',
        source: 'burn',
      });
      log.push({
        turn,
        kind: 'damage',
        text: `${enemyDef.name} takes ${dmg} Burn damage.`,
        detail: `Burn ${burnBefore} ignores Block and drops to ${burnBefore - 1}. ${enemyDef.name} HP ${hpBefore} → ${enemy.hp}.`,
      });
    }
    enemy.burn -= 1;
  }
  const enemyWeakBefore = enemy.weak;
  const enemyVulnerableBefore = enemy.vulnerable;
  if (enemy.weak > 0) enemy.weak -= 1;
  if (enemy.vulnerable > 0) enemy.vulnerable -= 1;
  if (enemyWeakBefore > 0) log.push({ turn, kind: 'status', text: `Weak on ${enemyDef.name} drops to ${enemy.weak}.` });
  if (enemyVulnerableBefore > 0) {
    log.push({ turn, kind: 'status', text: `Vulnerable on ${enemyDef.name} drops to ${enemy.vulnerable}.` });
  }

  if (enemy.hp <= 0) {
    enemy.hp = 0;
    b.phase = 'won';
    events.push({ type: 'victory', reason: 'defeat' });
    events.push({ type: 'bond', speciesId: mustActive(next).speciesId, amount: 2 });
    log.push({ turn, kind: 'system', text: `${enemyDef.name} is defeated. Battle won.` });
    appendBattleLog(b, log);
    return { run: next, events };
  }

  /* ---- Start of the player's next turn ---- */
  b.turn += 1;
  b.energy = b.maxEnergy;
  for (const uid of Object.keys(b.partyStatus)) {
    b.partyStatus[uid].block = 0;
  }
  const nextTurn = b.turn;
  log.push({ turn: nextTurn, kind: 'system', text: `Turn ${nextTurn} begins. Energy refilled and Block reset.` });
  const drawMark = events.length;
  drawCards(next, HAND_SIZE, events);
  log.push(...eventLogDrafts(events, drawMark, nextTurn));
  b.phase = 'player';
  appendBattleLog(b, log);

  return { run: next, events };
}

/* ------------------------- Debug / test helpers ------------------- */

export const STATUS_KEYS: StatusName[] = ['burn', 'weak', 'vulnerable', 'strength'];
