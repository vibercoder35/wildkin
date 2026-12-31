import { describe, expect, it } from 'vitest';
import { getGauntletRewardWording } from '../src/components/RewardScreen';
import { MONSTERS } from '../src/data/monsters';
import { GAUNTLET_BETWEEN_HEAL_PERCENT, getGauntletOrder } from '../src/game/gauntlet';
import { chooseRewardCard, chooseRewardRelic, continueFromVictory, createRun, leaveReward, playCardAction } from '../src/game/run';
import { createDefaultMeta } from '../src/game/save';
import type { CardInstance, CombatEvent, RunState } from '../src/game/types';
import { settleRunAction } from '../src/game/useGame';

function makeHandCard(cardId = 'ember_pounce'): CardInstance {
  return { uid: 'polish-test-card', cardId, upgraded: false };
}

/** Win a gauntlet battle in one card play, then open its reward screen. */
function openGauntletReward(run: RunState): RunState {
  const next = structuredClone(run);
  const battle = next.battle!;
  const enemy = battle.enemies[0];
  enemy.hp = 1;
  enemy.block = 0;
  enemy.burn = 0;
  enemy.weak = 0;
  enemy.vulnerable = 0;
  enemy.strength = 0;
  enemy.enraged = true;
  battle.energy = 99;
  battle.hand = [makeHandCard('ember_pounce')];
  const won = playCardAction(next, 0).run;
  return continueFromVictory(won).run;
}

function leaveGauntletReward(run: RunState): RunState {
  let next = chooseRewardCard(run, null).run;
  if (next.reward?.relicChoiceMade === false) next = chooseRewardRelic(next, null).run;
  return leaveReward(next).run;
}

describe('run action settlement order', () => {
  it('keeps the final action stats in the run and climb log recap before finalizing', () => {
    const run = createRun('emberkit', { seed: 7 });
    run.phase = 'lost';
    run.battle = null;
    run.endedAt = 1_700_000_000_000;
    const fatalHit: CombatEvent = {
      type: 'damage',
      target: 'player',
      amount: 9,
      blocked: 0,
      effectiveness: 'neutral',
      source: 'attack',
      label: 'Crag Slam',
    };
    const events: CombatEvent[] = [fatalHit];

    const settled = settleRunAction(createDefaultMeta(), { run, events });

    expect(settled.run?.resultRecorded).toBe(true);
    expect(settled.run?.stats?.damageTaken).toBe(9);
    expect(settled.run?.stats?.biggestHitTaken).toEqual({ amount: 9, source: 'Crag Slam' });
    expect(settled.meta.runHistory).toHaveLength(1);
    expect(settled.meta.runHistory[0].recap?.stats?.damageTaken).toBe(9);
    expect(settled.meta.runHistory[0].recap?.stats?.biggestHitTaken).toEqual({ amount: 9, source: 'Crag Slam' });

    // Settling the already-finalized run again does not finalize it twice.
    const again = settleRunAction(settled.meta, { run: settled.run, events: [] });
    expect(again.run?.resultRecorded).toBe(true);
    expect(again.meta.runsPlayed).toBe(settled.meta.runsPlayed);
    expect(again.meta.runHistory).toHaveLength(1);
  });

  it('still applies final-action damage before finalizing a won climb', () => {
    const run = createRun('emberkit', { seed: 11 });
    run.phase = 'won';
    run.battle = null;
    run.endedAt = 1_700_000_100_000;
    const events: CombatEvent[] = [
      { type: 'damage', target: 'enemy', amount: 12, blocked: 0, effectiveness: 'super', source: 'attack' },
    ];

    const settled = settleRunAction(createDefaultMeta(), { run, events });

    expect(settled.run?.resultRecorded).toBe(true);
    expect(settled.run?.stats?.damageDealt).toBe(12);
    expect(settled.meta.runHistory[0].recap?.stats?.damageDealt).toBe(12);
    expect(settled.meta.runsWon).toBe(1);
  });
});

describe('Gauntlet reward wording', () => {
  it('uses gauntlet wording between rounds 1 and 2 and names the next Warden', () => {
    const seed = 4242;
    const run = createRun('emberkit', { gauntlet: true, seed });
    const wording = getGauntletRewardWording(run);
    const nextWarden = MONSTERS[getGauntletOrder(seed)[1]].name;

    expect(wording).not.toBeNull();
    expect(wording).toMatchObject({
      round: 1,
      total: 3,
      final: false,
      kicker: 'Warden Gauntlet · Round 1/3',
      buttonLabel: 'Next Warden',
      nextWardenName: nextWarden,
    });
    expect(wording?.title).toContain(MONSTERS[getGauntletOrder(seed)[0]].name);
    expect(wording?.healNote).toContain(`${Math.round(GAUNTLET_BETWEEN_HEAL_PERCENT * 100)}% max HP`);
    expect(wording?.healNote).toContain('Round 2 of 3');
    expect(wording?.healNote).toContain(nextWarden);
  });

  it('shows final-round wording after the third Warden', () => {
    let run = createRun('emberkit', { gauntlet: true, seed: 99 });
    run = openGauntletReward(run);
    expect(getGauntletRewardWording(run)?.buttonLabel).toBe('Next Warden');
    run = leaveGauntletReward(run);
    run = openGauntletReward(run);
    run = leaveGauntletReward(run);
    run = openGauntletReward(run);

    const wording = getGauntletRewardWording(run);
    expect(wording).toMatchObject({
      round: 3,
      total: 3,
      final: true,
      kicker: 'Warden Gauntlet · Round 3/3',
      title: 'The Gauntlet Is Cleared',
      buttonLabel: 'See your results',
    });
    expect(wording?.healNote).toContain('All three Wardens are defeated');
  });

  it('returns null for a normal Spire reward', () => {
    expect(getGauntletRewardWording(createRun('emberkit', { seed: 5 }))).toBeNull();
  });
});
