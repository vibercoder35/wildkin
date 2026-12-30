import { describe, expect, it } from 'vitest';
import { createBattle, playCard } from '../src/game/combat';
import { groupCardInstances, groupCardsForDisplay, previewCardPlay } from '../src/game/preview';
import {
  buildEnemy,
  emptyStatus,
  getCaptureThresholdHp,
  getEnemyIntent,
  getMonsterDef,
  getUpcomingEnemyIntents,
  getUpcomingMoves,
} from '../src/game/rules';
import { createRun } from '../src/game/run';
import type { BattleKind, CardInstance, CombatEvent, MonsterInstance, RunState } from '../src/game/types';

interface SetupOptions {
  starter?: string;
  speciesId?: string;
  kind?: BattleKind;
  row?: number;
  cardId?: string;
  upgraded?: boolean;
  relics?: string[];
  extraParty?: MonsterInstance[];
}

function setup(options: SetupOptions = {}): { run: RunState; inst: CardInstance } {
  const run = createRun(options.starter ?? 'emberkit', { seed: 42 });
  run.relics = [...(options.relics ?? [])];
  for (const member of options.extraParty ?? []) run.party.push({ ...member });
  const enemy = buildEnemy(options.kind ?? 'wild', options.row ?? 0, options.speciesId ?? 'cindercub');
  const battle = createBattle(run, [enemy], 'n-0-0');
  run.phase = 'battle';
  run.currentNodeId = 'n-0-0';
  run.battle = battle;
  const inst: CardInstance = {
    uid: 'test-card',
    cardId: options.cardId ?? 'ember_pounce',
    upgraded: Boolean(options.upgraded),
  };
  battle.hand = [inst];
  battle.drawPile = [];
  battle.discardPile = [];
  battle.energy = 3;
  return { run, inst };
}

function enemyDamageEvents(events: CombatEvent[]): Array<Extract<CombatEvent, { type: 'damage' }>> {
  return events.filter(
    (event): event is Extract<CombatEvent, { type: 'damage' }> =>
      event.type === 'damage' && event.target === 'enemy' && event.source === 'attack',
  );
}

