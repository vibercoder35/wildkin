import { test, expect, type Page } from '@playwright/test';
import { createRun, selectNode } from '../src/game/run';
import { getDailySetup } from '../src/game/daily';
import { getUtcDateKey } from '../src/game/seed';
import { oathLabel } from '../src/game/oath';
import { EVENTS } from '../src/data/events';
import { MONSTERS } from '../src/data/monsters';
import { RELICS } from '../src/data/relics';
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

test('Daily Spire uses the fixed setup, scores the first try, and marks later tries as practice; challenges start separately', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await loadState(page, {});
  await expect(page.locator('.title-screen')).toBeVisible();

  const todayKey = getUtcDateKey();
  const setup = getDailySetup(todayKey);
  await expect(page.locator('.daily-setup__line')).toContainText(setup.rule.name);
  await expect(page.locator('.daily-setup__line')).toContainText(MONSTERS[setup.starterId].name);
  await expect(page.locator('.daily-setup__line')).toContainText(oathLabel(setup.oath));
  await expect(page.locator('.daily-setup__status')).toHaveText('Scored first try');

  // First Daily attempt: fixed starter, Oath, rule and shared seed, scored.
  await page.locator('.title-daily-btn').click();
  await page.locator('.title-start').click();
  await expect(page.locator('.map-screen')).toBeVisible();
  await expect.poll(async () => (await readRun(page))?.isDaily).toBe(true);
  const first = await readRun(page);
  expect(first!.starterId).toBe(setup.starterId);
  expect(first!.oath).toBe(setup.oath);
  expect(first!.seed).toBe(setup.seed);
  expect(first!.dailyRuleId).toBe(setup.rule.id);
  expect(first!.dailyPractice).toBe(false);
  expect(first!.challengeId).toBeNull();
  await expect.poll(async () => (await readMeta(page))?.dailyAttempts?.[todayKey]).toBe(1);

  // Back on the title screen, today's first scored try is used, so the next Daily is practice.
  await page.locator('button[aria-label="Open menu"]').click();
  await page.getByRole('dialog', { name: 'Menu' }).getByRole('button', { name: /Save & return to title/i }).click();
  await expect(page.locator('.title-screen')).toBeVisible();
  await expect(page.locator('.daily-setup__status')).toHaveText('Practice only');
  await page.locator('.title-daily-btn').click();
  await page.locator('.title-start').click();
  await expect(page.locator('.map-screen')).toBeVisible();
  await expect.poll(async () => (await readRun(page))?.dailyPractice).toBe(true);
  await expect.poll(async () => (await readMeta(page))?.dailyAttempts?.[todayKey]).toBe(2);

  // A normal challenge run uses a selected challenge instead of Daily.
  await page.locator('button[aria-label="Open menu"]').click();
  await page.getByRole('dialog', { name: 'Menu' }).getByRole('button', { name: /Save & return to title/i }).click();
  await expect(page.locator('.title-screen')).toBeVisible();
  await page.locator('.challenge-pick', { hasText: 'Empty Paws' }).click();
  await expect(page.locator('.challenge-summary')).toContainText('Held items never appear');
  await page.locator('.title-start').click();
  await expect(page.locator('.map-screen')).toBeVisible();
  await expect.poll(async () => (await readRun(page))?.challengeId).toBe('no_relics');
  const challengeRun = await readRun(page);
  expect(challengeRun!.isDaily).toBe(false);
  expect(challengeRun!.dailyPractice).toBe(false);
  expect(errors).toEqual([]);
});

test('Field Guide lists all 75 cards and 29 held items with seen/owned/unknown states and the Ascended bond look', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await loadState(page, {
    meta: {
      ...FULL_META,
      seenCards: ['ember_pounce'],
      seenRelics: ['ember_charm'],
      seenSpecies: ['emberkit', 'cindercub'],
      bonds: { emberkit: 15 },
    },
  });
  await page.locator('.title-field-guide').click();
  const guide = page.getByRole('dialog', { name: 'Field Guide' });
  await expect(guide).toBeVisible();

  await guide.getByRole('tab', { name: /Cards/ }).click();
  await expect(guide.locator('.fg-codex-row')).toHaveCount(75);
  await expect(guide.locator('.fg-codex-row[data-card-id="ember_pounce"]')).toHaveAttribute('data-state', 'seen');
  await expect(guide.locator('.fg-codex-row[data-state="unknown"]').first()).toBeVisible();
  const unknownCards = await guide.locator('.fg-codex-row[data-state="unknown"]').count();
  expect(unknownCards).toBeGreaterThan(0);
  await guide.locator('.fg-codex-row[data-card-id="ember_pounce"]').click();
  const cardDetail = guide.getByLabel('Card entry');
  await expect(cardDetail).toContainText('Base');
  await expect(cardDetail).toContainText('Upgrade preview');
  await expect(cardDetail.locator('.wk-card')).toHaveCount(2);
  await expect(cardDetail.locator('.wk-card.is-upgraded')).toBeVisible();

  await guide.getByRole('tab', { name: /Held Items/ }).click();
  await expect(guide.locator('.fg-codex-row')).toHaveCount(29);
  await expect(guide.locator('.fg-codex-row[data-relic-id="ember_charm"]')).toHaveAttribute('data-state', 'seen');
  await guide.locator('.fg-codex-row[data-relic-id="ember_charm"]').click();
  const relicDetail = guide.getByLabel('Held item entry');
  await expect(relicDetail).toContainText(RELICS.ember_charm.name);
  await expect(relicDetail).toContainText(RELICS.ember_charm.description);

  await guide.getByRole('tab', { name: /Wildkin/ }).click();
  await guide.locator('.fg-species[data-species-id="emberkit"]').click();
  const detail = guide.locator('.fg-detail');
  await expect(detail.locator('[data-evolved="true"]')).toBeVisible();
  await expect(detail).toContainText('Ascended Emberkit');
  await expect(detail).toContainText('Improved signature cards');
  await expect(detail.locator('.wk-card.is-upgraded')).toHaveCount(4);
  expect(errors).toEqual([]);
});

