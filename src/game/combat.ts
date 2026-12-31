import type {
  BattleEnemy,
  BattleState,
  CardEffects,
  CardInstance,
  CardType,
  CombatEvent,
  CombatantStatus,
  Effectiveness,
  Element,
  FoeTurnState,
  MonsterInstance,
  RunState,
  StatusName,
  TypeMatch,
} from './types';
import { BASE_ENERGY, HAND_SIZE } from './types';
import { MONSTERS } from '../data/monsters';
import { getFoeTrait, type FoeTraitDef } from './foeTraits';
import { randomShuffle } from './rng';
import {
  dailyEnemyBurnBonus,
  dailyStartBlock,
  dailyStartStrength,
  dailyTurn1Draw,
} from './daily';
import { oathWardenEnrageThreshold } from './oath';
import { pactFirstTurnEnergyPenalty } from './pacts';
import { getEnemyPattern } from './summit';
import { getRunSummitModifier } from './summitModifiers';
import { appendBattleLog, type BattleLogDraft } from './battleLog';
import {
  getBattleStartPerk,
  getTurnStartPerk,
  markPerkTriggered,
  resolveFirstCardPerk,
  resolveSwitchInPerk,
} from './speciesPerks';
import {
  calcAttackDamage,
  calcPlayerCardHit,
  canCaptureEnemy,
  ELEMENT_INFO,
  elementDamageBonus,
  emptyStatus,
  enemyMoveBaseDamage,
  getAliveEnemies,
  getCardDef,
  getCardStats,
  getCurrentMove,
  getEffectiveCardCost,
  getFlatArmorTrait,
  getMonsterDef,
  getTargetEnemy,
  getTargetEnemyIndex,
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

/** Per-turn habit bookkeeping. Old saved battles may not have it yet. */
function ensureFoeTurn(battle: BattleState): FoeTurnState {
  if (!battle.foeTurn || typeof battle.foeTurn.cardsPlayed !== 'number' || !Array.isArray(battle.foeTurn.triggered)) {
    battle.foeTurn = { cardsPlayed: 0, triggered: [] };
  }
  return battle.foeTurn;
}

/** Per-turn player rule flags. Old saved battles may not have them yet. */
function ensureTurnFlags(battle: BattleState) {
  if (
    !battle.turnFlags ||
    typeof battle.turnFlags.cardsPlayed !== 'number' ||
    typeof battle.turnFlags.skillsPlayed !== 'number' ||
    typeof battle.turnFlags.switched !== 'boolean'
  ) {
    battle.turnFlags = { cardsPlayed: 0, skillsPlayed: 0, switched: false };
  }
  return battle.turnFlags;
}

/** Habits an enemy has: its species habit plus any second habit (Oath X). */
function getEnemyTraitList(enemy: BattleEnemy): FoeTraitDef[] {
  const traits: FoeTraitDef[] = [];
  const primary = getFoeTrait(enemy.speciesId);
  if (primary) traits.push(primary);
  const extra = getFoeTrait(enemy.extraTraitSpeciesId);
  if (extra && !traits.some((trait) => trait.name === extra.name)) traits.push(extra);
  return traits;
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
      case 'block': {
        const prefix = ev.perkName ? `${ev.perkName}: ` : '';
        out.push({ turn, kind: 'block', text: `${prefix}${ev.target === 'enemy' ? 'Enemy gains' : 'Gains'} ${ev.amount} Block.` });
        break;
      }
      case 'heal': {
        const prefix = ev.perkName ? `${ev.perkName}: ` : '';
        out.push({ turn, kind: 'heal', text: `${prefix}${ev.target === 'enemy' ? 'Enemy heals' : 'Heals'} ${ev.amount} HP.` });
        break;
      }
      case 'status': {
        const prefix = ev.perkName ? `${ev.perkName}: ` : '';
        out.push({
          turn,
          kind: 'status',
          text:
            ev.target === 'enemy'
              ? `${prefix}${STATUS_LABEL[ev.status]} +${ev.amount} on enemy.`
              : `${prefix}${STATUS_LABEL[ev.status]} +${ev.amount} on active wildkin.`,
        });
        break;
      }
      case 'energy':
        out.push({ turn, kind: 'system', text: `${ev.perkName ? `${ev.perkName}: ` : ''}Gained ${ev.amount} Energy.` });
        break;
      case 'draw':
        out.push({ turn, kind: 'system', text: `${ev.perkName ? `${ev.perkName}: ` : ''}Drew ${ev.count} card${ev.count === 1 ? '' : 's'}.` });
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
  /** Flat damage added per hit from a switch-bonus card effect. */
  flatDamageBonus?: number;
  /** Flat damage added per hit from a species signature perk. */
  perkDamageBonus?: number;
  perkName?: string;
  /** Extra base damage from Hunter's Lens while the target has a status. */
  statusBonus?: number;
  elementBonus: number;
  cardElement: Element | 'none';
  activeStatus: CombatantStatus;
  enemyStatus: CombatantStatus;
  calc: { base: number; amount: number; effectiveness: Effectiveness; typeMatch: TypeMatch };
  hits: number;
  /** Flat damage reduction from an enemy habit (Stonehide), applied per hit after multipliers. */
  flatArmor?: { amount: number; name: string };
}): string {
  const pieces = [`Base ${input.effects.damage ?? 0}`];
  const bonus = input.effects.bonusVsStatus;
  if (bonus && (input.enemyStatus[bonus.status] ?? 0) > 0) {
    pieces.push(`+ ${bonus.amount} vs ${STATUS_LABEL[bonus.status]}`);
  }
  if (input.statusBonus && input.statusBonus > 0) pieces.push(`+ ${input.statusBonus} Hunter's Lens vs status`);
  if (input.flatDamageBonus && input.flatDamageBonus > 0) pieces.push(`+ ${input.flatDamageBonus} switch bonus`);
  if (input.perkDamageBonus && input.perkDamageBonus > 0) pieces.push(`+ ${input.perkDamageBonus} ${input.perkName ?? 'perk'}`);
  if (input.upgradedHitBonus > 0) pieces.push(`+ ${input.upgradedHitBonus} Keen Fang`);
  if (input.elementBonus > 0) pieces.push(`+ ${input.elementBonus} ${ELEMENT_INFO[input.cardElement].label} relic`);
  if (input.activeStatus.strength !== 0) pieces.push(`${signed(input.activeStatus.strength)} Strength`);
  const parts = [`${pieces.join(' ')} = ${input.calc.base} base`];
  if (input.activeStatus.weak > 0) parts.push('Weak ×0.75');
  if (input.enemyStatus.vulnerable > 0) parts.push('Vulnerable ×1.5');
  if (input.calc.effectiveness === 'super') parts.push('super effective ×1.5');
  if (input.calc.effectiveness === 'resisted') parts.push('resisted ×0.75');
  if (input.calc.typeMatch === 'same') parts.push('same type ×1.25');
  if (input.calc.typeMatch === 'off') parts.push('off type ×0.8');
  if (input.flatArmor && input.flatArmor.amount > 0) parts.push(`− ${input.flatArmor.amount} ${input.flatArmor.name}`);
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
export function drawCards(run: RunState, count: number, events?: CombatEvent[], perkName?: string): number {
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
  if (drawn > 0 && events) events.push({ type: 'draw', count: drawn, ...(perkName ? { perkName } : {}) });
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
export function createBattle(run: RunState, enemies: BattleEnemy[], nodeId: string): BattleState {
  if (!Array.isArray(enemies) || enemies.length === 0) throw new Error('Battle needs at least one enemy');
  const battleEnemies = enemies.slice(0, 3);
  const lead = battleEnemies[0];
  const active = run.party.find((m) => m.hp > 0) ?? run.party[0];
  const partyStatus: Record<string, CombatantStatus> = {};
  for (const m of run.party) partyStatus[m.uid] = emptyStatus();

  const summitModifier = getRunSummitModifier(run);
  const battleStartPerk = active ? getBattleStartPerk(active.speciesId) : null;
  const perkStartEnergy = battleStartPerk?.effects.energy ?? 0;
  const perkStartBlock = battleStartPerk?.effects.block ?? 0;
  const energyBonus = relicAmount(run, 'turn1Energy');
  const firstTurnEnergy = Math.max(0, BASE_ENERGY + energyBonus + perkStartEnergy - pactFirstTurnEnergyPenalty(run));
  const startBlock =
    relicAmount(run, 'startBlock') + dailyStartBlock(run) + perkStartBlock + (summitModifier?.playerStartBlock ?? 0);
  if (startBlock > 0 && active) partyStatus[active.uid].block = startBlock;
  const startStrength = relicAmount(run, 'startStrength') + dailyStartStrength(run);
  if (startStrength > 0) {
    for (const uid of Object.keys(partyStatus)) partyStatus[uid].strength += startStrength;
  }

  const battle: BattleState = {
    kind: lead.kind,
    nodeId,
    floorRow: lead.floorRow,
    activeUid: active.uid,
    partyStatus,
    energy: firstTurnEnergy,
    maxEnergy: BASE_ENERGY,
    turn: 1,
    drawPile: randomShuffle(run, run.deck.map((c) => ({ ...c }))),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    enemies: battleEnemies,
    targetIndex: 0,
    phase: 'player',
    cardsPlayed: 0,
    attacksPlayed: 0,
    captured: false,
    log: [],
    foeTurn: { cardsPlayed: 0, triggered: [] },
    turnFlags: { cardsPlayed: 0, skillsPlayed: 0, switched: false },
  };
  const names = battleEnemies.map((enemy) => getMonsterDef(enemy.speciesId).name);
  appendBattleLog(battle, {
    turn: 1,
    kind: 'system',
    text:
      names.length > 1
        ? `Battle start — ${names.slice(0, -1).join(', ')} and ${names[names.length - 1]} appear.`
        : `Battle start — ${names[0]} appears.`,
  });
  if (summitModifier) {
    appendBattleLog(battle, {
      turn: 1,
      kind: 'system',
      text: `Summit twist — ${summitModifier.name}: ${summitModifier.description}`,
    });
  }
  if (battleStartPerk && active) {
    const parts: string[] = [];
    if (perkStartBlock > 0) parts.push(`starts with ${perkStartBlock} Block`);
    if (perkStartEnergy > 0) parts.push(`gains ${perkStartEnergy} extra Energy on turn 1`);
    if (parts.length > 0) {
      appendBattleLog(battle, {
        turn: 1,
        kind: 'system',
        text: `${battleStartPerk.perk.name}: ${getMonsterDef(active.speciesId).name} ${parts.join(' and ')}.`,
      });
    }
  }

  const firstDraw =
    HAND_SIZE + relicAmount(run, 'turn1Draw') + dailyTurn1Draw(run) + (summitModifier?.extraTurn1Draw ?? 0);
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
  if (getEffectiveCardCost(run, b, def, instance.upgraded, instance.upgradePath) > b.energy) return false;
  if (stats.effects.capture) return canCaptureEnemy(getTargetEnemy(b));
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
  if (!b || b.phase !== 'player' || !canCaptureEnemy(getTargetEnemy(b))) return -1;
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
  ensureTurnFlags(battle).switched = true;
  events.push({
    type: 'switch',
    toUid: targetUid,
    toName: getMonsterDef(target.speciesId).name,
    automatic: opts.automatic,
  });
  if (opts.triggerRelic) {
    // Voluntary switches (manual swap or switch cards) trigger switch held items.
    const bonus = relicAmount(run, 'blockOnSwitch');
    if (bonus > 0) {
      const status = ensureStatus(battle, targetUid);
      status.block += bonus;
      events.push({ type: 'block', target: 'player', amount: bonus });
    }
    const drawN = relicAmount(run, 'switchDraw');
    if (drawN > 0) drawCards(run, drawN, events);
    const healN = relicAmount(run, 'switchHeal');
    if (healN > 0) {
      const healed = Math.min(Math.max(0, target.maxHp - target.hp), healN);
      if (healed > 0) {
        target.hp += healed;
        events.push({ type: 'heal', target: 'player', amount: healed });
      }
    }
  }
  // Signature perks trigger for any switch-in (manual, switch card or faint replacement).
  const switchPerk = resolveSwitchInPerk(target.speciesId, battle);
  if (switchPerk) {
    const fx = switchPerk.effects;
    const perkName = switchPerk.perk.name;
    if (fx.block && fx.block > 0) {
      ensureStatus(battle, targetUid).block += fx.block;
      events.push({ type: 'block', target: 'player', amount: fx.block, perkName });
    }
    if (fx.heal && fx.heal > 0) {
      const healed = Math.min(Math.max(0, target.maxHp - target.hp), fx.heal);
      if (healed > 0) {
        target.hp += healed;
        events.push({ type: 'heal', target: 'player', amount: healed, perkName });
      }
    }
    if (fx.draw && fx.draw > 0) {
      drawCards(run, fx.draw, events, perkName);
    }
    if (fx.energy && fx.energy > 0) {
      battle.energy += fx.energy;
      events.push({ type: 'energy', amount: fx.energy, perkName });
    }
    markPerkTriggered(battle, switchPerk.key);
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
  enemy: BattleEnemy,
  amount: number,
  effectiveness: Effectiveness,
  source: 'attack' | 'burn' | 'self',
  events: CombatEvent[],
  label?: string,
): number {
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

/* --------------------------- Foe habits --------------------------- */

/** Flat damage reduction an enemy's habit applies to each attack hit (0 when it has none). */
export function foeFlatArmor(speciesId: string | null | undefined): { amount: number; name: string } | null {
  const trait = getFoeTrait(speciesId);
  if (!trait || trait.effect.type !== 'flatArmor' || trait.effect.amount <= 0) return null;
  return { amount: trait.effect.amount, name: trait.name };
}

/**
 * Damage an enemy habit deals directly to the active wildkin. Ignores Block and
 * can faint the active wildkin: handleActiveFaint then auto-switches or ends the
 * battle in defeat.
 */
function applyFoeSelfDamage(
  run: RunState,
  battle: BattleState,
  trait: FoeTraitDef,
  rawDamage: number,
  events: CombatEvent[],
  log: BattleLogDraft[],
  turn: number,
  defeatedBy: string,
): void {
  const active = mustActive(run);
  const activeName = getMonsterDef(active.speciesId).name;
  const hpBefore = active.hp;
  const loss = Math.max(0, Math.min(Math.floor(rawDamage), active.hp));
  if (loss <= 0) return;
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
    text: `${trait.name}: ${activeName} takes ${loss} damage (ignores Block).`,
    detail: `${trait.description} ${activeName} HP ${hpBefore} → ${active.hp}.`,
  });
  if (active.hp <= 0) {
    const faintMark = events.length;
    handleActiveFaint(run, battle, events, defeatedBy);
    log.push(...eventLogDrafts(events, faintMark, turn));
  }
}

/**
 * Run an elite or Warden habit after a played card has fully resolved.
 * Never called once the enemy is defeated or the battle has ended.
 */
function applyFoeTraitOnCardPlay(
  run: RunState,
  battle: BattleState,
  enemy: BattleEnemy,
  trait: FoeTraitDef,
  info: { cardElement: Element | 'none'; cardType: CardType; grantedBlock: boolean },
  events: CombatEvent[],
  log: BattleLogDraft[],
  turn: number,
): void {
  const enemyDef = getMonsterDef(enemy.speciesId);
  const effect = trait.effect;
  const foeTurn = ensureFoeTurn(battle);

  switch (effect.type) {
    case 'strengthOnElement': {
      if (info.cardElement !== effect.element) break;
      enemy.strength += effect.amount;
      events.push({ type: 'status', target: 'enemy', status: 'strength', amount: effect.amount });
      log.push({ turn, kind: 'status', text: `${trait.name}: ${enemyDef.name} gains +${effect.amount} Strength.` });
      break;
    }
    case 'healOnElement': {
      if (info.cardElement !== effect.element) break;
      const healed = Math.min(Math.max(0, enemy.maxHp - enemy.hp), effect.amount);
      if (healed > 0) {
        enemy.hp += healed;
        events.push({ type: 'heal', target: 'enemy', amount: healed });
        log.push({ turn, kind: 'heal', text: `${trait.name}: ${enemyDef.name} heals ${healed} HP.` });
      }
      break;
    }
    case 'blockOnBlockGain': {
      if (!info.grantedBlock) break;
      enemy.block += effect.amount;
      events.push({ type: 'block', target: 'enemy', amount: effect.amount });
      log.push({ turn, kind: 'block', text: `${trait.name}: ${enemyDef.name} gains ${effect.amount} Block.` });
      break;
    }
    case 'thornsOnAttack': {
      if (info.cardType !== 'attack') break;
      applyFoeSelfDamage(run, battle, trait, effect.damage, events, log, turn, enemyDef.name);
      break;
    }
    case 'strengthOnSkill': {
      if (info.cardType !== 'skill') break;
      enemy.strength += effect.amount;
      events.push({ type: 'status', target: 'enemy', status: 'strength', amount: effect.amount });
      log.push({ turn, kind: 'status', text: `${trait.name}: ${enemyDef.name} gains +${effect.amount} Strength.` });
      break;
    }
    case 'weakOnFirstAttack':
    case 'weakOnFirstSkill': {
      const cardType = effect.type === 'weakOnFirstAttack' ? 'attack' : 'skill';
      if (info.cardType !== cardType) break;
      const key = `weak:${effect.type}`;
      if (foeTurn.triggered.includes(key)) break;
      foeTurn.triggered.push(key);
      const active = mustActive(run);
      const activeName = getMonsterDef(active.speciesId).name;
      ensureStatus(battle, active.uid).weak += effect.amount;
      events.push({ type: 'status', target: 'player', status: 'weak', amount: effect.amount });
      log.push({ turn, kind: 'status', text: `${trait.name}: ${activeName} gains ${effect.amount} Weak.` });
      break;
    }
    case 'pulseEveryCards': {
      if (effect.every <= 0 || foeTurn.cardsPlayed % effect.every !== 0) break;
      applyFoeSelfDamage(run, battle, trait, effect.damage, events, log, turn, enemyDef.name);
      break;
    }
    case 'flatArmor':
    default:
      break;
  }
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
  const cost = getEffectiveCardCost(next, b, def, card.upgraded, card.upgradePath);

  b.energy -= cost;
  b.hand.splice(handIndex, 1);
  b.cardsPlayed += 1;

  events.push({
    type: 'cardPlayed',
    cardId: card.cardId,
    cardName: stats.name,
    cost,
    element: def.element,
    cardType: def.type,
    ...(def.monsterId ? { monsterId: def.monsterId } : {}),
    upgraded: card.upgraded,
  });

  const log: BattleLogDraft[] = [
    { turn, kind: 'card', text: `Played ${stats.name}${cost > 0 ? ` (${cost} Energy)` : ''}.` },
  ];

  /** End the battle in victory once every enemy is down. */
  const finishBattleWin = (): ActionResult => {
    b.phase = 'won';
    const returnMark = events.length;
    returnPlayedCard(card, Boolean(def.exhaust), b, events);
    events.push({ type: 'victory', reason: 'defeat' });
    events.push({ type: 'bond', speciesId: mustActive(next).speciesId, amount: 2 });
    log.push(...eventLogDrafts(events, returnMark, turn));
    appendBattleLog(b, log);
    return { run: next, events };
  };

  /* ---- Bond growth: playing a card builds trust with its species ---- */
  const bondActor = mustActive(next);
  const bondSpeciesId = def.monsterId && MONSTERS[def.monsterId] ? def.monsterId : bondActor.speciesId;
  events.push({ type: 'bond', speciesId: bondSpeciesId, amount: 1, label: stats.name });

  /* ---- Capture ends the battle on the spot ---- */
  if (effects.capture) {
    const enemy = getTargetEnemy(b);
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

  const flags = ensureTurnFlags(b);
  const switchedThisTurn = flags.switched;
  // Free cards (cost 0) must not use up the first-card or first-Skill discount for the turn.
  if (stats.cost > 0) flags.cardsPlayed += 1;
  if (def.type === 'skill' && stats.cost > 0) flags.skillsPlayed += 1;
  const switchBonus = switchedThisTurn ? effects.switchBonus : undefined;
  const switchBonusDamage = Math.max(0, switchBonus?.damage ?? 0);
  const switchBonusBlock = Math.max(0, switchBonus?.block ?? 0);
  const switchBonusEnergy = Math.max(0, switchBonus?.energy ?? 0);
  const switchBonusDraw = Math.max(0, switchBonus?.draw ?? 0);
  let grantedBlockThisCard = false;

  /* ---- Status check bonus: checked before this card applies anything ---- */
  if (effects.triggerVsStatus) {
    const trig = effects.triggerVsStatus;
    const trigTarget = getTargetEnemy(b);
    if ((trigTarget[trig.status] ?? 0) > 0) {
      const before = events.length;
      log.push({ turn, kind: 'system', text: `${stats.name}: enemy has ${STATUS_LABEL[trig.status]} — bonus applies.` });
      if (trig.block && trig.block > 0) {
        active = mustActive(next);
        activeStatus = ensureStatus(b, active.uid);
        activeStatus.block += trig.block;
        grantedBlockThisCard = true;
        events.push({ type: 'block', target: 'player', amount: trig.block });
      }
      if (trig.energy && trig.energy > 0) {
        b.energy += trig.energy;
        events.push({ type: 'energy', amount: trig.energy });
      }
      if (trig.draw && trig.draw > 0) {
        drawCards(next, trig.draw, events);
      }
      log.push(...eventLogDrafts(events, before, turn));
    }
  }

  /* ---- Signature perk for the first matching card this turn ---- */
  const targetBeforeDamage = getTargetEnemy(b);
  const triggerBlockForPerk =
    effects.triggerVsStatus && (targetBeforeDamage[effects.triggerVsStatus.status] ?? 0) > 0
      ? Math.max(0, effects.triggerVsStatus.block ?? 0)
      : 0;
  const cardGrantsBlockForPerk = (effects.block ?? 0) > 0 || triggerBlockForPerk > 0 || switchBonusBlock > 0;
  const firstCardPerk = resolveFirstCardPerk({
    speciesId: active.speciesId,
    battle: b,
    cardDef: def,
    effects,
    cardGrantsBlock: cardGrantsBlockForPerk,
  });
  const firstPerkBlock = (firstCardPerk?.effects.selfBlock ?? 0) + (firstCardPerk?.effects.blockBonus ?? 0);
  const perkFlatDamage = firstCardPerk?.effects.flatDamage ?? 0;
  const perkExtraBurn = firstCardPerk?.effects.extraBurn ?? 0;
  const perkDraw = firstCardPerk?.effects.draw ?? 0;
  const perkTargetStatus = firstCardPerk?.effects.targetStatus;

  /* ---- Damage hits (target or every living enemy for allEnemies cards) ---- */
  if (effects.damage && effects.damage > 0) {
    const hits = Math.max(1, effects.hits ?? 1);
    const keenFang = cardTypeIsAttack(def.type) && b.attacksPlayed === 0 ? relicAmount(next, 'firstAttackBonus') : 0;
    const elementBonus = elementDamageBonus(next, def.element);
    const damageTargets = effects.allEnemies ? getAliveEnemies(b) : [getTargetEnemy(b)];
    let perkDamageApplied = false;
    for (const dmgTarget of damageTargets) {
      if (dmgTarget.hp <= 0) continue;
      const enemyDef = getMonsterDef(dmgTarget.speciesId);
      const enemyHpStart = dmgTarget.hp;
      const enemyBlockStart = dmgTarget.block;
      let totalBlocked = 0;
      let totalHpLoss = 0;
      let hitsLanded = 0;
      let lastCalc: ReturnType<typeof calcPlayerCardHit> | null = null;
      let lastActiveStatus: CombatantStatus | null = null;
      let lastEnemyStatus: CombatantStatus | null = null;
      const armorTrait = getFlatArmorTrait({
        speciesId: enemyDef.id,
        extraTraitSpeciesId: dmgTarget.extraTraitSpeciesId,
      });
      for (let h = 0; h < hits; h += 1) {
        if (dmgTarget.hp <= 0) break;
        activeStatus = ensureStatus(b, b.activeUid);
        const enemyStatusSnapshot: CombatantStatus = { ...dmgTarget };
        const activeMonster = next.party.find((m) => m.uid === b.activeUid);
        const attackerElement = activeMonster ? getMonsterDef(activeMonster.speciesId).element : undefined;
        const calc = calcPlayerCardHit({
          run: next,
          cardDef: def,
          effects,
          upgradedHitBonus: keenFang,
          flatDamageBonus: switchBonusDamage,
          perkDamageBonus: perkFlatDamage,
          activeStatus,
          enemyStatus: dmgTarget,
          enemyElement: enemyDef.element,
          enemySpeciesId: enemyDef.id,
          enemyExtraTraitSpeciesId: dmgTarget.extraTraitSpeciesId,
          attackerElement,
          keenFangActive: keenFang > 0,
        });
        const blockedBefore = Math.min(dmgTarget.block, calc.amount);
        const hpLoss = applyEnemyDamage(dmgTarget, calc.amount, calc.effectiveness, 'attack', events, stats.name);
        totalBlocked += blockedBefore;
        totalHpLoss += hpLoss;
        hitsLanded += 1;
        lastCalc = calc;
        lastActiveStatus = { ...activeStatus };
        lastEnemyStatus = enemyStatusSnapshot;
      }
      if (hitsLanded > 0 && perkFlatDamage > 0) perkDamageApplied = true;
      if (hitsLanded > 0 && lastCalc && lastActiveStatus && lastEnemyStatus) {
        const dmgText =
          hitsLanded > 1
            ? `${lastCalc.amount} × ${hitsLanded} = ${lastCalc.amount * hitsLanded} damage`
            : `${lastCalc.amount} damage`;
        let text = `${stats.name} deals ${dmgText} to ${enemyDef.name}`;
        if (enemyBlockStart > 0 || totalBlocked > 0) {
          text += ` (${totalBlocked} absorbed by Block, ${totalHpLoss} HP lost)`;
        }
        text += `. Enemy HP ${enemyHpStart} → ${Math.max(0, dmgTarget.hp)}.`;
        if (dmgTarget.hp <= 0) text += ' Defeated!';
        const math = playerHitDetail({
          effects,
          upgradedHitBonus: keenFang,
          flatDamageBonus: switchBonusDamage,
          perkDamageBonus: perkFlatDamage,
          perkName: firstCardPerk?.perk.name,
          statusBonus: lastCalc.statusBonus,
          elementBonus,
          cardElement: def.element,
          activeStatus: lastActiveStatus,
          enemyStatus: lastEnemyStatus,
          calc: lastCalc,
          hits: hitsLanded,
          flatArmor: armorTrait ?? undefined,
        });
        const detail = `${math} Enemy Block absorbed ${totalBlocked}; ${totalHpLoss} HP lost; HP ${enemyHpStart} → ${Math.max(0, dmgTarget.hp)}.`;
        log.push({ turn, kind: 'damage', text, detail });
      }
      if (dmgTarget.hp <= 0) {
        dmgTarget.hp = 0;
        log.push({ turn, kind: 'system', text: `${enemyDef.name} is defeated!` });
      }
    }
    if (perkDamageApplied && firstCardPerk) {
      log.push({ turn, kind: 'system', text: `${firstCardPerk.perk.name}: +${perkFlatDamage} damage per hit.` });
      markPerkTriggered(b, firstCardPerk.key);
    }
    if (cardTypeIsAttack(def.type)) b.attacksPlayed += 1;
    if (b.enemies[b.targetIndex] && b.enemies[b.targetIndex].hp <= 0) b.targetIndex = getTargetEnemyIndex(b);
    if (getAliveEnemies(b).length === 0) {
      log.push({ turn, kind: 'system', text: 'All enemies are defeated. Battle won.' });
      return finishBattleWin();
    }
  }

  /* ---- Detonate a status: damage per stack, then remove every stack ---- */
  if (effects.detonateStatus) {
    const det = effects.detonateStatus;
    const detTargets = effects.allEnemies ? getAliveEnemies(b) : getTargetEnemy(b).hp > 0 ? [getTargetEnemy(b)] : [];
    for (const detTarget of detTargets) {
      const stacks = Math.max(0, detTarget[det.status] ?? 0);
      const detDef = getMonsterDef(detTarget.speciesId);
      if (stacks <= 0) {
        log.push({ turn, kind: 'system', text: `${stats.name}: no ${STATUS_LABEL[det.status]} on ${detDef.name} to detonate.` });
        continue;
      }
      const dmg = stacks * det.damagePerStack;
      const hpBefore = detTarget.hp;
      const blockBefore = detTarget.block;
      const hpLoss = applyEnemyDamage(detTarget, dmg, 'neutral', 'attack', events, stats.name);
      const absorbed = Math.min(blockBefore, dmg);
      detTarget[det.status] = 0;
      log.push({
        turn,
        kind: 'damage',
        text: `${stats.name} detonates ${stacks} ${STATUS_LABEL[det.status]} on ${detDef.name} for ${dmg} damage${absorbed > 0 ? ` (${absorbed} absorbed by Block, ${hpLoss} HP lost)` : ''}. ${detDef.name} HP ${hpBefore} → ${Math.max(0, detTarget.hp)}.`,
        detail: `Detonate ${stacks} ${STATUS_LABEL[det.status]} × ${det.damagePerStack} = ${dmg} damage; Block absorbed ${absorbed}; ${hpLoss} HP lost; all ${STATUS_LABEL[det.status]} removed. HP ${hpBefore} → ${Math.max(0, detTarget.hp)}.`,
      });
      if (detTarget.hp <= 0) {
        detTarget.hp = 0;
        log.push({ turn, kind: 'system', text: `${detDef.name} is defeated!` });
      }
    }
    if (b.enemies[b.targetIndex] && b.enemies[b.targetIndex].hp <= 0) b.targetIndex = getTargetEnemyIndex(b);
    if (getAliveEnemies(b).length === 0) {
      log.push({ turn, kind: 'system', text: 'All enemies are defeated. Battle won.' });
      return finishBattleWin();
    }
  }

  /* ---- Apply statuses to the target (or every living enemy for allEnemies cards) ---- */
  let perkBurnApplied = false;
  if (effects.applyEnemy) {
    const before = events.length;
    const burnBonus = relicAmount(next, 'burnBonus');
    const statusTargets = effects.allEnemies ? getAliveEnemies(b) : getTargetEnemy(b).hp > 0 ? [getTargetEnemy(b)] : [];
    for (const statusTarget of statusTargets) {
      (['burn', 'weak', 'vulnerable'] as const).forEach((key) => {
        const base = effects.applyEnemy?.[key] ?? 0;
        if (base > 0) {
          const value = key === 'burn' ? base + burnBonus + perkExtraBurn : base;
          if (key === 'burn' && perkExtraBurn > 0) perkBurnApplied = true;
          statusTarget[key] += value;
          events.push({ type: 'status', target: 'enemy', status: key, amount: value });
        }
      });
    }
    log.push(...eventLogDrafts(events, before, turn));
  }
  if (perkBurnApplied && firstCardPerk) {
    log.push({ turn, kind: 'status', text: `${firstCardPerk.perk.name}: applies ${perkExtraBurn} extra Burn.` });
    markPerkTriggered(b, firstCardPerk.key);
  }

  /* ---- Signature perk statuses on the target after the card resolves ---- */
  if (perkTargetStatus && firstCardPerk && b.phase === 'player') {
    const perkStatusTargets = effects.allEnemies
      ? getAliveEnemies(b)
      : targetBeforeDamage.hp > 0
        ? [targetBeforeDamage]
        : [];
    const before = events.length;
    let perkStatusApplied = false;
    for (const statusTarget of perkStatusTargets) {
      (['burn', 'weak', 'vulnerable'] as const).forEach((key) => {
        const value = perkTargetStatus[key] ?? 0;
        if (value > 0) {
          statusTarget[key] += value;
          events.push({
            type: 'status',
            target: 'enemy',
            status: key,
            amount: value,
            perkName: firstCardPerk.perk.name,
          });
          perkStatusApplied = true;
        }
      });
    }
    if (perkStatusApplied) {
      log.push(...eventLogDrafts(events, before, turn));
      markPerkTriggered(b, firstCardPerk.key);
    }
  }

  /* ---- Double the target's status stacks ---- */
  if (effects.doubleStatus) {
    const key = effects.doubleStatus;
    const doubleTargets = effects.allEnemies ? getAliveEnemies(b) : getTargetEnemy(b).hp > 0 ? [getTargetEnemy(b)] : [];
    for (const doubleTarget of doubleTargets) {
      const beforeStacks = Math.max(0, doubleTarget[key] ?? 0);
      const targetName = getMonsterDef(doubleTarget.speciesId).name;
      if (beforeStacks <= 0) {
        log.push({ turn, kind: 'system', text: `${stats.name}: no ${STATUS_LABEL[key]} on ${targetName} to double.` });
        continue;
      }
      doubleTarget[key] = beforeStacks * 2;
      events.push({ type: 'status', target: 'enemy', status: key, amount: beforeStacks });
      log.push({
        turn,
        kind: 'status',
        text: `${stats.name}: ${STATUS_LABEL[key]} on ${targetName} doubles from ${beforeStacks} to ${beforeStacks * 2}.`,
      });
    }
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

  /* ---- Block (card Block, switch-bonus Block and signature perk Block) ---- */
  const cardBlockBase = (effects.block && effects.block > 0 ? effects.block : 0) + switchBonusBlock;
  const totalBlock = cardBlockBase + firstPerkBlock;
  if (totalBlock > 0) {
    const before = events.length;
    active = mustActive(next);
    activeStatus = ensureStatus(b, active.uid);
    activeStatus.block += totalBlock;
    grantedBlockThisCard = true;
    const purePerkBlock = firstPerkBlock > 0 && cardBlockBase === 0 && firstCardPerk;
    events.push({
      type: 'block',
      target: 'player',
      amount: totalBlock,
      ...(purePerkBlock ? { perkName: firstCardPerk.perk.name } : {}),
    });
    if (switchBonusBlock > 0) {
      log.push({ turn, kind: 'block', text: `${stats.name}: switch bonus adds ${switchBonusBlock} Block (${totalBlock} total).` });
    }
    if (firstPerkBlock > 0 && firstCardPerk) {
      if (!purePerkBlock) {
        log.push({ turn, kind: 'block', text: `${firstCardPerk.perk.name}: +${firstPerkBlock} Block.` });
      }
      markPerkTriggered(b, firstCardPerk.key);
    }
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

  /* ---- Energy (card Energy plus switch-bonus Energy) ---- */
  const totalEnergy = (effects.energy && effects.energy > 0 ? effects.energy : 0) + switchBonusEnergy;
  if (totalEnergy > 0) {
    const before = events.length;
    b.energy += totalEnergy;
    events.push({ type: 'energy', amount: totalEnergy });
    if (switchBonusEnergy > 0) {
      log.push({ turn, kind: 'system', text: `${stats.name}: switch bonus adds ${switchBonusEnergy} Energy (${totalEnergy} total).` });
    }
    log.push(...eventLogDrafts(events, before, turn));
  }

  /* ---- Draw (card draw, switch-bonus draw and signature perk draw) ---- */
  const totalDraw = (effects.draw && effects.draw > 0 ? effects.draw : 0) + switchBonusDraw + perkDraw;
  if (totalDraw > 0) {
    const before = events.length;
    drawCards(next, totalDraw, events);
    if (perkDraw > 0 && firstCardPerk) {
      log.push({ turn, kind: 'system', text: `${firstCardPerk.perk.name}: draws ${perkDraw} card${perkDraw === 1 ? '' : 's'}.` });
      markPerkTriggered(b, firstCardPerk.key);
    }
    if (switchBonusDraw > 0) {
      log.push({ turn, kind: 'system', text: `${stats.name}: switch bonus draws ${switchBonusDraw} card${switchBonusDraw === 1 ? '' : 's'} (${totalDraw} total).` });
    }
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

  /* ---- Foe habits: elites and Wardens react to the card just played ---- */
  const traitEnemy = b.enemies.find(
    (enemy) => enemy.hp > 0 && (enemy.kind === 'elite' || enemy.kind === 'boss'),
  );
  if (traitEnemy && b.phase === 'player') {
    const foeTurn = ensureFoeTurn(b);
    foeTurn.cardsPlayed += 1;
    for (const trait of getEnemyTraitList(traitEnemy)) {
      applyFoeTraitOnCardPlay(
        next,
        b,
        traitEnemy,
        trait,
        { cardElement: def.element, cardType: def.type, grantedBlock: grantedBlockThisCard },
        events,
        log,
        turn,
      );
    }
  }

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

function handleActiveFaint(run: RunState, battle: BattleState, events: CombatEvent[], defeatedBy?: string): boolean {
  const active = run.party.find((m) => m.uid === battle.activeUid);
  if (!active || active.hp > 0) return true; // nobody fainted
  events.push({ type: 'faint', name: getMonsterDef(active.speciesId).name });
  const nextUid = findNextLivingUid(run.party, battle.activeUid);
  if (!nextUid) {
    battle.phase = 'lost';
    if (defeatedBy) battle.defeatedBy = defeatedBy;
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
  const alive = handleActiveFaint(next, b, events, 'Burn');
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
  const turn = b.turn;
  const log: BattleLogDraft[] = [];

  const livingEnemies = b.enemies.filter((enemy) => enemy.hp > 0);
  for (const enemy of livingEnemies) {
    if (enemy.hp <= 0) continue;
    const activeBefore = next.party.find((m) => m.uid === b.activeUid);
    if (!activeBefore || activeBefore.hp <= 0) break;

    const enemyDef = getMonsterDef(enemy.speciesId);
    const move = getCurrentMove(enemy);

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

    /* ---- Boss enrage (50% HP, or 65% at Oath IX+) ---- */
    const enrageThreshold = oathWardenEnrageThreshold(next.oath ?? 0);
    if (enemy.kind === 'boss' && !enemy.enraged && enemy.hp > 0 && enemy.hp <= enemy.maxHp * enrageThreshold + 1e-9) {
      const before = events.length;
      enemy.enraged = true;
      enemy.strength += 2;
      events.push({ type: 'enrage', name: enemyDef.name });
      events.push({ type: 'status', target: 'enemy', status: 'strength', amount: 2 });
      log.push(...eventLogDrafts(events, before, turn));
    }

    /* ---- Faint check. No living ally = defeat. ---- */
    if (active.hp <= 0) {
      const faintMark = events.length;
      const alive = handleActiveFaint(next, b, events, enemyDef.name);
      log.push(...eventLogDrafts(events, faintMark, turn));
      if (!alive) {
        log.push({ turn, kind: 'system', text: 'Your party has no wildkin left able to fight.' });
        appendBattleLog(b, log);
        return { run: next, events };
      }
    }

    /* ---- End of this enemy's turn: Burn, then Weak / Vulnerable tick down ---- */
    if (enemy.burn > 0 && enemy.hp > 0) {
      const burnBefore = enemy.burn;
      const hpBefore = enemy.hp;
      const burnTickBonus = relicAmount(next, 'enemyBurnBonus') + dailyEnemyBurnBonus(next);
      const tickDamage = burnBefore + burnTickBonus;
      const dmg = Math.min(enemy.hp, tickDamage);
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
          detail: `Burn ${burnBefore}${burnTickBonus > 0 ? ` + ${burnTickBonus} bonus` : ''} ignores Block and drops to ${burnBefore - 1}. ${enemyDef.name} HP ${hpBefore} → ${Math.max(0, enemy.hp)}.`,
        });
      }
      enemy.burn = Math.max(0, enemy.burn - 1);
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
      log.push({ turn, kind: 'system', text: `${enemyDef.name} is defeated!` });
    }
  }

  if (!b.enemies.some((enemy) => enemy.hp > 0)) {
    b.phase = 'won';
    events.push({ type: 'victory', reason: 'defeat' });
    events.push({ type: 'bond', speciesId: mustActive(next).speciesId, amount: 2 });
    log.push({ turn, kind: 'system', text: 'All enemies are defeated. Battle won.' });
    appendBattleLog(b, log);
    return { run: next, events };
  }

  // Keep the target on a living enemy before the next player turn.
  b.targetIndex = getTargetEnemyIndex(b);

  /* ---- Start of the player's next turn ---- */
  b.turn += 1;
  b.energy = b.maxEnergy;
  for (const uid of Object.keys(b.partyStatus)) {
    b.partyStatus[uid].block = 0;
  }
  // A new player turn resets the enemy's per-turn habit counters and player rule flags.
  b.foeTurn = { cardsPlayed: 0, triggered: [] };
  b.turnFlags = { cardsPlayed: 0, skillsPlayed: 0, switched: false };
  delete b.perkTriggers;
  const nextTurn = b.turn;
  log.push({ turn: nextTurn, kind: 'system', text: `Turn ${nextTurn} begins. Energy refilled and Block reset.` });
  const turnStartMonster = mustActive(next);
  const turnStartPerk = getTurnStartPerk(turnStartMonster.speciesId);
  if (turnStartPerk) {
    const fx = turnStartPerk.effects;
    const monsterName = getMonsterDef(turnStartMonster.speciesId).name;
    if (fx.heal && fx.heal > 0) {
      const healed = Math.min(Math.max(0, turnStartMonster.maxHp - turnStartMonster.hp), fx.heal);
      if (healed > 0) {
        turnStartMonster.hp += healed;
        events.push({ type: 'heal', target: 'player', amount: healed, perkName: turnStartPerk.perk.name });
        log.push({ turn: nextTurn, kind: 'heal', text: `${turnStartPerk.perk.name}: ${monsterName} heals ${healed} HP.` });
      }
    }
    if (fx.block && fx.block > 0) {
      ensureStatus(b, turnStartMonster.uid).block += fx.block;
      events.push({ type: 'block', target: 'player', amount: fx.block, perkName: turnStartPerk.perk.name });
      log.push({ turn: nextTurn, kind: 'block', text: `${turnStartPerk.perk.name}: ${monsterName} gains ${fx.block} Block.` });
    }
  }
  const drawMark = events.length;
  drawCards(next, HAND_SIZE, events);
  log.push(...eventLogDrafts(events, drawMark, nextTurn));
  b.phase = 'player';
  appendBattleLog(b, log);

  return { run: next, events };
}

/** Choose which enemy single-target cards and Capture act on during the player's turn. */
export function setTargetAction(run: RunState, index: number): ActionResult {
  const battle = run.battle;
  if (!battle || battle.phase !== 'player') return { run, events: [] };
  if (!Number.isInteger(index) || index < 0 || index >= battle.enemies.length) return { run, events: [] };
  if (battle.enemies[index].hp <= 0) return { run, events: [] };
  if (battle.targetIndex === index) return { run, events: [] };
  const next = structuredClone(run);
  next.battle!.targetIndex = index;
  return { run: next, events: [] };
}

/* ------------------------- Debug / test helpers ------------------- */

export const STATUS_KEYS: StatusName[] = ['burn', 'weak', 'vulnerable', 'strength'];
