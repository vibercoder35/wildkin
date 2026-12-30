import { describe, expect, it } from 'vitest';
import {
  PACK_HP_MULT,
  WILD_PACK_CHANCE_PERCENT,
  pickPackSpecies,
  shouldMakeWildPack,
} from '../src/game/battleEnemies';
import {
  createBattle,
  endPlayerTurn,
  playCard,
  resolveEnemyTurn,
  setTargetAction,
} from '../src/game/combat';
import { previewCardPlay, previewIncomingDamage } from '../src/game/preview';
import { buildEnemy, emptyStatus, getEnemyIntent, getMonsterDef } from '../src/game/rules';
import { createRun, playCardAction, selectNode } from '../src/game/run';
import { isValidRun, migrateRun } from '../src/game/save';
import type { CardInstance, CombatEvent, RunState } from '../src/game/types';

let uidCounter = 0;

function makeCard(cardId: string): CardInstance {
  uidCounter += 1;
  return { uid: `pack-card-${uidCounter}`, cardId, upgraded: false };
}

function damageEvents(events: CombatEvent[], target: 'enemy' | 'player') {
  return events.filter(
    (event): event is Extract<CombatEvent, { type: 'damage' }> =>
      event.type === 'damage' && event.target === target && event.source === 'attack',
  );
}

interface PackOptions {
  a?: string;
  b?: string;
  hand?: string[];
  hp?: number;
}

/** A run in a wild battle against a two-enemy pack on floor 3 (row 2). */
function packRun(options: PackOptions = {}): RunState {
  const run = createRun('emberkit', { seed: 42 });
  const a = buildEnemy('wild', 2, options.a ?? 'cindercub');
  const b = buildEnemy('wild', 2, options.b ?? 'sparkit');
  if (options.hp !== undefined) {
    a.hp = Math.min(a.maxHp, options.hp);
    b.hp = Math.min(b.maxHp, options.hp);
  }
  const battle = createBattle(run, [a, b], 'n-2-0');
  battle.hand = (options.hand ?? []).map((cardId) => makeCard(cardId));
  battle.drawPile = [];
  battle.discardPile = [];
  battle.energy = 99;
  run.phase = 'battle';
  run.currentNodeId = 'n-2-0';
  run.battle = battle;
  return run;
}

