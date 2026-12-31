import { describe, expect, it } from 'vitest';
import { MONSTERS } from '../src/data/monsters';
import {
  canPlayCardInstance,
  createBattle,
  endPlayerTurn,
  playCard,
  resolveEnemyTurn,
  switchActive,
} from '../src/game/combat';
import { previewCardPlay } from '../src/game/preview';
import {
  buildEnemy,
  calcPlayerCardHit,
  emptyStatus,
  getCardDef,
  getCardStats,
  getEffectiveCardCost,
  getTargetEnemy,
} from '../src/game/rules';
import { createRun } from '../src/game/run';
import type { BattleKind, CardInstance, RunState } from '../src/game/types';

let uidCounter = 0;

function makeCard(cardId: string): CardInstance {
  uidCounter += 1;
  return { uid: `rh-${uidCounter}`, cardId, upgraded: false };
}

interface SetupOpts {
  relics?: string[];
  enemySpecies?: string;
  kind?: BattleKind;
  row?: number;
  hand?: string[];
  drawPile?: string[];
  energy?: number;
  enemyHp?: number;
  ally?: { speciesId: string; hp: number; maxHp: number } | null;
  activeHp?: number;
  activeMaxHp?: number;
}

function setup(opts: SetupOpts = {}): RunState {
  const run = createRun('emberkit', { seed: 101 });
  run.relics = opts.relics ?? [];
  if (opts.ally) {
    run.party.push({ uid: 'ally-1', speciesId: opts.ally.speciesId, hp: opts.ally.hp, maxHp: opts.ally.maxHp });
  }
  if (opts.activeHp !== undefined) run.party[0].hp = opts.activeHp;
  if (opts.activeMaxHp !== undefined) run.party[0].maxHp = opts.activeMaxHp;
  const kind = opts.kind ?? 'wild';
  const row = opts.row ?? (kind === 'boss' ? 12 : kind === 'elite' ? 2 : 0);
  const enemy = buildEnemy(kind, row, opts.enemySpecies ?? 'sparkit');
  if (opts.enemyHp !== undefined) enemy.hp = Math.min(enemy.maxHp, opts.enemyHp);
  const battle = createBattle(run, [enemy], 'n-0-0');
  battle.hand = (opts.hand ?? []).map((id) => makeCard(id));
  battle.drawPile = (opts.drawPile ?? []).map((id) => makeCard(id));
  battle.discardPile = [];
  battle.exhaustPile = [];
  battle.energy = opts.energy ?? 99;
  run.battle = battle;
  run.phase = 'battle';
  return run;
}

