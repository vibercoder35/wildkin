import { test, expect, type Page } from '@playwright/test';
import { createRun, selectNode, playCardAction } from '../src/game/run';
import { getAvailableNodes } from '../src/game/map';
import type { NodeType, RunState } from '../src/game/types';

const RUN_KEY = 'wildkin.run.v1';
const META_KEY = 'wildkin.meta.v1';

const BASE_META = {
  unlockedStarters: ['emberkit', 'tidepaw', 'mossling', 'voltfin'],
  tutorialDone: true,
  settings: { tipsEnabled: false },
};

async function loadState(page: Page, state: { meta?: unknown; run?: RunState | null }): Promise<void> {
  await page.goto('/');
  await page.evaluate(
    ({ runKey, metaKey, meta, run }) => {
      localStorage.clear();
      if (meta !== null) localStorage.setItem(metaKey, JSON.stringify(meta));
      if (run !== null) localStorage.setItem(runKey, JSON.stringify(run));
    },
    { runKey: RUN_KEY, metaKey: META_KEY, meta: state.meta ?? null, run: state.run ?? null },
  );
  await page.reload();
}

async function readRun(page: Page): Promise<RunState | null> {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null') as RunState | null, RUN_KEY);
}

/** Wait until the saved run meets a condition, then return it. */
async function waitForRun(page: Page, check: (run: RunState) => boolean): Promise<RunState> {
  await expect
    .poll(async () => {
      const run = await readRun(page);
      return run !== null && check(run);
    })
    .toBe(true);
  const run = await readRun(page);
  if (!run) throw new Error('Saved run is missing');
  return run;
}

/** Turn a real map node on the given row into the wanted type and walk a valid seed path to it. */
function enterAt(run: RunState, row: number, type: NodeType): RunState {
  const target =
    Object.values(run.map.nodes).find((node) => node.row === row && node.type === type) ??
    Object.values(run.map.nodes).find((node) => node.row === row && node.id !== run.map.bossId);
  if (!target) throw new Error(`No map node on row ${row}`);
  target.type = type;
  const rowNode = run.map.rows[target.row].find((node) => node.id === target.id);
  if (rowNode) rowNode.type = type;
  const full: string[] = [];
  let id: string | undefined = target.id;
  while (id) {
    full.unshift(id);
    const prev: string[] | undefined = run.map.nodes[id]?.prev;
    id = prev && prev.length > 0 ? prev[0] : undefined;
  }
  const ready = structuredClone(run);
  ready.path = full.slice(0, -1);
  ready.currentNodeId = null;
  ready.phase = 'map';
  const entered = selectNode(ready, target.id).run;
  if (entered.phase === 'battle' && entered.battle) {
    entered.battle.phase = 'player';
    entered.battle.enemies.forEach((enemy, index) => {
      enemy.hp = index === 0 ? 1 : 0;
      enemy.block = 0;
    });
    entered.battle.targetIndex = 0;
    entered.battle.energy = 3;
    entered.battle.hand = [{ uid: 'e2e-lethal', cardId: 'ember_pounce', upgraded: false }];
  }
  return structuredClone(entered);
}

function victoryRun(): RunState {
  const run = createRun('emberkit', { seed: 4321 });
  run.battlesWon = 1; // The next win is battle 2, which offers a Spire Pact.
  const node = getAvailableNodes(run).find((item) => item.type === 'wild') ?? getAvailableNodes(run)[0];
  const entered = selectNode(run, node.id).run;
  if (!entered.battle) throw new Error('Expected a battle');
  entered.battle.phase = 'player';
  entered.battle.enemies.forEach((enemy, index) => {
    enemy.hp = index === 0 ? 1 : 0;
    enemy.block = 0;
  });
  entered.battle.targetIndex = 0;
  entered.battle.energy = 3;
  entered.battle.hand = [{ uid: 'e2e-lethal', cardId: 'ember_pounce', upgraded: false }];
  const won = playCardAction(entered, 0).run;
  if (won.phase !== 'victory' || !won.reward?.pactOffer) throw new Error('Expected a victory with a pact offer');
  return structuredClone(won);
}

