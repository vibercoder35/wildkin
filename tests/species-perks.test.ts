import { describe, expect, it } from 'vitest';
import { BOSS_IDS, EARLY_WILD_IDS, ELITE_IDS, LATE_WILD_IDS, MONSTERS, STARTER_IDS } from '../src/data/monsters';
import { createBattle, endPlayerTurn, playCard, resolveEnemyTurn, switchActive } from '../src/game/combat';
import { previewCardPlay } from '../src/game/preview';
import { buildEnemy } from '../src/game/rules';
import { createRun } from '../src/game/run';
import { isValidRun, migrateRun } from '../src/game/save';
import { PLAYABLE_SPECIES_IDS, SPECIES_PERKS, getSpeciesPerk } from '../src/game/speciesPerks';
import type { CardInstance, RunState } from '../src/game/types';

let uidCounter = 0;

function makeCard(cardId: string): CardInstance {
  uidCounter += 1;
  return { uid: `sp-${uidCounter}`, cardId, upgraded: false };
}

interface SetupOpts {
  activeSpecies?: string;
  party?: Array<{ speciesId: string; hp?: number; maxHp?: number }>;
  hand?: string[];
  drawPile?: string[];
  enemySpecies?: string;
  enemyHp?: number;
  energy?: number;
}

function setup(opts: SetupOpts = {}): RunState {
  const run = createRun('emberkit', { seed: 77 });
  const partyInput = opts.party ?? [{ speciesId: opts.activeSpecies ?? 'tidepaw', hp: 80, maxHp: 80 }];
  run.party = partyInput.map((member, index) => ({
    uid: `member-${index}`,
    speciesId: member.speciesId,
    hp: member.hp ?? 80,
    maxHp: member.maxHp ?? 80,
  }));
  run.reserve = [];
  const enemy = buildEnemy('wild', 0, opts.enemySpecies ?? 'sparkit');
  if (opts.enemyHp !== undefined) {
    enemy.maxHp = opts.enemyHp;
    enemy.hp = opts.enemyHp;
  }
  const battle = createBattle(run, [enemy], 'n-0-0');
  battle.hand = (opts.hand ?? []).map(makeCard);
  battle.drawPile = (opts.drawPile ?? []).map(makeCard);
  battle.discardPile = [];
  battle.exhaustPile = [];
  if (opts.energy !== undefined) battle.energy = opts.energy;
  run.battle = battle;
  run.phase = 'battle';
  run.currentNodeId = 'n-0-0';
  return run;
}

function enemyAttackIndex(speciesId: string): number {
  const def = MONSTERS[speciesId];
  return def.movePattern.findIndex((id) => {
    const move = def.moves.find((item) => item.id === id);
    return Boolean(move && move.damage && move.damage > 0);
  });
}

function enemySafeIndex(speciesId: string): number {
  const def = MONSTERS[speciesId];
  const index = def.movePattern.findIndex((id) => {
    const move = def.moves.find((item) => item.id === id);
    return Boolean(move && !(move.damage && move.damage > 0) && !move.applyPlayer && !move.heal && !move.strength);
  });
  return index >= 0 ? index : 0;
}

function passEnemyTurn(run: RunState, speciesId = 'sparkit'): RunState {
  run.battle!.enemies[0].patternIndex = enemySafeIndex(speciesId);
  const ended = endPlayerTurn(run);
  expect(ended.events.some((event) => event.type === 'defeat')).toBe(false);
  return resolveEnemyTurn(ended.run).run;
}

describe('species perk definitions', () => {
  it('gives every playable wildkin exactly one perk and no non-playable trainer or Warden', () => {
    expect(Object.keys(SPECIES_PERKS).sort()).toEqual([...PLAYABLE_SPECIES_IDS].sort());
    expect(PLAYABLE_SPECIES_IDS).toHaveLength(STARTER_IDS.length + EARLY_WILD_IDS.length + LATE_WILD_IDS.length);
    for (const id of PLAYABLE_SPECIES_IDS) {
      const def = MONSTERS[id];
      expect(def, id).toBeTruthy();
      expect(def.recruitable, id).toBe(true);
      const perk = getSpeciesPerk(id);
      expect(perk, id).toBeTruthy();
      expect(perk!.speciesId).toBe(id);
      expect(perk!.name.length, id).toBeGreaterThan(2);
      expect(perk!.description.length, id).toBeGreaterThan(10);
      expect(perk!.hook.effects, id).toBeTruthy();
    }
    for (const id of [...ELITE_IDS, ...BOSS_IDS]) {
      expect(getSpeciesPerk(id), id).toBeNull();
    }
    expect(getSpeciesPerk('not-a-species')).toBeNull();
    expect(getSpeciesPerk(null)).toBeNull();
  });
});

