import {
  getCardDef,
  getCardStats,
  getMonsterDef,
  calcPlayerCardHit,
  emptyStatus,
  canCaptureEnemy,
  getCaptureThresholdHp,
  getEnemyIntent,
  ELEMENT_INFO,
  relicAmount,
  elementDamageBonus,
} from './rules';
import { findNextLivingUid } from './combat';
import type {
  CardEffects,
  CardInstance,
  CombatantStatus,
  Effectiveness,
  EnemyIntentPreview,
  RunState,
  StatusApplication,
  UpgradePathId,
} from './types';

export interface CardPlayPreview {
  cardId: string;
  name: string;
  upgraded: boolean;
  cost: number;
  isAttack: boolean;
  hits?: number;
  /** Final base damage per hit before Strength / Weak / Vulnerable / type. */
  baseDamage?: number;
  damagePerHit?: number;
  totalDamage?: number;
  /** Portion of total damage absorbed by enemy Block. */
  blocked?: number;
  /** Actual enemy HP lost to this card's direct damage. */
  hpDamage?: number;
  lethal: boolean;
  effectiveness?: Effectiveness;
  /** Active modifiers that changed the damage calculation. */
  statusBonuses: string[];
  /** Total Block the card grants (card Block + Swap Bell, if it switches). */
  block?: number;
  blockFromCard?: number;
  blockFromRelic?: number;
  blockRecipient?: string;
  /** Real HP restored (capped by missing HP). */
  heal?: number;
  healRaw?: number;
  healTarget?: string;
  energyGain?: number;
  /** Real cards drawn (capped by cards available in draw + discard). */
  draw?: number;
  drawRequested?: number;
  /** Real HP paid (ignores Block, cannot drop below 1 HP). */
  loseHp?: number;
  applyEnemy?: StatusApplication;
  applySelf?: { burn?: number; weak?: number; vulnerable?: number; strength?: number };
  switchTo?: { uid: string; name: string };
  capture?: {
    canCatch: boolean;
    thresholdHp: number;
    wild: boolean;
    destination: 'party' | 'reserve';
    destinationLabel: string;
  };
  /** Short, ordered lines describing the real outcome of playing the card. */
  lines: string[];
}

export interface CardGroup {
  key: string;
  cardId: string;
  upgraded: boolean;
  /** Upgrade path used by upgraded copies ('a' = classic). */
  upgradePath: UpgradePathId;
  count: number;
  uids: string[];
}

function activeAfterSwitch(run: RunState, activeUid: string): { uid: string; name: string; switched: boolean } {
  const current = run.party.find((m) => m.uid === activeUid);
  const nextUid = findNextLivingUid(run.party, activeUid);
  if (nextUid && nextUid !== activeUid) {
    const next = run.party.find((m) => m.uid === nextUid);
    if (next) return { uid: next.uid, name: getMonsterDef(next.speciesId).name, switched: true };
  }
  return {
    uid: activeUid,
    name: current ? getMonsterDef(current.speciesId).name : 'Active wildkin',
    switched: false,
  };
}

function statusOf(run: RunState, uid: string): CombatantStatus {
  const battle = run.battle;
  return battle?.partyStatus[uid] ?? emptyStatus();
}

function addStatusLines(
  lines: string[],
  target: 'enemy' | 'self',
  statuses: StatusApplication | (StatusApplication & { strength?: number }) | undefined,
): void {
  if (!statuses) return;
  const entries: Array<[string, number | undefined]> = [
    ['Burn', statuses.burn],
    ['Weak', statuses.weak],
    ['Vulnerable', statuses.vulnerable],
    ['Strength', (statuses as { strength?: number }).strength],
  ];
  for (const [label, value] of entries) {
    if (!value || value <= 0) continue;
    lines.push(target === 'enemy' ? `Apply ${value} ${label}` : `Gain ${value} ${label}`);
  }
}

/**
 * Preview the real outcome of playing `instance` from the current battle state.
 * Follows the same resolution order and modifiers as playCard() in combat.ts:
 * switchNext → damage hits → enemy statuses → self statuses → block / heal /
 * energy / draw / self HP cost. Enemy-KO early exit is mirrored, so a lethal
 * card does not promise later effects. Returns null when there is no battle.
 */