describe('live card preview: damage', () => {
  it('shows real damage, super-effective tag, and matches playCard()', () => {
    // Ember Pounce: 7 Fire damage, same type ×1.25 = 8.75, vs Thistleback (Grass) ×1.5 = 13.125 -> 13.
    const { run, inst } = setup({ speciesId: 'thistleback' });
    const enemy = run.battle!.enemies[0];
    const preview = previewCardPlay(run, inst)!;

    expect(preview).not.toBeNull();
    expect(preview.damagePerHit).toBe(13);
    expect(preview.totalDamage).toBe(13);
    expect(preview.hpDamage).toBe(13);
    expect(preview.effectiveness).toBe('super');
    expect(preview.typeMatch).toBe('same');
    expect(preview.lethal).toBe(false);
    expect(preview.statusBonuses).toContain('Super effective ×1.5');
    expect(preview.statusBonuses).toContain('Same type ×1.25');
    expect(preview.lines).toContain('Super effective (×1.5)');
    expect(preview.lines).toContain('Same-type move (×1.25)');

    const hpBefore = enemy.hp;
    const result = playCard(run, 0);
    const damage = enemyDamageEvents(result.events);
    expect(damage).toHaveLength(1);
    expect(damage[0].amount).toBe(preview.hpDamage);
    expect(damage[0].effectiveness).toBe('super');
    expect(result.run.battle!.enemies[0].hp).toBe(hpBefore - preview.hpDamage!);
  });

  it('tags resisted hits and includes Strength, Weak, Vulnerable, and bonusVsStatus modifiers', () => {
    // Blaze Rush: 8 + 4 vs Burn = 12 base. Strength +2 = 14, Weak x0.75,
    // Vulnerable x1.5, Fire vs Grass super x1.5, same type x1.25 = 29.53 -> 29 per hit.
    const { run, inst } = setup({ speciesId: 'thistleback', cardId: 'blaze_rush' });
    const battle = run.battle!;
    battle.enemies[0].hp = Math.max(5, battle.enemies[0].maxHp);
    battle.enemies[0].burn = 2;
    battle.enemies[0].vulnerable = 1;
    battle.partyStatus[battle.activeUid] = { ...emptyStatus(), strength: 2, weak: 1 };

    const preview = previewCardPlay(run, inst)!;
    expect(preview.baseDamage).toBe(12);
    expect(preview.damagePerHit).toBe(29);
    expect(preview.totalDamage).toBe(29);
    expect(preview.effectiveness).toBe('super');
    expect(preview.statusBonuses).toEqual(
      expect.arrayContaining([
        '+4 vs Burn',
        '+2 Strength',
        'Weak ×0.75',
        'Vulnerable ×1.5',
        'Super effective ×1.5',
        'Same type ×1.25',
      ]),
    );

    const result = playCard(run, 0);
    const damage = enemyDamageEvents(result.events);
    expect(damage).toHaveLength(1);
    expect(damage[0].amount).toBe(29);

    // Without Burn the bonusVsStatus is inactive.
    const fresh = setup({ speciesId: 'thistleback', cardId: 'blaze_rush' });
    const noBurn = previewCardPlay(fresh.run, fresh.inst)!;
    expect(noBurn.baseDamage).toBe(8);
    expect(noBurn.statusBonuses).not.toContain('+4 vs Burn');

    // Fire into Water is resisted: 7 x 1.25 (same type) x 0.75 = 6.5625 -> 6.
    const resisted = setup({ speciesId: 'bubblefin', cardId: 'ember_pounce' });
    const resistedPreview = previewCardPlay(resisted.run, resisted.inst)!;
    expect(resistedPreview.effectiveness).toBe('resisted');
    expect(resistedPreview.totalDamage).toBe(6);
    expect(resistedPreview.statusBonuses).toContain('Resisted ×0.75');
    expect(resistedPreview.lines).toContain('Resisted (×0.75)');
  });

  it('folds Keen Fang, element relics, and upgraded numbers into the preview', () => {
    const { run, inst } = setup({
      speciesId: 'thistleback',
      cardId: 'ember_pounce',
      upgraded: true,
      relics: ['keen_fang', 'ember_charm'],
    });
    run.battle!.attacksPlayed = 0;
    const enemy = run.battle!.enemies[0];
    enemy.hp = enemy.maxHp;

    // 10 upgraded base + 4 Keen Fang + 2 Fire relic = 16; super x1.5 x same type x1.25 = 30.
    const preview = previewCardPlay(run, inst)!;
    expect(preview.damagePerHit).toBe(30);
    expect(preview.statusBonuses).toEqual(
      expect.arrayContaining(['+2 Fire relic', '+4 Keen Fang first attack', 'Super effective ×1.5', 'Same type ×1.25']),
    );

    const result = playCard(run, 0);
    expect(enemyDamageEvents(result.events)[0].amount).toBe(30);

    // Keen Fang only applies to the first attack card of the battle.
    const second = setup({
      speciesId: 'thistleback',
      cardId: 'ember_pounce',
      relics: ['keen_fang'],
    });
    second.run.battle!.attacksPlayed = 1;
    const secondPreview = previewCardPlay(second.run, second.inst)!;
    // 7 base x 1.25 same type x 1.5 super = 13.125 -> 13.
    expect(secondPreview.damagePerHit).toBe(13);
    expect(secondPreview.statusBonuses).not.toContain('+4 Keen Fang first attack');
  });

  it('shows the same-type bonus and off-type penalty for the active wildkin', () => {
    // Ripple Jab: 7 Water damage vs Frostlynx (Frost). Water vs Frost is neutral.
    // Emberkit (Fire) is off type: 7 x 0.8 = 5.6 -> 5. Tidepaw (Water) is same type: 7 x 1.25 = 8.75 -> 8.
    const off = setup({ starter: 'emberkit', speciesId: 'frostlynx', cardId: 'ripple_jab' });
    const offPreview = previewCardPlay(off.run, off.inst)!;
    expect(offPreview.effectiveness).toBe('neutral');
    expect(offPreview.typeMatch).toBe('off');
    expect(offPreview.damagePerHit).toBe(5);
    expect(offPreview.totalDamage).toBe(5);
    expect(offPreview.statusBonuses).toContain('Off type ×0.8');
    expect(offPreview.lines).toContain('Off-type move (×0.8)');
    const offResult = playCard(off.run, 0);
    expect(enemyDamageEvents(offResult.events)[0].amount).toBe(5);

    const same = setup({ starter: 'tidepaw', speciesId: 'frostlynx', cardId: 'ripple_jab' });
    const samePreview = previewCardPlay(same.run, same.inst)!;
    expect(samePreview.typeMatch).toBe('same');
    expect(samePreview.damagePerHit).toBe(8);
    expect(samePreview.totalDamage).toBe(8);
    expect(samePreview.statusBonuses).toContain('Same type ×1.25');
    expect(samePreview.lines).toContain('Same-type move (×1.25)');
    const sameResult = playCard(same.run, 0);
    expect(enemyDamageEvents(sameResult.events)[0].amount).toBe(8);
    expect(samePreview.totalDamage!).toBeGreaterThan(offPreview.totalDamage!);
  });

  it('shows per-hit and total damage for multi-hit cards and accounts for enemy Block', () => {
    // Static Nip: Voltfin (Electric) same type, 4 x 1.25 = 5 per hit, x 2 = 10. Enemy has 5 Block -> 5 blocked, 5 HP damage.
    const { run, inst } = setup({ speciesId: 'cindercub', cardId: 'static_nip', starter: 'voltfin' });
    const enemy = run.battle!.enemies[0];
    enemy.hp = enemy.maxHp;
    enemy.block = 5;

    const preview = previewCardPlay(run, inst)!;
    expect(preview.hits).toBe(2);
    expect(preview.damagePerHit).toBe(5);
    expect(preview.totalDamage).toBe(10);
    expect(preview.blocked).toBe(5);
    expect(preview.hpDamage).toBe(5);
    expect(preview.lethal).toBe(false);
    expect(preview.lines).toEqual(expect.arrayContaining(['Deal 5 × 2 = 10 damage', 'Enemy Block absorbs 5: 5 HP damage']));

    const result = playCard(run, 0);
    const damage = enemyDamageEvents(result.events);
    expect(damage.reduce((sum, event) => sum + event.amount, 0)).toBe(5);
    expect(damage.reduce((sum, event) => sum + event.blocked, 0)).toBe(5);
    expect(result.run.battle!.enemies[0].hp).toBe(enemy.hp - 5);
  });

  it('marks lethal only when direct damage kills through enemy Block, and skips later effects', () => {
    // Lethal with Block: 8 total, 5 Block, enemy at 3 HP -> lethal.
    const blockedLethal = setup({ speciesId: 'cindercub', cardId: 'static_nip', starter: 'voltfin' });
    blockedLethal.run.battle!.enemies[0].hp = 3;
    blockedLethal.run.battle!.enemies[0].block = 5;
    const blockedPreview = previewCardPlay(blockedLethal.run, blockedLethal.inst)!;
    expect(blockedPreview.hpDamage).toBe(3);
    expect(blockedPreview.lethal).toBe(true);
    expect(blockedPreview.lines).toContain('Lethal — defeats Cindercub');

    const result = playCard(blockedLethal.run, 0);
    expect(result.events.some((event) => event.type === 'victory' && event.reason === 'defeat')).toBe(true);
    expect(result.run.battle!.enemies[0].hp).toBe(0);

    // Not lethal when Block prevents the kill: 10 total, 7 Block, 5 HP -> 3 HP damage.
    const survives = setup({ speciesId: 'cindercub', cardId: 'static_nip', starter: 'voltfin' });
    survives.run.battle!.enemies[0].hp = 5;
    survives.run.battle!.enemies[0].block = 7;
    const survivePreview = previewCardPlay(survives.run, survives.inst)!;
    expect(survivePreview.hpDamage).toBe(3);
    expect(survivePreview.lethal).toBe(false);
    expect(survivePreview.lines.some((line) => line.startsWith('Lethal'))).toBe(false);

    // A lethal hit ends the card before applying statuses or later effects.
    const earlyExit = setup({ speciesId: 'cindercub', cardId: 'blaze_rush' });
    earlyExit.run.battle!.enemies[0].hp = 1;
    earlyExit.run.battle!.enemies[0].block = 0;
    const earlyPreview = previewCardPlay(earlyExit.run, earlyExit.inst)!;
    expect(earlyPreview.lethal).toBe(true);
    expect(earlyPreview.applyEnemy).toBeUndefined();
    expect(earlyPreview.lines.some((line) => line.startsWith('Apply'))).toBe(false);
  });
});