describe('battle-start perks', () => {
  it('Voltfin starts battle with 1 extra Energy and resets to normal Energy next turn', () => {
    const run = createRun('emberkit', { seed: 5 });
    run.party = [{ uid: 'v', speciesId: 'voltfin', hp: 80, maxHp: 80 }];
    const battle = createBattle(run, [buildEnemy('wild', 0, 'sparkit')], 'n-0-0');
    expect(battle.energy).toBe(4);
    expect(battle.maxEnergy).toBe(3);
    expect(battle.log?.some((entry) => entry.text.includes('Static Surge') && entry.text.includes('extra Energy'))).toBe(true);

    run.battle = battle;
    run.phase = 'battle';
    battle.drawPile = Array.from({ length: 10 }, () => makeCard('ember_pounce'));
    battle.hand = [];
    const nextTurn = passEnemyTurn(run);
    expect(nextTurn.battle!.turn).toBe(2);
    expect(nextTurn.battle!.energy).toBe(3);
  });

  it('Pebblit starts battle with 5 Block', () => {
    const run = createRun('emberkit', { seed: 6 });
    run.party = [{ uid: 'p', speciesId: 'pebblit', hp: 80, maxHp: 80 }];
    const battle = createBattle(run, [buildEnemy('wild', 0, 'sparkit')], 'n-0-0');
    expect(battle.partyStatus.p.block).toBe(5);
    expect(battle.log?.some((entry) => entry.text.includes('Burrow') && entry.text.includes('5 Block'))).toBe(true);
  });
});