describe('multi-enemy battles', () => {
  it('creates a battle with a pack and names every enemy in the opening log', () => {
    const run = packRun();
    const battle = run.battle!;
    expect(battle.enemies).toHaveLength(2);
    expect(battle.targetIndex).toBe(0);
    expect(battle.enemies.map((enemy) => enemy.speciesId)).toEqual(['cindercub', 'sparkit']);
    expect(battle.turnFlags).toEqual({ cardsPlayed: 0, skillsPlayed: 0, switched: false });
    const opening = battle.log?.[0]?.text ?? '';
    expect(opening).toContain('Cindercub');
    expect(opening).toContain('Sparkit');
  });

  it('targets one enemy at a time and rejects invalid targets', () => {
    const run = packRun({ hand: ['ember_pounce'] });
    const battle = run.battle!;

    const picked = setTargetAction(run, 1);
    expect(picked.run.battle!.targetIndex).toBe(1);
    expect(setTargetAction(run, 5).run).toBe(run);
    expect(setTargetAction(run, -1).run).toBe(run);
    expect(setTargetAction(picked.run, 1).run).toBe(picked.run);

    const hpBefore = picked.run.battle!.enemies.map((enemy) => enemy.hp);
    const played = playCard(picked.run, 0);
    expect(played.events.some((event) => event.type === 'cardPlayed')).toBe(true);
    // Only the targeted enemy takes damage.
    expect(played.run.battle!.enemies[0].hp).toBe(hpBefore[0]);
    expect(played.run.battle!.enemies[1].hp).toBeLessThan(hpBefore[1]);

    // The preview follows the selected target: a nearly dead second enemy reads as lethal.
    const almostDead = structuredClone(picked.run);
    almostDead.battle!.enemies[1].hp = 1;
    almostDead.battle!.enemies[1].block = 0;
    almostDead.battle!.enemies[0].hp = almostDead.battle!.enemies[0].maxHp;
    almostDead.battle!.enemies[0].block = 0;
    expect(previewCardPlay(almostDead, almostDead.battle!.hand[0])!.lethal).toBe(true);
    expect(previewCardPlay(run, run.battle!.hand[0])!.lethal).toBe(false);
    const preview = previewCardPlay(picked.run, picked.run.battle!.hand[0])!;
    expect(preview.totalDamage).toBeGreaterThanOrEqual(hpBefore[1] - played.run.battle!.enemies[1].hp);
  });

  it('applies statuses only to the targeted enemy', () => {
    const run = packRun({ hand: ['cinder_claw'] });
    const picked = setTargetAction(run, 1).run;
    const played = playCard(picked, 0);
    expect(played.run.battle!.enemies[1].burn).toBe(1);
    expect(played.run.battle!.enemies[0].burn).toBe(0);
    expect(played.run.battle!.enemies[0].hp).toBe(picked.battle!.enemies[0].hp);
  });

  it('moves the target to the next living enemy when one is defeated, and wins only when all are down', () => {
    const run = packRun({ hand: ['ember_pounce', 'ember_pounce'] });
    run.battle!.enemies[0].hp = 1;
    run.battle!.enemies[0].block = 0;
    run.battle!.enemies[1].hp = run.battle!.enemies[1].maxHp;

    const first = playCard(run, 0);
    expect(first.run.battle!.enemies[0].hp).toBe(0);
    expect(first.run.battle!.phase).toBe('player');
    expect(first.run.battle!.targetIndex).toBe(1);
    expect(first.events.some((event) => event.type === 'victory')).toBe(false);

    first.run.battle!.enemies[1].hp = 1;
    first.run.battle!.enemies[1].block = 0;
    const second = playCard(first.run, 0);
    expect(second.run.battle!.phase).toBe('won');
    expect(second.run.battle!.enemies[1].hp).toBe(0);
    expect(second.events.filter((event) => event.type === 'victory')).toHaveLength(1);
  });

  it('has every living enemy act in slot order on the enemy turn', () => {
    const run = packRun();
    const battle = run.battle!;
    run.party[0].hp = run.party[0].maxHp;
    for (const enemy of battle.enemies) {
      enemy.patternIndex = 0; // Cub Claw and Zap Kick both attack.
      enemy.strength = 0;
    }
    battle.partyStatus[battle.activeUid].block = 0;
    const expected = battle.enemies.reduce((sum, enemy) => {
      const intent = getEnemyIntent(enemy, getMonsterDef('emberkit'), battle.partyStatus[battle.activeUid]);
      return sum + (intent.totalDamage ?? 0);
    }, 0);
    expect(expected).toBeGreaterThan(0);

    const ended = endPlayerTurn(run);
    expect(ended.run.battle!.phase).toBe('enemy');
    const resolved = resolveEnemyTurn(ended.run);
    const moves = resolved.events.filter(
      (event): event is Extract<CombatEvent, { type: 'enemyMove' }> => event.type === 'enemyMove',
    );
    expect(moves.map((event) => event.monsterName)).toEqual(['Cindercub', 'Sparkit']);
    expect(resolved.run.battle!.phase).toBe('player');
    expect(resolved.run.battle!.turn).toBe(2);
    const taken = damageEvents(resolved.events, 'player').reduce((sum, event) => sum + event.amount, 0);
    expect(taken).toBe(Math.min(run.party[0].hp, expected));
    expect(resolved.run.battle!.enemies.every((enemy) => enemy.patternIndex === 1)).toBe(true);
  });

  it('previews incoming damage from every living enemy', () => {
    const run = packRun();
    const battle = run.battle!;
    for (const enemy of battle.enemies) enemy.patternIndex = 0;
    battle.partyStatus[battle.activeUid].block = 0;
    const preview = previewIncomingDamage(run)!;
    const activeDef = getMonsterDef('emberkit');
    const total = battle.enemies.reduce(
      (sum, enemy) => sum + (getEnemyIntent(enemy, activeDef, battle.partyStatus[battle.activeUid]).totalDamage ?? 0),
      0,
    );
    expect(preview.sources).toHaveLength(2);
    expect(preview.totalDamage).toBe(total);
    expect(preview.isAttack).toBe(total > 0);
  });

  it('ticks Burn on each enemy separately and ends the battle when the last enemy falls to Burn', () => {
    const run = packRun();
    const battle = run.battle!;
    run.party[0].hp = run.party[0].maxHp;
    for (const enemy of battle.enemies) enemy.patternIndex = 1; // Block moves, so nobody dies to attacks.
    battle.enemies[0].hp = 2;
    battle.enemies[0].burn = 2;
    battle.enemies[1].burn = 0;

    const firstTurn = resolveEnemyTurn(endPlayerTurn(run).run);
    expect(firstTurn.run.battle!.enemies[0].hp).toBe(0);
    expect(firstTurn.run.battle!.enemies[0].burn).toBe(1);
    expect(firstTurn.run.battle!.enemies[1].hp).toBeGreaterThan(0);
    expect(firstTurn.run.battle!.phase).toBe('player');
    expect(firstTurn.run.battle!.targetIndex).toBe(1);

    // Now the second enemy dies to Burn at the end of its own turn.
    firstTurn.run.battle!.enemies[1].hp = 2;
    firstTurn.run.battle!.enemies[1].burn = 3;
    const secondTurn = resolveEnemyTurn(endPlayerTurn(firstTurn.run).run);
    expect(secondTurn.run.battle!.enemies[1].hp).toBe(0);
    expect(secondTurn.run.battle!.phase).toBe('won');
    expect(secondTurn.events.filter((event) => event.type === 'victory')).toHaveLength(1);
  });

  it('auto-switches when the active wildkin faints mid enemy turn and the remaining enemy hits the new active', () => {
    const run = packRun();
    const battle = run.battle!;
    run.party.push({ uid: 'ally-2', speciesId: 'tidepaw', hp: 40, maxHp: 40 });
    battle.partyStatus['ally-2'] = emptyStatus();
    run.party[0].hp = 1;
    for (const enemy of battle.enemies) enemy.patternIndex = 0;

    const resolved = resolveEnemyTurn(endPlayerTurn(run).run);
    expect(resolved.events.some((event) => event.type === 'switch' && event.toUid === 'ally-2')).toBe(true);
    expect(resolved.run.battle!.phase).toBe('player');
    expect(resolved.run.battle!.activeUid).toBe('ally-2');
    expect(resolved.run.party[0].hp).toBe(0);
    expect(resolved.run.party[1].hp).toBeLessThan(40);
    const moves = resolved.events.filter((event) => event.type === 'enemyMove');
    expect(moves).toHaveLength(2);
  });

  it('loses the battle when the party faints mid enemy turn and stops the remaining enemies', () => {
    const run = packRun();
    const battle = run.battle!;
    run.party[0].hp = 1;
    battle.partyStatus[battle.activeUid].block = 0;
    for (const enemy of battle.enemies) enemy.patternIndex = 0;

    const resolved = resolveEnemyTurn(endPlayerTurn(run).run);
    expect(resolved.run.battle!.phase).toBe('lost');
    const moves = resolved.events.filter((event) => event.type === 'enemyMove');
    expect(moves).toHaveLength(1);
  });

  it('captures the selected enemy and recruits that species', () => {
    const run = packRun({ hand: ['capture_orb'] });
    const battle = run.battle!;
    run.map.nodes['n-2-0'].type = 'wild';
    const picked = setTargetAction(run, 1).run;
    picked.battle!.enemies[1].hp = 1;
    const played = playCardAction(picked, 0);
    expect(played.run.battle!.captured).toBe(true);
    expect(played.run.battle!.phase).toBe('won');
    const capture = played.events.find(
      (event): event is Extract<CombatEvent, { type: 'capture' }> => event.type === 'capture',
    );
    expect(capture?.speciesId).toBe('sparkit');
    expect(played.run.phase).toBe('victory');
    expect(played.run.reward?.caught?.speciesId).toBe('sparkit');
    expect(played.run.caughtSpecies).toContain('sparkit');
    expect(played.run.seenSpecies).toContain('sparkit');
  });
});

