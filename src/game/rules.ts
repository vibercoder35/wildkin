import { CARDS } from '../data/cards';
import { MONSTERS } from '../data/monsters';
import { RELICS } from '../data/relics';
import type {
  BattleEnemy,
  BattleKind,
  BattleState,
  CardDef,
  CardEffects,
  CombatantStatus,
  Element,
  Effectiveness,
  EnemyIntentPreview,
  EnemyMove,
  MonsterDef,
  RelicDef,
  RelicEffect,
  RunState,
  StatusApplication,
  TypeMatch,
  UpgradePathId,
} from './types';
import { getAlternativeUpgrade } from './cardUpgrades';
import { BASE_ENERGY, CAPTURE_THRESHOLD, HAND_SIZE } from './types';
import { oathEnemyHpMultiplier, oathEnemyStartStrength } from './oath';
import { challengeEliteHpMultiplier, challengeEnemyStartStrength } from './challenges';
import { findEnemyMove, getEnemyPattern } from './summit';
import { getFoeTrait } from './foeTraits';

/* ----------------------------- Elements --------------------------- */

export interface ElementInfo {
  label: string;
  color: string;
  deep: string;
  soft: string;
  glow: string;
}

export const ELEMENT_INFO: Record<Element | 'none', ElementInfo> = {
  fire: { label: 'Fire', color: '#ff7a3d', deep: '#a9331f', soft: '#ffe1ca', glow: '#ffbf66' },
  water: { label: 'Water', color: '#56b8f0', deep: '#1c5e8c', soft: '#d9f1ff', glow: '#9fe4ff' },
  grass: { label: 'Grass', color: '#7bc65d', deep: '#356b38', soft: '#e2f3cf', glow: '#c9ef8e' },
  electric: { label: 'Electric', color: '#ffd24a', deep: '#8d6110', soft: '#fff2c2', glow: '#fff0a2' },
  earth: { label: 'Earth', color: '#c48a4e', deep: '#6a3f1c', soft: '#f2dfc2', glow: '#e8b878' },
  frost: { label: 'Frost', color: '#a6dcef', deep: '#2f6478', soft: '#e3f6fb', glow: '#d3f1ff' },
  none: { label: 'Neutral', color: '#d9b77c', deep: '#6d4c2a', soft: '#f4e7cd', glow: '#ffe7b0' },
};

export const ELEMENT_ORDER: Element[] = ['fire', 'water', 'grass', 'electric', 'earth', 'frost'];

/**
 * Type chart. Strong attacks deal 1.5x; the reverse matchup is resisted (0.75x).
 * Every element beats at least one element and is weak to at least one.
 */
export const STRONG_AGAINST: Record<Element, Element[]> = {
  fire: ['grass', 'frost'],
  water: ['fire', 'earth'],
  grass: ['water', 'earth'],
  electric: ['water'],
  earth: ['electric', 'fire'],
  frost: ['grass'],
};

/** Same-type damage bonus when the active wildkin uses a card of its own element. */
export const SAME_TYPE_BONUS = 1.25;
/** Off-type damage penalty when the active wildkin uses a card of another element. */
export const OFF_TYPE_PENALTY = 0.8;

export const TYPE_MULTIPLIER: Record<Effectiveness, number> = {
  super: 1.5,
  neutral: 1,
  resisted: 0.75,
};

export function getEffectiveness(attack: Element | 'none', defender: Element): Effectiveness {
  if (attack === 'none') return 'neutral';
  if (STRONG_AGAINST[attack].includes(defender)) return 'super';
  if (STRONG_AGAINST[defender].includes(attack)) return 'resisted';
  return 'neutral';
}

/** Elements whose attacks are super effective against `defender` (its weaknesses). */
export function getWeaknesses(defender: Element): Element[] {
  return ELEMENT_ORDER.filter((attacker) => getEffectiveness(attacker, defender) === 'super');
}

