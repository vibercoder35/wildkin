import { describe, expect, it } from 'vitest';
import { CARDS } from '../src/data/cards';
import { EVENTS } from '../src/data/events';
import { getUpgradeVariants } from '../src/game/cardUpgrades';
import { getLandmarkChoices } from '../src/game/landmarks';
import { getAvailableNodes } from '../src/game/map';
import { PACT_IDS, getPactDef } from '../src/game/pacts';
import { isBondableSpecies } from '../src/game/progression';
import { getCardDef, getCardStats } from '../src/game/rules';
import {
  acceptPact,
  chooseEventOption,
  chooseRewardCard,
  continueFromVictory,
  createRun,
  declinePacts,
  forgeRelic,
  getForgeCheck,
  getRestHealPercent,
  getShopPrice,
  leaveEvent,
  leaveLandmark,
  leaveReward,
  playCardAction,
  previewUpgrade,
  resolveLandmarkAction,
  restUpgrade,
  selectNode,
} from '../src/game/run';
import { migrateRun } from '../src/game/save';
import { getActiveStoryLeads } from '../src/game/stories';
import type { NodeType, RunState, ShopStock } from '../src/game/types';
import { BASE_ENERGY, SAVE_VERSION } from '../src/game/types';

/* ----------------------------- Helpers ---------------------------- */

/** Put a fake completed node directly before a real map node of the given type/row. */
function forceAvailableNode(run: RunState, type: NodeType, row: number): string {
  const target = Object.values(run.map.nodes).find((node) => node.row === row);
  if (!target) throw new Error(`No map node on row ${row}`);
  target.type = type;
  const prevId = `test-prev-${row}`;
  run.map.nodes[prevId] = {
    id: prevId,
    type: 'wild',
    row: Math.max(0, row - 1),
    col: 0,
    prev: [],
    next: [target.id],
  };
  run.path = [prevId];
  run.currentNodeId = null;
  run.phase = 'map';
  return target.id;
}

function enterNode(run: RunState, type: NodeType, row: number): { run: RunState; nodeId: string } {
  const nodeId = forceAvailableNode(run, type, row);
  return { run: selectNode(run, nodeId).run, nodeId };
}

function strikeWinningBlowWithEvents(run: RunState) {
  const battle = run.battle;
  if (!battle) throw new Error('Expected a battle');
  battle.phase = 'player';
  // Defeat any packmates so the single finishing blow ends the whole battle.
  battle.enemies.forEach((enemy, index) => {
    enemy.hp = index === 0 ? 1 : 0;
    enemy.block = 0;
  });
  battle.targetIndex = 0;
  battle.energy = 3;
  battle.hand = [{ uid: 'test-lethal', cardId: 'ember_pounce', upgraded: false }];
  return playCardAction(run, 0);
}

function strikeWinningBlow(run: RunState): RunState {
  const result = strikeWinningBlowWithEvents(run).run;
  expect(result.battle?.phase).toBe('won');
  return result;
}

function makeShopRun(relics: string[]): RunState {
  const run = createRun('emberkit', { seed: 314 });
  run.phase = 'shop';
  run.currentNodeId = null;
  run.relics = [...relics];
  const shop: ShopStock = {
    nodeId: 'test-shop',
    relicIds: [],
    cardIds: [],
    soldRelics: [],
    soldCards: [],
    removeCost: 50,
    removeUsed: false,
  };
  run.shop = shop;
  return run;
}

function winOneBattle(seed: number, battlesWonBefore = 0): RunState {
  const run = createRun('emberkit', { seed });
  run.battlesWon = battlesWonBefore;
  const entered = enterNode(run, 'wild', 5).run;
  expect(entered.phase).toBe('battle');
  return strikeWinningBlow(entered);
}

/** Win a real row-1 battle so the map path stays valid for save validation. */
function winRealBattle(seed: number, battlesWonBefore = 0): RunState {
  const run = createRun('emberkit', { seed });
  run.battlesWon = battlesWonBefore;
  const node = getAvailableNodes(run).find((item) => item.type === 'wild')!;
  const entered = selectNode(run, node.id).run;
  expect(entered.phase).toBe('battle');
  return strikeWinningBlow(entered);
}

/* -------------------------- Victory screen ------------------------ */