describe('wild pack helpers', () => {
  it('builds deterministic packs and never packs floor 1', () => {
    const run = createRun('emberkit', { seed: 7 });
    expect(shouldMakeWildPack(run, 'n-0-0', 0)).toBe(false);
    expect(shouldMakeWildPack(run, 'n-2-0', 2)).toBe(shouldMakeWildPack(run, 'n-2-0', 2));

    let packs = 0;
    for (let i = 0; i < 200; i += 1) {
      if (shouldMakeWildPack({ seed: i + 1 }, 'n-2-0', 2)) packs += 1;
    }
    expect(packs).toBeGreaterThan(0);
    expect(packs).toBeLessThan(200);
    expect(WILD_PACK_CHANCE_PERCENT).toBeGreaterThan(0);
    expect(PACK_HP_MULT).toBeLessThan(1);
  });

  it('picks a different packmate from the same floor pool', () => {
    const run = createRun('emberkit', { seed: 9 });
    const first = pickPackSpecies(run, 'n-2-0', 'cindercub', 2);
    const second = pickPackSpecies(run, 'n-2-0', 'cindercub', 2);
    expect(first).toBe(second);
    expect(first).not.toBe('cindercub');
    expect(first).not.toBeNull();
    const late = pickPackSpecies(run, 'n-7-0', 'pyrelash', 8);
    expect(late).not.toBe('pyrelash');
    expect(late).not.toBeNull();
  });

  it('keeps a packmate inside the One Note element when one exists', () => {
    const run = createRun('emberkit', { seed: 5, challengeId: 'mono_element' });
    for (let i = 0; i < 20; i += 1) {
      const mate = pickPackSpecies(run, `n-2-${i}`, 'cindercub', 2);
      if (mate) expect(getMonsterDef(mate).element).toBe('fire');
    }
  });

  it('spawns a real two-enemy pack on a wild node when the seed rolls one', () => {
    let checked = 0;
    for (let seed = 1; seed <= 60 && checked < 3; seed += 1) {
      const run = createRun('emberkit', { seed });
      const targetId = 'n-2-0';
      const target = run.map.nodes[targetId];
      target.type = 'wild';
      const prevId = 'test-prev-pack';
      run.map.nodes[prevId] = {
        id: prevId,
        type: 'wild',
        row: 1,
        col: 0,
        prev: [],
        next: [targetId],
      };
      run.path = [prevId];
      run.currentNodeId = null;
      run.phase = 'map';
      if (!shouldMakeWildPack(run, targetId, target.row)) continue;
      const entered = selectNode(run, targetId).run;
      const battle = entered.battle!;
      expect(battle.enemies).toHaveLength(2);
      expect(battle.enemies[0].speciesId).not.toBe(battle.enemies[1].speciesId);
      expect(entered.seenSpecies).toEqual(expect.arrayContaining(battle.enemies.map((enemy) => enemy.speciesId)));
      const primaryMax = battle.enemies[0].maxHp;
      const packmateMax = battle.enemies[1].maxHp;
      expect(packmateMax).toBeGreaterThan(0);
      expect(packmateMax).toBeLessThan(primaryMax * 1.2);
      checked += 1;
    }
    expect(checked).toBeGreaterThan(0);
  });
});