/** Elements that `attacker` is super effective against. */
export function getStrengths(attacker: Element): Element[] {
  return [...STRONG_AGAINST[attacker]];
}

/** How well a card element matches the wildkin using it. Neutral cards always match. */
export function getTypeMatch(attacker: Element, cardElement: Element | 'none'): TypeMatch {
  if (cardElement === 'none') return 'neutral';
  return attacker === cardElement ? 'same' : 'off';
}

export function typeMatchMultiplier(match: TypeMatch): number {
  if (match === 'same') return SAME_TYPE_BONUS;
  if (match === 'off') return OFF_TYPE_PENALTY;
  return 1;
}

export function effectivenessLabel(eff: Effectiveness): string {
  if (eff === 'super') return 'Super effective!';
  if (eff === 'resisted') return 'Resisted…';
  return '';
}

/* ----------------------------- Cards ------------------------------ */

export interface CardStats {
  cost: number;
  effects: CardEffects;
  text: string;
  name: string;
}

export function getCardDef(cardId: string): CardDef {
  const def = CARDS[cardId];
  if (!def) throw new Error(`Unknown card: ${cardId}`);
  return def;
}

export function getCardStats(def: CardDef, upgraded: boolean, upgradePath: UpgradePathId = 'a'): CardStats {
  if (upgraded && upgradePath === 'b') {
    const alt = getAlternativeUpgrade(def);
    return { cost: alt.cost, effects: alt.effects, text: alt.text, name: alt.name };
  }
  return {
    cost: upgraded ? def.upgradedCost ?? def.cost : def.cost,
    effects: upgraded ? def.upgradedEffects ?? def.effects : def.effects,
    text: upgraded ? def.upgradedText ?? def.text : def.text,
    name: upgraded ? `${def.name}+` : def.name,
  };
}

/**
 * Real Energy cost of a card after held-item rule effects:
 * - firstCardDiscount lowers the first card that costs Energy each turn;
 * - firstSkillDiscount lowers the first Skill that costs Energy each turn;
 * - captureDiscount lowers Capture cards.
 * Discounts stack and never lower a cost below 0.
 */
export function getEffectiveCardCost(
  run: Pick<RunState, 'relics'>,
  battle: Pick<BattleState, 'turnFlags'> | null | undefined,
  def: CardDef,
  upgraded: boolean,
  upgradePath: UpgradePathId = 'a',
): number {
  const stats = getCardStats(def, upgraded, upgradePath);
  if (stats.cost <= 0) return 0;
  let discount = 0;
  if (stats.effects.capture) discount += relicAmount(run, 'captureDiscount');
  if ((battle?.turnFlags?.cardsPlayed ?? 0) === 0) discount += relicAmount(run, 'firstCardDiscount');
  if (def.type === 'skill' && (battle?.turnFlags?.skillsPlayed ?? 0) === 0) {
    discount += relicAmount(run, 'firstSkillDiscount');
  }
  return Math.max(0, stats.cost - discount);
}

export function cardRarityWeight(rarity: CardDef['rarity'], kind: BattleKind | 'shop' | 'event'): number {
  if (rarity === 'common') return kind === 'boss' ? 22 : kind === 'elite' ? 42 : 58;
  if (rarity === 'uncommon') return kind === 'boss' ? 48 : kind === 'elite' ? 40 : 32;
  if (rarity === 'rare') return kind === 'boss' ? 30 : kind === 'elite' ? 18 : 10;
  return 0;
}

/* ----------------------------- Relics ----------------------------- */

export function getRelicDef(relicId: string): RelicDef {
  const def = RELICS[relicId];
  if (!def) throw new Error(`Unknown relic: ${relicId}`);
  return def;
}

/** All passive effects of a relic: its primary effect plus any forged bonuses. */
export function relicEffects(def: RelicDef | undefined): RelicEffect[] {
  if (!def) return [];
  return [def.effect, ...(def.bonusEffects ?? [])];
}