describe('victory screen flow', () => {
  it('pauses on victory before the reward draft and keeps battle data', () => {
    const won = winOneBattle(321);
    expect(won.phase).toBe('victory');
    expect(won.battle).not.toBeNull();
    expect(won.battle?.phase).toBe('won');
    expect(won.reward?.nodeId).toBe(won.currentNodeId);

    // Pacts are only accepted on the reward draft, not on the win screen.
    expect(acceptPact(won, PACT_IDS[0]).run).toBe(won);

    const reward = continueFromVictory(won).run;
    expect(reward.phase).toBe('reward');
    expect(reward.battle).not.toBeNull();
    expect(reward.reward).toEqual(won.reward);
    expect(continueFromVictory(reward).run).toBe(reward);

    const picked = chooseRewardCard(reward, reward.reward!.cardChoices[0] ?? null).run;
    expect(picked.reward?.cardChoiceMade).toBe(true);
    expect(leaveReward(picked).run.phase).toBe('map');
  });

  it('gives no bond for defeating an elite or Grove Warden', () => {
    for (const [type, row] of [
      ['elite', 5],
      ['boss', 12],
    ] as const) {
      const entered = enterNode(createRun('emberkit', { seed: 321 }), type, row).run;
      expect(entered.phase).toBe('battle');
      const enemyId = entered.battle?.enemies[0].speciesId ?? '';
      expect(isBondableSpecies(enemyId)).toBe(false);
      const res = strikeWinningBlowWithEvents(entered);
      expect(res.run.phase).toBe('victory');
      expect(res.events.some((event) => event.type === 'bond' && event.speciesId === enemyId)).toBe(false);
    }
  });
});

/* ---------------------------- Spire Pacts ------------------------- */