describe('switch-in perks', () => {
  it('Emberkit gains 4 Block on switch-in once per turn, with a clear log line', () => {
    const run = setup({
      activeSpecies: 'tidepaw',
      party: [
        { speciesId: 'tidepaw', hp: 80, maxHp: 80 },
        { speciesId: 'emberkit', hp: 80, maxHp: 80 },
      ],
      energy: 5,
    });
    const first = switchActive(run, 'member-1');
    expect(first.run.battle!.partyStatus['member-1'].block).toBe(4);
    expect(first.events).toContainEqual({ type: 'block', target: 'player', amount: 4, perkName: 'Hearth Warmth' });
    expect(first.run.battle!.log?.some((entry) => entry.text === 'Hearth Warmth: Gains 4 Block.')).toBe(true);
    expect(first.run.battle!.perkTriggers).toContain('switchIn:emberkit');

    // Switch away and back in the same turn: the perk does not fire twice.
    const away = switchActive(first.run, 'member-0');
    const back = switchActive(away.run, 'member-1');
    expect(back.events.some((event) => event.type === 'block' && event.perkName === 'Hearth Warmth')).toBe(false);
    expect(back.run.battle!.partyStatus['member-1'].block).toBe(4);
  });

  it('Bubblefin gains 5 Block, Sparkit draws 1, Flurrin gains 2 Block and heals 2, Coralisk gains 2 Block and draws 1', () => {
    const bubble = switchActive(
      setup({
        activeSpecies: 'tidepaw',
        party: [
          { speciesId: 'tidepaw', hp: 80, maxHp: 80 },
          { speciesId: 'bubblefin', hp: 80, maxHp: 80 },
        ],
      }),
      'member-1',
    );
    expect(bubble.run.battle!.partyStatus['member-1'].block).toBe(5);
    expect(bubble.run.battle!.log?.some((entry) => entry.text === 'Puffed Up: Gains 5 Block.')).toBe(true);

    const spark = switchActive(
      setup({
        activeSpecies: 'tidepaw',
        party: [
          { speciesId: 'tidepaw', hp: 80, maxHp: 80 },
          { speciesId: 'sparkit', hp: 80, maxHp: 80 },
        ],
        drawPile: ['ember_pounce'],
      }),
      'member-1',
    );
    expect(spark.run.battle!.hand).toHaveLength(1);
    expect(spark.run.battle!.log?.some((entry) => entry.text === 'Quick Entry: Drew 1 card.')).toBe(true);

    const flurrin = switchActive(
      setup({
        activeSpecies: 'tidepaw',
        party: [
          { speciesId: 'tidepaw', hp: 80, maxHp: 80 },
          { speciesId: 'flurrin', hp: 40, maxHp: 80 },
        ],
      }),
      'member-1',
    );
    expect(flurrin.run.battle!.partyStatus['member-1'].block).toBe(2);
    expect(flurrin.run.party.find((m) => m.uid === 'member-1')!.hp).toBe(42);
    expect(flurrin.events).toContainEqual({ type: 'heal', target: 'player', amount: 2, perkName: 'Snow Cloak' });
    expect(flurrin.run.battle!.log?.some((entry) => entry.text === 'Snow Cloak: Heals 2 HP.')).toBe(true);

    const coral = switchActive(
      setup({
        activeSpecies: 'tidepaw',
        party: [
          { speciesId: 'tidepaw', hp: 80, maxHp: 80 },
          { speciesId: 'coralisk', hp: 80, maxHp: 80 },
        ],
        drawPile: ['ember_pounce'],
      }),
      'member-1',
    );
    expect(coral.run.battle!.partyStatus['member-1'].block).toBe(2);
    expect(coral.run.battle!.hand).toHaveLength(1);
    expect(coral.run.battle!.perkTriggers).toContain('switchIn:coralisk');
  });

  it('a switch-in perk fires on an automatic faint replacement and the preview matches a switch card', () => {
    // Preview a switch card that brings in Emberkit: 4 Block from Hearth Warmth.
    const viaCard = setup({
      activeSpecies: 'tidepaw',
      party: [
        { speciesId: 'tidepaw', hp: 80, maxHp: 80 },
        { speciesId: 'emberkit', hp: 80, maxHp: 80 },
      ],
      hand: ['tag_out'],
      energy: 3,
    });
    const preview = previewCardPlay(viaCard, viaCard.battle!.hand[0])!;
    expect(preview.switchTo?.name).toBe('Emberkit');
    // Tag Out grants 4 Block, plus 4 Block from Emberkit's Hearth Warmth.
    expect(preview.block).toBe(8);
    expect(preview.blockFromCard).toBe(4);
    expect(preview.blockFromPerk).toBe(4);
    expect(preview.lines).toContain('Gain 8 Block (4 card + 4 perk)');
    expect(preview.lines).toContain('Hearth Warmth: +4 Block');
    const played = playCard(viaCard, 0);
    expect(played.run.battle!.partyStatus['member-1'].block).toBe(preview.block);

    // Automatic faint switch during the enemy turn also fires the incoming perk.
    const auto = setup({
      activeSpecies: 'tidepaw',
      party: [
        { speciesId: 'tidepaw', hp: 1, maxHp: 80 },
        { speciesId: 'sparkit', hp: 40, maxHp: 80 },
      ],
      drawPile: Array.from({ length: 12 }, () => 'ember_pounce'),
      energy: 0,
    });
    auto.battle!.enemies[0].patternIndex = Math.max(0, enemyAttackIndex('sparkit'));
    const ended = endPlayerTurn(auto);
    const resolved = resolveEnemyTurn(ended.run);
    expect(resolved.run.battle!.activeUid).toBe('member-1');
    expect(resolved.run.battle!.log?.some((entry) => entry.text === 'Quick Entry: Drew 1 card.')).toBe(true);
    // 5 cards drawn for the new turn + 1 from Quick Entry.
    expect(resolved.run.battle!.hand).toHaveLength(6);
  });
});