test('settings apply battle speed, large text, reduced motion and volume; skippable tutorial saves on skip', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await loadState(page, {});
  await expect(page.locator('.title-screen')).toBeVisible();

  await page.locator('.title-settings').click();
  const settings = page.getByRole('dialog', { name: 'Settings' });
  await expect(settings).toBeVisible();
  await settings.getByRole('button', { name: /Fast/ }).click();
  await settings.getByRole('switch').nth(0).click();
  await settings.getByRole('switch').nth(1).click();
  await settings.locator('input[type="range"]').first().fill('40');
  await page.keyboard.press('Escape');
  await expect(settings).toBeHidden();

  await expect(page.locator('.app')).toHaveClass(/game-large-text/);
  await expect(page.locator('.app')).toHaveClass(/game-reduced-motion/);
  await expect.poll(async () => (await readMeta(page))?.settings).toMatchObject({
    battleSpeed: 'fast',
    largeText: true,
    reducedMotion: true,
    volume: 0.4,
  });

  // Settings survive a reload, then the first-run tutorial shows on the first climb and can be skipped.
  await page.reload();
  await expect(page.locator('.app')).toHaveClass(/game-large-text/);
  // Wait for web fonts before clicking so a late font swap cannot move Start under the pointer.
  await page.evaluate(async () => {
    if (document.fonts?.ready) await document.fonts.ready;
  });
  await page.locator('.title-start').click();
  await expect(page.locator('.map-screen')).toBeVisible();
  const coach = page.locator('.tutorial-coach');
  await expect(coach).toBeVisible();
  await expect(coach).toContainText('Tutorial · 1 of 6');
  await coach.getByRole('button', { name: 'Skip tutorial' }).click();
  await expect(coach).toBeHidden();
  await expect.poll(async () => (await readMeta(page))?.tutorialDone).toBe(true);
  expect(errors).toEqual([]);
});

test('event choices show party HP first, battle shows incoming damage, and Summit legs offer a boon pick', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  // Event pre-choice panel: damaged and fainted party members are visible before choosing.
  const eventRun = structuredClone(createRun('emberkit', { seed: 777 }));
  const eventNode = Object.values(eventRun.map.nodes).find((node) => node.type === 'event');
  expect(eventNode).toBeTruthy();
  eventRun.phase = 'event';
  eventRun.currentNodeId = eventNode!.id;
  eventRun.eventVisit = { eventId: EVENTS[0].id, resolved: false };
  eventRun.party[0].hp = 10;
  eventRun.party.push({ uid: 'm999', speciesId: 'tidepaw', hp: 0, maxHp: 60 });
  await loadState(page, { meta: FULL_META, run: eventRun });
  const partyPanel = page.locator('.event-party--pre');
  await expect(partyPanel).toBeVisible();
  await expect(partyPanel).toContainText('Your party before you choose');
  await expect(partyPanel).toContainText('10/56');
  await expect(partyPanel).toContainText('Fainted');

  // Incoming damage preview appears live in battle.
  const battleRun = selectNode(createRun('emberkit', { seed: 777 }), 'n-0-0').run;
  await loadState(page, { meta: FULL_META, run: battleRun });
  await expect(page.locator('.battle-screen')).toBeVisible();
  const incoming = page.locator('.incoming-preview');
  await expect(incoming).toBeVisible();
  await expect(incoming).toContainText('Incoming');
  await expect(incoming).toContainText(/HP \d+ → \d+|No direct damage/);

  // A cleared Summit leg pauses the result screen until one of three boons is chosen.
  const summitRun = structuredClone(createRun('emberkit', { seed: 777 }));
  summitRun.phase = 'won';
  summitRun.summitLeg = 1;
  summitRun.pendingSummitBoon = true;
  summitRun.path = bossPath(summitRun.map);
  summitRun.battlesWon = 13;
  summitRun.endedAt = 1_700_000_000_000;
  await loadState(page, { meta: FULL_META, run: summitRun });
  await expect(page.locator('.result-screen')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Choose a Summit boon' })).toBeVisible();
  const boonButtons = page.locator('.result-boons button');
  await expect(boonButtons).toHaveCount(3);
  const summitButton = page.locator('.result-summit');
  await expect(summitButton).toBeDisabled();
  await boonButtons.first().click();
  await expect(page.getByRole('heading', { name: 'Choose a Summit boon' })).toBeHidden();
  await expect(summitButton).toBeEnabled();
  await expect(summitButton).toContainText('Keep climbing · Summit 2');
  await summitButton.click();
  await expect(page.locator('.map-screen')).toBeVisible();
  await expect.poll(async () => (await readRun(page))?.summitLeg).toBe(2);
  const afterBoon = await readRun(page);
  expect(afterBoon?.pendingSummitBoon).toBe(false);
  expect(afterBoon?.summitBoons).toHaveLength(1);
  expect(errors).toEqual([]);
});