describe('Spire Pact run integration', () => {
  it('offers two pacts on battle 2, accepts one, applies its reward, and resolves the offer', () => {
    const won = winOneBattle(99, 1);
    expect(won.phase).toBe('victory');
    const offer = won.reward?.pactOffer;
    expect(offer).toBeDefined();
    expect(offer?.resolved).toBe(false);
    expect(offer?.ids).toHaveLength(2);
    expect(new Set(offer?.ids).size).toBe(2);
    for (const id of offer?.ids ?? []) expect(PACT_IDS).toContain(id);

    const rewardRun = continueFromVictory(won).run;
    expect(rewardRun.phase).toBe('reward');
    const pactId = offer!.ids[0];
    const def = getPactDef(pactId)!;
    const before = structuredClone(rewardRun);
    const accepted = acceptPact(rewardRun, pactId).run;

    expect(accepted.pacts).toEqual([pactId]);
    expect(accepted.reward?.pactOffer).toMatchObject({ ids: offer!.ids, resolved: true, acceptedId: pactId });
    const gain = accepted.reward?.pactOffer?.gain;
    expect(gain).toBeDefined();
    switch (def.reward.type) {
      case 'grantRelic':
        expect(accepted.relics.length).toBeGreaterThan(before.relics.length);
        expect(accepted.relics).toContain(gain?.relicId);
        break;
      case 'upgradeRandomCards':
        expect(accepted.deck.filter((card) => card.upgraded).length).toBeGreaterThan(
          before.deck.filter((card) => card.upgraded).length,
        );
        expect(gain?.upgradedCardUids).toHaveLength(2);
        for (const uid of gain?.upgradedCardUids ?? []) {
          expect(accepted.deck.find((card) => card.uid === uid)?.upgraded).toBe(true);
        }
        break;
      case 'gold':
        expect(accepted.gold).toBeGreaterThanOrEqual(before.gold + def.reward.amount);
        expect(gain?.amount).toBe(def.reward.amount);
        break;
      case 'maxHpGain':
        for (let i = 0; i < before.party.length; i += 1) {
          expect(accepted.party[i].maxHp).toBeGreaterThanOrEqual(before.party[i].maxHp + def.reward.amount);
        }
        expect(gain?.amount).toBe(def.reward.amount);
        break;
      case 'addRandomCard': {
        expect(accepted.deck.length).toBe(before.deck.length + 1);
        const added = accepted.deck.find((card) => card.uid === gain?.cardUid);
        expect(added).toBeDefined();
        expect(CARDS[added!.cardId].rarity).toBe(def.reward.rarity);
        break;
      }
    }
    expect(acceptPact(accepted, pactId).run).toBe(accepted);

    const picked = chooseRewardCard(accepted, null).run;
    expect(leaveReward(picked).run.phase).toBe('map');
  });

  it('records the exact reward gained for every pact and keeps it in the save', () => {
    for (const pactId of PACT_IDS) {
      const won = winRealBattle(111, 1);
      const rewardRun = continueFromVictory(won).run;
      rewardRun.reward!.pactOffer = { ids: [pactId], resolved: false };
      const before = structuredClone(rewardRun);
      const def = getPactDef(pactId)!;
      const accepted = acceptPact(rewardRun, pactId).run;
      const gain = accepted.reward?.pactOffer?.gain;
      expect(gain).toBeDefined();

      switch (def.reward.type) {
        case 'grantRelic': {
          expect(gain?.relicId).toBeTruthy();
          expect(accepted.relics).toContain(gain?.relicId);
          expect(before.relics).not.toContain(gain?.relicId);
          break;
        }
        case 'upgradeRandomCards': {
          const uids = gain?.upgradedCardUids ?? [];
          expect(uids).toHaveLength(def.reward.count);
          for (const uid of uids) {
            expect(before.deck.find((card) => card.uid === uid)?.upgraded).toBe(false);
            expect(accepted.deck.find((card) => card.uid === uid)?.upgraded).toBe(true);
          }
          break;
        }
        case 'gold':
          expect(gain?.amount).toBe(def.reward.amount);
          expect(accepted.gold).toBe(before.gold + def.reward.amount);
          break;
        case 'maxHpGain':
          expect(gain?.amount).toBe(def.reward.amount);
          break;
        case 'addRandomCard': {
          const added = accepted.deck.find((card) => card.uid === gain?.cardUid);
          expect(added).toBeDefined();
          expect(CARDS[added!.cardId].rarity).toBe(def.reward.rarity);
          expect(accepted.deck.length).toBe(before.deck.length + 1);
          break;
        }
      }

      // The exact reward survives a save round-trip, and older resolved offers still load.
      expect(migrateRun(structuredClone(accepted))).toEqual(accepted);
      const oldSave = structuredClone(accepted);
      delete oldSave.reward!.pactOffer!.gain;
      expect(migrateRun(oldSave)).toEqual(oldSave);
    }

    // Damaged or mismatched reward details are rejected.
    const won = winRealBattle(111, 1);
    const rewardRun = continueFromVictory(won).run;
    rewardRun.reward!.pactOffer = { ids: ['long_shadow'], resolved: false };
    const accepted = acceptPact(rewardRun, 'long_shadow').run;
    const missingCard = structuredClone(accepted);
    missingCard.reward!.pactOffer!.gain = { cardUid: 'missing-card' };
    expect(migrateRun(missingCard)).toBeNull();
    const badAmount = structuredClone(accepted);
    badAmount.reward!.pactOffer!.gain = { amount: -1 };
    expect(migrateRun(badAmount)).toBeNull();
    const gainWithoutAccept = structuredClone(rewardRun);
    gainWithoutAccept.reward!.pactOffer = { ids: ['long_shadow'], resolved: true, gain: { amount: 5 } };
    expect(migrateRun(gainWithoutAccept)).toBeNull();
  });

  it('never offers a pact whose reward cannot be delivered right now', () => {
    const run = createRun('emberkit', { seed: 1234 });
    run.battlesWon = 1;
    run.challengeId = 'no_relics';
    run.pacts = ['closed_lantern', 'long_shadow', 'empty_coffer'];
    // Leave one card unupgraded: Heavy Air needs two cards to upgrade, so it is ineligible too.
    for (const card of run.deck.slice(1)) {
      card.upgraded = true;
      delete card.upgradePath;
    }
    const entered = enterNode(run, 'wild', 5).run;
    const won = strikeWinningBlow(entered);
    // Iron Toll cannot grant a relic under Empty Paws, and Heavy Air cannot upgrade
    // both of its cards, so only Brass Skies remains eligible.
    expect(won.reward?.pactOffer?.ids).toEqual(['brass_skies']);
  });

  it('declines offers, treats unresolved offers as declined on leave, and does not offer on other battles', () => {
    const won = winOneBattle(100, 1);
    const rewardRun = continueFromVictory(won).run;
    const declined = declinePacts(rewardRun).run;
    expect(declined.pacts).toEqual([]);
    expect(declined.reward?.pactOffer).toEqual({ ids: won.reward!.pactOffer!.ids, resolved: true });
    expect(declinePacts(declined).run).toBe(declined);

    const left = leaveReward(chooseRewardCard(rewardRun, null).run).run;
    expect(left.phase).toBe('map');
    expect(left.pacts).toEqual([]);

    // Battle 3 is not a pact battle (offers are after battles 2, 5, 8 and 11).
    const battleThree = winOneBattle(101, 2);
    expect(battleThree.reward?.pactOffer).toBeUndefined();
  });

  it('applies enemy, rest, shop, gold and first-turn Energy burdens in real runs', () => {
    // Enemy strength and HP.
    const baseRun = createRun('emberkit', { seed: 555 });
    const baseNode = getAvailableNodes(baseRun).find((node) => node.type === 'wild')!;
    const baseBattle = selectNode(baseRun, baseNode.id).run.battle!;
    const pactRun = createRun('emberkit', { seed: 555 });
    pactRun.pacts = ['iron_toll', 'brass_skies'];
    const pactBattle = selectNode(pactRun, baseNode.id).run.battle!;
    expect(pactBattle.enemies[0].strength).toBe(baseBattle.enemies[0].strength + 1);
    expect(pactBattle.enemies[0].maxHp).toBeGreaterThan(baseBattle.enemies[0].maxHp);
    expect(Math.abs(pactBattle.enemies[0].maxHp - Math.round(baseBattle.enemies[0].maxHp * 1.15))).toBeLessThanOrEqual(1);

    // Rest heal penalty.
    const restRun = createRun('emberkit', { seed: 555 });
    restRun.phase = 'rest';
    const baseHeal = getRestHealPercent(restRun);
    restRun.pacts = ['heavy_air'];
    expect(getRestHealPercent(restRun)).toBeCloseTo(baseHeal - 0.1);

    // Shop price increase.
    const shopRun = createRun('emberkit', { seed: 555 });
    expect(getShopPrice(shopRun, 100)).toBe(100);
    shopRun.pacts = ['long_shadow'];
    expect(getShopPrice(shopRun, 100)).toBe(120);

    // First-turn Energy penalty only affects turn 1.
    const energyBaseBattle = selectNode(createRun('emberkit', { seed: 555 }), baseNode.id).run.battle!;
    const energyPactRun = createRun('emberkit', { seed: 555 });
    energyPactRun.pacts = ['empty_coffer'];
    const energyPactBattle = selectNode(energyPactRun, baseNode.id).run.battle!;
    expect(energyBaseBattle.energy).toBe(BASE_ENERGY);
    expect(energyPactBattle.energy).toBe(BASE_ENERGY - 1);
    expect(energyPactBattle.maxEnergy).toBe(BASE_ENERGY);

    // Battle gold reduction.
    const goldBase = strikeWinningBlow(
      enterNode(createRun('emberkit', { seed: 556 }), 'wild', 5).run,
    );
    const goldPactSeedRun = createRun('emberkit', { seed: 556 });
    goldPactSeedRun.pacts = ['closed_lantern'];
    const goldPact = strikeWinningBlow(enterNode(goldPactSeedRun, 'wild', 5).run);
    expect(goldPact.reward!.gold).toBeLessThan(goldBase.reward!.gold);
    expect(Math.abs(goldPact.reward!.gold - goldBase.reward!.gold * 0.75)).toBeLessThanOrEqual(1);
  });
});