describe('live card preview: real Block, heal, resources, and switching', () => {
  it('shows real Block and capped healing and matches playCard()', () => {
    // Shell Guard: 5 Block, Heal 2. Active is missing 1 HP, so real heal is 1.
    const { run, inst } = setup({ cardId: 'shell_guard' });
    const battle = run.battle!;
    const active = run.party.find((m) => m.uid === battle.activeUid)!;
    active.hp = active.maxHp - 1;

    const preview = previewCardPlay(run, inst)!;
    expect(preview.block).toBe(5);
    expect(preview.healRaw).toBe(2);
    expect(preview.heal).toBe(1);
    expect(preview.lines).toEqual(expect.arrayContaining(['Gain 5 Block', 'Heal 1 HP']));

    const result = playCard(run, 0);
    const healed = result.run.party.find((m) => m.uid === battle.activeUid)!;
    expect(healed.hp).toBe(active.maxHp);
    expect(result.run.battle!.partyStatus[battle.activeUid].block).toBe(5);
    expect(result.events).toEqual(
      expect.arrayContaining([
        { type: 'block', target: 'player', amount: 5 },
        { type: 'heal', target: 'player', amount: 1 },
      ]),
    );

    // At full HP the real heal is 0 and no heal event fires.
    const full = setup({ cardId: 'shell_guard' });
    const fullPreview = previewCardPlay(full.run, full.inst)!;
    expect(fullPreview.heal).toBe(0);
    expect(fullPreview.lines).toContain('Heal 0 HP (already at full HP)');
    const fullResult = playCard(full.run, 0);
    expect(fullResult.events.some((event) => event.type === 'heal')).toBe(false);
  });

  it('adds Swap Bell Block to switch cards and targets the incoming wildkin', () => {
    const { run, inst } = setup({
      cardId: 'tag_out',
      relics: ['swap_bell'],
      extraParty: [{ uid: 'm-second', speciesId: 'tidepaw', hp: 50, maxHp: 60 }],
    });
    const battle = run.battle!;
    const preview = previewCardPlay(run, inst)!;

    expect(preview.switchTo).toEqual({ uid: 'm-second', name: 'Tidepaw' });
    expect(preview.blockFromCard).toBe(4);
    expect(preview.blockFromRelic).toBe(5);
    expect(preview.block).toBe(9);
    expect(preview.blockRecipient).toBe('Tidepaw');
    expect(preview.lines).toEqual(
      expect.arrayContaining(['Switch to Tidepaw', 'Gain 9 Block (4 card + 5 Swap Bell)']),
    );

    const result = playCard(run, 0);
    expect(result.run.battle!.activeUid).toBe('m-second');
    expect(result.run.battle!.partyStatus['m-second'].block).toBe(9);
    expect(result.run.battle!.partyStatus[battle.activeUid].block).toBe(0);
  });

  it('shows real energy gain, self HP loss, and real draw counts', () => {
    // Overcharge: gain 2 Energy, gain 1 Strength, lose 4 HP (minimum 1 HP left).
    const over = setup({ cardId: 'overcharge', starter: 'sparkit' });
    const overBattle = over.run.battle!;
    const overActive = over.run.party.find((m) => m.uid === overBattle.activeUid)!;
    overActive.hp = 3;
    overBattle.energy = 1;

    const overPreview = previewCardPlay(over.run, over.inst)!;
    expect(overPreview.cost).toBe(0);
    expect(overPreview.energyGain).toBe(2);
    expect(overPreview.loseHp).toBe(2);
    expect(overPreview.applySelf).toEqual({ strength: 1 });
    expect(overPreview.lines).toEqual(expect.arrayContaining(['Gain 2 Energy', 'Gain 1 Strength', 'Lose 2 HP']));

    const overResult = playCard(over.run, 0);
    const afterActive = overResult.run.party.find((m) => m.uid === overBattle.activeUid)!;
    expect(afterActive.hp).toBe(1);
    expect(overResult.run.battle!.energy).toBe(3);
    expect(overResult.run.battle!.partyStatus[overBattle.activeUid].strength).toBe(1);

    // Deep Breath: heal 5 and draw 1; only 1 card is available to draw.
    const deep = setup({ cardId: 'deep_breath' });
    const deepBattle = deep.run.battle!;
    const deepActive = deep.run.party.find((m) => m.uid === deepBattle.activeUid)!;
    deepActive.hp = deepActive.maxHp - 3;
    deepBattle.drawPile = [{ uid: 'drawn-card', cardId: 'cinder_guard', upgraded: false }];

    const deepPreview = previewCardPlay(deep.run, deep.inst)!;
    expect(deepPreview.heal).toBe(3);
    expect(deepPreview.drawRequested).toBe(1);
    expect(deepPreview.draw).toBe(1);
    expect(deepPreview.lines).toEqual(expect.arrayContaining(['Heal 3 HP', 'Draw 1 card']));

    const deepResult = playCard(deep.run, 0);
    expect(deepResult.run.battle!.hand.map((card) => card.uid)).toEqual(['drawn-card']);
    expect(deepResult.run.party.find((m) => m.uid === deepBattle.activeUid)!.hp).toBe(deepActive.maxHp);

    // With no draw or discard cards left, the preview reports a real draw of 0.
    const emptyDraw = setup({ cardId: 'deep_breath' });
    const emptyPreview = previewCardPlay(emptyDraw.run, emptyDraw.inst)!;
    expect(emptyPreview.draw).toBe(0);
    expect(emptyPreview.lines).toContain('No cards left to draw');
    expect(playCard(emptyDraw.run, 0).events.some((event) => event.type === 'draw')).toBe(false);
  });

  it('shows Burn relic bonus in applied statuses', () => {
    // Blaze Rush applies no Burn itself; use Flicker Step (switch, 2 Burn, 6 Block)
    // with Slow Ember (+2 Burn), and the next living partner switches in.
    const run = createRun('emberkit', { seed: 42 });
    run.relics = ['slow_ember'];
    run.party.push({ uid: 'm-second', speciesId: 'tidepaw', hp: 50, maxHp: 60 });
    run.battle = createBattle(run, [buildEnemy('wild', 0, 'cindercub')], 'n-0-0');
    run.phase = 'battle';
    const flicker: CardInstance = { uid: 'flicker', cardId: 'flicker_step', upgraded: false };
    run.battle.hand = [flicker];
    run.battle.energy = 3;

    const preview = previewCardPlay(run, flicker)!;
    expect(preview.applyEnemy).toEqual({ burn: 4 });
    expect(preview.block).toBe(6);
    expect(preview.blockRecipient).toBe('Tidepaw');
    expect(preview.lines).toContain('Apply 4 Burn');

    const result = playCard(run, 0);
    expect(result.run.battle!.enemies[0].burn).toBe(4);
    expect(result.run.battle!.partyStatus['m-second'].block).toBe(6);
  });
});

