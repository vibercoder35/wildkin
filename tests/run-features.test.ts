import { describe, expect, it } from 'vitest';
import { RELIC_IDS } from '../src/data/relics';
import {
  GATEKEEPER_SCALE_ROW_OFFSET,
  getGatekeeperSpecies,
  getGatekeeperTrainerName,
} from '../src/game/gatekeeper';
import { getMapBossSpecies } from '../src/game/map';
import { oathExtraWardenTrait, oathStartPactId } from '../src/game/oath';
import { partyRewardInfo } from '../src/game/partyRewards';
import {
  chooseRewardCard,
  chooseRewardRelic,
  continueFromVictory,
  createRun,
  leaveReward,
  playCardAction,
  selectNode,
} from '../src/game/run';
import { isValidRun, migrateRun } from '../src/game/save';
import type { MapNode, NodeType, RunState } from '../src/game/types';

/* ----------------------------- Helpers ---------------------------- */

function findNode(run: RunState, type: NodeType): MapNode {
  const node = Object.values(run.map.nodes).find((item) => item.type === type);
  if (!node) throw new Error(`No ${type} node on the map`);
  return node;
}

/** A valid path from a floor-1 node to `endId` (inclusive) along map edges. */
function pathFromStart(run: RunState, endId: string): string[] {
  const queue: string[] = run.map.rows[0].map((n) => n.id);
  const parent = new Map<string, string | null>(queue.map((id) => [id, null]));
  for (let head = 0; head < queue.length; head += 1) {
    const id = queue[head];
    if (id === endId) break;
    for (const nextId of run.map.nodes[id].next) {
      if (parent.has(nextId)) continue;
      parent.set(nextId, id);
      queue.push(nextId);
    }
  }
  const path: string[] = [];
  let cursor: string | null = endId;
  while (cursor !== null) {
    path.push(cursor);
    cursor = parent.get(cursor) ?? null;
  }
  path.reverse();
  if (path[0] !== endId && !run.map.rows[0].some((n) => n.id === path[0])) {
    throw new Error(`No map path reaches ${endId}`);
  }
  return path;
}

/** Put a run on the map right before `node` so selectNode can enter it. */
function readyBefore(run: RunState, node: MapNode): RunState {
  const prevId = node.prev[0];
  if (!prevId) throw new Error(`Node ${node.id} has no predecessor`);
  const next = structuredClone(run);
  next.phase = 'map';
  next.currentNodeId = null;
  next.path = pathFromStart(run, prevId);
  return next;
}

function enterNode(run: RunState, type: NodeType): { run: RunState; node: MapNode } {
  const node = findNode(run, type);
  const entered = selectNode(readyBefore(run, node), node.id).run;
  return { run: entered, node };
}

/** Force the current battle to a win and grant its rewards. */
function winBattle(run: RunState): RunState {
  const next = structuredClone(run);
  const battle = next.battle!;
  battle.phase = 'won';
  for (const enemy of battle.enemies) enemy.hp = 0;
  const won = playCardAction(next, 0).run;
  if (won.phase === 'victory') return continueFromVictory(won).run;
  return won;
}

/* --------------------------- Card choices ------------------------- */

describe('party-weighted card rewards', () => {
  it('always offers at least one card that fits the party', () => {
    for (let seed = 1; seed <= 20; seed += 1) {
      const base = createRun('emberkit', { seed });
      const entered = selectNode(base, base.map.rows[0][0].id).run;
      const rewardRun = winBattle(entered);
      const choices = rewardRun.reward!.cardChoices;
      expect(choices).toHaveLength(3);
      expect(choices.some((id) => partyRewardInfo(rewardRun, id).relevant), `seed ${seed}`).toBe(true);
      expect(new Set(choices).size).toBe(choices.length);
    }
  });

  it('still guarantees a relevant card in a two-choice Oath VI draft', () => {
    const base = createRun('tidepaw', { seed: 12, oath: 6 });
    const entered = selectNode(base, base.map.rows[0][0].id).run;
    const rewardRun = winBattle(entered);
    const choices = rewardRun.reward!.cardChoices;
    expect(choices).toHaveLength(2);
    expect(choices.some((id) => partyRewardInfo(rewardRun, id).relevant)).toBe(true);
  });

  it('adds one choice for Wide Satchel, Daily Bright Picks, and stacks with Oath VI', () => {
    const base = createRun('emberkit', { seed: 7 });
    const entered = selectNode(base, base.map.rows[0][0].id).run;

    const withSatchel = structuredClone(entered);
    withSatchel.relics.push('wide_satchel');
    expect(winBattle(withSatchel).reward!.cardChoices).toHaveLength(4);

    const withDaily = structuredClone(entered);
    withDaily.dailyRuleId = 'bright_picks';
    expect(winBattle(withDaily).reward!.cardChoices).toHaveLength(4);

    const both = structuredClone(withSatchel);
    both.dailyRuleId = 'bright_picks';
    expect(winBattle(both).reward!.cardChoices).toHaveLength(5);

    const oathSix = createRun('emberkit', { seed: 7, oath: 6 });
    const enteredSix = selectNode(oathSix, oathSix.map.rows[0][0].id).run;
    const sixWithSatchel = structuredClone(enteredSix);
    sixWithSatchel.relics.push('wide_satchel');
    expect(winBattle(sixWithSatchel).reward!.cardChoices).toHaveLength(3);
  });
});

