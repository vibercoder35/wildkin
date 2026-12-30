import { describe, expect, it } from 'vitest';
import { CARDS } from '../src/data/cards';
import { BOSS_IDS, ELITE_IDS } from '../src/data/monsters';
import {
  createBattle,
  endPlayerTurn,
  playCard,
  resolveEnemyTurn,
  type ActionResult,
} from '../src/game/combat';
import { FOE_TRAITS, getFoeTrait } from '../src/game/foeTraits';
import { previewCardPlay } from '../src/game/preview';
import { buildEnemy, calcPlayerCardHit, emptyStatus } from '../src/game/rules';
import { createRun } from '../src/game/run';
import type { BattleKind, CardInstance, RunState } from '../src/game/types';

let uidCounter = 0;

function makeCard(cardId: string, uid?: string): CardInstance {
  uidCounter += 1;
  return { uid: uid ?? `t${uidCounter}`, cardId, upgraded: false };
}

interface BattleOpts {
  starter?: string;
  party?: Array<{ speciesId: string; hp: number; maxHp?: number }>;
  enemyHp?: number;
  energy?: number;
}

function startBattle(speciesId: string, kind: BattleKind, hand: CardInstance[], opts: BattleOpts = {}): RunState {
  const run = createRun(opts.starter ?? 'emberkit', { seed: 11 });
  if (opts.party) {
    const partyUid = run.party[0].uid;
    run.party = opts.party.map((member, index) => ({
      uid: index === 0 ? partyUid : `ally-${index}`,
      speciesId: member.speciesId,
      hp: member.hp,
      maxHp: member.maxHp ?? Math.max(member.hp, 40),
    }));
  }
  const row = kind === 'boss' ? 12 : kind === 'elite' ? 2 : 0;
  const enemy = buildEnemy(kind, row, speciesId, kind === 'elite' ? 'Ranger Elowen' : undefined);
  if (opts.enemyHp !== undefined) enemy.hp = Math.min(enemy.maxHp, opts.enemyHp);
  const battle = createBattle(run, [enemy], 'n-0-0');
  battle.hand = hand.map((card) => ({ ...card }));
  battle.drawPile = [];
  battle.discardPile = [];
  battle.energy = opts.energy ?? 99;
  run.battle = battle;
  return run;
}

function playFirst(run: RunState): ActionResult {
  return playCard(run, 0);
}

describe('foe trait data', () => {
  it('gives every trainer elite and Grove Warden exactly one habit', () => {
    expect(Object.keys(FOE_TRAITS).sort()).toEqual([...ELITE_IDS, ...BOSS_IDS].sort());
    for (const id of [...ELITE_IDS, ...BOSS_IDS]) {
      const trait = getFoeTrait(id);
      expect(trait, `${id} needs a habit`).toBeTruthy();
      expect(trait!.speciesId).toBe(id);
      expect(trait!.name.length).toBeGreaterThan(0);
      expect(trait!.description.length).toBeGreaterThan(0);
    }
    // Wild species and starters have no habit.
    expect(getFoeTrait('cindercub')).toBeNull();
    expect(getFoeTrait('emberkit')).toBeNull();
  });
});