describe('live card preview: capture', () => {
  it('reports catch readiness, threshold, and real destination (party vs reserve)', () => {
    const partyCatch = setup({ cardId: 'capture_orb' });
    partyCatch.run.battle!.enemies[0].hp = 5;
    const partyPreview = previewCardPlay(partyCatch.run, partyCatch.inst)!;
    expect(partyPreview.capture).toEqual({
      canCatch: true,
      thresholdHp: getCaptureThresholdHp(partyCatch.run.battle!.enemies[0].maxHp),
      wild: true,
      destination: 'party',
      destinationLabel: 'Your party',
    });
    expect(partyPreview.lethal).toBe(false);
    expect(partyPreview.lines[0]).toContain('Catch Cindercub!');

    // Full party of 3 sends the caught wildkin to the reserve.
    const reserveCatch = setup({
      cardId: 'capture_orb',
      upgraded: true,
      extraParty: [
        { uid: 'm-2', speciesId: 'tidepaw', hp: 40, maxHp: 60 },
        { uid: 'm-3', speciesId: 'mossling', hp: 40, maxHp: 54 },
      ],
    });
    reserveCatch.run.battle!.enemies[0].hp = 5;
    const reservePreview = previewCardPlay(reserveCatch.run, reserveCatch.inst)!;
    expect(reservePreview.cost).toBe(0);
    expect(reservePreview.capture?.destination).toBe('reserve');
    expect(reservePreview.capture?.destinationLabel).toBe('Your reserve (party is full)');
    expect(reservePreview.lines.some((line) => line.includes('reserve'))).toBe(true);

    const played = playCard(reserveCatch.run, 0);
    expect(played.events.some((event) => event.type === 'capture' && event.success)).toBe(true);
  });

  it('reports when a wildkin is too healthy or cannot be caught at all', () => {
    const healthy = setup({ cardId: 'capture_orb' });
    const healthyPreview = previewCardPlay(healthy.run, healthy.inst)!;
    const threshold = getCaptureThresholdHp(healthy.run.battle!.enemies[0].maxHp);
    expect(healthyPreview.capture?.canCatch).toBe(false);
    expect(healthyPreview.capture?.thresholdHp).toBe(threshold);
    expect(healthyPreview.lines[0]).toContain(`${threshold} HP or less`);

    const elite = setup({ cardId: 'capture_orb', kind: 'elite', speciesId: 'magmaw' });
    elite.run.battle!.enemies[0].hp = 1;
    const elitePreview = previewCardPlay(elite.run, elite.inst)!;
    expect(elitePreview.capture?.wild).toBe(false);
    expect(elitePreview.capture?.canCatch).toBe(false);
    expect(elitePreview.lines[0]).toBe('Trainer partners and wardens cannot be caught');
  });

  it('returns null without an active battle', () => {
    const run = createRun('emberkit', { seed: 42 });
    const inst: CardInstance = { uid: 'x', cardId: 'ember_pounce', upgraded: false };
    expect(previewCardPlay(run, inst)).toBeNull();
  });
});