/* ------------------------ Gatekeeper and boss --------------------- */

describe('gatekeeper and item-choice rewards', () => {
  const SEED = 21;

  it('enters a gatekeeper battle against the seed gatekeeper elite', () => {
    const base = createRun('emberkit', { seed: SEED });
    const { run, node } = enterNode(base, 'gatekeeper');
    expect(node.row).toBe(6);
    expect(run.phase).toBe('battle');
    const enemy = run.battle!.enemies[0];
    expect(run.battle!.enemies).toHaveLength(1);
    expect(enemy.kind).toBe('elite');
    expect(enemy.speciesId).toBe(getGatekeeperSpecies(SEED));
    expect(enemy.trainerName).toBe(getGatekeeperTrainerName(SEED, enemy.speciesId));
    expect(enemy.floorRow).toBe(Math.max(0, node.row - GATEKEEPER_SCALE_ROW_OFFSET));
    expect(run.seenSpecies).toContain(enemy.speciesId);
  });

  it('offers three held items from the gatekeeper and requires a pick or skip', () => {
    const base = createRun('emberkit', { seed: SEED });
    const { run } = enterNode(base, 'gatekeeper');
    const rewardRun = winBattle(run);
    const reward = rewardRun.reward!;
    expect(reward.nodeType).toBe('gatekeeper');
    expect(reward.relicId).toBeUndefined();
    expect(reward.relicChoices).toHaveLength(3);
    expect(new Set(reward.relicChoices).size).toBe(3);
    expect(reward.relicChoices!.every((id) => RELIC_IDS.includes(id))).toBe(true);
    expect(reward.relicChoiceMade).toBe(false);
    expect(reward.chosenRelicId).toBeNull();
    expect(reward.cardChoices).toHaveLength(3);

    // Card choice alone does not let the player leave while the item choice is open.
    const afterCard = chooseRewardCard(rewardRun, reward.cardChoices[0]).run;
    expect(afterCard.reward!.cardChoiceMade).toBe(true);
    expect(leaveReward(afterCard).run).toBe(afterCard);

    // Unknown items and repeated picks are rejected.
    const beforePick = afterCard.relics.length;
    expect(chooseRewardRelic(afterCard, 'not_a_relic').run).toBe(afterCard);
    const pickedId = reward.relicChoices![0];
    const picked = chooseRewardRelic(afterCard, pickedId).run;
    expect(picked.reward!.relicChoiceMade).toBe(true);
    expect(picked.reward!.chosenRelicId).toBe(pickedId);
    expect(picked.relics).toContain(pickedId);
    expect(picked.relics.length).toBe(beforePick + 1);
    expect(chooseRewardRelic(picked, reward.relicChoices![1]).run).toBe(picked);

    const left = leaveReward(picked).run;
    expect(left.phase).toBe('map');
    expect(left.reward).toBeNull();
    expect(left.path).toContain(findNode(base, 'gatekeeper').id);
  });

  it('lets the player skip the gatekeeper item and still leave', () => {
    const base = createRun('emberkit', { seed: SEED });
    const { run } = enterNode(base, 'gatekeeper');
    const rewardRun = winBattle(run);
    const reward = rewardRun.reward!;
    const beforeRelics = rewardRun.relics.length;
    const afterCard = chooseRewardCard(rewardRun, reward.cardChoices[0]).run;
    const skipped = chooseRewardRelic(afterCard, null).run;
    expect(skipped.reward!.relicChoiceMade).toBe(true);
    expect(skipped.reward!.chosenRelicId).toBeNull();
    expect(skipped.relics).toHaveLength(beforeRelics);
    const left = leaveReward(skipped).run;
    expect(left.phase).toBe('map');
  });

  it('offers a held-item choice after the Warden and ends the run after leaving', () => {
    const base = createRun('emberkit', { seed: SEED });
    const bossNode = base.map.nodes[base.map.bossId];
    const entered = selectNode(readyBefore(base, bossNode), 'boss').run;
    const rewardRun = winBattle(entered);
    const reward = rewardRun.reward!;
    expect(reward.nodeType).toBe('boss');
    expect(reward.relicChoices).toHaveLength(3);
    expect(reward.relicChoiceMade).toBe(false);
    expect(reward.relicId).toBeUndefined();

    const afterCard = chooseRewardCard(rewardRun, reward.cardChoices[0]).run;
    const picked = chooseRewardRelic(afterCard, reward.relicChoices![2]).run;
    expect(picked.relics).toContain(reward.relicChoices![2]);
    const left = leaveReward(picked).run;
    expect(left.phase).toBe('won');
    expect(left.reward).toBeNull();
  });

  it('gives no held-item choice in the Empty Paws challenge', () => {
    const base = createRun('emberkit', { seed: SEED, challengeId: 'no_relics' });
    const gate = enterNode(base, 'gatekeeper');
    const gateReward = winBattle(gate.run).reward!;
    expect(gateReward.relicChoices).toBeUndefined();
    expect(gateReward.relicId).toBeUndefined();

    const bossNode = base.map.nodes[base.map.bossId];
    const bossEntered = selectNode(readyBefore(base, bossNode), 'boss').run;
    const bossReward = winBattle(bossEntered).reward!;
    expect(bossReward.relicChoices).toBeUndefined();
    expect(bossReward.relicChoiceMade).toBeUndefined();
  });
});