export function previewCardPlay(run: RunState, instance: CardInstance): CardPlayPreview | null {
  const battle = run.battle;
  if (!battle) return null;

  const def = getCardDef(instance.cardId);
  const stats = getCardStats(def, instance.upgraded, instance.upgradePath);
  const effects: CardEffects = stats.effects;
  const enemy = battle.enemy;
  const enemyDef = getMonsterDef(enemy.speciesId);
  const baseStatus = statusOf(run, battle.activeUid);

  const lines: string[] = [];
  const statusBonuses: string[] = [];

  const preview: CardPlayPreview = {
    cardId: def.id,
    name: stats.name,
    upgraded: instance.upgraded,
    cost: stats.cost,
    isAttack: def.type === 'attack',
    lethal: false,
    statusBonuses,
    lines,
  };

  /* ---- Capture ends the battle on the spot ---- */
  if (effects.capture) {
    const wild = enemy.kind === 'wild';
    const canCatch = canCaptureEnemy(enemy);
    const thresholdHp = getCaptureThresholdHp(enemy.maxHp);
    const destination = run.party.length < 3 ? 'party' : 'reserve';
    const destinationLabel = destination === 'party' ? 'Your party' : 'Your reserve (party is full)';
    preview.capture = { canCatch, thresholdHp, wild, destination, destinationLabel };
    if (!wild) {
      lines.push('Trainer partners and wardens cannot be caught');
    } else if (canCatch) {
      lines.push(`Catch ${enemyDef.name}! Ends the battle`);
      if (enemyDef.recruitable && enemyDef.signatureCards.length > 0) {
        lines.push(`Joins ${destination === 'party' ? 'your party' : 'your reserve'} + adds ${enemyDef.signatureCards.length} cards`);
      }
    } else {
      lines.push(`Too healthy — catch at ${thresholdHp} HP or less`);
    }
    return preview;
  }

  /* ---- Optional free switch before everything else ---- */
  const postSwitch = effects.switchNext ? activeAfterSwitch(run, battle.activeUid) : null;
  const activeUid = postSwitch?.uid ?? battle.activeUid;
  const activeMonster = run.party.find((m) => m.uid === activeUid);
  const activeStatus = statusOf(run, activeUid);
  if (postSwitch?.switched) {
    preview.switchTo = { uid: postSwitch.uid, name: postSwitch.name };
    lines.push(`Switch to ${postSwitch.name}`);
  }

  /* ---- Damage hits ---- */
  if (effects.damage && effects.damage > 0) {
    const hits = Math.max(1, effects.hits ?? 1);
    preview.hits = hits;
    const keenFang = def.type === 'attack' && battle.attacksPlayed === 0 ? relicAmount(run, 'firstAttackBonus') : 0;
    const calc = calcPlayerCardHit({
      run,
      cardDef: def,
      effects,
      upgradedHitBonus: keenFang,
      activeStatus,
      enemyStatus: enemy,
      enemyElement: enemyDef.element,
      keenFangActive: keenFang > 0,
    });
    const elementBonus = elementDamageBonus(run, def.element);
    const bonusStatus = effects.bonusVsStatus;
    const bonusActive = bonusStatus ? (enemy[bonusStatus.status] ?? 0) > 0 : false;

    if (bonusStatus && bonusActive) {
      statusBonuses.push(`+${bonusStatus.amount} vs ${bonusStatus.status.charAt(0).toUpperCase()}${bonusStatus.status.slice(1)}`);
    }
    if (elementBonus > 0) {
      statusBonuses.push(`+${elementBonus} ${ELEMENT_INFO[def.element].label} relic`);
    }
    if (keenFang > 0) statusBonuses.push(`+${keenFang} Keen Fang first attack`);
    if (activeStatus.strength !== 0) {
      statusBonuses.push(`${activeStatus.strength > 0 ? '+' : ''}${activeStatus.strength} Strength`);
    }
    if (activeStatus.weak > 0) statusBonuses.push('Weak ×0.75');
    if (enemy.vulnerable > 0) statusBonuses.push('Vulnerable ×1.5');
    if (calc.effectiveness === 'super') statusBonuses.push('Super effective ×1.5');
    if (calc.effectiveness === 'resisted') statusBonuses.push('Resisted ×0.75');

    const totalDamage = Math.max(0, calc.amount) * hits;
    const blocked = Math.min(enemy.block, totalDamage);
    const hpDamage = Math.min(enemy.hp, totalDamage - blocked);

    preview.baseDamage = Math.max(0, calc.base);
    preview.damagePerHit = calc.amount;
    preview.totalDamage = totalDamage;
    preview.effectiveness = calc.effectiveness;
    if (enemy.block > 0 || blocked > 0) preview.blocked = blocked;
    preview.hpDamage = hpDamage;
    preview.lethal = enemy.hp > 0 && hpDamage >= enemy.hp;

    if (hits > 1) lines.push(`Deal ${calc.amount} × ${hits} = ${totalDamage} damage`);
    else lines.push(`Deal ${totalDamage} damage`);
    if (calc.effectiveness === 'super') lines.push('Super effective (×1.5)');
    if (calc.effectiveness === 'resisted') lines.push('Resisted (×0.75)');
    if (enemy.block > 0) {
      lines.push(
        blocked > 0
          ? `Enemy Block absorbs ${blocked}: ${hpDamage} HP damage`
          : `Enemy Block absorbs 0: ${hpDamage} HP damage`,
      );
    }
    if (preview.lethal) lines.push(`Lethal — defeats ${enemyDef.name}`);
  }

  /* ---- A direct-damage KO ends the card before later effects ---- */
  if (preview.lethal) return preview;

  /* ---- Apply statuses to the enemy ---- */
  if (effects.applyEnemy) {
    let burnBonus = 0;
    if (effects.applyEnemy.burn && effects.applyEnemy.burn > 0) {
      burnBonus = relicAmount(run, 'burnBonus');
    }
    const applied: StatusApplication = {};
    (['burn', 'weak', 'vulnerable'] as const).forEach((key) => {
      const base = effects.applyEnemy?.[key] ?? 0;
      if (base > 0) applied[key] = key === 'burn' ? base + burnBonus : base;
    });
    if (Object.keys(applied).length > 0) {
      preview.applyEnemy = applied;
      addStatusLines(lines, 'enemy', applied);
    }
  }

  /* ---- Apply statuses to the active monster ---- */
  if (effects.applySelf) {
    const applied: NonNullable<CardPlayPreview['applySelf']> = {};
    (['burn', 'weak', 'vulnerable', 'strength'] as const).forEach((key) => {
      const value = effects.applySelf?.[key] ?? 0;
      if (value > 0) applied[key] = value;
    });
    if (Object.keys(applied).length > 0) {
      preview.applySelf = applied;
      addStatusLines(lines, 'self', applied);
    }
  }

  /* ---- Block (card Block plus Swap Bell when a switch happened) ---- */
  const blockFromCard = effects.block && effects.block > 0 ? effects.block : 0;
  const blockFromRelic = postSwitch?.switched ? relicAmount(run, 'blockOnSwitch') : 0;
  if (blockFromCard > 0 || blockFromRelic > 0) {
    preview.blockFromCard = blockFromCard || undefined;
    preview.blockFromRelic = blockFromRelic || undefined;
    preview.block = blockFromCard + blockFromRelic;
    preview.blockRecipient = activeMonster ? getMonsterDef(activeMonster.speciesId).name : undefined;
    const parts: string[] = [];
    if (blockFromCard > 0) parts.push(`${blockFromCard} card`);
    if (blockFromRelic > 0) parts.push(`${blockFromRelic} Swap Bell`);
    lines.push(`Gain ${preview.block} Block${postSwitch?.switched ? ` (${parts.join(' + ')})` : ''}`);
  }

  /* ---- Heal active (real heal, capped by missing HP) ---- */
  if (effects.heal && effects.heal > 0) {
    preview.healRaw = effects.heal;
    preview.healTarget = activeMonster ? getMonsterDef(activeMonster.speciesId).name : undefined;
    if (activeMonster) {
      const healed = Math.max(0, Math.min(activeMonster.maxHp - activeMonster.hp, effects.heal));
      preview.heal = healed;
      lines.push(healed > 0 ? `Heal ${healed} HP` : 'Heal 0 HP (already at full HP)');
    } else {
      preview.heal = 0;
    }
  }

  /* ---- Energy ---- */
  if (effects.energy && effects.energy > 0) {
    preview.energyGain = effects.energy;
    lines.push(`Gain ${effects.energy} Energy`);
  }

  /* ---- Draw (real cards available in draw + discard) ---- */
  if (effects.draw && effects.draw > 0) {
    preview.drawRequested = effects.draw;
    const available = battle.drawPile.length + battle.discardPile.length;
    preview.draw = Math.min(effects.draw, available);
    lines.push(preview.draw > 0 ? `Draw ${preview.draw} card${preview.draw === 1 ? '' : 's'}` : 'No cards left to draw');
  }

  /* ---- Self HP cost (ignores Block, never drops below 1) ---- */
  if (effects.loseHp && effects.loseHp > 0) {
    const hp = activeMonster?.hp ?? 1;
    const loss = Math.max(0, Math.min(effects.loseHp, hp - 1));
    preview.loseHp = loss;
    lines.push(loss > 0 ? `Lose ${loss} HP` : 'Lose 0 HP (cannot drop below 1)');
  }

  /* ---- No direct effect (defensive fallback for future cards) ---- */
  if (lines.length === 0) {
    lines.push(preview.switchTo ? `Switch to ${preview.switchTo.name}` : 'No immediate effect');
  }

  return preview;
}