describe('upcoming enemy intents', () => {
  it('lists the next two moves in pattern order and wraps around', () => {
    const enemy = buildEnemy('wild', 0, 'cindercub');
    const def = getMonsterDef(enemy.speciesId);
    const activeDef = getMonsterDef('emberkit');
    const status = emptyStatus();
    const len = def.movePattern.length;

    enemy.patternIndex = 0;
    expect(getUpcomingMoves(enemy, 2).map((move) => move.id)).toEqual([def.movePattern[1], def.movePattern[2]]);
    // Reading upcoming moves never advances or mutates the enemy.
    expect(enemy.patternIndex).toBe(0);

    enemy.patternIndex = len - 1;
    const wrapped = getUpcomingMoves(enemy, 2);
    expect(wrapped.map((move) => move.id)).toEqual([def.movePattern[0], def.movePattern[1 % len]]);

    const upcoming = getUpcomingEnemyIntents(enemy, activeDef, status, 2);
    expect(upcoming).toHaveLength(2);
    expect(upcoming[0]).toEqual(getEnemyIntent({ ...enemy, patternIndex: 0 }, activeDef, status));
    expect(upcoming[1]).toEqual(getEnemyIntent({ ...enemy, patternIndex: 1 % len }, activeDef, status));

    expect(getUpcomingMoves(enemy, 0)).toEqual([]);
    expect(getUpcomingEnemyIntents(enemy, activeDef, status, 0)).toEqual([]);
  });

  it('keeps enemy strength and defender status modifiers in upcoming intents', () => {
    // Emberkit pattern: Ember Nip (attack), Cinder Curl (block), Hearth Pounce, Flare Tail.
    const enemy = { ...buildEnemy('wild', 4, 'emberkit'), strength: 2, patternIndex: 0 };
    const activeDef = getMonsterDef('tidepaw');
    const status = { ...emptyStatus(), vulnerable: 1 };
    const upcoming = getUpcomingEnemyIntents(enemy, activeDef, status, 2);
    expect(upcoming.map((intent) => intent.moveId)).toEqual(['emberkit_curl', 'emberkit_pounce']);
    expect(upcoming[0].isAttack).toBe(false);
    expect(upcoming[0].block).toBeGreaterThan(0);
    expect(upcoming[1].isAttack).toBe(true);
    expect(upcoming[1].damagePerHit).toBeGreaterThan(0);
  });
});