export function relicAmount(run: Pick<RunState, 'relics'>, type: RelicEffect['type']): number {
  let total = 0;
  for (const id of run.relics) {
    for (const effect of relicEffects(RELICS[id])) {
      if (effect.type === type) total += effect.amount;
    }
  }
  return total;
}

export function elementDamageBonus(run: Pick<RunState, 'relics'>, element: Element | 'none'): number {
  if (element === 'none') return 0;
  let total = 0;
  for (const id of run.relics) {
    for (const effect of relicEffects(RELICS[id])) {
      if (effect.type === 'elementDamage' && effect.element === element) total += effect.amount;
    }
  }
  return total;
}

export function relicNames(run: Pick<RunState, 'relics'>, type: RelicEffect['type']): string[] {
  return run.relics.filter((id) => relicEffects(RELICS[id]).some((effect) => effect.type === type));
}

/* ---------------------------- Monsters ---------------------------- */

export function getMonsterDef(speciesId: string): MonsterDef {
  const def = MONSTERS[speciesId];
  if (!def) throw new Error(`Unknown monster: ${speciesId}`);
  return def;
}

export function emptyStatus(): CombatantStatus {
  return { block: 0, burn: 0, weak: 0, vulnerable: 0, strength: 0 };
}

export function emptyStatuses(): StatusApplication {
  return { burn: 0, weak: 0, vulnerable: 0 };
}

/** Base enemy HP multiplier by battle kind and node row. */
export function enemyHpScale(kind: BattleKind, floorRow: number): number {
  if (kind === 'boss') return 1 + floorRow * 0.015;
  if (kind === 'elite') return 1 + floorRow * 0.055;
  return 1 + floorRow * 0.06;
}

/** Damage / block / heal multiplier for enemy moves. */
export function enemyStatScale(kind: BattleKind, floorRow: number): number {
  if (kind === 'boss') return 1 + floorRow * 0.02;
  if (kind === 'elite') return 1.04 + floorRow * 0.045;
  return 1 + floorRow * 0.045;
}

export function scaleEnemyAmount(base: number, kind: BattleKind, floorRow: number): number {
  return Math.max(1, Math.round(base * enemyStatScale(kind, floorRow)));
}

export interface BuildEnemyOptions {
  challengeId?: string | null;
  dailyEnemyHpMultiplier?: number;
  variant?: number;
  /** Assisted runs: attack damage multiplier (0.75 = 25% less). */
  assistDamageMult?: number;
  /** Extra max HP multiplier for smaller pack enemies (e.g. 0.55). */
  hpMult?: number;
}

export function buildEnemy(
  kind: BattleKind,
  floorRow: number,
  speciesId: string,
  trainerName?: string,
  oath = 0,
  extra?: BuildEnemyOptions,
): BattleEnemy {
  const def = getMonsterDef(speciesId);
  const maxHp = Math.max(
    1,
    Math.round(
      def.enemyHp *
        enemyHpScale(kind, floorRow) *
        oathEnemyHpMultiplier(kind, oath) *
        challengeEliteHpMultiplier(extra?.challengeId, kind) *
        (extra?.dailyEnemyHpMultiplier ?? 1) *
        (extra?.hpMult ?? 1),
    ),
  );
  return {
    speciesId,
    kind,
    trainerName,
    hp: maxHp,
    maxHp,
    block: 0,
    burn: 0,
    weak: 0,
    vulnerable: 0,
    strength: oathEnemyStartStrength(kind, oath) + challengeEnemyStartStrength(extra?.challengeId, kind),
    patternIndex: 0,
    enraged: false,
    floorRow,
    ...(extra?.variant ? { variant: extra.variant } : {}),
    ...(extra?.assistDamageMult !== undefined && extra.assistDamageMult > 0 && extra.assistDamageMult < 1
      ? { assistDamageMult: extra.assistDamageMult }
      : {}),
  };
}