describe('first-card perks', () => {
  it('Tidepaw Ripple Mark applies 1 Weak on the first Water Attack only, and preview matches', () => {
    const run = setup({
      activeSpecies: 'tidepaw',
      hand: ['ember_pounce', 'ripple_jab', 'ripple_jab'],
      energy: 99,
      enemyHp: 120,
    });
    // A non-Water Attack does not use up the perk.
    const offTypePreview = previewCardPlay(run, run.battle!.hand[0])!;
    expect(offTypePreview.applyEnemy).toBeUndefined();
    const afterOffType = playCard(run, 0);
    expect(afterOffType.run.battle!.perkTriggers).toBeUndefined();

    const firstPreview = previewCardPlay(afterOffType.run, afterOffType.run.battle!.hand[0])!;
    expect(firstPreview.applyEnemy).toEqual({ weak: 1 });
    expect(firstPreview.lines).toContain('Apply 1 Weak');
    const firstPlayed = playCard(afterOffType.run, 0);
    expect(firstPlayed.run.battle!.enemies[0].weak).toBe(1);
    expect(firstPlayed.run.battle!.log?.some((entry) => entry.text === 'Ripple Mark: Weak +1 on enemy.')).toBe(true);
    expect(firstPlayed.run.battle!.perkTriggers).toContain('firstCard:tidepaw');

    const secondPreview = previewCardPlay(firstPlayed.run, firstPlayed.run.battle!.hand[0])!;
    expect(secondPreview.applyEnemy).toBeUndefined();
    const secondPlayed = playCard(firstPlayed.run, 0);
    expect(secondPlayed.run.battle!.enemies[0].weak).toBe(1);
  });

  it('Mossling Dewdrop Guard grants 2 Block on the first Skill only, and preview matches', () => {
    const run = setup({
      activeSpecies: 'mossling',
      hand: ['cinder_guard', 'barkskin'],
      energy: 99,
      enemyHp: 120,
    });
    const firstPreview = previewCardPlay(run, run.battle!.hand[0])!;
    expect(firstPreview.block).toBe(7);
    expect(firstPreview.blockFromCard).toBe(5);
    expect(firstPreview.blockFromPerk).toBe(2);
    expect(firstPreview.lines).toContain('Gain 7 Block (5 card + 2 perk)');
    expect(firstPreview.lines).toContain('Dewdrop Guard: +2 Block');
    const firstPlayed = playCard(run, 0);
    expect(firstPlayed.run.battle!.partyStatus['member-0'].block).toBe(7);
    expect(firstPlayed.run.battle!.log?.some((entry) => entry.text === 'Dewdrop Guard: +2 Block.')).toBe(true);

    const secondPreview = previewCardPlay(firstPlayed.run, firstPlayed.run.battle!.hand[0])!;
    expect(secondPreview.block).toBe(6);
    expect(secondPreview.blockFromPerk).toBeUndefined();
    const secondPlayed = playCard(firstPlayed.run, 0);
    expect(secondPlayed.run.battle!.partyStatus['member-0'].block).toBe(13);
  });

  it('Cindercub Ember Puff adds 1 extra Burn to the first Burn card only, and preview matches', () => {
    const run = setup({
      activeSpecies: 'cindercub',
      hand: ['cinder_claw', 'cinder_claw'],
      energy: 99,
      enemyHp: 120,
    });
    const firstPreview = previewCardPlay(run, run.battle!.hand[0])!;
    expect(firstPreview.applyEnemy).toEqual({ burn: 2 });
    expect(firstPreview.lines).toContain('Apply 2 Burn');
    expect(firstPreview.lines).toContain('Ember Puff: +1 Burn');
    const firstPlayed = playCard(run, 0);
    expect(firstPlayed.run.battle!.enemies[0].burn).toBe(2);
    expect(firstPlayed.run.battle!.log?.some((entry) => entry.text === 'Ember Puff: applies 1 extra Burn.')).toBe(true);

    const secondPreview = previewCardPlay(firstPlayed.run, firstPlayed.run.battle!.hand[0])!;
    expect(secondPreview.applyEnemy).toEqual({ burn: 1 });
    const secondPlayed = playCard(firstPlayed.run, 0);
    expect(secondPlayed.run.battle!.enemies[0].burn).toBe(3);
  });

  it('Thistleback Briar Guard grants 2 Block on the first Attack only, and preview matches', () => {
    const run = setup({
      activeSpecies: 'thistleback',
      hand: ['ember_pounce', 'ember_pounce'],
      energy: 99,
      enemyHp: 120,
    });
    const firstPreview = previewCardPlay(run, run.battle!.hand[0])!;
    expect(firstPreview.block).toBe(2);
    expect(firstPreview.blockFromPerk).toBe(2);
    expect(firstPreview.lines).toContain('Briar Guard: +2 Block');
    const firstPlayed = playCard(run, 0);
    expect(firstPlayed.run.battle!.partyStatus['member-0'].block).toBe(2);
    expect(firstPlayed.events).toContainEqual({ type: 'block', target: 'player', amount: 2, perkName: 'Briar Guard' });
    expect(firstPlayed.run.battle!.log?.some((entry) => entry.text === 'Briar Guard: Gains 2 Block.')).toBe(true);

    const secondPreview = previewCardPlay(firstPlayed.run, firstPlayed.run.battle!.hand[0])!;
    expect(secondPreview.block).toBeUndefined();
    const secondPlayed = playCard(firstPlayed.run, 0);
    expect(secondPlayed.run.battle!.partyStatus['member-0'].block).toBe(2);
  });

  it('Pyrelash Cinder Coat applies 1 Burn on the first Attack only, and preview matches', () => {
    const run = setup({
      activeSpecies: 'pyrelash',
      hand: ['ember_pounce', 'ember_pounce'],
      energy: 99,
      enemyHp: 120,
    });
    const firstPreview = previewCardPlay(run, run.battle!.hand[0])!;
    expect(firstPreview.applyEnemy).toEqual({ burn: 1 });
    expect(firstPreview.lines).toContain('Apply 1 Burn');
    const firstPlayed = playCard(run, 0);
    expect(firstPlayed.run.battle!.enemies[0].burn).toBe(1);
    expect(firstPlayed.run.battle!.log?.some((entry) => entry.text === 'Cinder Coat: Burn +1 on enemy.')).toBe(true);

    const secondPreview = previewCardPlay(firstPlayed.run, firstPlayed.run.battle!.hand[0])!;
    expect(secondPreview.applyEnemy).toBeUndefined();
    const secondPlayed = playCard(firstPlayed.run, 0);
    expect(secondPlayed.run.battle!.enemies[0].burn).toBe(1);
  });

  it('Zaprook Storm Eye draws 1 card on the first Skill only, and preview matches', () => {
    const run = setup({
      activeSpecies: 'zaprook',
      hand: ['cinder_guard', 'cinder_guard'],
      drawPile: ['ember_pounce', 'ember_pounce'],
      energy: 99,
      enemyHp: 120,
    });
    const firstPreview = previewCardPlay(run, run.battle!.hand[0])!;
    expect(firstPreview.draw).toBe(1);
    expect(firstPreview.drawRequested).toBe(1);
    expect(firstPreview.lines).toContain('Storm Eye: draw 1 card');
    const firstPlayed = playCard(run, 0);
    expect(firstPlayed.run.battle!.hand).toHaveLength(2);
    expect(firstPlayed.run.battle!.log?.some((entry) => entry.text === 'Storm Eye: draws 1 card.')).toBe(true);

    const secondPreview = previewCardPlay(firstPlayed.run, firstPlayed.run.battle!.hand[0])!;
    expect(secondPreview.draw).toBeUndefined();
    const secondPlayed = playCard(firstPlayed.run, 0);
    expect(secondPlayed.run.battle!.hand).toHaveLength(1);
  });

  it('Cragshell Reinforced Shell adds 2 Block to the first Block-granting card only, and preview matches', () => {
    const run = setup({
      activeSpecies: 'cragshell',
      hand: ['ember_pounce', 'cinder_guard', 'barkskin'],
      energy: 99,
      enemyHp: 200,
    });
    // A card that grants no Block does not consume the perk.
    const attackPreview = previewCardPlay(run, run.battle!.hand[0])!;
    expect(attackPreview.block).toBeUndefined();
    const afterAttack = playCard(run, 0);
    expect(afterAttack.run.battle!.perkTriggers).toBeUndefined();

    const blockPreview = previewCardPlay(afterAttack.run, afterAttack.run.battle!.hand[0])!;
    expect(blockPreview.block).toBe(7);
    expect(blockPreview.blockFromPerk).toBe(2);
    expect(blockPreview.lines).toContain('Gain 7 Block (5 card + 2 perk)');
    expect(blockPreview.lines).toContain('Reinforced Shell: +2 Block');
    const afterBlock = playCard(afterAttack.run, 0);
    expect(afterBlock.run.battle!.partyStatus['member-0'].block).toBe(7);
    expect(afterBlock.run.battle!.log?.some((entry) => entry.text === 'Reinforced Shell: +2 Block.')).toBe(true);

    const nextBlockPreview = previewCardPlay(afterBlock.run, afterBlock.run.battle!.hand[0])!;
    expect(nextBlockPreview.block).toBe(6);
    expect(nextBlockPreview.blockFromPerk).toBeUndefined();
    const afterSecondBlock = playCard(afterBlock.run, 0);
    expect(afterSecondBlock.run.battle!.partyStatus['member-0'].block).toBe(13);
  });

  it('Frostlynx Cold Pursuit adds +2 damage per hit to the first Attack only, and preview matches', () => {
    const run = setup({
      activeSpecies: 'frostlynx',
      hand: ['ice_fang', 'ice_fang'],
      energy: 99,
      enemySpecies: 'sparkit',
      enemyHp: 200,
    });
    const firstPreview = previewCardPlay(run, run.battle!.hand[0])!;
    // Ice Fang: 8 + 2 Cold Pursuit = 10, same type ×1.25 = 12.5 -> 12.
    expect(firstPreview.damagePerHit).toBe(12);
    expect(firstPreview.totalDamage).toBe(12);
    expect(firstPreview.statusBonuses).toContain('+2 Cold Pursuit');
    expect(firstPreview.lines).toContain('Cold Pursuit: +2 damage per hit');
    const firstPlayed = playCard(run, 0);
    expect(firstPlayed.run.battle!.enemies[0].hp).toBe(200 - firstPreview.hpDamage!);
    expect(firstPlayed.events).toContainEqual(
      expect.objectContaining({ type: 'damage', target: 'enemy', amount: 12 }),
    );
    expect(firstPlayed.run.battle!.log?.some((entry) => entry.detail?.includes('+ 2 Cold Pursuit'))).toBe(true);

    const secondPreview = previewCardPlay(firstPlayed.run, firstPlayed.run.battle!.hand[0])!;
    expect(secondPreview.totalDamage).toBe(10);
    const secondPlayed = playCard(firstPlayed.run, 0);
    expect(secondPlayed.run.battle!.enemies[0].hp).toBe(200 - 12 - 10);
  });

  it('reset at the start of the next player turn', () => {
    const run = setup({
      activeSpecies: 'thistleback',
      hand: ['ember_pounce'],
      drawPile: ['ember_pounce'],
      energy: 99,
      enemyHp: 300,
    });
    const first = playCard(run, 0);
    expect(first.run.battle!.partyStatus['member-0'].block).toBe(2);
    expect(first.run.battle!.perkTriggers).toContain('firstCard:thistleback');

    const nextTurn = passEnemyTurn(first.run);
    expect(nextTurn.battle!.turn).toBe(2);
    expect(nextTurn.battle!.perkTriggers).toBeUndefined();
    expect(nextTurn.battle!.partyStatus['member-0'].block).toBe(0);
    nextTurn.battle!.hand = [makeCard('ember_pounce')];
    const freshPreview = previewCardPlay(nextTurn, nextTurn.battle!.hand[0])!;
    expect(freshPreview.block).toBe(2);
    const again = playCard(nextTurn, 0);
    expect(again.run.battle!.partyStatus['member-0'].block).toBe(2);
  });
});