/** Live preview of what the enemy's telegraphed move will do to the active wildkin. */
export interface IncomingDamagePreview {
  activeUid: string;
  activeName: string;
  intent: EnemyIntentPreview;
  /** Total damage before Block from the current intent (0 for non-attacks). */
  totalDamage: number;
  /** Damage absorbed by the active wildkin's Block. */
  blocked: number;
  /** HP the active wildkin will lose. */
  hpLoss: number;
  /** HP the active wildkin will have left after the hit. */
  hpLeft: number;
  /** True when the incoming attack would reduce HP to 0. */
  lethal: boolean;
  isAttack: boolean;
}

/**
 * Preview the next enemy move against the current active wildkin, after Block
 * and status modifiers. Mirrors getEnemyIntent / resolveEnemyTurn so it updates
 * live as cards change Block, statuses, or the active wildkin.
 */
export function previewIncomingDamage(run: RunState): IncomingDamagePreview | null {
  const battle = run.battle;
  if (!battle) return null;
  const active = run.party.find((m) => m.uid === battle.activeUid);
  if (!active) return null;
  const activeDef = getMonsterDef(active.speciesId);
  const activeStatus = statusOf(run, battle.activeUid);
  const intent = getEnemyIntent(battle.enemy, activeDef, activeStatus);
  const isAttack = intent.isAttack && (intent.totalDamage ?? 0) > 0;
  const totalDamage = isAttack ? Math.max(0, intent.totalDamage ?? 0) : 0;
  const block = Math.max(0, activeStatus.block);
  const blocked = Math.min(block, totalDamage);
  const hpLoss = Math.min(active.hp, Math.max(0, totalDamage - blocked));
  const hpLeft = Math.max(0, active.hp - hpLoss);
  return {
    activeUid: active.uid,
    activeName: activeDef.name,
    intent,
    totalDamage,
    blocked,
    hpLoss,
    hpLeft,
    lethal: isAttack && active.hp > 0 && hpLoss >= active.hp,
    isAttack,
  };
}

