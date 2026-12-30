import { describe, expect, it } from 'vitest';
import { CARDS } from '../src/data/cards';
import { MONSTERS } from '../src/data/monsters';
import { createRun } from '../src/game/run';
import {
  buildEnemy,
  calcAttackDamage,
  calcPlayerCardHit,
  canCaptureEnemy,
  emptyStatus,
  enemyHpScale,
  ELEMENT_ORDER,
  getCaptureThresholdHp,
  getCurrentMove,
  getEffectiveness,
  getEnemyIntent,
  getMonsterDef,
  getStrengths,
  getTypeMatch,
  getWeaknesses,
  scaleEnemyAmount,
} from '../src/game/rules';

describe('element chart and damage math', () => {
  it('applies the 1.5x / 0.75x type chart', () => {
    expect(getEffectiveness('fire', 'grass')).toBe('super');
    expect(getEffectiveness('fire', 'frost')).toBe('super');
    expect(getEffectiveness('water', 'fire')).toBe('super');
    expect(getEffectiveness('water', 'earth')).toBe('super');
    expect(getEffectiveness('grass', 'water')).toBe('super');
    expect(getEffectiveness('grass', 'earth')).toBe('super');
    expect(getEffectiveness('electric', 'water')).toBe('super');
    expect(getEffectiveness('earth', 'electric')).toBe('super');
    expect(getEffectiveness('earth', 'fire')).toBe('super');
    expect(getEffectiveness('frost', 'grass')).toBe('super');

    expect(getEffectiveness('grass', 'fire')).toBe('resisted');
    expect(getEffectiveness('frost', 'fire')).toBe('resisted');
    expect(getEffectiveness('fire', 'water')).toBe('resisted');
    expect(getEffectiveness('earth', 'water')).toBe('resisted');
    expect(getEffectiveness('water', 'grass')).toBe('resisted');
    expect(getEffectiveness('earth', 'grass')).toBe('resisted');
    expect(getEffectiveness('water', 'electric')).toBe('resisted');
    expect(getEffectiveness('electric', 'earth')).toBe('resisted');
    expect(getEffectiveness('fire', 'earth')).toBe('resisted');
    expect(getEffectiveness('grass', 'frost')).toBe('resisted');

    expect(getEffectiveness('fire', 'fire')).toBe('neutral');
    expect(getEffectiveness('fire', 'electric')).toBe('neutral');
    expect(getEffectiveness('electric', 'grass')).toBe('neutral');
    expect(getEffectiveness('grass', 'electric')).toBe('neutral');
    expect(getEffectiveness('water', 'frost')).toBe('neutral');
    expect(getEffectiveness('frost', 'electric')).toBe('neutral');
    expect(getEffectiveness('earth', 'frost')).toBe('neutral');
    expect(getEffectiveness('none', 'grass')).toBe('neutral');
  });

  it('gives every element at least one weakness and one strength', () => {
    expect(ELEMENT_ORDER).toEqual(['fire', 'water', 'grass', 'electric', 'earth', 'frost']);
    for (const attacker of ELEMENT_ORDER) {
      expect(getStrengths(attacker).length, `${attacker} needs a strength`).toBeGreaterThan(0);
      for (const prey of getStrengths(attacker)) {
        expect(getEffectiveness(attacker, prey)).toBe('super');
      }
    }
    for (const defender of ELEMENT_ORDER) {
      const weaknesses = getWeaknesses(defender);
      expect(weaknesses.length, `${defender} needs a weakness`).toBeGreaterThan(0);
      for (const attacker of weaknesses) {
        expect(getEffectiveness(attacker, defender)).toBe('super');
      }
      // Electric's old blind spot is covered by Earth.
      if (defender === 'electric') expect(weaknesses).toContain('earth');
    }
  });

  it('applies the 1.25x same-type bonus and 0.8x off-type penalty to player card hits', () => {
    const base = {
      base: 10,
      attackerStrength: 0,
      attackerWeak: false,
      defenderVulnerable: false,
      attackElement: 'fire' as const,
      defenderElement: 'electric' as const,
    };
    expect(calcAttackDamage({ ...base, attackerElement: 'fire' }).amount).toBe(12); // 12.5 floored
    expect(calcAttackDamage({ ...base, attackerElement: 'water' }).amount).toBe(8); // 8.0
    expect(calcAttackDamage({ ...base, attackElement: 'none', attackerElement: 'water' }).amount).toBe(10);
    // Super effective × same type: 10 × 1.5 × 1.25 = 18.75 -> 18.
    expect(
      calcAttackDamage({
        base: 10,
        attackerStrength: 0,
        attackerWeak: false,
        defenderVulnerable: false,
        attackElement: 'fire',
        defenderElement: 'grass',
        attackerElement: 'fire',
      }).amount,
    ).toBe(18);

    expect(getTypeMatch('fire', 'fire')).toBe('same');
    expect(getTypeMatch('fire', 'water')).toBe('off');
    expect(getTypeMatch('fire', 'none')).toBe('neutral');

    const run = createRun('emberkit', { seed: 7 });
    const cardDef = CARDS.pebble_toss;
    const hitBase = {
      run,
      cardDef,
      effects: cardDef.effects,
      upgradedHitBonus: 0,
      activeStatus: emptyStatus(),
      enemyStatus: emptyStatus(),
      enemyElement: 'frost' as const,
    };
    const same = calcPlayerCardHit({ ...hitBase, attackerElement: 'earth' });
    expect(same.typeMatch).toBe('same');
    expect(same.amount).toBe(7); // 6 × 1.25 = 7.5 floored (Earth vs Frost is neutral)
    const off = calcPlayerCardHit({ ...hitBase, attackerElement: 'fire' });
    expect(off.typeMatch).toBe('off');
    expect(off.amount).toBe(4); // 6 × 0.8 = 4.8 floored
    const neutral = calcPlayerCardHit({
      ...hitBase,
      cardDef: CARDS.tag_out,
      effects: { damage: 6 },
      attackerElement: 'fire',
    });
    expect(neutral.typeMatch).toBe('neutral');
    expect(neutral.amount).toBe(6);
  });

  it('folds Strength, Weak, Vulnerable, type, and rounding into damage', () => {
    const base = { base: 10, attackerStrength: 0, attackerWeak: false, defenderVulnerable: false, attackElement: 'none' as const, defenderElement: 'fire' as const };
    expect(calcAttackDamage(base)).toEqual({ amount: 10, effectiveness: 'neutral' });
    expect(calcAttackDamage({ ...base, attackerStrength: 2 }).amount).toBe(12);
    expect(calcAttackDamage({ ...base, attackerWeak: true }).amount).toBe(7); // 7.5 floored
    expect(calcAttackDamage({ ...base, defenderVulnerable: true }).amount).toBe(15);
    expect(calcAttackDamage({ ...base, attackerWeak: true, defenderVulnerable: true }).amount).toBe(11); // 11.25 floored
    expect(calcAttackDamage({ ...base, attackElement: 'fire', defenderElement: 'grass' })).toEqual({
      amount: 15,
      effectiveness: 'super',
    });
    expect(calcAttackDamage({ ...base, attackElement: 'fire', defenderElement: 'water' }).amount).toBe(7); // 7.5 floored
    expect(calcAttackDamage({ ...base, base: 0 }).amount).toBe(1);
    expect(calcAttackDamage({ ...base, base: 5, attackerStrength: -10 }).amount).toBe(1);
  });
});

