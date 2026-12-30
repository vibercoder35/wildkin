import { describe, expect, it } from 'vitest';
import { EARLY_WILD_IDS, MONSTERS } from '../src/data/monsters';
import { createBattle } from '../src/game/combat';
import { getDailySetup } from '../src/game/daily';
import { buildDefeatRecap } from '../src/game/defeatRecap';
import { buildEnemy } from '../src/game/rules';
import { createRun, resolveEnemyTurnAction } from '../src/game/run';
import { applyRunStats, createEmptyRunStats } from '../src/game/runStats';
import { findEnemyMove } from '../src/game/summit';
import type { CombatEvent, MonsterDef } from '../src/game/types';

function patternOf(def: MonsterDef): string[] {
  return def.movePattern.length > 0 ? def.movePattern : def.moves.map((move) => move.id);
}

describe('pack defeat attribution', () => {
  it('names the enemy that landed the killing blow, not the targeted enemy', () => {
    let buffer: { def: MonsterDef; nonDamageIndex: number } | undefined;
    let striker: MonsterDef | undefined;

    for (const id of EARLY_WILD_IDS) {
      const def = MONSTERS[id];
      if (!def) continue;
      const pattern = patternOf(def);
      const nonDamageIndex = pattern.findIndex((moveId) => {
        const move = findEnemyMove(def, moveId);
        return !move.damage || move.damage <= 0;
      });
      if (!buffer && nonDamageIndex >= 0) buffer = { def, nonDamageIndex };
    }
    for (const id of EARLY_WILD_IDS) {
      const def = MONSTERS[id];
      if (!def || def.id === buffer?.def.id) continue;
      const pattern = patternOf(def);
      const first = pattern.length > 0 ? findEnemyMove(def, pattern[0]) : null;
      if (first && first.damage && first.damage > 0) {
        striker = def;
        break;
      }
    }
    if (!buffer || !striker) throw new Error('Expected wild species for the pack defeat test');

    const base = createRun('emberkit', { seed: 777 });
    const solo = { ...base.party[0], hp: 1, maxHp: 20 };
    const run = { ...base, party: [solo], reserve: [], phase: 'battle' as const };
    const first = buildEnemy('wild', 4, buffer.def.id);
    const second = buildEnemy('wild', 4, striker.id);
    const battle = createBattle(run, [first, second], 'n-0-0');
    battle.phase = 'enemy';
    battle.enemies[0].patternIndex = buffer.nonDamageIndex;
    battle.enemies[1].patternIndex = 0;
    battle.targetIndex = 0;

    const result = resolveEnemyTurnAction({ ...run, battle });
    expect(result.run.phase).toBe('lost');
    expect(result.run.battle?.defeatedBy).toBe(striker.name);
    expect(result.run.defeatReason).toBe(striker.name);
    expect(result.run.defeatReason).not.toBe(buffer.def.name);
    const recap = buildDefeatRecap(result.run);
    expect(recap?.lines[0]).toBe(`Defeated by ${striker.name} on floor 1.`);
  });
});

describe('legacy stats recap', () => {
  const hit: CombatEvent = {
    type: 'damage',
    target: 'player',
    amount: 5,
    blocked: 0,
    effectiveness: 'neutral',
    source: 'attack',
    label: 'Tackle',
  };

  it('keeps old stats without recap fields free of a false 0-damage or partial total', () => {
    const base = createRun('emberkit', { seed: 7 });
    const legacy = {
      ...base,
      phase: 'lost' as const,
      stats: { damageDealt: 40, cardsPlayed: 3, cardDamage: {}, bondEarned: 0 },
    };
    const after = applyRunStats(legacy, [hit]);
    expect(after.stats?.damageTaken).toBeUndefined();
    expect(after.stats?.biggestHitTaken).toBeUndefined();
    const recap = buildDefeatRecap(after);
    expect(recap).not.toBeNull();
    expect(recap?.lines.some((line) => line.includes('HP of damage'))).toBe(false);
    expect(recap?.damageTaken).toBe(0);
  });

  it('tracks and shows damage taken for new Climb stats', () => {
    const base = createRun('emberkit', { seed: 8 });
    const fresh = { ...base, phase: 'lost' as const, stats: createEmptyRunStats() };
    const after = applyRunStats(fresh, [hit]);
    expect(after.stats?.damageTaken).toBe(5);
    expect(after.stats?.biggestHitTaken).toEqual({ amount: 5, source: 'Tackle' });
    const recap = buildDefeatRecap(after);
    expect(recap?.lines).toContain('Took 5 HP of damage this climb.');
    expect(recap?.lines).toContain('Biggest hit taken: 5 from Tackle.');
  });
});

describe('Daily rule pool stability', () => {
  it('keeps old dates on the original five-rule pool and reaches new rules for new dates', () => {
    const legacyIds = ['golden_hour', 'healing_springs', 'thick_hides', 'rooted_start', 'fair_prices'];
    for (const dateKey of ['2026-12-20', '2026-12-27', '2026-12-29']) {
      const setup = getDailySetup(dateKey);
      expect(legacyIds).toContain(setup.rule.id);
      expect(setup).toEqual(getDailySetup(dateKey));
    }
    const seen = new Set<string>();
    for (let day = 1; day <= 28; day += 1) {
      seen.add(getDailySetup(`2027-01-${String(day).padStart(2, '0')}`).rule.id);
    }
    expect([...seen].some((id) => !legacyIds.includes(id))).toBe(true);
  });
});