test('victory screen pauses before spoils, then a Spire Pact is accepted on the reward screen', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const won = victoryRun();
  await loadState(page, { meta: BASE_META, run: won });

  await expect(page.locator('.victory-screen')).toBeVisible();
  await expect(page.locator('#victory-title')).toHaveText('Victory!');
  await expect(page.locator('.reward-screen')).toHaveCount(0);
  await page.locator('.victory-continue').click();

  await expect(page.locator('.reward-screen')).toBeVisible();
  const offer = page.locator('.reward-pacts.is-open');
  await expect(offer).toBeVisible();
  await expect(offer.locator('.reward-pact')).toHaveCount(won.reward!.pactOffer!.ids.length);
  await offer.locator('.reward-pact__accept').first().click();
  await expect(page.locator('.reward-pacts.is-resolved')).toBeVisible();

  const accepted = await waitForRun(
    page,
    (run) => run.phase === 'reward' && run.pacts?.length === 1 && run.reward?.pactOffer?.resolved === true,
  );
  expect(accepted.pacts).toHaveLength(1);
  expect(accepted.reward?.pactOffer?.resolved).toBe(true);
  expect(accepted.pacts).toContain(accepted.reward?.pactOffer?.acceptedId);

  await page.getByRole('button', { name: 'Skip cards' }).click();
  await page.getByRole('button', { name: 'Continue climb' }).click();
  await expect(page.locator('.map-screen')).toBeVisible();
  expect(errors).toEqual([]);
});

test('rest site offers two upgrade paths and applies the alternative path after confirm', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const run = enterAt(createRun('emberkit', { seed: 5151 }), 3, 'rest');
  await loadState(page, { meta: BASE_META, run });

  await expect(page.locator('.rest-screen')).toBeVisible();
  const before = await waitForRun(page, (item) => item.phase === 'rest');
  await page.getByRole('button', { name: /Choose from/ }).click();
  await page.locator('.rest-upgrade__grid .card-btn').first().click();
  await expect(page.locator('.upgrade-path-card')).toHaveCount(2);
  await page.locator('.upgrade-path-card[data-path="b"]').click();
  await page.getByRole('button', { name: /^Upgrade ·/ }).click();
  await page.getByRole('button', { name: 'Confirm upgrade' }).click();
  await expect(page.locator('.map-screen')).toBeVisible();

  const after = await waitForRun(page, (item) =>
    item.deck.some((card) => card.upgraded && card.upgradePath === 'b'),
  );
  expect(after.phase).toBe('map');
  expect(before.deck.some((card) => card.upgraded && card.upgradePath === 'b')).toBe(false);
  expect(errors).toEqual([]);
});

test('shop forge consumes two base held items and marks the forge as used', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const base = createRun('emberkit', { seed: 6262 });
  base.relics = ['ember_charm', 'slow_ember'];
  base.gold = 100;
  const run = enterAt(base, 3, 'shop');
  await loadState(page, { meta: BASE_META, run });

  await expect(page.locator('.shop-screen')).toBeVisible();
  const card = page.locator('.shop-forge-card[data-recipe-id="forge_cinder_crown"]');
  await expect(card).toHaveClass(/is-ready/);
  await card.getByRole('button', { name: /Forge Cinder Crown/ }).click();
  await expect(page.locator('.shop-forge__used-note')).toBeVisible();

  const after = await waitForRun(page, (item) => item.forgeUsed === true);
  expect(after.relics).toEqual(['cinder_crown']);
  expect(after.forgedRelics).toEqual(['cinder_crown']);
  expect(after.forgeUsed).toBe(true);
  expect(errors).toEqual([]);
});

test('card shrine duplicate adds a card and shows the result before returning to the map', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const run = enterAt(createRun('emberkit', { seed: 7373 }), 4, 'shrine');
  const deckSize = run.deck.length;
  await loadState(page, { meta: BASE_META, run });

  await expect(page.locator('.landmark-screen')).toBeVisible();
  await page.locator('.landmark-mode', { hasText: 'Duplicate' }).click();
  await page.locator('.landmark-shrine-picker .deck-group__select').first().click();
  await page.getByRole('button', { name: 'Duplicate this card' }).click();
  await expect(page.locator('.landmark-result')).toBeVisible();
  await expect(page.locator('.landmark-result__card')).toBeVisible();

  const resolved = await waitForRun(
    page,
    (item) => item.landmarkVisit?.resolved === true && item.deck.length === deckSize + 1,
  );
  expect(resolved.landmarkVisit?.resolved).toBe(true);
  expect(resolved.deck.length).toBe(deckSize + 1);

  await page.locator('.landmark-result__continue').click();
  await expect(page.locator('.map-screen')).toBeVisible();
  expect(errors).toEqual([]);
});
