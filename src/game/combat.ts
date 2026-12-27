import type {
  BattleEnemy,
  BattleState,
  CardEffects,
  CardInstance,
  CombatEvent,
  CombatantStatus,
  Effectiveness,
  MonsterInstance,
  RunState,
  StatusName,
} from './types';
import { BASE_ENERGY, HAND_SIZE } from './types';
import {
  calcAttackDamage,
  calcPlayerCardHit,
  canCaptureEnemy,
  emptyStatus,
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

export function shuffle<T>(list: T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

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
      b.drawPile = shuffle(b.discardPile);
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
    events.push({ type: 'exhaust', cardName: getCardStats(def, card.upgraded).name });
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
  const startBlock = relicAmount(run, 'startBlock');
  if (startBlock > 0 && active) partyStatus[active.uid].block = startBlock;

  const battle: BattleState = {
    kind: enemy.kind,
    nodeId,
    floorRow: enemy.floorRow,
    activeUid: active.uid,
    partyStatus,
    energy: BASE_ENERGY + energyBonus,
    maxEnergy: BASE_ENERGY,
    turn: 1,
    drawPile: shuffle(run.deck.map((c) => ({ ...c }))),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    enemy,
    phase: 'player',
    cardsPlayed: 0,
    attacksPlayed: 0,
    captured: false,
  };

  const firstDraw = HAND_SIZE + relicAmount(run, 'turn1Draw');
  // Draw directly from the battle state before it is attached to the run.
  let drawn = 0;
  for (let i = 0; i < firstDraw; i += 1) {
    if (battle.drawPile.length === 0) {
      if (battle.discardPile.length === 0) break;
      battle.drawPile = shuffle(battle.discardPile);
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
  const stats = getCardStats(def, instance.upgraded);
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
    const stats = getCardStats(getCardDef(inst.cardId), inst.upgraded);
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
  switchTo(next, nextBattle, targetUid, events, { automatic: false, triggerRelic: true });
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
  const stats = getCardStats(def, card.upgraded);
  const effects: CardEffects = stats.effects;
  const events: CombatEvent[] = [];

  b.energy -= stats.cost;
  b.hand.splice(handIndex, 1);
  b.cardsPlayed += 1;

  /* ---- Capture ends the battle on the spot ---- */
  if (effects.capture) {
    const enemy = b.enemy;
    const enemyDef = getMonsterDef(enemy.speciesId);
    b.captured = true;
    b.phase = 'won';
    b.discardPile.push(card);
    events.push({ type: 'capture', success: true, name: enemyDef.name, speciesId: enemyDef.id });
    events.push({ type: 'victory', reason: 'capture' });
    return { run: next, events };
  }

  /* ---- Optional free switch before everything else ---- */
  if (effects.switchNext) {
    const targetUid = findNextLivingUid(next.party, b.activeUid);
    if (targetUid) {
      switchTo(next, b, targetUid, events, { automatic: false, triggerRelic: true });
    }
  }

  let active = mustActive(next);
  let activeStatus = ensureStatus(b, active.uid);

  /* ---- Damage hits ---- */
  if (effects.damage && effects.damage > 0) {
    const hits = Math.max(1, effects.hits ?? 1);
    const keenFang = cardTypeIsAttack(def.type) && b.attacksPlayed === 0 ? relicAmount(next, 'firstAttackBonus') : 0;
    const enemyDef = getMonsterDef(b.enemy.speciesId);
    for (let h = 0; h < hits; h += 1) {
      if (b.enemy.hp <= 0) break;
      activeStatus = ensureStatus(b, b.activeUid);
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
      applyEnemyDamage(b, calc.amount, calc.effectiveness, 'attack', events, stats.name);
    }
    if (cardTypeIsAttack(def.type)) b.attacksPlayed += 1;
  }

  if (b.enemy.hp <= 0) {
    b.enemy.hp = 0;
    b.phase = 'won';
    returnPlayedCard(card, Boolean(def.exhaust), b, events);
    events.push({ type: 'victory', reason: 'defeat' });
    return { run: next, events };
  }

  /* ---- Apply statuses to the enemy ---- */
  if (effects.applyEnemy) {
    const burnBonus = relicAmount(next, 'burnBonus');
    (['burn', 'weak', 'vulnerable'] as const).forEach((key) => {
      const base = effects.applyEnemy?.[key] ?? 0;
      if (base > 0) {
        const value = key === 'burn' ? base + burnBonus : base;
        b.enemy[key] += value;
        events.push({ type: 'status', target: 'enemy', status: key, amount: value });
      }
    });
  }

  /* ---- Apply statuses to the active monster ---- */
  if (effects.applySelf) {
    active = mustActive(next);
    activeStatus = ensureStatus(b, active.uid);
    (['burn', 'weak', 'vulnerable', 'strength'] as const).forEach((key) => {
      const value = effects.applySelf?.[key] ?? 0;
      if (value > 0) {
        activeStatus[key] += value;
        events.push({ type: 'status', target: 'player', status: key, amount: value });
      }
    });
  }

  /* ---- Block ---- */
  if (effects.block && effects.block > 0) {
    active = mustActive(next);
    activeStatus = ensureStatus(b, active.uid);
    activeStatus.block += effects.block;
    events.push({ type: 'block', target: 'player', amount: effects.block });
  }

  /* ---- Heal active ---- */
  if (effects.heal && effects.heal > 0) {
    active = mustActive(next);
    const healed = Math.min(active.maxHp - active.hp, effects.heal);
    if (healed > 0) {
      active.hp += healed;
      events.push({ type: 'heal', target: 'player', amount: healed });
    }
  }

  /* ---- Energy ---- */
  if (effects.energy && effects.energy > 0) {
    b.energy += effects.energy;
    events.push({ type: 'energy', amount: effects.energy });
  }

  /* ---- Draw ---- */
  if (effects.draw && effects.draw > 0) {
    drawCards(next, effects.draw, events);
  }

  /* ---- Self HP cost (ignores Block, never drops below 1) ---- */
  if (effects.loseHp && effects.loseHp > 0) {
    active = mustActive(next);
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
    }
  }

  returnPlayedCard(card, Boolean(def.exhaust), b, events);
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
  const status = ensureStatus(b, active.uid);

  if (b.hand.length > 0) {
    const count = b.hand.length;
    b.discardPile.push(...b.hand);
    b.hand = [];
    events.push({ type: 'discard', count });
  }

  // Burn: end-of-turn damage that ignores Block, then Burn drops by 1.
  if (status.burn > 0) {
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
    }
    status.burn -= 1;
  }

  // Weak / Vulnerable tick down at the end of the affected monster's turn.
  if (status.weak > 0) status.weak -= 1;
  if (status.vulnerable > 0) status.vulnerable -= 1;

  if (!handleActiveFaint(next, b, events)) {
    return { run: next, events };
  }

  b.phase = 'enemy';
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

  // Enemy Block from its previous turn expires now.
  enemy.block = 0;

  events.push({ type: 'enemyMove', moveName: move.name, monsterName: enemyDef.name });

  let active = mustActive(next);
  let status = ensureStatus(b, active.uid);

  /* ---- Attack hits ---- */
  if (move.damage && move.damage > 0) {
    const hits = Math.max(1, move.hits ?? 1);
    const base = scaleEnemyAmount(move.damage, enemy.kind, enemy.floorRow);
    const element = move.element ?? enemyDef.element;
    for (let h = 0; h < hits; h += 1) {
      if (active.hp <= 0) break;
      const calc = calcAttackDamage({
        base,
        attackerStrength: enemy.strength,
        attackerWeak: enemy.weak > 0,
        defenderVulnerable: status.vulnerable > 0,
        attackElement: element,
        defenderElement: getMonsterDef(active.speciesId).element,
      });
      const blocked = Math.min(status.block, calc.amount);
      status.block -= blocked;
      const hpLoss = Math.min(active.hp, calc.amount - blocked);
      active.hp -= hpLoss;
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
  }

  /* ---- Self block ---- */
  if (move.block && move.block > 0) {
    const amount = scaleEnemyAmount(move.block, enemy.kind, enemy.floorRow);
    enemy.block += amount;
    events.push({ type: 'block', target: 'enemy', amount });
  }

  /* ---- Self heal ---- */
  if (move.heal && move.heal > 0) {
    const amount = scaleEnemyAmount(move.heal, enemy.kind, enemy.floorRow);
    const healed = Math.min(enemy.maxHp - enemy.hp, amount);
    if (healed > 0) {
      enemy.hp += healed;
      events.push({ type: 'heal', target: 'enemy', amount: healed });
    }
  }

  /* ---- Strength buff ---- */
  if (move.strength && move.strength > 0) {
    enemy.strength += move.strength;
    events.push({ type: 'status', target: 'enemy', status: 'strength', amount: move.strength });
  }

  /* ---- Statuses inflicted on the player's active monster ---- */
  if (move.applyPlayer) {
    (['burn', 'weak', 'vulnerable'] as const).forEach((key) => {
      const value = move.applyPlayer?.[key] ?? 0;
      if (value > 0) {
        status[key] += value;
        events.push({ type: 'status', target: 'player', status: key, amount: value });
      }
    });
  }

  /* ---- Advance the telegraphed move ---- */
  const patternLen = Math.max(1, enemyDef.movePattern.length);
  enemy.patternIndex = (enemy.patternIndex + 1) % patternLen;

  /* ---- Boss enrage at half HP ---- */
  if (enemy.kind === 'boss' && !enemy.enraged && enemy.hp > 0 && enemy.hp * 2 <= enemy.maxHp) {
    enemy.enraged = true;
    enemy.strength += 2;
    events.push({ type: 'enrage', name: enemyDef.name });
    events.push({ type: 'status', target: 'enemy', status: 'strength', amount: 2 });
  }

  /* ---- Faint check. No living ally = defeat. ---- */
  if (!handleActiveFaint(next, b, events)) {
    return { run: next, events };
  }

  /* ---- End of enemy turn: Burn, then Weak / Vulnerable tick down ---- */
  if (enemy.burn > 0 && enemy.hp > 0) {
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
    }
    enemy.burn -= 1;
  }
  if (enemy.weak > 0) enemy.weak -= 1;
  if (enemy.vulnerable > 0) enemy.vulnerable -= 1;

  if (enemy.hp <= 0) {
    enemy.hp = 0;
    b.phase = 'won';
    events.push({ type: 'victory', reason: 'defeat' });
    return { run: next, events };
  }

  /* ---- Start of the player's next turn ---- */
  b.turn += 1;
  b.energy = b.maxEnergy;
  for (const uid of Object.keys(b.partyStatus)) {
    b.partyStatus[uid].block = 0;
  }
  drawCards(next, HAND_SIZE, events);
  b.phase = 'player';

  return { run: next, events };
}

/* ------------------------- Debug / test helpers ------------------- */

export const STATUS_KEYS: StatusName[] = ['burn', 'weak', 'vulnerable', 'strength'];