describe('card grouping for pile and deck viewers', () => {
  const cards: CardInstance[] = [
    { uid: 'b1', cardId: 'ember_pounce', upgraded: false },
    { uid: 'g1', cardId: 'cinder_guard', upgraded: false },
    { uid: 'b2', cardId: 'ember_pounce', upgraded: false },
    { uid: 'u1', cardId: 'ember_pounce', upgraded: true },
    { uid: 'g2', cardId: 'cinder_guard', upgraded: false },
    { uid: 'a1', cardId: 'capture_orb', upgraded: false },
  ];

  it('groups identical copies by card id and upgrade state', () => {
    const grouped = groupCardInstances(cards);
    expect(grouped).toHaveLength(4);
    const basePounce = grouped.find((group) => group.key === 'ember_pounce:base')!;
    const upgradedPounce = grouped.find((group) => group.key === 'ember_pounce:up')!;
    expect(basePounce.count).toBe(2);
    expect(basePounce.uids).toEqual(['b1', 'b2']);
    expect(upgradedPounce.count).toBe(1);
    expect(upgradedPounce.uids).toEqual(['u1']);
    expect(grouped.find((group) => group.key === 'cinder_guard:base')?.count).toBe(2);
  });

  it('sorts by cost, name, and base before upgraded independent of input order', () => {
    const forward = groupCardsForDisplay(cards);
    const reversed = groupCardsForDisplay([...cards].reverse());
    expect(reversed.map((group) => group.key)).toEqual(forward.map((group) => group.key));
    // Capture Orb (cost 0) first, then cost-1 cards by name: Cinder Guard, Ember Pounce base, Ember Pounce+.
    expect(forward.map((group) => group.key)).toEqual([
      'capture_orb:base',
      'cinder_guard:base',
      'ember_pounce:base',
      'ember_pounce:up',
    ]);
  });
});