/* ------------------------------ Forging --------------------------- */

describe('held-item forging integration', () => {
  it('fuses two owned base items once per run and refuses later forges', () => {
    const run = makeShopRun(['ember_charm', 'slow_ember']);
    expect(getForgeCheck(run, 'forge_cinder_crown').ok).toBe(true);
    expect(getForgeCheck(run, 'forge_tidal_bloom').reason).toContain('Missing');

    const forged = forgeRelic(run, 'forge_cinder_crown');
    expect(forged.events.some((event) => event.type === 'relic' && event.relicId === 'cinder_crown')).toBe(true);
    expect(forged.run.relics).toEqual(['cinder_crown']);
    expect(forged.run.forgedRelics).toEqual(['cinder_crown']);
    expect(forged.run.forgeUsed).toBe(true);
    expect(getForgeCheck(forged.run, 'forge_cinder_crown').reason).toBe('Forge already used this run');

    const withSecondRecipe = structuredClone(forged.run);
    withSecondRecipe.relics.push('tide_locket', 'dew_moss');
    expect(getForgeCheck(withSecondRecipe, 'forge_tidal_bloom').reason).toBe('Forge already used this run');
    expect(forgeRelic(withSecondRecipe, 'forge_tidal_bloom').run).toBe(withSecondRecipe);
  });

  it('applies forged item bonus effects on pickup and respects challenges without relics', () => {
    const run = makeShopRun(['hearth_tea', 'heartwood_core']);
    const before = structuredClone(run.party[0]);
    const forged = forgeRelic(run, 'forge_hearth_pearl').run;
    expect(forged.relics).toEqual(['hearth_pearl']);
    expect(forged.party[0].maxHp).toBe(before.maxHp + 14);
    expect(forged.party[0].hp).toBe(Math.min(before.maxHp + 14, before.hp + 14));

    const noRelics = makeShopRun(['ember_charm', 'slow_ember']);
    noRelics.challengeId = 'no_relics';
    expect(getForgeCheck(noRelics, 'forge_cinder_crown')).toEqual({
      ok: false,
      reason: 'Held items are disabled in this challenge',
    });
    expect(forgeRelic(noRelics, 'forge_cinder_crown').run).toBe(noRelics);
  });
});