/* -------------------------- Oath run rules ------------------------ */

describe('new Oath run rules', () => {
  const SEED = 33;

  it('Oath VII starts the climb with one deterministic Spire Pact burden', () => {
    const oath7 = createRun('emberkit', { seed: SEED, oath: 7 });
    const expected = oathStartPactId(SEED, 7);
    expect(expected).toBeTruthy();
    expect(oath7.pacts).toEqual([expected]);
    expect(oathStartPactId(SEED, 7)).toBe(expected);

    const oath6 = createRun('emberkit', { seed: SEED, oath: 6 });
    expect(oath6.pacts).toEqual([]);
  });

  it('Oath VIII shrinks shop stock from 3 items and 2 cards to 2 and 1', () => {
    const base = createRun('emberkit', { seed: SEED });
    const shop = enterNode(base, 'shop').run;
    expect(shop.shop!.relicIds).toHaveLength(3);
    expect(shop.shop!.cardIds).toHaveLength(3); // Capture Orb + 2 reward cards

    const oath8Base = createRun('emberkit', { seed: SEED, oath: 8 });
    const oath8Shop = enterNode(oath8Base, 'shop').run;
    expect(oath8Shop.shop!.relicIds).toHaveLength(2);
    expect(oath8Shop.shop!.cardIds).toHaveLength(2); // Capture Orb + 1 reward card
    expect(oath8Shop.shop!.cardIds).toContain('capture_orb');
  });

  it('Oath X gives the Warden a second elite habit; lower ranks do not', () => {
    const base = createRun('emberkit', { seed: SEED, oath: 10 });
    const bossNode = base.map.nodes[base.map.bossId];
    const entered = selectNode(readyBefore(base, bossNode), 'boss').run;
    const warden = entered.battle!.enemies[0];
    const expected = oathExtraWardenTrait(10, SEED, getMapBossSpecies(base.map));
    expect(expected).toBeTruthy();
    expect(warden.extraTraitSpeciesId).toBe(expected);
    expect(warden.extraTraitSpeciesId).not.toBe(warden.speciesId);

    const low = createRun('emberkit', { seed: SEED, oath: 9 });
    const lowBoss = low.map.nodes[low.map.bossId];
    const lowEntered = selectNode(readyBefore(low, lowBoss), 'boss').run;
    expect(lowEntered.battle!.enemies[0].extraTraitSpeciesId).toBeUndefined();
  });
});

/* ---------------------------- Save map ---------------------------- */

describe('save validation of new run fields', () => {
  it('round-trips a pending held-item choice and Oath X Warden through migrateRun', () => {
    const base = createRun('emberkit', { seed: 44, oath: 10 });
    const gate = enterNode(base, 'gatekeeper').run;
    const rewardRun = winBattle(gate);
    const migrated = migrateRun(JSON.parse(JSON.stringify(rewardRun)));
    expect(migrated).not.toBeNull();
    expect(migrated!.reward!.relicChoices).toEqual(rewardRun.reward!.relicChoices);
    expect(migrated!.reward!.relicChoiceMade).toBe(false);
    expect(migrated!.pacts).toEqual(rewardRun.pacts);

    const pickedId = rewardRun.reward!.relicChoices![0];
    const picked = chooseRewardRelic(chooseRewardCard(rewardRun, rewardRun.reward!.cardChoices[0]).run, pickedId).run;
    const migratedPicked = migrateRun(JSON.parse(JSON.stringify(picked)));
    expect(migratedPicked).not.toBeNull();
    expect(isValidRun(migratedPicked)).toBe(true);
    expect(migratedPicked!.reward!.chosenRelicId).toBe(pickedId);
    expect(migratedPicked!.relics).toContain(pickedId);

    const bossNode = base.map.nodes[base.map.bossId];
    const bossRun = selectNode(readyBefore(base, bossNode), 'boss').run;
    const migratedBoss = migrateRun(JSON.parse(JSON.stringify(bossRun)));
    expect(migratedBoss).not.toBeNull();
    expect(migratedBoss!.battle!.enemies[0].extraTraitSpeciesId).toBe(
      bossRun.battle!.enemies[0].extraTraitSpeciesId,
    );
  });
});