/** Enemies in a battle that are still alive (HP above 0). */
export function getAliveEnemies(battle: Pick<BattleState, 'enemies'>): BattleEnemy[] {
  return battle.enemies.filter((enemy) => enemy.hp > 0);
}

/** Index of the targeted enemy. Falls back to the first living enemy when the target is down. */
export function getTargetEnemyIndex(battle: Pick<BattleState, 'enemies' | 'targetIndex'>): number {
  const enemies = battle.enemies;
  if (enemies.length === 0) return 0;
  const wanted = Math.max(0, Math.min(enemies.length - 1, Math.floor(battle.targetIndex ?? 0)));
  if (enemies[wanted] && enemies[wanted].hp > 0) return wanted;
  const firstAlive = enemies.findIndex((enemy) => enemy.hp > 0);
  return firstAlive >= 0 ? firstAlive : wanted;
}

/** The enemy single-target cards and Capture act on. Falls back to the first living enemy. */
export function getTargetEnemy(battle: Pick<BattleState, 'enemies' | 'targetIndex'>): BattleEnemy {
  return battle.enemies[getTargetEnemyIndex(battle)];
}

/**
 * Base damage for one hit of an enemy move after floor scaling and the Assisted
 * damage multiplier. Used by both the intent preview and the enemy turn so the
 * shown number always matches the damage dealt.
 */
export function enemyMoveBaseDamage(enemy: BattleEnemy, move: EnemyMove): number {
  if (!move.damage || move.damage <= 0) return 0;
  const scaled = scaleEnemyAmount(move.damage, enemy.kind, enemy.floorRow);
  const mult = enemy.assistDamageMult;
  if (mult !== undefined && mult > 0 && mult < 1) return Math.max(1, Math.round(scaled * mult));
  return scaled;
}

function getMoveAt(enemy: BattleEnemy, index: number): EnemyMove {
  const def = getMonsterDef(enemy.speciesId);
  const pattern = getEnemyPattern(def, enemy.variant);
  return findEnemyMove(def, pattern[((index % pattern.length) + pattern.length) % pattern.length]);
}

export function getCurrentMove(enemy: BattleEnemy): EnemyMove {
  return getMoveAt(enemy, enemy.patternIndex);
}

/** Moves queued after the current telegraphed move, in order. */
export function getUpcomingMoves(enemy: BattleEnemy, count = 2): EnemyMove[] {
  const total = Math.max(0, Math.floor(count));
  return Array.from({ length: total }, (_, i) => getMoveAt(enemy, enemy.patternIndex + 1 + i));
}

export interface DamageCalcInput {
  base: number;
  attackerStrength: number;
  attackerWeak: boolean;
  defenderVulnerable: boolean;
  attackElement: Element | 'none';
  defenderElement: Element;
  /** Active wildkin's element. When set, same-type hits ×1.25 and off-type hits ×0.8. */
  attackerElement?: Element;
}

export interface DamageCalcResult {
  amount: number;
  effectiveness: Effectiveness;
}

/** Final damage for one hit. Order: base + Strength, ×0.75 Weak, ×1.5 Vulnerable, ×type, ×type match, floor, min 1. */
export function calcAttackDamage(input: DamageCalcInput): DamageCalcResult {
  const effectiveness = getEffectiveness(input.attackElement, input.defenderElement);
  let value = Math.max(0, input.base + input.attackerStrength);
  if (input.attackerWeak) value *= 0.75;
  if (input.defenderVulnerable) value *= 1.5;
  value *= TYPE_MULTIPLIER[effectiveness];
  if (input.attackerElement) {
    value *= typeMatchMultiplier(getTypeMatch(input.attackerElement, input.attackElement));
  }
  return { amount: Math.max(1, Math.floor(value + 1e-9)), effectiveness };
}

