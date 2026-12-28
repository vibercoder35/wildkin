import { CARDS } from '../data/cards';
import { MONSTERS } from '../data/monsters';
import { RELICS } from '../data/relics';
import type {
  BattleEnemy,
  BattleKind,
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
  UpgradePathId,
} from './types';
import { getAlternativeUpgrade } from './cardUpgrades';
import { BASE_ENERGY, CAPTURE_THRESHOLD, HAND_SIZE } from './types';
import { oathEnemyHpMultiplier, oathEnemyStartStrength } from './oath';
import { challengeEliteHpMultiplier, challengeEnemyStartStrength } from './challenges';
import { findEnemyMove, getEnemyPattern } from './summit';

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
  none: { label: 'Neutral', color: '#d9b77c', deep: '#6d4c2a', soft: '#f4e7cd', glow: '#ffe7b0' },
};

export const ELEMENT_ORDER: Element[] = ['fire', 'water', 'grass', 'electric'];

/** Strong attacks: 1.5x. The reverse matchup is resisted: 0.75x. All others are neutral. */
const STRONG_AGAINST: Record<Element, Element> = {
  fire: 'grass',
  water: 'fire',
  grass: 'water',
  electric: 'water',
};

export const TYPE_MULTIPLIER: Record<Effectiveness, number> = {
  super: 1.5,
  neutral: 1,
  resisted: 0.75,
};

export function getEffectiveness(attack: Element | 'none', defender: Element): Effectiveness {
  if (attack === 'none') return 'neutral';
  if (STRONG_AGAINST[attack] === defender) return 'super';
  if (STRONG_AGAINST[defender] === attack) return 'resisted';
  return 'neutral';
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
        (extra?.dailyEnemyHpMultiplier ?? 1),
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
}

export interface DamageCalcResult {
  amount: number;
  effectiveness: Effectiveness;
}

/** Final damage for one hit. Order: base + Strength, ×0.75 Weak, ×1.5 Vulnerable, ×type, floor, min 1. */
export function calcAttackDamage(input: DamageCalcInput): DamageCalcResult {
  const effectiveness = getEffectiveness(input.attackElement, input.defenderElement);
  let value = Math.max(0, input.base + input.attackerStrength);
  if (input.attackerWeak) value *= 0.75;
  if (input.defenderVulnerable) value *= 1.5;
  value *= TYPE_MULTIPLIER[effectiveness];
  return { amount: Math.max(1, Math.floor(value + 1e-9)), effectiveness };
}

/** Player-side damage with every relic / status modifier folded in. */
export function calcPlayerCardHit(input: {
  run: RunState;
  cardDef: CardDef;
  effects: CardEffects;
  upgradedHitBonus: number;
  activeStatus: CombatantStatus;
  enemyStatus: CombatantStatus;
  enemyElement: Element;
  keenFangActive: boolean;
}): DamageCalcResult & { base: number } {
  const { run, cardDef, effects, activeStatus, enemyStatus, enemyElement } = input;
  let base = effects.damage ?? 0;
  if (effects.bonusVsStatus) {
    const status = effects.bonusVsStatus.status;
    if ((enemyStatus[status] ?? 0) > 0) base += effects.bonusVsStatus.amount;
  }
  base += input.upgradedHitBonus;
  base += elementDamageBonus(run, cardDef.element);
  const calc = calcAttackDamage({
    base,
    attackerStrength: activeStatus.strength,
    attackerWeak: activeStatus.weak > 0,
    defenderVulnerable: enemyStatus.vulnerable > 0,
    attackElement: cardDef.element,
    defenderElement: enemyElement,
  });
  return { ...calc, base };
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
  vulnerable: 1.5,
  weak: 0.75,
  captureThreshold: 0.3,
} as const;
