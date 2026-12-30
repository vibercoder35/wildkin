import { describe, expect, it } from 'vitest';
import { MONSTERS } from '../src/data/monsters';
import { createBattle, endPlayerTurn, playCard, resolveEnemyTurn } from '../src/game/combat';
import { previewCardPlay } from '../src/game/preview';
import {
  buildEnemy,
  calcPlayerCardHit,
  emptyStatus,
  getCardDef,
  getCardStats,
  getTargetEnemy,
} from '../src/game/rules';
import { createRun } from '../src/game/run';
import type { CardInstance, RunState } from '../src/game/types';

let uidCounter = 0;

function makeCard(cardId: string): CardInstance {
  uidCounter += 1;
  return { uid: `od-${uidCounter}`, cardId, upgraded: false };
}

interface BattleOpts {
  oath?: number;
  dailyRuleId?: string;
  species?: string;
  kind?: 'wild' | 'boss';
  hand?: string[];
  enemyHp?: number;
  enemyMaxHp?: number;
  pack?: string[];
  ally?: boolean;
  relics?: string[];
}

function battleRun(opts: BattleOpts = {}): RunState {
  const run = createRun('emberkit', { seed: 303, oath: opts.oath ?? 0 });
  if (opts.dailyRuleId) run.dailyRuleId = opts.dailyRuleId;
  run.relics = opts.relics ?? [];
  run.party[0].maxHp = 300;
  run.party[0].hp = 300;
  if (opts.ally) run.party.push({ uid: 'ally-1', speciesId: 'tidepaw', hp: 40, maxHp: 40 });
  const kind = opts.kind ?? 'wild';
  const row = kind === 'boss' ? 12 : 2;
  const enemies = opts.pack
    ? opts.pack.map((id) => buildEnemy('wild', 2, id))
    : [buildEnemy(kind, row, opts.species ?? 'sparkit')];
  for (const enemy of enemies) {
    if (opts.enemyMaxHp !== undefined) enemy.maxHp = opts.enemyMaxHp;
    enemy.hp = opts.enemyHp !== undefined ? Math.min(enemy.maxHp, opts.enemyHp) : enemy.maxHp;
  }
  const battle = createBattle(run, enemies, kind === 'boss' ? 'boss' : 'n-2-0');
  if (opts.hand !== undefined) {
    battle.hand = opts.hand.map((id) => makeCard(id));
    battle.drawPile = [];
    battle.discardPile = [];
  }
  battle.energy = 99;
  run.battle = battle;
  run.phase = 'battle';
  return run;
}

/** Pick a Warden move with no heal or Strength buff so enrage checks are clean. */
function setSafeBossMove(run: RunState): void {
  const enemy = run.battle!.enemies[0];
  const def = MONSTERS[enemy.speciesId];
  const index = def.movePattern.findIndex((id) => {
    const move = def.moves.find((m) => m.id === id);
    return Boolean(move) && !move?.heal && !move?.strength;
  });
  enemy.patternIndex = index >= 0 ? index : 0;
}

function passEnemyTurn(run: RunState): RunState {
  const ended = endPlayerTurn(run);
  expect(ended.events.some((ev) => ev.type === 'defeat')).toBe(false);
  return resolveEnemyTurn(ended.run).run;
}