/** Group identical cards (same card id, upgrade state and upgrade path), keeping first-seen order. */
export function groupCardInstances(cards: CardInstance[]): CardGroup[] {
  const groups = new Map<string, CardGroup>();
  for (const card of cards) {
    const upgradePath = card.upgraded ? card.upgradePath ?? 'a' : 'a';
    const key = card.upgraded ? `${card.cardId}:up${upgradePath === 'b' ? ':b' : ''}` : `${card.cardId}:base`;
    const existing = groups.get(key);
    if (existing) {
      existing.count += 1;
      existing.uids.push(card.uid);
    } else {
      groups.set(key, {
        key,
        cardId: card.cardId,
        upgraded: card.upgraded,
        upgradePath,
        count: 1,
        uids: [card.uid],
      });
    }
  }
  return Array.from(groups.values());
}

/**
 * Group cards for pile viewers in a stable display order (cost, then name,
 * then base before upgraded). This deliberately discards pile order so a draw
 * pile view never reveals the next card.
 */
export function groupCardsForDisplay(cards: CardInstance[]): CardGroup[] {
  return groupCardInstances(cards).sort((a, b) => {
    const da = getCardDef(a.cardId);
    const db = getCardDef(b.cardId);
    const ca = getCardStats(da, a.upgraded, a.upgradePath).cost;
    const cb = getCardStats(db, b.upgraded, b.upgradePath).cost;
    if (ca !== cb) return ca - cb;
    const byName = da.name.localeCompare(db.name);
    if (byName !== 0) return byName;
    if (a.upgraded !== b.upgraded) return a.upgraded ? 1 : -1;
    if (a.upgradePath !== b.upgradePath) return a.upgradePath.localeCompare(b.upgradePath);
    return a.cardId.localeCompare(b.cardId);
  });
}