describe('enemy building and capture rules', () => {
  it('uses strict below-30% HP capture checks for wild enemies only', () => {
    const wild = buildEnemy('wild', 0, 'cindercub');
    expect(canCaptureEnemy({ ...wild, hp: 29, maxHp: 100 })).toBe(true);
    expect(canCaptureEnemy({ ...wild, hp: 30, maxHp: 100 })).toBe(false);
    expect(canCaptureEnemy({ ...wild, hp: 31, maxHp: 100 })).toBe(false);
    expect(canCaptureEnemy({ ...wild, hp: 0, maxHp: 100 })).toBe(false);
    expect(canCaptureEnemy({ ...wild, kind: 'elite', hp: 1, maxHp: 100 })).toBe(false);
    expect(canCaptureEnemy({ ...wild, kind: 'boss', hp: 1, maxHp: 100 })).toBe(false);
    expect(canCaptureEnemy({ ...wild, hp: 5, maxHp: 10 })).toBe(false);
    expect(canCaptureEnemy({ ...wild, hp: 2, maxHp: 10 })).toBe(true); // 20% < 30%
    expect(canCaptureEnemy({ ...wild, hp: 3, maxHp: 10 })).toBe(false); // exactly 30% is not below
    expect(getCaptureThresholdHp(100)).toBe(29);
    expect(getCaptureThresholdHp(26)).toBe(7); // ceil(7.8)-1
    expect(getCaptureThresholdHp(10)).toBe(2);
  });

  it('matches base and Oath-scaled enemy HP and Strength', () => {
    const cindercub = getMonsterDef('cindercub');
    const magmaw = getMonsterDef('magmaw');
    const gloomstag = getMonsterDef('gloomstag');

    const baseWild = buildEnemy('wild', 0, 'cindercub');
    expect(baseWild.maxHp).toBe(Math.round(cindercub.enemyHp * enemyHpScale('wild', 0)));
    expect(baseWild.hp).toBe(baseWild.maxHp);
    expect(baseWild.strength).toBe(0);

    const baseElite = buildEnemy('elite', 3, 'magmaw', 'Ranger Elowen');
    expect(baseElite.maxHp).toBe(Math.round(magmaw.enemyHp * enemyHpScale('elite', 3)));
    expect(baseElite.trainerName).toBe('Ranger Elowen');
    expect(baseElite.strength).toBe(0);

    const baseBoss = buildEnemy('boss', 12, 'gloomstag');
    expect(baseBoss.maxHp).toBe(Math.round(gloomstag.enemyHp * enemyHpScale('boss', 12)));
    expect(baseBoss.strength).toBe(0);

    // Oath I: +10% max HP for every enemy kind.
    for (const [kind, row, species] of [
      ['wild', 0, 'cindercub'],
      ['elite', 3, 'magmaw'],
      ['boss', 12, 'gloomstag'],
    ] as const) {
      const def = getMonsterDef(species);
      const enemy = buildEnemy(kind, row, species, undefined, 1);
      expect(enemy.maxHp).toBe(Math.round(def.enemyHp * enemyHpScale(kind, row) * 1.1));
      expect(enemy.hp).toBe(enemy.maxHp);
      expect(enemy.strength).toBe(0);
    }

    // Oath III: elites and the Warden start with +1 Strength; wilds do not.
    expect(buildEnemy('wild', 0, 'cindercub', undefined, 3).strength).toBe(0);
    expect(buildEnemy('elite', 3, 'magmaw', undefined, 3).strength).toBe(1);
    expect(buildEnemy('boss', 12, 'gloomstag', undefined, 3).strength).toBe(1);

    // Oath V: wild and elite HP stay at +10%, boss HP gets another ×1.25 and +2 more Strength.
    expect(buildEnemy('wild', 0, 'cindercub', undefined, 5).maxHp).toBe(Math.round(cindercub.enemyHp * 1.1));
    expect(buildEnemy('elite', 3, 'magmaw', undefined, 5).maxHp).toBe(
      Math.round(magmaw.enemyHp * enemyHpScale('elite', 3) * 1.1),
    );
    const oath5Boss = buildEnemy('boss', 12, 'gloomstag', undefined, 5);
    expect(oath5Boss.maxHp).toBe(Math.round(gloomstag.enemyHp * enemyHpScale('boss', 12) * 1.1 * 1.25));
    expect(oath5Boss.strength).toBe(3);
    expect(buildEnemy('elite', 3, 'magmaw', undefined, 5).strength).toBe(1);
    expect(buildEnemy('wild', 0, 'cindercub', undefined, 5).strength).toBe(0);
  });

  it('shows Oath starting Strength in the telegraphed enemy intent', () => {
    // Find any monster whose first telegraphed move is an attack.
    const attacker = Object.values(MONSTERS).find((def) => {
      const probe = buildEnemy('wild', 0, def.id);
      const move = getCurrentMove(probe);
      return Boolean(move.damage && move.damage > 0);
    });
    expect(attacker).toBeDefined();
    if (!attacker) return;

    const activeDef = getMonsterDef('emberkit');
    const activeStatus = emptyStatus();

    const plain = buildEnemy('wild', 0, attacker.id);
    const strong = { ...plain, strength: 3 };
    const plainIntent = getEnemyIntent(plain, activeDef, activeStatus);
    const strongIntent = getEnemyIntent(strong, activeDef, activeStatus);
    expect(plainIntent.isAttack).toBe(true);
    expect(plainIntent.damagePerHit).toBeDefined();
    expect(strongIntent.damagePerHit).toBeDefined();
    expect(strongIntent.damagePerHit ?? 0).toBeGreaterThan(plainIntent.damagePerHit ?? 0);

    const move = getCurrentMove(strong);
    const element = move.element ?? attacker.element;
    const base = scaleEnemyAmount(move.damage ?? 0, strong.kind, strong.floorRow);
    const expected = calcAttackDamage({
      base,
      attackerStrength: 3,
      attackerWeak: false,
      defenderVulnerable: false,
      attackElement: element,
      defenderElement: activeDef.element,
    });
    expect(strongIntent.damagePerHit).toBe(expected.amount);
    expect(strongIntent.effectiveness).toBe(expected.effectiveness);
    expect(strongIntent.totalDamage).toBe(expected.amount * (move.hits ?? 1));
  });
});
