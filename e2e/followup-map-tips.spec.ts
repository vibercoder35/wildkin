import { test, expect, type Page } from '@playwright/test';
import { createRun, selectNode } from '../src/game/run';
import { ensureActiveRequest } from '../src/game/requests';
import type { GameMap, RunState } from '../src/game/types';

const RUN_KEY = 'wildkin.run.v1';
const META_KEY = 'wildkin.meta.v1';

async function readRun(page: Page): Promise<RunState | null> {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null') as RunState | null, RUN_KEY);
}

async function readMeta(page: Page): Promise<Record<string, any> | null> {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null') as Record<string, any> | null, META_KEY);
}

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

function bossPath(map: GameMap): string[] {
  let node = map.rows[0][0];
  const path = [node.id];
  while (node.next.length > 0) {
    node = map.nodes[node.next[0]];
    path.push(node.id);
  }
  return path;
}

const FULL_META = {
  unlockedStarters: ['emberkit', 'tidepaw', 'mossling', 'voltfin'],
  tutorialDone: true,
};

function makeMapRun(): RunState {
  const run = structuredClone(createRun('emberkit', { seed: 777 }));
  ensureActiveRequest(run);
  return run;
}

function makeShopRun(): RunState {
  const run = structuredClone(createRun('emberkit', { seed: 777 }));
  const shopNode = Object.values(run.map.nodes).find((node) => node.type === 'shop');
  if (!shopNode) throw new Error('Expected a shop on the seeded map');
  run.phase = 'shop';
  run.currentNodeId = shopNode.id;
  run.shop = {
    nodeId: shopNode.id,
    relicIds: [],
    cardIds: [],
    soldRelics: [],
    soldCards: [],
    removeCost: 50,
    removeUsed: false,
  };
  return run;
}

function makeBurnBattleRun(): RunState {
  const start = createRun('emberkit', { seed: 777 });
  const entered = selectNode(start, 'n-0-0');
  const run = structuredClone(entered.run);
  if (!run.battle) throw new Error('Expected a battle after entering the first wild node');
  run.battle.enemies[0].burn = 2;
  return run;
}

test('map node scouting preview and active Wildkin request show before entering', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await loadState(page, { meta: FULL_META, run: makeMapRun() });
  await expect(page.locator('.map-screen')).toBeVisible();

  // The active party request is visible on the map.
  const request = page.locator('.map-request');
  await expect(request).toBeVisible();
  await expect(request).toContainText('Wildkin request');
  await expect(request).toContainText('Emberkit');
  await expect(request).toContainText('Keep the Hearth Lit');
  await expect(request).toContainText('0 / 3');
  await expect(request).toContainText('+3 bond');

  // Scouting a wild node shows its pool, elements, and party matchup notes.
  const wildNode = page.locator('.map-node--wild.is-available').first();
  await wildNode.click();
  const wildIntel = page.locator('.map-intel[data-node-type="wild"]');
  await expect(wildIntel).toBeVisible();
  await expect(wildIntel).toContainText('Wild encounter pool');
  await expect(wildIntel).toContainText('Cindercub');
  await expect(wildIntel).toContainText('Bubblefin');
  await expect(wildIntel).toContainText('Thistleback');
  await expect(wildIntel).toContainText('Sparkit');
  await expect(wildIntel).toContainText('Fire');
  await expect(wildIntel).toContainText('Water');
  await expect(wildIntel).toContainText('Grass');
  await expect(wildIntel).toContainText('Electric');
  await expect(wildIntel.locator('.map-intel__note--warn')).toContainText('Weak to Water');
  await expect(page.locator('.map-travel')).toContainText('Enter Wild Encounter');

  // Scouting a future elite node shows the elite pool without entering it.
  await page.locator('.map-node--elite').first().click();
  const eliteIntel = page.locator('.map-intel[data-node-type="elite"]');
  await expect(eliteIntel).toBeVisible();
  await expect(eliteIntel).toContainText('Trainer elite pool');
  await expect(eliteIntel).toContainText('Magmaw');
  await expect(eliteIntel).toContainText('Tidalon');
  await expect(eliteIntel).toContainText('Bramblehorn');
  await expect(eliteIntel).toContainText('Stormtalon');
  await expect(page.locator('.map-travel')).toBeDisabled();

  // Selecting an available node again and pressing Enter node still travels.
  await page.locator('.map-node--wild.is-available').first().click();
  await expect(wildIntel).toBeVisible();
  await page.locator('.map-travel').click();
  await expect(page.locator('.battle-screen')).toBeVisible();
  await expect.poll(async () => (await readRun(page))?.phase).toBe('battle');
  expect(errors).toEqual([]);
});