/**
 * Flat damage reduction from an enemy's flat-armor habit (Stonehide), including
 * a second habit lent by Oath X. Returns null when the enemy has no such habit.
 */
export function getFlatArmorTrait(enemy: {
  speciesId?: string | null;
  extraTraitSpeciesId?: string | null;
} | null | undefined): { amount: number; name: string } | null {
  if (!enemy) return null;
  for (const id of [enemy.speciesId, enemy.extraTraitSpeciesId]) {
    const trait = getFoeTrait(id);
    if (trait && trait.effect.type === 'flatArmor' && trait.effect.amount > 0) {
      return { amount: trait.effect.amount, name: trait.name };
    }
  }
  return null;
}

/** Player-side damage with every relic / status / type-match modifier folded in. */
export function calcPlayerCardHit(input: {
  run: RunState;
  cardDef: CardDef;
  effects: CardEffects;
  upgradedHitBonus: number;
  /** Flat damage added to each hit before multipliers (switch-bonus damage). */
  flatDamageBonus?: number;
  /** Flat damage added to each hit from a species signature perk. */
  perkDamageBonus?: number;
  activeStatus: CombatantStatus;
  enemyStatus: CombatantStatus;
  enemyElement: Element;
  /** Species of the enemy being hit. Used for flat damage reduction habits such as Stonehide. */
  enemySpeciesId?: string;
  /** Extra habit species on the enemy (Oath X), checked for flat armor too. */
  enemyExtraTraitSpeciesId?: string;
  /** Active wildkin's element. When omitted (no active wildkin), the hit has no type-match change. */
  attackerElement?: Element;
  keenFangActive: boolean;
}): DamageCalcResult & { base: number; typeMatch: TypeMatch; statusBonus: number; perkBonus: number } {
  const { run, cardDef, effects, activeStatus, enemyStatus, enemyElement, attackerElement } = input;
  let base = effects.damage ?? 0;
  if (effects.bonusVsStatus) {
    const status = effects.bonusVsStatus.status;
    if ((enemyStatus[status] ?? 0) > 0) base += effects.bonusVsStatus.amount;
  }
  // Hunter's Lens: +X damage while the target has any of Burn, Weak or Vulnerable.
  let statusBonus = 0;
  if ((enemyStatus.burn ?? 0) > 0 || (enemyStatus.weak ?? 0) > 0 || (enemyStatus.vulnerable ?? 0) > 0) {
    statusBonus = relicAmount(run, 'statusDamageBonus');
    base += statusBonus;
  }
  base += input.flatDamageBonus ?? 0;
  const perkBonus = Math.max(0, input.perkDamageBonus ?? 0);
  base += perkBonus;
  base += input.upgradedHitBonus;
  base += elementDamageBonus(run, cardDef.element);
  const calc = calcAttackDamage({
    base,
    attackerStrength: activeStatus.strength,
    attackerWeak: activeStatus.weak > 0,
    defenderVulnerable: enemyStatus.vulnerable > 0,
    attackElement: cardDef.element,
    defenderElement: enemyElement,
    attackerElement,
  });
  const typeMatch = attackerElement ? getTypeMatch(attackerElement, cardDef.element) : 'neutral';
  // Flat armor (Stonehide): each hit loses a fixed amount after every multiplier, never below 1.
  const armor = getFlatArmorTrait({
    speciesId: input.enemySpeciesId,
    extraTraitSpeciesId: input.enemyExtraTraitSpeciesId,
  });
  const amount = armor && armor.amount > 0 ? Math.max(1, calc.amount - armor.amount) : calc.amount;
  return { ...calc, amount, base, typeMatch, statusBonus, perkBonus };
}