describe('foe habits in battle', () => {
  it('Magmaw: Kindled gives +1 Strength on Fire cards only', () => {
    const run = startBattle('magmaw', 'elite', [
      makeCard('ember_pounce'),
      makeCard('ripple_jab'),
      makeCard('cinder_guard'),
    ]);

    const first = playFirst(run);
    expect(first.run.battle!.enemies[0].strength).toBe(1);
    expect(first.events).toContainEqual({ type: 'status', target: 'enemy', status: 'strength', amount: 1 });
    expect(first.run.battle!.log?.some((entry) => entry.text === 'Kindled: Magmaw gains +1 Strength.')).toBe(true);

    // A Water card does not feed Magmaw.
    const second = playFirst(first.run);
    expect(second.run.battle!.enemies[0].strength).toBe(1);

    // A Fire Skill still counts as a Fire card.
    const third = playFirst(second.run);
    expect(third.run.battle!.enemies[0].strength).toBe(2);
  });

  it('Tidalon: Rising Tide gains 2 Block when the player gains Block from a card', () => {
    const run = startBattle('tidalon', 'elite', [
      makeCard('cinder_guard'),
      makeCard('ember_pounce'),
      makeCard('barkskin'),
    ]);

    const first = playFirst(run);
    expect(first.run.battle!.enemies[0].block).toBe(2);
    expect(first.run.battle!.partyStatus[first.run.battle!.activeUid].block).toBe(5);
    expect(first.run.battle!.log?.some((entry) => entry.text === 'Rising Tide: Tidalon gains 2 Block.')).toBe(true);

    // An Attack with no Block does not trigger the habit (it only spends the Block it hits).
    const second = playFirst(first.run);
    expect(second.events.some((event) => event.type === 'block' && event.target === 'enemy')).toBe(false);
    expect(second.run.battle!.enemies[0].block).toBe(0);

    // Another Block card gives Tidalon 2 Block again.
    const third = playFirst(second.run);
    expect(third.run.battle!.enemies[0].block).toBe(2);
  });

  it('Bramblehorn: Briar Thorns hurts the active wildkin for 1 on Attacks and ignores Block', () => {
    const run = startBattle('bramblehorn', 'elite', [makeCard('ember_pounce'), makeCard('cinder_guard')]);
    const uid = run.battle!.activeUid;
    run.battle!.partyStatus[uid].block = 20;
    const hpStart = run.party[0].hp;

    const attack = playFirst(run);
    expect(attack.run.party[0].hp).toBe(hpStart - 1);
    expect(attack.run.battle!.partyStatus[uid].block).toBe(20);
    expect(attack.events).toContainEqual({
      type: 'damage',
      target: 'player',
      amount: 1,
      blocked: 0,
      effectiveness: 'neutral',
      source: 'self',
    });
    expect(attack.run.battle!.log?.some((entry) => entry.text === 'Briar Thorns: Emberkit takes 1 damage (ignores Block).')).toBe(true);

    // A Skill card does not trigger thorns.
    const skill = playFirst(attack.run);
    expect(skill.run.party[0].hp).toBe(hpStart - 1);
    expect(skill.run.battle!.partyStatus[uid].block).toBe(25);
  });

  it('Stormtalon: Updraft gives +1 Strength on Skill cards only', () => {
    const run = startBattle('stormtalon', 'elite', [
      makeCard('ember_pounce'),
      makeCard('cinder_guard'),
      makeCard('barkskin'),
    ]);

    const attack = playFirst(run);
    expect(attack.run.battle!.enemies[0].strength).toBe(0);

    const skill = playFirst(attack.run);
    expect(skill.run.battle!.enemies[0].strength).toBe(1);
    expect(skill.run.battle!.log?.some((entry) => entry.text === 'Updraft: Stormtalon gains +1 Strength.')).toBe(true);

    const secondSkill = playFirst(skill.run);
    expect(secondSkill.run.battle!.enemies[0].strength).toBe(2);
  });

  it('Cairnox: Stonehide reduces each attack hit by 2 in math, preview and combat, never below 1', () => {
    const run = createRun('emberkit', { seed: 3 });
    const hitBase = {
      run,
      cardDef: CARDS.ember_pounce,
      effects: CARDS.ember_pounce.effects,
      upgradedHitBonus: 0,
      activeStatus: emptyStatus(),
      enemyStatus: emptyStatus(),
      enemyElement: 'earth' as const,
      attackerElement: 'fire' as const,
      keenFangActive: false,
    };
    const plain = calcPlayerCardHit(hitBase);
    const armored = calcPlayerCardHit({ ...hitBase, enemySpeciesId: 'cairnox' });
    expect(plain.amount).toBe(6);
    expect(armored.amount).toBe(4);

    // Multi-hit preview matches the real multi-hit damage (7 × 0.75 × 1.25 = 6 per hit, −2 = 4 per hit).
    const multi = startBattle('cairnox', 'elite', [makeCard('twin_tail')], { energy: 3 });
    const preview = previewCardPlay(multi, multi.battle!.hand[0]);
    expect(preview?.damagePerHit).toBe(4);
    expect(preview?.totalDamage).toBe(8);
    expect(preview?.hpDamage).toBe(8);
    expect(preview?.statusBonuses).toContain('Stonehide −2 per hit');
    expect(preview?.lines).toContain('Stonehide: −2 damage per hit');

    const enemyHpBefore = multi.battle!.enemies[0].hp;
    const played = playFirst(multi);
    expect(played.run.battle!.enemies[0].hp).toBe(enemyHpBefore - 8);
    const hitEvents = played.events.filter(
      (event): event is Extract<typeof event, { type: 'damage' }> =>
        event.type === 'damage' && event.target === 'enemy',
    );
    expect(hitEvents.map((event) => event.amount)).toEqual([4, 4]);
    expect(played.run.battle!.log?.some((entry) => entry.detail?.includes('− 2 Stonehide'))).toBe(true);

    // Minimum 1 per hit: Sparkit's 3-damage Electric hits drop to 2 before armor and 1 after.
    const low = startBattle('cairnox', 'elite', [makeCard('quick_spark')], {
      party: [{ speciesId: 'sparkit', hp: 44, maxHp: 44 }],
      energy: 3,
    });
    const lowEnemyHp = low.battle!.enemies[0].hp;
    const lowPlayed = playFirst(low);
    expect(lowPlayed.run.battle!.enemies[0].hp).toBe(lowEnemyHp - 2);
    const lowHits = lowPlayed.events.filter(
      (event): event is Extract<typeof event, { type: 'damage' }> =>
        event.type === 'damage' && event.target === 'enemy',
    );
    expect(lowHits.map((event) => event.amount)).toEqual([1, 1]);
  });

  it('Cairnox: Stonehide does not reduce Burn damage', () => {
    const run = startBattle('cairnox', 'elite', [makeCard('ember_pounce')]);
    run.battle!.phase = 'enemy';
    run.battle!.enemies[0].burn = 3;
    const res = resolveEnemyTurn(run);
    const burn = res.events.find(
      (event): event is Extract<typeof event, { type: 'damage' }> =>
        event.type === 'damage' && event.source === 'burn' && event.target === 'enemy',
    );
    expect(burn?.amount).toBe(3);
  });

  it('Winterwing: Chill Touch gives 1 Weak on the first Attack each turn only', () => {
    const run = startBattle('winterwing', 'elite', [
      makeCard('ember_pounce'),
      makeCard('ember_pounce'),
      makeCard('cinder_guard'),
    ]);
    const uid = run.battle!.activeUid;

    const first = playFirst(run);
    expect(first.run.battle!.partyStatus[uid].weak).toBe(1);
    expect(first.run.battle!.foeTurn).toEqual({ cardsPlayed: 1, triggered: ['weak:weakOnFirstAttack'] });
    expect(first.run.battle!.log?.some((entry) => entry.text === 'Chill Touch: Emberkit gains 1 Weak.')).toBe(true);

    // A second Attack in the same turn does not add more Weak.
    const second = playFirst(first.run);
    expect(second.run.battle!.partyStatus[uid].weak).toBe(1);
    expect(second.run.battle!.foeTurn?.cardsPlayed).toBe(2);

    // A Skill does not trigger it either.
    const third = playFirst(second.run);
    expect(third.run.battle!.partyStatus[uid].weak).toBe(1);

    // A new player turn resets the habit counters.
    const ended = endPlayerTurn(third.run);
    expect(ended.run.battle!.phase).toBe('enemy');
    const nextTurn = resolveEnemyTurn(ended.run);
    expect(nextTurn.run.battle!.phase).toBe('player');
    expect(nextTurn.run.battle!.foeTurn).toEqual({ cardsPlayed: 0, triggered: [] });

    const fresh = nextTurn.run;
    const activeUid = fresh.battle!.activeUid;
    fresh.battle!.hand = [makeCard('ember_pounce')];
    fresh.battle!.energy = 3;
    fresh.battle!.partyStatus[activeUid].weak = 0;
    const again = playFirst(fresh);
    expect(again.run.battle!.partyStatus[activeUid].weak).toBe(1);
  });

  it('Rimefang: Hoarfrost gives 1 Weak on the first Skill each turn only', () => {
    const run = startBattle('rimefang', 'boss', [makeCard('cinder_guard'), makeCard('barkskin')], {
      starter: 'mossling',
      party: [{ speciesId: 'mossling', hp: 62, maxHp: 62 }],
    });
    const uid = run.battle!.activeUid;

    const first = playFirst(run);
    expect(first.run.battle!.partyStatus[uid].weak).toBe(1);
    expect(first.run.battle!.foeTurn).toEqual({ cardsPlayed: 1, triggered: ['weak:weakOnFirstSkill'] });

    const second = playFirst(first.run);
    expect(second.run.battle!.partyStatus[uid].weak).toBe(1);
    expect(second.run.battle!.foeTurn?.cardsPlayed).toBe(2);
    expect(second.run.battle!.foeTurn?.triggered).toEqual(['weak:weakOnFirstSkill']);
  });

  it('Gloomstag: Gloom Bloom heals 3 HP on Grass cards, capped at max HP', () => {
    const run = startBattle('gloomstag', 'boss', [
      makeCard('vine_tap'),
      makeCard('barkskin'),
      makeCard('ember_pounce'),
    ]);
    const startHp = run.battle!.enemies[0].hp;

    // Vine Tap: 7 Grass damage becomes 5 (off-type Emberkit ×0.8), then Gloom Bloom heals 3.
    const first = playFirst(run);
    expect(first.run.battle!.enemies[0].hp).toBe(startHp - 5 + 3);
    expect(first.events).toContainEqual({ type: 'heal', target: 'enemy', amount: 3 });
    expect(first.run.battle!.log?.some((entry) => entry.text === 'Gloom Bloom: Gloomstag heals 3 HP.')).toBe(true);

    // Heal is capped by missing HP.
    const before = first.run;
    before.battle!.enemies[0].hp = before.battle!.enemies[0].maxHp - 2;
    const second = playFirst(before);
    expect(second.run.battle!.enemies[0].hp).toBe(second.run.battle!.enemies[0].maxHp);
    expect(second.events).toContainEqual({ type: 'heal', target: 'enemy', amount: 2 });

    // A non-Grass card does not heal.
    const thirdRun = second.run;
    thirdRun.battle!.enemies[0].hp = thirdRun.battle!.enemies[0].maxHp - 10;
    const third = playFirst(thirdRun);
    expect(third.events.some((event) => event.type === 'heal' && event.target === 'enemy')).toBe(false);
    expect(third.run.battle!.enemies[0].hp).toBeLessThan(thirdRun.battle!.enemies[0].maxHp - 10);
  });

  it('Terravore: Tremor deals 3 damage to the active on every third card each turn and ignores Block', () => {
    const hand = Array.from({ length: 6 }, (_, index) => makeCard('ember_pounce', `tremor-${index}`));
    const run = startBattle('terravore', 'boss', hand, { energy: 10 });
    const uid = run.battle!.activeUid;
    run.battle!.partyStatus[uid].block = 15;
    const hpStart = run.party[0].hp;

    let current = run;
    const hpAfterEach: number[] = [];
    const pulseOn: number[] = [];
    for (let i = 0; i < 6; i += 1) {
      const res = playFirst(current);
      current = res.run;
      hpAfterEach.push(current.party[0].hp);
      const pulse = res.events.find(
        (event): event is Extract<typeof event, { type: 'damage' }> =>
          event.type === 'damage' && event.target === 'player',
      );
      if (pulse) pulseOn.push(i + 1);
    }

    expect(hpAfterEach).toEqual([hpStart, hpStart, hpStart - 3, hpStart - 3, hpStart - 3, hpStart - 6]);
    expect(pulseOn).toEqual([3, 6]);
    expect(current.battle!.partyStatus[uid].block).toBe(15);
    expect(current.battle!.foeTurn?.cardsPlayed).toBe(6);
    expect(current.battle!.log?.some((entry) => entry.text === 'Tremor: Emberkit takes 3 damage (ignores Block).')).toBe(true);
  });

  it('does not trigger habits for wild species', () => {
    const run = startBattle('cindercub', 'wild', [makeCard('ember_pounce'), makeCard('cinder_guard')]);
    const first = playFirst(run);
    expect(first.run.battle!.enemies[0].strength).toBe(0);
    expect(first.run.battle!.enemies[0].block).toBe(0);
    expect(first.run.battle!.foeTurn?.cardsPlayed).toBe(0);
    const second = playFirst(first.run);
    expect(second.run.battle!.enemies[0].strength).toBe(0);
    expect(second.events.some((event) => event.type === 'damage' && event.source === 'self')).toBe(false);
  });

  it('does not trigger habits after the enemy is defeated', () => {
    const magmaw = startBattle('magmaw', 'elite', [makeCard('ember_pounce')], { enemyHp: 5 });
    const won = playFirst(magmaw);
    expect(won.run.battle!.phase).toBe('won');
    expect(won.run.battle!.enemies[0].strength).toBe(0);
    expect(won.events.some((event) => event.type === 'status' && event.target === 'enemy' && event.status === 'strength')).toBe(false);

    const bramble = startBattle('bramblehorn', 'elite', [makeCard('ember_pounce')], { enemyHp: 5 });
    const hpBefore = bramble.party[0].hp;
    const wonBramble = playFirst(bramble);
    expect(wonBramble.run.battle!.phase).toBe('won');
    expect(wonBramble.run.party[0].hp).toBe(hpBefore);
  });

  it('works on saved battles without habit counters', () => {
    const run = startBattle('winterwing', 'elite', [makeCard('ember_pounce')]);
    delete run.battle!.foeTurn;
    const res = playFirst(run);
    expect(res.run.battle!.foeTurn).toEqual({ cardsPlayed: 1, triggered: ['weak:weakOnFirstAttack'] });
    expect(res.run.battle!.partyStatus[res.run.battle!.activeUid].weak).toBe(1);
  });

  it('thorns that faint the active wildkin auto-switch to the next party member', () => {
    const card = makeCard('ember_pounce', 'faint-switch-card');
    const run = startBattle('bramblehorn', 'elite', [card], {
      party: [
        { speciesId: 'emberkit', hp: 1 },
        { speciesId: 'tidepaw', hp: 30, maxHp: 50 },
      ],
      enemyHp: 40,
    });
    const res = playFirst(run);
    expect(res.run.party[0].hp).toBe(0);
    expect(res.run.battle!.phase).toBe('player');
    expect(res.run.battle!.activeUid).toBe(res.run.party[1].uid);
    expect(res.events.some((event) => event.type === 'faint' && event.name === 'Emberkit')).toBe(true);
    expect(res.events.some((event) => event.type === 'switch' && event.automatic && event.toName === 'Tidepaw')).toBe(true);
    expect(res.run.battle!.discardPile.some((item) => item.uid === 'faint-switch-card')).toBe(true);
    expect(res.run.battle!.log?.some((entry) => entry.text === 'Emberkit fainted!')).toBe(true);
    expect(res.run.battle!.log?.some((entry) => entry.text === 'Tidepaw steps in.')).toBe(true);
  });

  it('thorns that faint the last party member lose the battle and still discard the card', () => {
    const run = startBattle('bramblehorn', 'elite', [makeCard('ember_pounce', 'faint-last-card')], {
      party: [{ speciesId: 'emberkit', hp: 1 }],
      enemyHp: 40,
    });
    const res = playFirst(run);
    expect(res.run.party[0].hp).toBe(0);
    expect(res.run.battle!.phase).toBe('lost');
    expect(res.events.some((event) => event.type === 'defeat')).toBe(true);
    expect(res.run.battle!.discardPile.some((item) => item.uid === 'faint-last-card')).toBe(true);
  });
});
