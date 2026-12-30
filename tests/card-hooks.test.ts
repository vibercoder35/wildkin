import { describe, expect, it } from 'vitest';
import { createBattle, playCard, switchActive } from '../src/game/combat';
import { previewCardPlay } from '../src/game/preview';
import { buildEnemy, getTargetEnemy } from '../src/game/rules';
import { createRun } from '../src/game/run';
import type { CardInstance, RunState, UpgradePathId } from '../src/game/types';

let uidCounter = 0;

function makeCard(cardId: string, upgraded = false, upgradePath?: UpgradePathId): CardInstance {
  uidCounter += 1;
  return {
    uid: `ch-${uidCounter}`,
    cardId,
    upgraded,
    ...(upgradePath === 'b' ? { upgradePath: 'b' as const } : {}),
  };
}

interface SetupOpts {
  hand?: Array<CardInstance | string>;
  drawPile?: string[];
  enemySpecies?: string;
  pack?: [string, string];
  enemyHp?: number;
  energy?: number;
  ally?: boolean;
  relics?: string[];
}

function setup(opts: SetupOpts = {}): RunState {
  const run = createRun('emberkit', { seed: 202 });
  run.relics = opts.relics ?? [];
  if (opts.ally) run.party.push({ uid: 'ally-1', speciesId: 'tidepaw', hp: 30, maxHp: 40 });
  const enemies = opts.pack
    ? opts.pack.map((id) => buildEnemy('wild', 2, id))
    : [buildEnemy('wild', 0, opts.enemySpecies ?? 'sparkit')];
  for (const enemy of enemies) {
    if (opts.enemyHp !== undefined) enemy.hp = Math.min(enemy.maxHp, opts.enemyHp);
  }
  const battle = createBattle(run, enemies, 'n-0-0');
  battle.hand = (opts.hand ?? []).map((entry) => (typeof entry === 'string' ? makeCard(entry) : { ...entry }));
  battle.drawPile = (opts.drawPile ?? []).map((id) => makeCard(id));
  battle.discardPile = [];
  battle.exhaustPile = [];
  battle.energy = opts.energy ?? 99;
  run.battle = battle;
  run.phase = 'battle';
  return run;
}