function buildEnemyIntent(
  enemy: BattleEnemy,
  move: EnemyMove,
  activeDef: MonsterDef,
  activeStatus: CombatantStatus,
): EnemyIntentPreview {
  const def = getMonsterDef(enemy.speciesId);
  const element = move.element ?? def.element;
  const parts: string[] = [];
  let damagePerHit: number | undefined;
  let effectiveness: Effectiveness | undefined;
  const hits = move.hits ?? 1;

  if (move.damage && move.damage > 0) {
    const base = enemyMoveBaseDamage(enemy, move);
    const calc = calcAttackDamage({
      base,
      attackerStrength: enemy.strength,
      attackerWeak: enemy.weak > 0,
      defenderVulnerable: activeStatus.vulnerable > 0,
      attackElement: element,
      defenderElement: activeDef.element,
    });
    damagePerHit = calc.amount;
    effectiveness = calc.effectiveness;
    parts.push(hits > 1 ? `Attack ${calc.amount} × ${hits}` : `Attack ${calc.amount}`);
  }
  if (move.block) parts.push(`Gain ${scaleEnemyAmount(move.block, enemy.kind, enemy.floorRow)} Block`);
  if (move.heal) parts.push(`Heal ${scaleEnemyAmount(move.heal, enemy.kind, enemy.floorRow)} HP`);
  if (move.strength) parts.push(`Gain ${move.strength} Strength`);
  if (move.applyPlayer?.burn) parts.push(`Inflict ${move.applyPlayer.burn} Burn`);
  if (move.applyPlayer?.weak) parts.push(`Inflict ${move.applyPlayer.weak} Weak`);
  if (move.applyPlayer?.vulnerable) parts.push(`Inflict ${move.applyPlayer.vulnerable} Vulnerable`);
  if (parts.length === 0) parts.push('Watches and waits');

  return {
    moveId: move.id,
    moveName: move.name,
    text: parts.join(' + '),
    element,
    damagePerHit,
    totalDamage: damagePerHit !== undefined ? damagePerHit * hits : undefined,
    hits: move.damage ? hits : undefined,
    block: move.block ? scaleEnemyAmount(move.block, enemy.kind, enemy.floorRow) : undefined,
    heal: move.heal ? scaleEnemyAmount(move.heal, enemy.kind, enemy.floorRow) : undefined,
    strength: move.strength,
    effectiveness,
    description: move.description,
    isAttack: Boolean(move.damage && move.damage > 0),
  };
}

export function getEnemyIntent(
  enemy: BattleEnemy,
  activeDef: MonsterDef,
  activeStatus: CombatantStatus,
): EnemyIntentPreview {
  return buildEnemyIntent(enemy, getCurrentMove(enemy), activeDef, activeStatus);
}

/** Intents for the next moves in the enemy's pattern, after the current move. */
export function getUpcomingEnemyIntents(
  enemy: BattleEnemy,
  activeDef: MonsterDef,
  activeStatus: CombatantStatus,
  count = 2,
): EnemyIntentPreview[] {
  return getUpcomingMoves(enemy, count).map((move) => buildEnemyIntent(enemy, move, activeDef, activeStatus));
}

/** Whether a wild enemy is below the capture threshold (strictly under 30% HP). */
export function canCaptureEnemy(enemy: BattleEnemy): boolean {
  if (enemy.kind !== 'wild' || enemy.hp <= 0) return false;
  return enemy.hp * 10 < enemy.maxHp * 3 && enemy.hp / enemy.maxHp < CAPTURE_THRESHOLD;
}

export function getCaptureThresholdHp(maxHp: number): number {
  // Highest HP value that still counts as "below 30%".
  return Math.max(0, Math.ceil(maxHp * CAPTURE_THRESHOLD) - 1);
}

/* --------------------------- Display text ------------------------- */

export const COMBAT_RULES = {
  energyPerTurn: BASE_ENERGY,
  handSize: HAND_SIZE,
  superEffective: 1.5,
  resisted: 0.75,
  sameType: SAME_TYPE_BONUS,
  offType: OFF_TYPE_PENALTY,
  vulnerable: 1.5,
  weak: 0.75,
  captureThreshold: 0.3,
} as const;