describe('Oath combat rules', () => {
  it('Oath IX makes the Warden enrage at 65% HP instead of 50%', () => {
    const above = battleRun({ oath: 9, kind: 'boss', species: 'gloomstag', enemyMaxHp: 100, enemyHp: 66 });
    setSafeBossMove(above);
    expect(passEnemyTurn(above).battle!.enemies[0].enraged).toBe(false);

    const at = battleRun({ oath: 9, kind: 'boss', species: 'gloomstag', enemyMaxHp: 100, enemyHp: 65 });
    const strengthBefore = at.battle!.enemies[0].strength; // Oath I–V already gives +3
    setSafeBossMove(at);
    const ended = endPlayerTurn(at);
    const resolved = resolveEnemyTurn(ended.run);
    expect(resolved.run.battle!.enemies[0].enraged).toBe(true);
    expect(resolved.run.battle!.enemies[0].strength).toBe(strengthBefore + 2);
    expect(resolved.events.some((ev) => ev.type === 'enrage')).toBe(true);

    // Below Oath IX the Warden still waits for 50%.
    const oldAbove = battleRun({ oath: 5, kind: 'boss', species: 'gloomstag', enemyMaxHp: 100, enemyHp: 65 });
    setSafeBossMove(oldAbove);
    expect(passEnemyTurn(oldAbove).battle!.enemies[0].enraged).toBe(false);
    const oldAt = battleRun({ oath: 5, kind: 'boss', species: 'gloomstag', enemyMaxHp: 100, enemyHp: 50 });
    setSafeBossMove(oldAt);
    expect(passEnemyTurn(oldAt).battle!.enemies[0].enraged).toBe(true);
  });

  it('Oath X extra trait: a Warden triggers both its own habit and the borrowed habit', () => {
    const run = battleRun({
      oath: 10,
      kind: 'boss',
      species: 'gloomstag',
      enemyMaxHp: 300,
      enemyHp: 290,
      hand: ['ember_pounce', 'vine_tap'],
    });
    const enemy = getTargetEnemy(run.battle!);
    enemy.extraTraitSpeciesId = 'magmaw'; // Kindled: Fire cards give +1 Strength
    enemy.strength = 0; // keep the math simple

    const played1 = playCard(run, 0); // ember_pounce: Fire card → Kindled +1 Strength
    expect(played1.run.battle!.enemies[0].strength).toBe(1);
    expect(played1.run.battle!.enemies[0].hp).toBe(277); // 290 − 13 (7 × 1.25 same-type × 1.5 super)

    // Gloom Bloom did not trigger on the Fire card, so HP did not heal.
    const played2 = playCard(played1.run, 0); // vine_tap: off-type Grass card → 5 damage, then Gloom Bloom heals 3
    expect(played2.run.battle!.enemies[0].strength).toBe(1);
    expect(played2.run.battle!.enemies[0].hp).toBe(275); // 277 − 5 + 3
  });

  it('Oath X extra trait: a borrowed Stonehide reduces every hit and shows in the preview', () => {
    const run = battleRun({
      oath: 10,
      kind: 'boss',
      species: 'gloomstag',
      enemyMaxHp: 300,
      enemyHp: 300,
      hand: ['ember_pounce'],
    });
    getTargetEnemy(run.battle!).extraTraitSpeciesId = 'cairnox';
    const preview = previewCardPlay(run, run.battle!.hand[0]);
    expect(preview?.totalDamage).toBe(11); // 13 − 2 Stonehide
    expect(preview?.statusBonuses.some((line) => line.includes('Stonehide'))).toBe(true);
    const played = playCard(run, 0);
    expect(played.run.battle!.enemies[0].hp).toBe(289);

    const def = getCardDef('ember_pounce');
    const calc = calcPlayerCardHit({
      run,
      cardDef: def,
      effects: getCardStats(def, false).effects,
      upgradedHitBonus: 0,
      activeStatus: emptyStatus(),
      enemyStatus: emptyStatus(),
      enemyElement: 'grass',
      enemySpeciesId: 'gloomstag',
      enemyExtraTraitSpeciesId: 'cairnox',
      attackerElement: 'fire',
      keenFangActive: false,
    });
    expect(calc.amount).toBe(11);
  });

  it('a Warden without Oath X uses only its own habit', () => {
    const run = battleRun({
      oath: 9,
      kind: 'boss',
      species: 'gloomstag',
      enemyMaxHp: 300,
      enemyHp: 300,
      hand: ['ember_pounce'],
    });
    getTargetEnemy(run.battle!).strength = 0;
    const played = playCard(run, 0);
    expect(played.run.battle!.enemies[0].strength).toBe(0);
    expect(played.run.battle!.enemies[0].hp).toBe(287); // 300 − 13
  });
});

describe('Daily combat rules', () => {
  it('Daily Deep Breath draws 6 cards on turn 1', () => {
    const run = battleRun({ dailyRuleId: 'deep_breath' });
    expect(run.battle!.hand).toHaveLength(6);
    expect(battleRun().battle!.hand).toHaveLength(5);
  });

  it('Daily Battle Focus gives every party member 1 Strength at battle start and stacks with War Paint', () => {
    const run = battleRun({ dailyRuleId: 'battle_focus', ally: true, hand: ['ember_pounce'], species: 'cindercub' });
    const b = run.battle!;
    for (const uid of Object.keys(b.partyStatus)) expect(b.partyStatus[uid].strength).toBe(1);
    const preview = previewCardPlay(run, b.hand[0]);
    expect(preview?.totalDamage).toBe(10); // (7 + 1) × 1.25
    const hpBefore = b.enemies[0].hp;
    const played = playCard(run, 0);
    expect(hpBefore - played.run.battle!.enemies[0].hp).toBe(10);

    const stacked = battleRun({ dailyRuleId: 'battle_focus', relics: ['war_paint'], ally: true });
    for (const uid of Object.keys(stacked.battle!.partyStatus)) {
      expect(stacked.battle!.partyStatus[uid].strength).toBe(2);
    }
  });

  it('Daily Ember Tide adds 2 damage to each enemy Burn tick and stacks with Kindling Stone', () => {
    const base = battleRun({ species: 'cindercub' });
    base.battle!.enemies[0].burn = 3;
    const baseRes = passEnemyTurn(base);
    expect(baseRes.battle!.enemies[0].burn).toBe(2);

    const tide = battleRun({ dailyRuleId: 'ember_tide', species: 'cindercub' });
    tide.battle!.enemies[0].burn = 3;
    const endedTide = endPlayerTurn(tide);
    const tideRes = resolveEnemyTurn(endedTide.run);
    const tideTick = tideRes.events.find(
      (ev) => ev.type === 'damage' && ev.target === 'enemy' && ev.source === 'burn',
    );
    expect(tideTick).toMatchObject({ amount: 5 });
    expect(tideRes.run.battle!.enemies[0].burn).toBe(2);

    const both = battleRun({ dailyRuleId: 'ember_tide', relics: ['kindling_stone'], species: 'cindercub' });
    both.battle!.enemies[0].burn = 3;
    const endedBoth = endPlayerTurn(both);
    const bothRes = resolveEnemyTurn(endedBoth.run);
    const bothTick = bothRes.events.find(
      (ev) => ev.type === 'damage' && ev.target === 'enemy' && ev.source === 'burn',
    );
    expect(bothTick).toMatchObject({ amount: 7 });
  });
});