describe('Bloomoth turn-start perk', () => {
  it('Moon Pollen heals 1 HP at the start of turns after the first', () => {
    const run = setup({
      activeSpecies: 'bloomoth',
      party: [{ speciesId: 'bloomoth', hp: 50, maxHp: 80 }],
      drawPile: Array.from({ length: 10 }, () => 'ember_pounce'),
      enemyHp: 200,
    });
    expect(run.party[0].hp).toBe(50);
    const nextTurn = passEnemyTurn(run);
    expect(nextTurn.battle!.turn).toBe(2);
    expect(nextTurn.party[0].hp).toBe(51);
    expect(nextTurn.battle!.log?.some((entry) => entry.text === 'Moon Pollen: Bloomoth heals 1 HP.')).toBe(true);
  });
});

describe('perk persistence and old saves', () => {
  it('works with battle states that have no perkTriggers field and round-trips triggered keys', () => {
    const run = setup({
      activeSpecies: 'thistleback',
      hand: ['ember_pounce'],
      energy: 99,
      enemyHp: 120,
    });
    delete run.battle!.perkTriggers;
    const preview = previewCardPlay(run, run.battle!.hand[0])!;
    expect(preview.block).toBe(2);
    const played = playCard(run, 0);
    expect(played.run.battle!.perkTriggers).toEqual(['firstCard:thistleback']);
    expect(isValidRun(played.run)).toBe(true);
    const migrated = migrateRun(structuredClone(played.run));
    expect(migrated?.battle?.perkTriggers).toEqual(['firstCard:thistleback']);

    // An older save with no perk field is still valid.
    const oldSave = structuredClone(played.run);
    delete oldSave.battle!.perkTriggers;
    expect(isValidRun(oldSave)).toBe(true);
    expect(migrateRun(structuredClone(oldSave))?.battle?.perkTriggers).toBeUndefined();

    // Damage in the optional list is cleaned up instead of rejecting the save.
    const damaged = structuredClone(played.run) as unknown as { battle: { perkTriggers: unknown } };
    damaged.battle.perkTriggers = ['ok', 42];
    const cleaned = migrateRun(damaged);
    expect(cleaned).not.toBeNull();
    expect(cleaned?.battle?.perkTriggers).toBeUndefined();
  });
});