describe('multi-enemy saves', () => {
  function legacyBattleSave(): Record<string, unknown> {
    const run = selectNode(createRun('emberkit', { seed: 777 }), 'n-0-0').run;
    const raw = JSON.parse(JSON.stringify(run)) as Record<string, any>;
    const battle = raw.battle;
    const enemy = battle.enemies[0];
    delete battle.enemies;
    delete battle.targetIndex;
    delete battle.turnFlags;
    battle.enemy = enemy;
    return raw;
  }

  it('converts a legacy single-enemy battle save into the enemies list', () => {
    const migrated = migrateRun(legacyBattleSave());
    expect(migrated).not.toBeNull();
    const battle = migrated!.battle!;
    expect(battle.enemies).toHaveLength(1);
    expect(battle.targetIndex).toBe(0);
    expect(battle.turnFlags).toEqual({ cardsPlayed: 0, skillsPlayed: 0, switched: false });
    expect((battle as unknown as Record<string, unknown>).enemy).toBeUndefined();
  });

  it('validates enemy count, target index, and extra trait fields', () => {
    const base = selectNode(createRun('emberkit', { seed: 777 }), 'n-0-0').run;
    const clone = (): any => JSON.parse(JSON.stringify(base));

    const two = clone();
    two.battle.enemies.push({ ...two.battle.enemies[0], speciesId: 'cindercub', hp: 10, maxHp: 20 });
    two.battle.targetIndex = 1;
    expect(isValidRun(two)).toBe(true);

    const four = clone();
    for (let i = 0; i < 3; i += 1) four.battle.enemies.push({ ...four.battle.enemies[0] });
    expect(isValidRun(four)).toBe(false);

    const badTarget = clone();
    badTarget.battle.targetIndex = 4;
    expect(isValidRun(badTarget)).toBe(false);

    const negativeTarget = clone();
    negativeTarget.battle.targetIndex = -1;
    expect(isValidRun(negativeTarget)).toBe(false);

    const badFlags = clone();
    badFlags.battle.turnFlags = { cardsPlayed: -1, skillsPlayed: 0, switched: false };
    expect(isValidRun(badFlags)).toBe(false);

    const extraTrait = clone();
    extraTrait.battle.enemies[0].extraTraitSpeciesId = 'magmaw';
    expect(isValidRun(extraTrait)).toBe(true);

    const badTrait = clone();
    badTrait.battle.enemies[0].extraTraitSpeciesId = 'not_a_monster';
    expect(isValidRun(badTrait)).toBe(false);
  });
});
