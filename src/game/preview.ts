import {
  getCardDef,
  getCardStats,
  getMonsterDef,
  calcPlayerCardHit,
  emptyStatus,
  canCaptureEnemy,
  getCaptureThresholdHp,
  getAliveEnemies,
  getEffectiveCardCost,
  getEnemyIntent,
  getFlatArmorTrait,
  getTargetEnemy,
  ELEMENT_INFO,
  relicAmount,
  elementDamageBonus,
} from './rules';
import { findNextLivingUid } from './combat';
import { resolveFirstCardPerk, resolveSwitchInPerk } from './speciesPerks';
import type {
  BattleEnemy,
  CardEffects,
  CardInstance,
  CombatantStatus,
  Effectiveness,
  EnemyIntentPreview,
  MonsterDef,
  RunState,
  StatusApplication,
  TypeMatch,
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
  /** Same-type bonus, off-type penalty, or neutral (no type-match change). */
  typeMatch?: TypeMatch;
  /** Active modifiers that changed the damage calculation. */
  statusBonuses: string[];
  /** Total Block the card grants (card Block + Swap Bell, if it switches). */
  block?: number;
  blockFromCard?: number;
  blockFromRelic?: number;
  /** Block from a species signature perk (switch-in or first-card perk). */
  blockFromPerk?: number;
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
  /** True when damage and enemy statuses hit every living enemy. */
  allEnemies?: boolean;
  /** Per-enemy direct damage for all-enemies cards. */
  aoeTargets?: Array<{ name: string; totalDamage: number; blocked?: number; hpDamage: number; lethal: boolean }>;
  /** Total damage dealt by detonateStatus (absent when the card has no detonate effect). */
  detonateDamage?: number;
  /** Status stacks doubled by doubleStatus (null when there was nothing to double). */
  doubledStatus?: { status: 'burn' | 'weak' | 'vulnerable'; from: number; to: number } | null;
  /** True when the enemy had the status required by triggerVsStatus. */
  triggerVsStatusMet?: boolean;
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
  const enemy = getTargetEnemy(battle);
  const enemyDef = getMonsterDef(enemy.speciesId);
  const baseStatus = statusOf(run, battle.activeUid);

  const lines: string[] = [];
  const statusBonuses: string[] = [];

  const preview: CardPlayPreview = {
    cardId: def.id,
    name: stats.name,
    upgraded: instance.upgraded,
    cost: getEffectiveCardCost(run, battle, def, instance.upgraded, instance.upgradePath),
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
  const switchedThisTurn = Boolean(postSwitch?.switched) || battle.turnFlags?.switched === true;
  const switchBonus = switchedThisTurn ? effects.switchBonus : undefined;
  const switchBonusDamage = Math.max(0, switchBonus?.damage ?? 0);
  const switchBonusBlock = Math.max(0, switchBonus?.block ?? 0);
  const switchBonusEnergy = Math.max(0, switchBonus?.energy ?? 0);
  const switchBonusDraw = Math.max(0, switchBonus?.draw ?? 0);
  // Switch held items fire for this card's own switch only (earlier manual switches already fired).
  const switchRelicBlock = postSwitch?.switched ? relicAmount(run, 'blockOnSwitch') : 0;
  const switchRelicDraw = postSwitch?.switched ? relicAmount(run, 'switchDraw') : 0;
  const switchRelicHeal = postSwitch?.switched ? relicAmount(run, 'switchHeal') : 0;
  const switchPerk = postSwitch?.switched && activeMonster ? resolveSwitchInPerk(activeMonster.speciesId, battle) : null;
  const switchPerkBlock = switchPerk?.effects.block ?? 0;
  const switchPerkHeal = switchPerk?.effects.heal ?? 0;
  const switchPerkDraw = switchPerk?.effects.draw ?? 0;
  const switchPerkEnergy = switchPerk?.effects.energy ?? 0;

  /* ---- Status check bonus: checked before this card's own damage and statuses ---- */
  let triggerBlock = 0;
  let triggerEnergy = 0;
  let triggerDraw = 0;
  if (effects.triggerVsStatus) {
    const trig = effects.triggerVsStatus;
    if ((enemy[trig.status] ?? 0) > 0) {
      preview.triggerVsStatusMet = true;
      triggerBlock = Math.max(0, trig.block ?? 0);
      triggerEnergy = Math.max(0, trig.energy ?? 0);
      triggerDraw = Math.max(0, trig.draw ?? 0);
      const label = trig.status.charAt(0).toUpperCase() + trig.status.slice(1);
      const parts: string[] = [];
      if (triggerEnergy > 0) parts.push(`gain ${triggerEnergy} Energy`);
      if (triggerDraw > 0) parts.push(`draw ${triggerDraw} card${triggerDraw === 1 ? '' : 's'}`);
      if (triggerBlock > 0) parts.push(`gain ${triggerBlock} Block`);
      lines.push(`Enemy has ${label}: ${parts.join(', ')}`);
    } else {
      preview.triggerVsStatusMet = false;
    }
  }

  /* ---- Signature perk for the first matching card this turn ---- */
  const cardGrantsBlock = (effects.block ?? 0) > 0 || triggerBlock > 0 || switchBonusBlock > 0;
  const firstCardPerk = activeMonster
    ? resolveFirstCardPerk({
        speciesId: activeMonster.speciesId,
        battle,
        cardDef: def,
        effects,
        cardGrantsBlock,
      })
    : null;
  const firstPerkBlock = (firstCardPerk?.effects.selfBlock ?? 0) + (firstCardPerk?.effects.blockBonus ?? 0);
  const perkFlatDamage = firstCardPerk?.effects.flatDamage ?? 0;
  const perkExtraBurn = firstCardPerk?.effects.extraBurn ?? 0;
  const perkDraw = firstCardPerk?.effects.draw ?? 0;
  const perkTargetStatus = firstCardPerk?.effects.targetStatus;

  // Real remaining HP and Block of the target through the previewed card.
  let targetHpLeft = enemy.hp;
  let targetBlockLeft = enemy.block;
  let targetAlive = enemy.hp > 0;

  /* ---- Damage hits (target or every living enemy for allEnemies cards) ---- */
  if (effects.damage && effects.damage > 0) {
    const hits = Math.max(1, effects.hits ?? 1);
    preview.hits = hits;
    preview.allEnemies = Boolean(effects.allEnemies);
    const keenFang = def.type === 'attack' && battle.attacksPlayed === 0 ? relicAmount(run, 'firstAttackBonus') : 0;
    const attackerElement = activeMonster ? getMonsterDef(activeMonster.speciesId).element : undefined;
    interface TargetSim {
      enemy: BattleEnemy;
      def: MonsterDef;
      calc: ReturnType<typeof calcPlayerCardHit>;
      totalDamage: number;
      blocked: number;
      hpDamage: number;
      hpLeft: number;
      blockLeft: number;
      lethal: boolean;
    }
    const sims: TargetSim[] = [];
    const damageTargets = effects.allEnemies ? getAliveEnemies(battle) : [enemy];
    for (const dmgTarget of damageTargets) {
      const dmgDef = getMonsterDef(dmgTarget.speciesId);
      const calc = calcPlayerCardHit({
        run,
        cardDef: def,
        effects,
        upgradedHitBonus: keenFang,
        flatDamageBonus: switchBonusDamage,
        perkDamageBonus: perkFlatDamage,
        activeStatus,
        enemyStatus: dmgTarget,
        enemyElement: dmgDef.element,
        enemySpeciesId: dmgDef.id,
        enemyExtraTraitSpeciesId: dmgTarget.extraTraitSpeciesId,
        attackerElement,
        keenFangActive: keenFang > 0,
      });
      const totalDamage = Math.max(0, calc.amount) * hits;
      const blocked = Math.min(dmgTarget.block, totalDamage);
      const hpDamage = Math.min(dmgTarget.hp, totalDamage - blocked);
      sims.push({
        enemy: dmgTarget,
        def: dmgDef,
        calc,
        totalDamage,
        blocked,
        hpDamage,
        hpLeft: Math.max(0, dmgTarget.hp - hpDamage),
        blockLeft: Math.max(0, dmgTarget.block - blocked),
        lethal: dmgTarget.hp > 0 && hpDamage >= dmgTarget.hp,
      });
    }
    const primary = sims.find((sim) => sim.enemy === enemy) ?? sims[0];
    if (primary) {
      const calc = primary.calc;
      const armorTrait = getFlatArmorTrait({
        speciesId: primary.def.id,
        extraTraitSpeciesId: primary.enemy.extraTraitSpeciesId,
      });
      const flatArmor = armorTrait?.amount ?? 0;
      const elementBonus = elementDamageBonus(run, def.element);
      const bonusStatus = effects.bonusVsStatus;
      const bonusActive = bonusStatus ? (primary.enemy[bonusStatus.status] ?? 0) > 0 : false;

      if (bonusStatus && bonusActive) {
        statusBonuses.push(`+${bonusStatus.amount} vs ${bonusStatus.status.charAt(0).toUpperCase()}${bonusStatus.status.slice(1)}`);
      }
      if (calc.statusBonus > 0) statusBonuses.push(`+${calc.statusBonus} Hunter's Lens vs status`);
      if (switchBonusDamage > 0) statusBonuses.push(`+${switchBonusDamage} switch bonus`);
      if (elementBonus > 0) {
        statusBonuses.push(`+${elementBonus} ${ELEMENT_INFO[def.element].label} relic`);
      }
      if (keenFang > 0) statusBonuses.push(`+${keenFang} Keen Fang first attack`);
      if (perkFlatDamage > 0 && firstCardPerk) statusBonuses.push(`+${perkFlatDamage} ${firstCardPerk.perk.name}`);
      if (activeStatus.strength !== 0) {
        statusBonuses.push(`${activeStatus.strength > 0 ? '+' : ''}${activeStatus.strength} Strength`);
      }
      if (activeStatus.weak > 0) statusBonuses.push('Weak ×0.75');
      if (primary.enemy.vulnerable > 0) statusBonuses.push('Vulnerable ×1.5');
      if (calc.effectiveness === 'super') statusBonuses.push('Super effective ×1.5');
      if (calc.effectiveness === 'resisted') statusBonuses.push('Resisted ×0.75');
      if (calc.typeMatch === 'same') statusBonuses.push('Same type ×1.25');
      if (calc.typeMatch === 'off') statusBonuses.push('Off type ×0.8');
      if (flatArmor > 0 && armorTrait) statusBonuses.push(`${armorTrait.name} −${flatArmor} per hit`);

      preview.baseDamage = Math.max(0, calc.base);
      preview.damagePerHit = calc.amount;
      preview.totalDamage = primary.totalDamage;
      preview.effectiveness = calc.effectiveness;
      preview.typeMatch = calc.typeMatch;
      if (primary.enemy.block > 0 || primary.blocked > 0) preview.blocked = primary.blocked;
      preview.hpDamage = primary.hpDamage;
      preview.lethal = primary.lethal;

      targetHpLeft = primary.hpLeft;
      targetBlockLeft = primary.blockLeft;
      targetAlive = primary.hpLeft > 0;

      if (effects.allEnemies && sims.length > 1) {
        for (const sim of sims) {
          lines.push(
            hits > 1
              ? `Deal ${sim.calc.amount} × ${hits} = ${sim.totalDamage} damage to ${sim.def.name}`
              : `Deal ${sim.totalDamage} damage to ${sim.def.name}`,
          );
          if (sim.blocked > 0) {
            lines.push(`${sim.def.name} Block absorbs ${sim.blocked}: ${sim.hpDamage} HP damage`);
          }
          if (sim.lethal) lines.push(`Defeats ${sim.def.name}`);
        }
        if (calc.effectiveness === 'super') lines.push('Super effective (×1.5)');
        if (calc.effectiveness === 'resisted') lines.push('Resisted (×0.75)');
        if (calc.typeMatch === 'same') lines.push('Same-type move (×1.25)');
        if (calc.typeMatch === 'off') lines.push('Off-type move (×0.8)');
        if (flatArmor > 0 && armorTrait) lines.push(`${armorTrait.name}: −${flatArmor} damage per hit`);
        const wiped = sims.every((sim) => sim.lethal);
        preview.aoeTargets = sims.map((sim) => ({
          name: sim.def.name,
          totalDamage: sim.totalDamage,
          ...(sim.blocked > 0 ? { blocked: sim.blocked } : {}),
          hpDamage: sim.hpDamage,
          lethal: sim.lethal,
        }));
        preview.lethal = wiped;
        if (wiped) lines.push('Lethal — defeats all enemies');
      } else {
        if (hits > 1) lines.push(`Deal ${calc.amount} × ${hits} = ${primary.totalDamage} damage`);
        else lines.push(`Deal ${primary.totalDamage} damage`);
        if (calc.effectiveness === 'super') lines.push('Super effective (×1.5)');
        if (calc.effectiveness === 'resisted') lines.push('Resisted (×0.75)');
        if (calc.typeMatch === 'same') lines.push('Same-type move (×1.25)');
        if (calc.typeMatch === 'off') lines.push('Off-type move (×0.8)');
        if (flatArmor > 0 && armorTrait) lines.push(`${armorTrait.name}: −${flatArmor} damage per hit`);
        if (primary.enemy.block > 0) {
          lines.push(
            primary.blocked > 0
              ? `Enemy Block absorbs ${primary.blocked}: ${primary.hpDamage} HP damage`
              : `Enemy Block absorbs 0: ${primary.hpDamage} HP damage`,
          );
        }
        if (primary.lethal) lines.push(`Lethal — defeats ${enemyDef.name}`);
      }
    }
    if (perkFlatDamage > 0 && firstCardPerk) lines.push(`${firstCardPerk.perk.name}: +${perkFlatDamage} damage per hit`);
    // Only wiping every enemy ends the card here; a dead target in a pack lets later effects resolve.
    const battleContinues = effects.allEnemies
      ? sims.some((sim) => !sim.lethal)
      : primary?.lethal
        ? getAliveEnemies(battle).length > 1
        : true;
    if (!battleContinues) return preview;
  }

  /* ---- Detonate a status: damage per stack, then remove every stack ---- */
  if (effects.detonateStatus) {
    const det = effects.detonateStatus;
    const label = det.status.charAt(0).toUpperCase() + det.status.slice(1);
    if (targetAlive) {
      const stacks = Math.max(0, enemy[det.status] ?? 0);
      if (stacks <= 0) {
        preview.detonateDamage = 0;
        lines.push(`No ${label} to detonate`);
      } else {
        const dmg = stacks * det.damagePerStack;
        const blocked = Math.min(targetBlockLeft, dmg);
        const hpLoss = Math.min(targetHpLeft, dmg - blocked);
        targetBlockLeft -= blocked;
        targetHpLeft -= hpLoss;
        preview.detonateDamage = dmg;
        lines.push(
          `Detonate ${stacks} ${label}: ${dmg} damage${blocked > 0 ? ` (${blocked} absorbed by Block, ${hpLoss} HP lost)` : ''}; ${label} removed`,
        );
        if (targetHpLeft <= 0) {
          targetAlive = false;
          preview.lethal = true;
          lines.push(`Lethal — defeats ${enemyDef.name}`);
        }
      }
    }
    // Detonate ends the battle when it drops the last enemy (or every enemy for allEnemies cards).
    if (!targetAlive) {
      if (effects.allEnemies) {
        const othersAlive = getAliveEnemies(battle).some((other) => other !== enemy && other.hp > 0);
        if (!othersAlive) return preview;
      } else if (getAliveEnemies(battle).length <= 1) {
        return preview;
      }
    }
  }

  /* ---- Apply statuses to the enemy (including signature perk statuses) ---- */
  if ((effects.applyEnemy || perkTargetStatus) && targetAlive) {
    let burnBonus = 0;
    if (effects.applyEnemy?.burn && effects.applyEnemy.burn > 0) {
      burnBonus = relicAmount(run, 'burnBonus');
    }
    const applied: StatusApplication = {};
    (['burn', 'weak', 'vulnerable'] as const).forEach((key) => {
      const base = effects.applyEnemy?.[key] ?? 0;
      if (base > 0) applied[key] = key === 'burn' ? base + burnBonus + perkExtraBurn : base;
    });
    if (perkTargetStatus) {
      (['burn', 'weak', 'vulnerable'] as const).forEach((key) => {
        const add = perkTargetStatus[key] ?? 0;
        if (add > 0) applied[key] = (applied[key] ?? 0) + add;
      });
    }
    if (Object.keys(applied).length > 0) {
      preview.applyEnemy = applied;
      if (perkExtraBurn > 0 && (effects.applyEnemy?.burn ?? 0) > 0 && firstCardPerk) {
        lines.push(`${firstCardPerk.perk.name}: +${perkExtraBurn} Burn`);
      }
      addStatusLines(lines, 'enemy', applied);
    }
  }

  /* ---- Double the target's status stacks (after this card's own statuses) ---- */
  if (effects.doubleStatus && targetAlive) {
    const key = effects.doubleStatus;
    const label = key.charAt(0).toUpperCase() + key.slice(1);
    const from = Math.max(0, (enemy[key] ?? 0) + (preview.applyEnemy?.[key] ?? 0));
    if (from > 0) {
      preview.doubledStatus = { status: key, from, to: from * 2 };
      lines.push(`Double ${label}: ${from} → ${from * 2}`);
    } else {
      preview.doubledStatus = null;
      lines.push(`No ${label} to double`);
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

  /* ---- Block (card Block, trigger/switch bonuses, Swap Bell and signature perks) ---- */
  const blockFromCard =
    (effects.block && effects.block > 0 ? effects.block : 0) + switchBonusBlock + triggerBlock;
  const blockFromRelic = switchRelicBlock;
  const blockFromPerk = switchPerkBlock + firstPerkBlock;
  if (blockFromCard > 0 || blockFromRelic > 0 || blockFromPerk > 0) {
    preview.blockFromCard = blockFromCard || undefined;
    preview.blockFromRelic = blockFromRelic || undefined;
    preview.blockFromPerk = blockFromPerk || undefined;
    preview.block = blockFromCard + blockFromRelic + blockFromPerk;
    preview.blockRecipient = activeMonster ? getMonsterDef(activeMonster.speciesId).name : undefined;
    const parts: string[] = [];
    if (blockFromCard > 0) parts.push(`${blockFromCard} card`);
    if (blockFromRelic > 0) parts.push(`${blockFromRelic} Swap Bell`);
    if (blockFromPerk > 0) parts.push(`${blockFromPerk} perk`);
    lines.push(`Gain ${preview.block} Block${parts.length > 1 ? ` (${parts.join(' + ')})` : ''}`);
  }
  if (switchPerkBlock > 0 && switchPerk) lines.push(`${switchPerk.perk.name}: +${switchPerkBlock} Block`);
  if (firstPerkBlock > 0 && firstCardPerk) lines.push(`${firstCardPerk.perk.name}: +${firstPerkBlock} Block`);

  /* ---- Heal active (card heal, Mending Moss and switch-in perks, capped by missing HP) ---- */
  const healRequested = (effects.heal && effects.heal > 0 ? effects.heal : 0) + switchRelicHeal + switchPerkHeal;
  if (healRequested > 0) {
    preview.healRaw = healRequested;
    preview.healTarget = activeMonster ? getMonsterDef(activeMonster.speciesId).name : undefined;
    if (activeMonster) {
      const healed = Math.max(0, Math.min(activeMonster.maxHp - activeMonster.hp, healRequested));
      preview.heal = healed;
      if (switchPerkHeal > 0 && switchPerk) lines.push(`${switchPerk.perk.name}: heals up to ${switchPerkHeal} HP`);
      lines.push(healed > 0 ? `Heal ${healed} HP` : 'Heal 0 HP (already at full HP)');
    } else {
      preview.heal = 0;
    }
  }

  /* ---- Energy (card Energy plus trigger/switch/signature perk bonuses) ---- */
  const energyTotal =
    (effects.energy && effects.energy > 0 ? effects.energy : 0) + switchBonusEnergy + triggerEnergy + switchPerkEnergy;
  if (energyTotal > 0) {
    preview.energyGain = energyTotal;
    lines.push(`Gain ${energyTotal} Energy`);
  }

  /* ---- Draw (card draw, trigger/switch bonuses and signature perk draw, capped by cards available) ---- */
  const drawRequested =
    (effects.draw && effects.draw > 0 ? effects.draw : 0) +
    switchBonusDraw +
    triggerDraw +
    switchRelicDraw +
    switchPerkDraw +
    perkDraw;
  if (drawRequested > 0) {
    preview.drawRequested = drawRequested;
    const available = battle.drawPile.length + battle.discardPile.length;
    preview.draw = Math.min(drawRequested, available);
    if (switchPerkDraw > 0 && switchPerk) lines.push(`${switchPerk.perk.name}: draw ${switchPerkDraw} card${switchPerkDraw === 1 ? '' : 's'}`);
    if (perkDraw > 0 && firstCardPerk) lines.push(`${firstCardPerk.perk.name}: draw ${perkDraw} card${perkDraw === 1 ? '' : 's'}`);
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
  /** Intent of the targeted enemy (use `sources` for every enemy in a pack). */
  intent: EnemyIntentPreview;
  /** One entry per living enemy with its current attack. */
  sources: Array<{
    index: number;
    name: string;
    intent: EnemyIntentPreview;
    totalDamage: number;
    isAttack: boolean;
  }>;
  /** Total damage before Block from all living enemies' current intents (0 for non-attacks). */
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
  const target = getTargetEnemy(battle);
  const targetIntent = getEnemyIntent(target, activeDef, activeStatus);
  const sources = getAliveEnemies(battle).map((enemy) => {
    const index = battle.enemies.indexOf(enemy);
    const intent = index >= 0 && enemy === target ? targetIntent : getEnemyIntent(enemy, activeDef, activeStatus);
    const attack = intent.isAttack && (intent.totalDamage ?? 0) > 0;
    return {
      index,
      name: getMonsterDef(enemy.speciesId).name,
      intent,
      totalDamage: attack ? Math.max(0, intent.totalDamage ?? 0) : 0,
      isAttack: attack,
    };
  });
  const totalDamage = sources.reduce((sum, source) => sum + source.totalDamage, 0);
  const isAttack = totalDamage > 0;
  const block = Math.max(0, activeStatus.block);
  const blocked = Math.min(block, totalDamage);
  const hpLoss = Math.min(active.hp, Math.max(0, totalDamage - blocked));
  const hpLeft = Math.max(0, active.hp - hpLoss);
  return {
    activeUid: active.uid,
    activeName: activeDef.name,
    intent: targetIntent,
    sources,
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