/* ----------------------------- Landmarks -------------------------- */

describe('map landmark engine flow', () => {
  it('enters a nest, resolves a catch, and returns to the map on continue', () => {
    const entered = enterNode(createRun('emberkit', { seed: 404 }), 'nest', 5);
    expect(entered.run.phase).toBe('landmark');
    const visit = entered.run.landmarkVisit!;
    expect(visit.kind).toBe('nest');
    expect(visit.resolved).toBe(false);
    expect(visit.wildkinOptions?.length ?? 0).toBeGreaterThan(0);

    const speciesId = visit.wildkinOptions![0];
    const choices = getLandmarkChoices(entered.run, visit);
    expect(choices.some((choice) => choice.id === `catch:${speciesId}`)).toBe(true);
    expect(choices.some((choice) => choice.id === 'bond')).toBe(true);
    expect(choices.some((choice) => choice.id === 'gold')).toBe(true);

    const deckBefore = entered.run.deck.length;
    const resolved = resolveLandmarkAction(entered.run, `catch:${speciesId}`);
    expect(resolved.run.phase).toBe('landmark');
    expect(resolved.run.landmarkVisit?.resolved).toBe(true);
    expect(resolved.run.landmarkVisit?.resultText?.length).toBeGreaterThan(0);
    expect(resolved.run.deck.length).toBe(deckBefore + 4);
    expect(
      resolved.run.party.some((member) => member.speciesId === speciesId) ||
        resolved.run.reserve.some((member) => member.speciesId === speciesId),
    ).toBe(true);
    expect(resolved.events.some((event) => event.type === 'bond' && event.speciesId === speciesId)).toBe(true);

    const left = leaveLandmark(resolved.run).run;
    expect(left.phase).toBe('map');
    expect(left.landmarkVisit).toBeNull();
    expect(left.path).toContain(entered.nodeId);
  });

  it('resolves a well and a shrine, and guards unresolved leaves', () => {
    const well = enterNode(createRun('emberkit', { seed: 404 }), 'well', 6);
    expect(well.run.landmarkVisit?.kind).toBe('well');
    expect(leaveLandmark(well.run).run).toBe(well.run);
    const wellChoices = getLandmarkChoices(well.run, well.run.landmarkVisit!);
    expect(wellChoices.map((choice) => choice.id)).toEqual(['gold', 'blood', 'leave']);
    const rested = resolveLandmarkAction(well.run, 'leave').run;
    expect(rested.landmarkVisit?.resolved).toBe(true);
    expect(leaveLandmark(rested).run.phase).toBe('map');

    const shrine = enterNode(createRun('emberkit', { seed: 404 }), 'shrine', 7);
    const base = structuredClone(shrine.run);
    const targetUid = base.deck.find((card) => CARDS[card.cardId].rarity === 'common')!.uid;
    const duplicated = resolveLandmarkAction(base, 'duplicate', targetUid).run;
    expect(duplicated.deck.length).toBe(base.deck.length + 1);
    expect(duplicated.deck[duplicated.deck.length - 1].cardId).toBe(
      base.deck.find((card) => card.uid === targetUid)!.cardId,
    );
    expect(leaveLandmark(duplicated).run.phase).toBe('map');

    const transformBase = structuredClone(shrine.run);
    const oldCard = transformBase.deck.find((card) => card.uid === targetUid)!;
    const oldRarity = CARDS[oldCard.cardId].rarity;
    const transformed = resolveLandmarkAction(transformBase, 'transform', targetUid).run;
    expect(transformed.deck.length).toBe(transformBase.deck.length);
    expect(transformed.landmarkVisit?.rewardCardId).toBeTruthy();
    expect(transformed.deck.find((card) => card.uid === targetUid)?.cardId).toBe(transformed.landmarkVisit?.rewardCardId);
    expect(CARDS[transformed.landmarkVisit!.rewardCardId!].rarity).toBe(oldRarity);
    expect(leaveLandmark(transformed).run.phase).toBe('map');
  });
});