describe('hook cards: switch, status and exhaust payoffs', () => {
  it('Tandem Strike deals 4 more damage when you switched this turn', () => {
    const plain = setup({ hand: ['tandem_strike'] });
    const plainEnemy = getTargetEnemy(plain.battle!);
    plainEnemy.maxHp = 100;
    plainEnemy.hp = 100;
    expect(previewCardPlay(plain, plain.battle!.hand[0])?.totalDamage).toBe(6);
    const plainPlayed = playCard(plain, 0);
    expect(plainPlayed.run.battle!.enemies[0].hp).toBe(94);

    const swapped = switchActive(setup({ hand: ['tandem_strike'], ally: true, energy: 5 }), 'ally-1').run;
    const swappedEnemy = getTargetEnemy(swapped.battle!);
    swappedEnemy.maxHp = 100;
    swappedEnemy.hp = 100;
    const preview = previewCardPlay(swapped, swapped.battle!.hand[0]);
    expect(preview?.totalDamage).toBe(10);
    expect(preview?.statusBonuses).toContain('+4 switch bonus');
    const played = playCard(swapped, 0);
    expect(played.run.battle!.enemies[0].hp).toBe(90);
    expect(played.run.battle!.energy).toBe(3); // 5 − 1 swap − 1 card

    // A switch card also turns it on for the next card.
    const viaCard = setup({ hand: ['tag_out', 'tandem_strike'], ally: true, energy: 5 });
    const afterSwitch = playCard(viaCard, 0).run; // tag_out costs 0
    const enemy = getTargetEnemy(afterSwitch.battle!);
    enemy.maxHp = 100;
    enemy.hp = 100;
    expect(afterSwitch.battle!.turnFlags?.switched).toBe(true);
    const hit = playCard(afterSwitch, 0);
    expect(hit.run.battle!.enemies[0].hp).toBe(90);
  });

  it('Trail Ward draws 1 card when you switched this turn and its path B adds switch Block', () => {
    const plain = setup({ hand: ['trail_ward'], drawPile: ['ember_pounce'] });
    const preview0 = previewCardPlay(plain, plain.battle!.hand[0]);
    expect(preview0?.block).toBe(5);
    expect(preview0?.draw).toBeUndefined();
    const played0 = playCard(plain, 0);
    expect(played0.run.battle!.partyStatus[played0.run.battle!.activeUid].block).toBe(5);
    expect(played0.run.battle!.hand).toHaveLength(0);

    const swapped = switchActive(
      setup({ hand: ['trail_ward'], drawPile: ['ember_pounce'], ally: true, energy: 5 }),
      'ally-1',
    ).run;
    const preview1 = previewCardPlay(swapped, swapped.battle!.hand[0]);
    expect(preview1?.block).toBe(5);
    expect(preview1?.draw).toBe(1);
    const played1 = playCard(swapped, 0);
    expect(played1.run.battle!.hand).toHaveLength(1);
    expect(played1.run.battle!.partyStatus['ally-1'].block).toBe(5);

    // Path B: costs 0 and adds 3 more Block when switched.
    const pathB = switchActive(
      setup({ hand: [makeCard('trail_ward', true, 'b')], drawPile: ['ember_pounce'], ally: true, energy: 3 }),
      'ally-1',
    ).run;
    expect(pathB.battle!.energy).toBe(2);
    const previewB = previewCardPlay(pathB, pathB.battle!.hand[0]);
    expect(previewB?.cost).toBe(0);
    expect(previewB?.block).toBe(6);
    expect(previewB?.draw).toBeUndefined();
    const playedB = playCard(pathB, 0);
    expect(playedB.run.battle!.energy).toBe(2);
    expect(playedB.run.battle!.partyStatus['ally-1'].block).toBe(6);
  });

  it('Ember Tap only pays off (1 Energy, draw 1) while the enemy has Burn, and exhausts', () => {
    const dry = setup({ hand: ['ember_tap'], drawPile: ['ember_pounce'], energy: 4 });
    const dryPreview = previewCardPlay(dry, dry.battle!.hand[0]);
    expect(dryPreview?.cost).toBe(0);
    expect(dryPreview?.triggerVsStatusMet).toBe(false);
    expect(dryPreview?.energyGain).toBeUndefined();
    const dryPlayed = playCard(dry, 0);
    expect(dryPlayed.run.battle!.energy).toBe(4);
    expect(dryPlayed.run.battle!.hand).toHaveLength(0);
    expect(dryPlayed.run.battle!.exhaustPile).toHaveLength(1);

    const lit = setup({ hand: ['ember_tap'], drawPile: ['ember_pounce'], energy: 4 });
    lit.battle!.enemies[0].burn = 2;
    const preview = previewCardPlay(lit, lit.battle!.hand[0]);
    expect(preview?.cost).toBe(0);
    expect(preview?.triggerVsStatusMet).toBe(true);
    expect(preview?.energyGain).toBe(1);
    expect(preview?.draw).toBe(1);
    const played = playCard(lit, 0);
    expect(played.run.battle!.energy).toBe(5);
    expect(played.run.battle!.hand).toHaveLength(1);
    expect(played.run.battle!.exhaustPile).toHaveLength(1);
  });

  it('Cinder Burst detonates Burn for 2 per stack and removes it, through Block', () => {
    const run = setup({ hand: ['cinder_burst'] });
    const enemy = getTargetEnemy(run.battle!);
    enemy.maxHp = 100;
    enemy.hp = 100;
    enemy.burn = 4;
    const preview = previewCardPlay(run, run.battle!.hand[0]);
    expect(preview?.totalDamage).toBe(6); // 5 × 1.25 same-type vs neutral target element
    expect(preview?.detonateDamage).toBe(8);
    const played = playCard(run, 0);
    expect(played.run.battle!.enemies[0].hp).toBe(86); // 100 − 6 − 8
    expect(played.run.battle!.enemies[0].burn).toBe(0);
    expect(played.run.battle!.log?.some((entry) => entry.text.includes('detonates 4 Burn'))).toBe(true);

    // Enemy Block absorbs part of both hits.
    const blocked = setup({ hand: ['cinder_burst'] });
    const e2 = getTargetEnemy(blocked.battle!);
    e2.maxHp = 100;
    e2.hp = 100;
    e2.burn = 4;
    e2.block = 3;
    const preview2 = previewCardPlay(blocked, blocked.battle!.hand[0]);
    expect(preview2?.hpDamage).toBe(3); // 6 − 3 Block
    expect(preview2?.detonateDamage).toBe(8);
    const blockedPlayed = playCard(blocked, 0);
    expect(blockedPlayed.run.battle!.enemies[0].hp).toBe(89); // 100 − 3 − 8
    expect(blockedPlayed.run.battle!.enemies[0].block).toBe(0);

    // No Burn: just the hit.
    const cold = setup({ hand: ['cinder_burst'] });
    const e3 = getTargetEnemy(cold.battle!);
    e3.maxHp = 100;
    e3.hp = 100;
    const coldPreview = previewCardPlay(cold, cold.battle!.hand[0]);
    expect(coldPreview?.detonateDamage).toBe(0);
    expect(coldPreview?.lines).toContain('No Burn to detonate');
    const coldPlayed = playCard(cold, 0);
    expect(coldPlayed.run.battle!.enemies[0].hp).toBe(94);

    // Detonate can finish the battle.
    const lethal = setup({ hand: ['cinder_burst'] });
    const e4 = getTargetEnemy(lethal.battle!);
    e4.maxHp = 100;
    e4.hp = 10;
    e4.burn = 4;
    const lethalPreview = previewCardPlay(lethal, lethal.battle!.hand[0]);
    expect(lethalPreview?.lethal).toBe(true);
    expect(lethalPreview?.detonateDamage).toBe(8);
    const lethalPlayed = playCard(lethal, 0);
    expect(lethalPlayed.run.battle!.phase).toBe('won');
    expect(lethalPlayed.run.battle!.enemies[0].burn).toBe(0);
  });

  it('Weak Point refunds 1 Energy when the enemy is Weak', () => {
    const plain = setup({ hand: ['weak_point'], energy: 3 });
    expect(previewCardPlay(plain, plain.battle!.hand[0])?.energyGain).toBeUndefined();
    const played0 = playCard(plain, 0);
    expect(played0.run.battle!.energy).toBe(2);

    const weak = setup({ hand: ['weak_point'], energy: 3 });
    const enemy = getTargetEnemy(weak.battle!);
    enemy.maxHp = 100;
    enemy.hp = 100;
    enemy.weak = 1;
    const preview = previewCardPlay(weak, weak.battle!.hand[0]);
    expect(preview?.triggerVsStatusMet).toBe(true);
    expect(preview?.energyGain).toBe(1);
    expect(preview?.totalDamage).toBe(6);
    const played = playCard(weak, 0);
    expect(played.run.battle!.energy).toBe(3); // −1 cost +1 refund
    expect(played.run.battle!.enemies[0].hp).toBe(94);
  });

  it('Expose Weakness applies 2 Weak and draws 2 only when the target is Vulnerable', () => {
    const plain = setup({ hand: ['expose_weakness'], drawPile: ['ember_pounce', 'ember_pounce'] });
    const enemy = getTargetEnemy(plain.battle!);
    enemy.maxHp = 100;
    enemy.hp = 100;
    const preview0 = previewCardPlay(plain, plain.battle!.hand[0]);
    expect(preview0?.triggerVsStatusMet).toBe(false);
    expect(preview0?.draw).toBeUndefined();
    expect(preview0?.applyEnemy).toEqual({ weak: 2 });
    const played0 = playCard(plain, 0);
    expect(played0.run.battle!.enemies[0].weak).toBe(2);
    expect(played0.run.battle!.hand).toHaveLength(0);

    const vuln = setup({ hand: ['expose_weakness'], drawPile: ['ember_pounce', 'ember_pounce'] });
    const e2 = getTargetEnemy(vuln.battle!);
    e2.maxHp = 100;
    e2.hp = 100;
    e2.vulnerable = 2;
    const preview1 = previewCardPlay(vuln, vuln.battle!.hand[0]);
    expect(preview1?.triggerVsStatusMet).toBe(true);
    expect(preview1?.draw).toBe(2);
    expect(preview1?.applyEnemy).toEqual({ weak: 2 });
    const played1 = playCard(vuln, 0);
    expect(played1.run.battle!.hand).toHaveLength(2);
    expect(played1.run.battle!.enemies[0].weak).toBe(2);
    expect(played1.run.battle!.enemies[0].vulnerable).toBe(2);
  });

  it("Stoke doubles the enemy's Burn and reports it in the preview", () => {
    const run = setup({ hand: ['stoke'], drawPile: ['ember_pounce'] });
    getTargetEnemy(run.battle!).burn = 3;
    const preview = previewCardPlay(run, run.battle!.hand[0]);
    expect(preview?.doubledStatus).toEqual({ status: 'burn', from: 3, to: 6 });
    expect(preview?.draw).toBe(1);
    const played = playCard(run, 0);
    expect(played.run.battle!.enemies[0].burn).toBe(6);
    expect(played.run.battle!.hand).toHaveLength(1);

    const empty = setup({ hand: ['stoke'] });
    const previewEmpty = previewCardPlay(empty, empty.battle!.hand[0]);
    expect(previewEmpty?.doubledStatus).toBeNull();
    expect(previewEmpty?.lines).toContain('No Burn to double');
    const playedEmpty = playCard(empty, 0);
    expect(playedEmpty.run.battle!.enemies[0].burn).toBe(0);
  });

  it('Primal Roar grants Strength and draws 2 when you switched this turn', () => {
    const plain = setup({ hand: ['primal_roar'], drawPile: ['ember_pounce', 'ember_pounce'], energy: 5 });
    expect(previewCardPlay(plain, plain.battle!.hand[0])?.draw).toBeUndefined();
    const played0 = playCard(plain, 0);
    expect(played0.run.battle!.partyStatus[played0.run.battle!.activeUid].strength).toBe(2);
    expect(played0.run.battle!.hand).toHaveLength(0);
    expect(played0.run.battle!.energy).toBe(3);

    const swapped = switchActive(
      setup({ hand: ['primal_roar'], drawPile: ['ember_pounce', 'ember_pounce'], ally: true, energy: 5 }),
      'ally-1',
    ).run;
    const preview = previewCardPlay(swapped, swapped.battle!.hand[0]);
    expect(preview?.draw).toBe(2);
    expect(preview?.applySelf).toEqual({ strength: 2 });
    expect(preview?.energyGain).toBeUndefined();
    const played = playCard(swapped, 0);
    expect(played.run.battle!.partyStatus['ally-1'].strength).toBe(2);
    expect(played.run.battle!.hand).toHaveLength(2);
    expect(played.run.battle!.energy).toBe(2); // 5 − 1 swap − 2 cost

    // Path B turns the switch bonus into 2 Energy.
    const pathB = switchActive(
      setup({ hand: [makeCard('primal_roar', true, 'b')], ally: true, energy: 5 }),
      'ally-1',
    ).run;
    const previewB = previewCardPlay(pathB, pathB.battle!.hand[0]);
    expect(previewB?.cost).toBe(2);
    expect(previewB?.energyGain).toBe(2);
    expect(previewB?.applySelf).toEqual({ strength: 1 });
    const playedB = playCard(pathB, 0);
    expect(playedB.run.battle!.energy).toBe(4); // 4 after swap − 2 cost + 2 bonus
    expect(playedB.run.battle!.partyStatus['ally-1'].strength).toBe(1);
  });

  it('Scatter Spores hits every enemy, and path B applies Weak to each', () => {
    const pack = setup({ pack: ['sparkit', 'cindercub'], hand: ['scatter_spores'] });
    pack.battle!.enemies.forEach((enemy) => {
      enemy.maxHp = 100;
      enemy.hp = 100;
    });
    const preview = previewCardPlay(pack, pack.battle!.hand[0]);
    expect(preview?.allEnemies).toBe(true);
    expect(preview?.aoeTargets).toHaveLength(2);
    expect(preview?.totalDamage).toBe(5);
    const played = playCard(pack, 0);
    expect(played.run.battle!.enemies.map((enemy) => enemy.hp)).toEqual([95, 95]);

    // Single-target cards still only hit the selected target.
    const single = setup({ pack: ['sparkit', 'cindercub'], hand: ['ember_pounce'] });
    single.battle!.enemies.forEach((enemy) => {
      enemy.maxHp = 100;
      enemy.hp = 100;
    });
    const singlePlayed = playCard(single, 0); // 7 × 1.25 = 8 vs sparkit
    expect(singlePlayed.run.battle!.enemies.map((enemy) => enemy.hp)).toEqual([92, 100]);

    // Path B: 4 damage and 1 Weak to every enemy.
    const pathB = setup({ pack: ['sparkit', 'cindercub'], hand: [makeCard('scatter_spores', true, 'b')] });
    pathB.battle!.enemies.forEach((enemy) => {
      enemy.maxHp = 100;
      enemy.hp = 100;
    });
    const previewB = previewCardPlay(pathB, pathB.battle!.hand[0]);
    expect(previewB?.applyEnemy).toEqual({ weak: 1 });
    expect(previewB?.totalDamage).toBe(4);
    const playedB = playCard(pathB, 0);
    expect(playedB.run.battle!.enemies.map((enemy) => enemy.weak)).toEqual([1, 1]);
    expect(playedB.run.battle!.enemies.map((enemy) => enemy.hp)).toEqual([96, 96]);

    // Wiping every enemy ends the battle; killing one of two does not.
    const wipe = setup({ pack: ['sparkit', 'cindercub'], hand: ['scatter_spores'] });
    wipe.battle!.enemies.forEach((enemy) => {
      enemy.maxHp = 100;
      enemy.hp = 5;
    });
    const wipePreview = previewCardPlay(wipe, wipe.battle!.hand[0]);
    expect(wipePreview?.lethal).toBe(true);
    expect(wipePreview?.lines).toContain('Lethal — defeats all enemies');
    const wiped = playCard(wipe, 0);
    expect(wiped.run.battle!.phase).toBe('won');

    const partial = setup({ pack: ['sparkit', 'cindercub'], hand: ['scatter_spores'] });
    partial.battle!.enemies[0].maxHp = 100;
    partial.battle!.enemies[0].hp = 5;
    partial.battle!.enemies[1].maxHp = 100;
    partial.battle!.enemies[1].hp = 20;
    const partialPreview = previewCardPlay(partial, partial.battle!.hand[0]);
    expect(partialPreview?.lethal).toBe(false);
    expect(partialPreview?.aoeTargets?.map((target) => target.lethal)).toEqual([true, false]);
    const partialPlayed = playCard(partial, 0);
    expect(partialPlayed.run.battle!.phase).toBe('player');
    expect(partialPlayed.run.battle!.enemies.map((enemy) => enemy.hp)).toEqual([0, 15]);
  });

  it('a cost discount still applies to a switch-bonus card', () => {
    const run = switchActive(
      setup({ relics: ['echo_bell'], hand: ['tandem_strike'], ally: true, energy: 2 }),
      'ally-1',
    ).run;
    // Echo Bell: the first card of the turn (Tandem Strike) costs 0.
    const preview = previewCardPlay(run, run.battle!.hand[0]);
    expect(preview?.cost).toBe(0);
    expect(preview?.totalDamage).toBe(10);
    const played = playCard(run, 0);
    expect(played.run.battle!.energy).toBe(1); // 2 − 1 swap − 0 card
  });
});