test('contextual shop tip is dismissible once and saved seen', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await loadState(page, { meta: FULL_META, run: makeShopRun() });
  await expect(page.locator('.shop-screen')).toBeVisible();

  const tip = page.locator('.first-tip[data-tip-id="shop"]');
  await expect(tip).toBeVisible();
  await expect(tip).toContainText('Shops sell three things');
  await expect(tip).toContainText('one card removal');

  await tip.locator('.first-tip-got').click();
  await expect(tip).toBeHidden();
  await expect.poll(async () => (await readMeta(page))?.seenTips).toContain('shop');

  // Reloading keeps the tip dismissed.
  await page.reload();
  await expect(page.locator('.shop-screen')).toBeVisible();
  await expect(page.locator('.first-tip[data-tip-id="shop"]')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('battle status tip can turn off all tips from the card and from Settings', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await loadState(page, { meta: { ...FULL_META, seenTips: [] }, run: makeBurnBattleRun() });
  await expect(page.locator('.battle-screen')).toBeVisible();

  const burnTip = page.locator('.first-tip[data-tip-id="burn"]');
  await expect(burnTip).toBeVisible();
  await expect(burnTip).toContainText('Burn wears foes down');
  await expect(burnTip).toContainText('ignores Block');

  await burnTip.locator('.first-tip-disable').click();
  await expect(burnTip).toBeHidden();
  await expect.poll(async () => (await readMeta(page))?.settings?.tipsEnabled).toBe(false);
  await expect.poll(async () => (await readMeta(page))?.seenTips).toContain('burn');

  // Tips stay off after reload.
  await page.reload();
  await expect(page.locator('.battle-screen')).toBeVisible();
  await expect(page.locator('.first-tip')).toHaveCount(0);

  // Helpful tips is the third switch in Settings and can be turned back on.
  await page.locator('button[aria-label="Open menu"]').click();
  const menu = page.getByRole('dialog', { name: 'Menu' });
  await menu.getByRole('button', { name: /Settings/ }).click();
  const settings = page.getByRole('dialog', { name: 'Settings' });
  await expect(settings).toBeVisible();
  const tipsSwitch = settings.getByRole('switch', { name: /Helpful tips/i });
  await expect(tipsSwitch).toHaveAttribute('aria-checked', 'false');
  await tipsSwitch.click();
  await expect(tipsSwitch).toHaveAttribute('aria-checked', 'true');
  await expect.poll(async () => (await readMeta(page))?.settings?.tipsEnabled).toBe(true);
  expect(errors).toEqual([]);
});

test('Daily archive and assisted runs show HUD badges and menu notices with the active request', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  // Daily archive: marked as archive practice, no assists, request visible in the menu.
  const archiveRun = structuredClone(
    createRun('emberkit', {
      seed: 777,
      isDaily: true,
      dailyDate: '2026-12-27',
      dailyArchive: true,
    }),
  );
  ensureActiveRequest(archiveRun);
  await loadState(page, { meta: FULL_META, run: archiveRun });
  await expect(page.locator('.map-screen')).toBeVisible();
  await expect(page.locator('.hud-badge--daily')).toContainText('Daily archive');
  await expect(page.locator('.hud-badge--assist')).toHaveCount(0);

  await page.locator('button[aria-label="Open menu"]').click();
  let menu = page.getByRole('dialog', { name: 'Menu' });
  await expect(menu.getByLabel('Daily archive active')).toContainText('Archive replay');
  await expect(menu.getByLabel('Daily archive active')).toContainText('Unscored practice');
  await expect(menu.getByLabel('Wildkin request')).toContainText('Keep the Hearth Lit');
  await expect(menu.getByLabel('Wildkin request')).toContainText('+3 bond');
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();

  // Assisted climb: marked Assisted in HUD and menu with both active helps listed.
  const assistedRun = structuredClone(
    createRun('mossling', { seed: 778, assists: { extraHp: true, softerEnemies: true } }),
  );
  ensureActiveRequest(assistedRun);
  await loadState(page, { meta: FULL_META, run: assistedRun });
  await expect(page.locator('.map-screen')).toBeVisible();
  await expect(page.locator('.hud-badge--assist')).toHaveText('Assisted');
  await expect(page.locator('.hud-badge--daily')).toHaveCount(0);

  await page.locator('button[aria-label="Open menu"]').click();
  menu = page.getByRole('dialog', { name: 'Menu' });
  await expect(menu.getByLabel('Assist mode active')).toContainText('More party health');
  await expect(menu.getByLabel('Assist mode active')).toContainText('Weaker enemies');
  await expect(menu.getByLabel('Assist mode active')).toContainText('Unscored');
  await expect(menu.getByLabel('Wildkin request')).toContainText('Grow Steady');
  expect(errors).toEqual([]);
});

test('Summit boon tip appears on the result screen after clearing a Summit leg', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const wonRun = structuredClone(createRun('emberkit', { seed: 4242 }));
  wonRun.phase = 'won';
  wonRun.path = bossPath(wonRun.map);
  wonRun.battlesWon = 13;
  wonRun.endedAt = Date.now();
  wonRun.pendingSummitBoon = true;

  await loadState(page, { meta: FULL_META, run: wonRun });
  await expect(page.locator('.result-screen')).toBeVisible();
  const tip = page.locator('.first-tip[data-tip-id="summit_boon"]');
  await expect(tip).toBeVisible();
  await expect(tip).toContainText('Pick a Summit boon');
  await tip.locator('.first-tip-got').click();
  await expect(tip).toBeHidden();
  await expect.poll(async () => (await readMeta(page))?.seenTips).toContain('summit_boon');
  expect(errors).toEqual([]);
});