/* ------------------------- Branching upgrades --------------------- */

describe('branching upgrade engine integration', () => {
  it('previews both paths and applies classic or alternative upgrades at a rest site', () => {
    const run = createRun('emberkit', { seed: 606 });
    run.phase = 'rest';
    const card = run.deck.find((item) => !item.upgraded)!;
    const def = getCardDef(card.cardId);
    const preview = previewUpgrade(run, card);
    expect(preview.paths).toHaveLength(2);
    expect(preview.paths[0].path).toBe('a');
    expect(preview.paths[1].path).toBe('b');
    expect(preview.paths[0].label).not.toBe(preview.paths[1].label);
    expect(preview.paths[0].after).toBe(getCardStats(def, true, 'a').text);
    expect(preview.paths[1].after).toBe(getCardStats(def, true, 'b').text);
    expect(preview.paths[1].after).toBe(getUpgradeVariants(def)[1].text);
    expect(previewUpgrade(run, card, 'b').path).toBe('b');
    expect(previewUpgrade(run, card, 'b').after).toBe(preview.paths[1].after);

    const alt = restUpgrade(run, card.uid, 'b').run;
    expect(alt.phase).toBe('map');
    const altCard = alt.deck.find((item) => item.uid === card.uid)!;
    expect(altCard.upgraded).toBe(true);
    expect(altCard.upgradePath).toBe('b');
    expect(getCardStats(def, true, altCard.upgradePath).effects).toEqual(getUpgradeVariants(def)[1].effects);
    expect(getCardStats(def, true, altCard.upgradePath).cost).toBe(getUpgradeVariants(def)[1].cost);

    const classic = restUpgrade(run, card.uid, 'a').run;
    const classicCard = classic.deck.find((item) => item.uid === card.uid)!;
    expect(classicCard.upgraded).toBe(true);
    expect(classicCard.upgradePath).toBeUndefined();
    expect(getCardStats(def, true, classicCard.upgradePath).effects).toEqual(getUpgradeVariants(def)[0].effects);
    expect(restUpgrade(classic, card.uid, 'b').run).toBe(classic);
  });
});

/* ----------------------------- Stories ---------------------------- */

function eventDefFor(run: RunState) {
  return EVENTS.find((event) => event.id === run.eventVisit?.eventId) ?? null;
}

describe('multi-step story event selection', () => {
  it('prioritizes active story leads over unseen starters and standard events', () => {
    const run = createRun('emberkit', { seed: 808 });
    run.eventChoices = { lantern_roots: 'take_lantern' };
    const entered = enterNode(run, 'event', 5).run; // Floor 6 is inside the lead window.
    expect(entered.phase).toBe('event');
    expect(entered.eventVisit?.eventId).toBe('lantern_bridge');
    expect(eventDefFor(entered)?.requiresChoice).toEqual({ eventId: 'lantern_roots', optionId: 'take_lantern' });
  });

  it('opens a lead after choosing the right option and prefers that lead at the next event', () => {
    const run = createRun('emberkit', { seed: 808 });
    run.seenEventIds = EVENTS.filter((event) => event.id !== 'lantern_roots' && event.id !== 'lantern_bridge').map(
      (event) => event.id,
    );
    const entered = enterNode(run, 'event', 5).run;
    expect(entered.eventVisit?.eventId).toBe('lantern_roots');
    const chosen = chooseEventOption(entered, 'take_lantern').run;
    expect(chosen.eventChoices.lantern_roots).toBe('take_lantern');
    const leads = getActiveStoryLeads(chosen);
    expect(leads).toHaveLength(1);
    expect(leads[0]).toMatchObject({ chainId: 'lantern_road', nextStep: 2, nextTitle: 'The Bridge of Moths' });
    expect(leads[0].leadHint.length).toBeGreaterThan(0);

    const left = leaveEvent(chosen).run;
    expect(left.phase).toBe('map');
    const next = enterNode(left, 'event', 5).run;
    expect(next.eventVisit?.eventId).toBe('lantern_bridge');
  });

  it('ends a lead when the player picks another option and never picks inactive continuations', () => {
    const ended = { eventChoices: { lantern_roots: 'leave_lantern' } };
    expect(getActiveStoryLeads(ended)).toEqual([]);

    const run = createRun('emberkit', { seed: 808 });
    run.eventChoices = { lantern_roots: 'leave_lantern' };
    // Only story continuations stay unseen: none should be eligible without the right earlier choice.
    run.seenEventIds = EVENTS.filter((event) => !event.requiresChoice).map((event) => event.id);
    const entered = enterNode(run, 'event', 5).run;
    expect(entered.eventVisit?.eventId).toBeTruthy();
    expect(eventDefFor(entered)?.story).toBeUndefined();
  });
});