describe('rule-changing held items', () => {
  it('Echo Bell makes the first card each turn cost 1 less, then resets next turn', () => {
    const run = setup({
      relics: ['echo_bell'],
      hand: ['ember_pounce', 'ember_pounce', 'ember_pounce'],
      drawPile: Array.from({ length: 7 }, () => 'ember_pounce'),
      energy: 3,
      activeHp: 200,
      activeMaxHp: 200,
    });
    const b = run.battle!;
    const def = getCardDef('ember_pounce');
    expect(getEffectiveCardCost(run, b, def, false)).toBe(0);
    expect(previewCardPlay(run, b.hand[0])?.cost).toBe(0);

    const first = playCard(run, 0);
    expect(first.events.find((ev) => ev.type === 'cardPlayed')).toMatchObject({ cost: 0 });
    expect(first.run.battle!.energy).toBe(3);
    expect(first.run.battle!.turnFlags).toEqual({ cardsPlayed: 1, skillsPlayed: 0, switched: false });
    expect(getEffectiveCardCost(first.run, first.run.battle, def, false)).toBe(1);

    const second = playCard(first.run, 0);
    expect(second.events.find((ev) => ev.type === 'cardPlayed')).toMatchObject({ cost: 1 });
    expect(second.run.battle!.energy).toBe(2);

    // Without the relic the same first card is not playable with 0 Energy; with Echo Bell it is.
    const broke = setup({ hand: ['ember_pounce'], energy: 0 });
    expect(canPlayCardInstance(broke, broke.battle!.hand[0])).toBe(false);
    const discounted = { ...broke, relics: ['echo_bell'] };
    expect(canPlayCardInstance(discounted, discounted.battle!.hand[0])).toBe(true);

    // Next turn: the discount comes back.
    const ended = endPlayerTurn(second.run);
    const enemyTurned = resolveEnemyTurn(ended.run);
    expect(enemyTurned.run.battle!.turn).toBe(2);
    expect(enemyTurned.run.battle!.turnFlags).toEqual({ cardsPlayed: 0, skillsPlayed: 0, switched: false });
    expect(getEffectiveCardCost(enemyTurned.run, enemyTurned.run.battle, def, false)).toBe(0);
  });

  it('Quickroot Knot lowers the first Skill each turn by 1', () => {
    const run = setup({ relics: ['quickroot_knot'], hand: ['ember_pounce', 'cinder_guard', 'cinder_guard'], energy: 3 });
    const b = run.battle!;
    const skill = getCardDef('cinder_guard');
    expect(getEffectiveCardCost(run, b, skill, false)).toBe(0);
    expect(previewCardPlay(run, b.hand[1])?.cost).toBe(0);

    const afterAttack = playCard(run, 0); // ember_pounce costs 1
    expect(afterAttack.run.battle!.energy).toBe(2);
    expect(getEffectiveCardCost(afterAttack.run, afterAttack.run.battle, skill, false)).toBe(0);

    const afterSkill = playCard(afterAttack.run, 0); // first Skill costs 0
    expect(afterSkill.run.battle!.energy).toBe(2);
    expect(getEffectiveCardCost(afterSkill.run, afterSkill.run.battle, skill, false)).toBe(1);

    const afterSecondSkill = playCard(afterSkill.run, 0);
    expect(afterSecondSkill.run.battle!.energy).toBe(1);
  });

  it('Quickroot Knot is not used up by a free Skill', () => {
    const run = setup({ relics: ['quickroot_knot'], hand: ['tag_out', 'cinder_guard', 'cinder_guard'], energy: 3 });
    const skill = getCardDef('cinder_guard');

    const afterFreeSkill = playCard(run, 0); // tag_out costs 0
    expect(afterFreeSkill.run.battle!.energy).toBe(3);
    expect(afterFreeSkill.run.battle!.turnFlags).toEqual({ cardsPlayed: 0, skillsPlayed: 0, switched: false });
    expect(getEffectiveCardCost(afterFreeSkill.run, afterFreeSkill.run.battle, skill, false)).toBe(0);

    const afterFirstPaidSkill = playCard(afterFreeSkill.run, 0); // first paid Skill costs 0
    expect(afterFirstPaidSkill.run.battle!.energy).toBe(3);
    expect(afterFirstPaidSkill.run.battle!.turnFlags).toEqual({ cardsPlayed: 1, skillsPlayed: 1, switched: false });
    expect(getEffectiveCardCost(afterFirstPaidSkill.run, afterFirstPaidSkill.run.battle, skill, false)).toBe(1);

    const afterSecondPaidSkill = playCard(afterFirstPaidSkill.run, 0);
    expect(afterSecondPaidSkill.run.battle!.energy).toBe(2);
  });

  it('Echo Bell is not used up by a free card', () => {
    const run = setup({ relics: ['echo_bell'], hand: ['tag_out', 'ember_pounce', 'ember_pounce'], energy: 3 });
    const attack = getCardDef('ember_pounce');

    const afterFreeCard = playCard(run, 0); // tag_out costs 0
    expect(afterFreeCard.run.battle!.energy).toBe(3);
    expect(afterFreeCard.run.battle!.turnFlags).toEqual({ cardsPlayed: 0, skillsPlayed: 0, switched: false });
    expect(getEffectiveCardCost(afterFreeCard.run, afterFreeCard.run.battle, attack, false)).toBe(0);

    const afterFirstPaidCard = playCard(afterFreeCard.run, 0); // first paid card costs 0
    expect(afterFirstPaidCard.run.battle!.energy).toBe(3);
    expect(afterFirstPaidCard.run.battle!.turnFlags).toEqual({ cardsPlayed: 1, skillsPlayed: 0, switched: false });
    expect(getEffectiveCardCost(afterFirstPaidCard.run, afterFirstPaidCard.run.battle, attack, false)).toBe(1);

    const afterSecondPaidCard = playCard(afterFirstPaidCard.run, 0);
    expect(afterSecondPaidCard.run.battle!.energy).toBe(2);
  });

  it('Echo Bell and Quickroot Knot stack on the first Skill of a turn', () => {
    const run = setup({
      relics: ['echo_bell', 'quickroot_knot'],
      hand: ['cinder_guard', 'cinder_guard'],
      energy: 3,
    });
    expect(previewCardPlay(run, run.battle!.hand[0])?.cost).toBe(0);
    const first = playCard(run, 0);
    expect(first.run.battle!.energy).toBe(3);
    expect(getEffectiveCardCost(first.run, first.run.battle, getCardDef('cinder_guard'), false)).toBe(1);
  });

  it('Hollow Net makes Capture Orb cost 1 less', () => {
    const base = setup({ hand: ['capture_orb'], enemyHp: 1, energy: 0 });
    expect(getEffectiveCardCost(base, base.battle, getCardDef('capture_orb'), false)).toBe(1);
    expect(canPlayCardInstance(base, base.battle!.hand[0])).toBe(false);

    const run = setup({ relics: ['hollow_net'], hand: ['capture_orb'], enemyHp: 1, energy: 0 });
    expect(getEffectiveCardCost(run, run.battle, getCardDef('capture_orb'), false)).toBe(0);
    expect(canPlayCardInstance(run, run.battle!.hand[0])).toBe(true);
    expect(previewCardPlay(run, run.battle!.hand[0])?.cost).toBe(0);
    const played = playCard(run, 0);
    expect(played.run.battle!.captured).toBe(true);
    expect(played.run.battle!.energy).toBe(0);
  });

  it('Trailwhistle draws a card on a voluntary switch, not on an automatic faint switch', () => {
    const run = setup({
      relics: ['trailwhistle'],
      ally: { speciesId: 'tidepaw', hp: 30, maxHp: 40 },
      drawPile: ['ember_pounce', 'ember_pounce'],
      energy: 3,
    });
    const switched = switchActive(run, 'ally-1');
    expect(switched.run.battle!.energy).toBe(2);
    expect(switched.run.battle!.hand).toHaveLength(1);
    expect(switched.run.battle!.drawPile).toHaveLength(1);
    expect(switched.events).toContainEqual({ type: 'draw', count: 1 });

    // Switch cards trigger it too, and the preview shows the draw.
    const cardRun = setup({
      relics: ['trailwhistle'],
      ally: { speciesId: 'tidepaw', hp: 30, maxHp: 40 },
      hand: ['tag_out'],
      drawPile: ['ember_pounce'],
      energy: 3,
    });
    expect(previewCardPlay(cardRun, cardRun.battle!.hand[0])?.draw).toBe(1);
    const cardPlayed = playCard(cardRun, 0);
    expect(cardPlayed.run.battle!.hand).toHaveLength(1);
    expect(cardPlayed.run.battle!.drawPile).toHaveLength(0);

    // Automatic faint switch during the enemy turn does not draw (next turn draws only 5).
    const auto = setup({
      relics: ['trailwhistle'],
      ally: { speciesId: 'tidepaw', hp: 30, maxHp: 40 },
      activeHp: 1,
      activeMaxHp: 30,
      drawPile: Array.from({ length: 8 }, () => 'ember_pounce'),
      energy: 0,
    });
    const enemyDef = MONSTERS['sparkit'];
    const attackIndex = enemyDef.movePattern.findIndex(
      (id) => (enemyDef.moves.find((move) => move.id === id)?.damage ?? 0) > 0,
    );
    auto.battle!.enemies[0].patternIndex = Math.max(0, attackIndex);
    const ended = endPlayerTurn(auto);
    const resolved = resolveEnemyTurn(ended.run);
    expect(resolved.run.battle!.activeUid).toBe('ally-1');
    expect(resolved.run.battle!.hand).toHaveLength(5);
  });

  it('Mending Moss heals the incoming wildkin on a switch, up to its missing HP', () => {
    const run = setup({
      relics: ['mending_moss'],
      ally: { speciesId: 'tidepaw', hp: 10, maxHp: 40 },
      energy: 3,
    });
    const switched = switchActive(run, 'ally-1');
    expect(switched.run.party.find((m) => m.uid === 'ally-1')!.hp).toBe(14);

    const cardRun = setup({
      relics: ['mending_moss'],
      ally: { speciesId: 'tidepaw', hp: 10, maxHp: 40 },
      hand: ['tag_out'],
      energy: 3,
    });
    expect(previewCardPlay(cardRun, cardRun.battle!.hand[0])?.heal).toBe(4);
    const played = playCard(cardRun, 0);
    expect(played.run.party.find((m) => m.uid === 'ally-1')!.hp).toBe(14);

    const full = setup({
      relics: ['mending_moss'],
      ally: { speciesId: 'tidepaw', hp: 40, maxHp: 40 },
      energy: 3,
    });
    expect(switchActive(full, 'ally-1').run.party.find((m) => m.uid === 'ally-1')!.hp).toBe(40);
  });

  it('Kindling Stone adds 2 damage to each enemy Burn tick', () => {
    const base = setup({ enemySpecies: 'cindercub', activeHp: 200, activeMaxHp: 200 });
    base.battle!.enemies[0].burn = 3;
    const baseRes = resolveEnemyTurn(endPlayerTurn(base).run);
    const baseTick = baseRes.events.find(
      (ev) => ev.type === 'damage' && ev.target === 'enemy' && ev.source === 'burn',
    );
    expect(baseTick).toMatchObject({ amount: 3 });

    const run = setup({ relics: ['kindling_stone'], enemySpecies: 'cindercub', activeHp: 200, activeMaxHp: 200 });
    run.battle!.enemies[0].burn = 3;
    const res = resolveEnemyTurn(endPlayerTurn(run).run);
    const tick = res.events.find(
      (ev) => ev.type === 'damage' && ev.target === 'enemy' && ev.source === 'burn',
    );
    expect(tick).toMatchObject({ amount: 5 });
    expect(res.run.battle!.enemies[0].burn).toBe(2);
    expect(res.run.battle!.log?.some((entry) => entry.detail?.includes('+ 2 bonus'))).toBe(true);
  });

  it("Hunter's Lens adds 3 base damage per hit while the target has a status", () => {
    const run = setup({ relics: ['hunters_lens'], enemySpecies: 'cindercub', hand: ['ember_pounce'] });
    const battle = run.battle!;
    const def = getCardDef('ember_pounce');
    const effects = getCardStats(def, false).effects;
    const plain = calcPlayerCardHit({
      run,
      cardDef: def,
      effects,
      upgradedHitBonus: 0,
      activeStatus: emptyStatus(),
      enemyStatus: emptyStatus(),
      enemyElement: 'fire',
      enemySpeciesId: 'cindercub',
      attackerElement: 'fire',
      keenFangActive: false,
    });
    expect(plain.amount).toBe(8);
    expect(plain.statusBonus).toBe(0);

    const burned = calcPlayerCardHit({
      run,
      cardDef: def,
      effects,
      upgradedHitBonus: 0,
      activeStatus: emptyStatus(),
      enemyStatus: { ...emptyStatus(), burn: 2 },
      enemyElement: 'fire',
      enemySpeciesId: 'cindercub',
      attackerElement: 'fire',
      keenFangActive: false,
    });
    expect(burned.statusBonus).toBe(3);
    expect(burned.amount).toBe(12); // (7 + 3) × 1.25 = 12.5 → 12

    // Combat and preview agree while the enemy has Burn.
    const enemy = getTargetEnemy(battle);
    enemy.maxHp = 100;
    enemy.hp = 100;
    enemy.burn = 2;
    const preview = previewCardPlay(run, battle.hand[0]);
    expect(preview?.totalDamage).toBe(12);
    expect(preview?.statusBonuses).toContain("+3 Hunter's Lens vs status");
    const played = playCard(run, 0);
    expect(played.run.battle!.enemies[0].hp).toBe(88);
  });

  it('War Paint gives every party member 1 Strength at battle start', () => {
    const run = setup({
      relics: ['war_paint'],
      ally: { speciesId: 'tidepaw', hp: 30, maxHp: 40 },
      enemySpecies: 'cindercub',
      hand: ['ember_pounce'],
    });
    const b = run.battle!;
    for (const uid of Object.keys(b.partyStatus)) expect(b.partyStatus[uid].strength).toBe(1);
    const preview = previewCardPlay(run, b.hand[0]);
    expect(preview?.totalDamage).toBe(10); // (7 + 1) × 1.25 = 10
    const hpBefore = b.enemies[0].hp;
    const played = playCard(run, 0);
    expect(hpBefore - played.run.battle!.enemies[0].hp).toBe(10);
  });
});