/* -------------------------- Save v7 schema ------------------------ */

describe('save v7 migration and validation for follow-ups', () => {
  it('migrates v6 runs with defaults for pacts, forging and landmarks', () => {
    const run = createRun('emberkit', { seed: 707 });
    const legacy = structuredClone(run) as RunState & Record<string, unknown>;
    legacy.version = 6;
    delete legacy.pacts;
    delete legacy.forgedRelics;
    delete legacy.forgeUsed;
    delete legacy.landmarkVisit;
    const migrated = migrateRun(legacy);
    expect(migrated).not.toBeNull();
    expect(migrated?.version).toBe(SAVE_VERSION);
    expect(migrated?.pacts).toEqual([]);
    expect(migrated?.forgedRelics).toEqual([]);
    expect(migrated?.forgeUsed).toBe(false);
    expect(migrated?.landmarkVisit).toBeNull();
  });

  it('round-trips victory, landmark, pact and forged state and rejects damaged values', () => {
    const won = winRealBattle(111, 1);
    expect(migrateRun(structuredClone(won))?.phase).toBe('victory');
    const rewardRun = continueFromVictory(won).run;
    expect(migrateRun(structuredClone(rewardRun))?.reward?.pactOffer?.ids).toHaveLength(2);

    const withPacts = acceptPact(rewardRun, rewardRun.reward!.pactOffer!.ids[0]).run;
    withPacts.relics.push('cinder_crown');
    withPacts.forgedRelics = ['cinder_crown'];
    withPacts.forgeUsed = true;
    expect(migrateRun(structuredClone(withPacts))).toEqual(withPacts);

    const badPact = structuredClone(withPacts);
    badPact.pacts = ['iron_toll', 'iron_toll'];
    expect(migrateRun(badPact)).toBeNull();
    const unknownPact = structuredClone(withPacts);
    unknownPact.pacts = ['not_a_pact'];
    expect(migrateRun(unknownPact)).toBeNull();
    const badForged = structuredClone(withPacts);
    badForged.forgedRelics = ['ember_charm'];
    expect(migrateRun(badForged)).toBeNull();
    const badForgeUsed = structuredClone(withPacts) as RunState & Record<string, unknown>;
    badForgeUsed.forgeUsed = 'yes';
    expect(migrateRun(badForgeUsed)).toBeNull();
    const unownedForged = structuredClone(withPacts);
    unownedForged.relics = unownedForged.relics.filter((id) => id !== 'cinder_crown');
    expect(migrateRun(unownedForged)).toBeNull();
    const twoForged = structuredClone(withPacts);
    twoForged.relics.push('tidal_bloom');
    twoForged.forgedRelics.push('tidal_bloom');
    expect(migrateRun(twoForged)).toBeNull();
    const forgeFlagMismatch = structuredClone(withPacts);
    forgeFlagMismatch.forgeUsed = false;
    expect(migrateRun(forgeFlagMismatch)).toBeNull();
    const classicPathStored = structuredClone(withPacts);
    classicPathStored.deck[0].upgraded = true;
    classicPathStored.deck[0].upgradePath = 'a';
    expect(migrateRun(classicPathStored)).toBeNull();

    const badOffer = structuredClone(withPacts);
    badOffer.reward!.pactOffer!.ids = ['iron_toll', 'iron_toll'];
    expect(migrateRun(badOffer)).toBeNull();
    const badAccepted = structuredClone(withPacts);
    badAccepted.reward!.pactOffer!.acceptedId = PACT_IDS.find(
      (id) => !withPacts.reward!.pactOffer!.ids.includes(id),
    )!;
    expect(migrateRun(badAccepted)).toBeNull();
    const unresolvedAccepted = structuredClone(withPacts);
    unresolvedAccepted.reward!.pactOffer!.resolved = false;
    expect(migrateRun(unresolvedAccepted)).toBeNull();

    const victoryNoReward = structuredClone(won);
    victoryNoReward.reward = null;
    expect(migrateRun(victoryNoReward)).toBeNull();

    const landmark = createRun('emberkit', { seed: 222 });
    const landmarkNode = Object.values(landmark.map.nodes).find(
      (node) => node.type === 'well' || node.type === 'shrine',
    )!;
    landmarkNode.type = 'well';
    const landmarkRowNode = landmark.map.rows[landmarkNode.row].find((node) => node.id === landmarkNode.id);
    if (landmarkRowNode) landmarkRowNode.type = 'well';
    landmark.phase = 'landmark';
    landmark.currentNodeId = landmarkNode.id;
    landmark.landmarkVisit = {
      nodeId: landmarkNode.id,
      kind: 'well',
      resolved: false,
    };
    expect(migrateRun(structuredClone(landmark))?.landmarkVisit?.kind).toBe('well');
    const badLandmark = structuredClone(landmark);
    badLandmark.landmarkVisit!.kind = 'nest';
    expect(migrateRun(badLandmark)).toBeNull();
    const landmarkNoVisit = structuredClone(landmark);
    landmarkNoVisit.landmarkVisit = null;
    expect(migrateRun(landmarkNoVisit)).toBeNull();
    const wrongNode = structuredClone(landmark);
    wrongNode.currentNodeId = wrongNode.map.rows[0][0].id;
    expect(migrateRun(wrongNode)).toBeNull();

    // A resolved landmark needs the chosen option, result text and valid card links.
    const resolvedLandmark = structuredClone(landmark);
    resolvedLandmark.landmarkVisit = {
      ...resolvedLandmark.landmarkVisit!,
      resolved: true,
      chosenOptionId: 'leave',
      resultText: 'You rest by the well.',
    };
    expect(migrateRun(structuredClone(resolvedLandmark))?.landmarkVisit?.resolved).toBe(true);
    const noResult = structuredClone(landmark);
    noResult.landmarkVisit = { ...noResult.landmarkVisit!, resolved: true, chosenOptionId: 'leave' };
    expect(migrateRun(noResult)).toBeNull();
    const noChoice = structuredClone(resolvedLandmark);
    delete noChoice.landmarkVisit!.chosenOptionId;
    expect(migrateRun(noChoice)).toBeNull();
    const wrongChoice = structuredClone(resolvedLandmark);
    wrongChoice.landmarkVisit!.chosenOptionId = 'duplicate';
    expect(migrateRun(wrongChoice)).toBeNull();

    const shrine = structuredClone(landmark);
    shrine.map.nodes[landmarkNode.id].type = 'shrine';
    const rowNode = shrine.map.rows[landmarkNode.row].find((node) => node.id === landmarkNode.id);
    if (rowNode) rowNode.type = 'shrine';
    shrine.landmarkVisit = {
      nodeId: landmarkNode.id,
      kind: 'shrine',
      resolved: true,
      chosenOptionId: 'duplicate',
      resultText: 'The shrine copies a card.',
    };
    expect(migrateRun(structuredClone(shrine))).toBeNull();
    shrine.landmarkVisit.cardUid = shrine.deck[0].uid;
    expect(migrateRun(structuredClone(shrine))?.landmarkVisit?.cardUid).toBe(shrine.deck[0].uid);
    shrine.landmarkVisit.cardUid = 'missing-card';
    expect(migrateRun(shrine)).toBeNull();

    const acceptedNotActive = structuredClone(withPacts);
    acceptedNotActive.pacts = [];
    expect(migrateRun(acceptedNotActive)).toBeNull();
    const staleOffer = structuredClone(rewardRun);
    staleOffer.pacts = [staleOffer.reward!.pactOffer!.ids[0]];
    expect(migrateRun(staleOffer)).toBeNull();
  });
});
