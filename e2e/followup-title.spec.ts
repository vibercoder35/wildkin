import { test, expect, type Page } from '@playwright/test';
import { createRun } from '../src/game/run';
import { getDailySetup } from '../src/game/daily';
import { shiftDateKey } from '../src/game/records';
import { getUtcDateKey } from '../src/game/seed';
import { oathLabel } from '../src/game/oath';
import { MONSTERS } from '../src/data/monsters';
import type { RunState } from '../src/game/types';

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

const FULL_META = {
  unlockedStarters: ['emberkit', 'tidepaw', 'mossling', 'voltfin'],
  tutorialDone: true,
};

test('bond-unlocked alternate loadout starts a 9-card deck and locked alternates show the bond goal', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await loadState(page, { meta: { ...FULL_META, bonds: { tidepaw: 8 } } });
  await expect(page.locator('.title-screen')).toBeVisible();
  await page.locator('.starter-pick', { hasText: 'Tidepaw' }).click();

  const alternate = page.locator('.loadout-pick[data-loadout="alternate"]');
  await expect(alternate).toBeEnabled();
  await expect(alternate).toContainText('River Dance');
  await alternate.click();
  await expect(alternate).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.starter-detail__hp')).toContainText('9-card deck');

  // The opening deck preview shows the alternate cards and copy counts.
  await page.locator('.starter-cards__open').click();
  const deckDialog = page.getByRole('dialog', { name: /Tidepaw · River Dance opening deck/ });
  await expect(deckDialog).toBeVisible();
  await expect(deckDialog).toContainText('River Dance · 9 cards');
  await expect(deckDialog.locator('.starter-deck-row', { hasText: 'Undertow' })).toContainText('×2');
  await expect(deckDialog.locator('.starter-deck-row', { hasText: 'Refresh Tide' })).toContainText('×2');
  await deckDialog.getByRole('button', { name: 'Close dialog' }).click();

  await page.locator('.title-start').click();
  await expect(page.locator('.map-screen')).toBeVisible();
  await expect.poll(async () => (await readRun(page))?.starterLoadout).toBe('alternate');
  const alternateRun = await readRun(page);
  expect(alternateRun!.deck).toHaveLength(9);
  expect(alternateRun!.deck.filter((card) => card.cardId === 'undertow')).toHaveLength(2);
  expect(alternateRun!.deck.filter((card) => card.cardId === 'refresh_tide')).toHaveLength(2);
  expect(alternateRun!.deck.filter((card) => card.cardId === 'capture_orb')).toHaveLength(2);

  // A fresh save starts on Emberkit with a locked alternate at Bond Lv 2 (0/8 pts).
  await loadState(page, { meta: FULL_META });
  const lockedAlternate = page.locator('.loadout-pick[data-loadout="alternate"]');
  await expect(lockedAlternate).toBeDisabled();
  await expect(lockedAlternate).toContainText('Twin Flame');
  await expect(lockedAlternate).toContainText('Bond Lv 2 (0/8 pts)');
  await expect(page.locator('.loadout-pick[data-loadout="classic"]')).toHaveAttribute('aria-pressed', 'true');

  await page.locator('.title-start').click();
  await expect(page.locator('.map-screen')).toBeVisible();
  await expect.poll(async () => (await readRun(page))?.starterLoadout).toBe('classic');
  const classicRun = await readRun(page);
  expect(classicRun!.deck).toHaveLength(9);
  expect(errors).toEqual([]);
});

test('assist mode boosts party HP, marks the run Assisted, and is hidden for Daily Spire', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await loadState(page, { meta: FULL_META });
  await expect(page.locator('.assist-box')).toBeVisible();
  await expect(page.locator('.assist-box')).toContainText('Assisted runs are marked Assisted');
  await page.locator('.assist-toggle[data-assist="extraHp"]').check();
  await page.locator('.assist-toggle[data-assist="softerEnemies"]').check();
  await expect(page.locator('.title-start')).toContainText('Assisted');

  await page.locator('.title-start').click();
  await expect(page.locator('.map-screen')).toBeVisible();
  await expect.poll(async () => (await readRun(page))?.assists).toEqual({ extraHp: true, softerEnemies: true });
  const assistedRun = await readRun(page);
  expect(assistedRun!.party[0].maxHp).toBe(70);
  expect(assistedRun!.party[0].hp).toBe(70);

  // The saved climb card marks the run as Assisted when back on the title screen.
  await page.locator('button[aria-label="Open menu"]').click();
  await page.getByRole('dialog', { name: 'Menu' }).getByRole('button', { name: /Save & return to title/i }).click();
  await expect(page.locator('.title-screen')).toBeVisible();
  await expect(page.locator('.title-continue')).toContainText('Assisted');

  // Daily Spire hides assist and loadout options and always starts a classic, unassisted run.
  await loadState(page, { meta: FULL_META });
  await page.locator('.title-daily-btn').click();
  await expect(page.locator('.assist-box')).toHaveCount(0);
  await expect(page.locator('.loadout-box')).toHaveCount(0);
  await page.locator('.title-start').click();
  await expect(page.locator('.map-screen')).toBeVisible();
  await expect.poll(async () => (await readRun(page))?.isDaily).toBe(true);
  const dailyRun = await readRun(page);
  expect(dailyRun!.assists).toEqual({ extraHp: false, softerEnemies: false });
  expect(dailyRun!.starterLoadout).toBe('classic');
  expect(errors).toEqual([]);
});

test('Daily archive lists the last 7 UTC days and replays one as unscored practice without touching attempts', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const todayKey = getUtcDateKey();
  const yesterday = shiftDateKey(todayKey, -1);
  const setup = getDailySetup(yesterday);
  const archiveMeta = {
    ...FULL_META,
    dailyResults: {
      [yesterday]: { date: yesterday, starterId: setup.starterId, score: 812, floor: 13, won: true },
    },
  };

  await loadState(page, { meta: archiveMeta });
  const details = page.locator('details.daily-archive');
  await expect(details).toBeVisible();
  await details.locator('summary').click();
  await expect(details).toHaveAttribute('open', '');
  const rows = details.locator('.daily-archive-row');
  await expect(rows).toHaveCount(7);
  await expect(rows.nth(0)).toHaveAttribute('data-date', yesterday);
  await expect(rows.nth(6)).toHaveAttribute('data-date', shiftDateKey(todayKey, -7));
  await expect(rows.nth(0)).toContainText('812 pts');
  await expect(rows.nth(0)).toContainText(MONSTERS[setup.starterId].name);
  await expect(rows.nth(0)).toContainText(oathLabel(setup.oath));
  await expect(rows.nth(0)).toContainText(setup.rule.name);
  await expect(rows.nth(1)).toContainText('Not played');
  await expect(details).toContainText('never change streaks, records or attempts');

  const replayButton = rows.nth(0).locator('.daily-archive-play');
  await expect(replayButton).toHaveAttribute('aria-label', `Replay Daily for ${yesterday} as practice`);
  await replayButton.click();
  await expect(page.locator('.map-screen')).toBeVisible();
  await expect.poll(async () => (await readRun(page))?.dailyArchive).toBe(true);
  const archiveRun = await readRun(page);
  expect(archiveRun!.dailyPractice).toBe(true);
  expect(archiveRun!.isDaily).toBe(true);
  expect(archiveRun!.dailyDate).toBe(yesterday);
  expect(archiveRun!.starterId).toBe(setup.starterId);
  expect(archiveRun!.seed).toBe(setup.seed);
  expect(archiveRun!.oath).toBe(setup.oath);
  expect(archiveRun!.challengeId).toBeNull();
  expect(archiveRun!.starterLoadout).toBe('classic');

  // Archive practice never touches Daily attempts or stored Daily results.
  await expect.poll(async () => (await readMeta(page))?.dailyAttempts ?? {}).toEqual({});
  const afterStart = await readMeta(page);
  expect(afterStart?.dailyResults?.[yesterday]?.score).toBe(812);
  expect(afterStart?.dailyResults?.[todayKey]).toBeUndefined();

  // Back on the title screen today's scored status is untouched and the archive result is unchanged.
  await page.locator('button[aria-label="Open menu"]').click();
  await page.getByRole('dialog', { name: 'Menu' }).getByRole('button', { name: /Save & return to title/i }).click();
  await expect(page.locator('.title-screen')).toBeVisible();
  await expect(page.locator('.daily-setup__status')).toHaveText('Scored first try');
  await expect(page.locator('.title-continue')).toContainText('Daily archive');
  await expect(page.locator('.title-continue')).toContainText('Practice');
  await page.locator('details.daily-archive summary').click();
  await expect(page.locator('details.daily-archive .daily-archive-row').nth(0)).toContainText('812 pts');
  expect(errors).toEqual([]);
});

test('equipped milestone title shows as a profile badge on the title screen', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await loadState(page, {
    meta: {
      ...FULL_META,
      milestones: { first_win: 1_700_000_000_000, collector: 1_700_000_001_000 },
      equippedMilestone: 'collector',
    },
  });
  const badge = page.locator('.title-profile-badge');
  await expect(badge).toBeVisible();
  await expect(badge).toContainText('Collector');
  expect(errors).toEqual([]);
});

test('result screen marks assisted and archive practice runs and celebrates new milestones', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const todayKey = getUtcDateKey();
  const yesterday = shiftDateKey(todayKey, -1);

  // Assisted loss: flagged clearly, never shown as a personal best and never changes bestScore.
  const assisted = structuredClone(
    createRun('emberkit', { seed: 777, assists: { extraHp: true, softerEnemies: false } }),
  );
  assisted.phase = 'lost';
  assisted.path = [assisted.map.rows[0][0].id];
  assisted.endedAt = Date.now();
  await loadState(page, { meta: FULL_META, run: assisted });
  await expect(page.locator('.result-screen')).toBeVisible();
  await expect(page.locator('.result-score__meta--assist')).toContainText(
    'Assisted run — no records, best scores or unlocks changed.',
  );
  await expect(page.locator('.result-best')).not.toContainText('Personal best');
  await expect.poll(async () => (await readMeta(page))?.bestScore).toBe(0);
  const assistedMeta = await readMeta(page);
  expect(assistedMeta?.runHistory?.[0]?.assisted).toBe(true);
  expect(assistedMeta?.runsPlayed).toBe(0);

  // Scored loss with 3 party members and 25 cards unlocks two milestones and lists them on the result.
  const milestoneRun = structuredClone(createRun('emberkit', { seed: 555 }));
  milestoneRun.party.push(
    { uid: 'm900', speciesId: 'tidepaw', hp: 10, maxHp: 60 },
    { uid: 'm901', speciesId: 'mossling', hp: 10, maxHp: 60 },
  );
  let nextUid = 9000;
  while (milestoneRun.deck.length < 25) {
    milestoneRun.deck.push({ uid: `c${nextUid}`, cardId: 'ember_pounce', upgraded: false });
    nextUid += 1;
  }
  milestoneRun.phase = 'lost';
  milestoneRun.path = [milestoneRun.map.rows[0][0].id];
  milestoneRun.endedAt = Date.now();
  await loadState(page, { meta: FULL_META, run: milestoneRun });
  await expect(page.locator('.result-screen')).toBeVisible();
  const milestoneSection = page.locator('.result-milestones');
  await expect(milestoneSection).toBeVisible();
  await expect(milestoneSection.getByRole('heading', { name: 'Milestones unlocked' })).toBeVisible();
  await expect(milestoneSection.locator('.result-milestone[data-milestone-id="full_party"]')).toContainText('Full House');
  await expect(milestoneSection.locator('.result-milestone[data-milestone-id="full_party"]')).toContainText('Pack Leader');
  await expect(milestoneSection.locator('.result-milestone[data-milestone-id="deck_master"]')).toContainText(
    'Deck Fashioner',
  );
  await expect(milestoneSection.locator('.result-milestone[data-milestone-id="deck_master"]')).toContainText(
    'Deckwright',
  );
  expect(errors).toEqual([]);

  // Daily archive loss: archive note is shown and no Daily result or attempt is recorded.
  const archiveRun = createRun('emberkit', {
    seed: 777,
    isDaily: true,
    dailyDate: yesterday,
    dailyPractice: true,
    dailyArchive: true,
  });
  archiveRun.phase = 'lost';
  archiveRun.path = [archiveRun.map.rows[0][0].id];
  archiveRun.endedAt = Date.now();
  await loadState(page, { meta: FULL_META, run: archiveRun });
  await expect(page.locator('.result-screen')).toBeVisible();
  await expect(page.locator('.result-score__meta--archive')).toContainText(
    'Daily archive practice — streaks, records and attempts were not changed.',
  );
  await expect(page.locator('.result-screen')).not.toContainText("was already scored today");
  await expect.poll(async () => Object.keys((await readMeta(page))?.dailyResults ?? {})).toEqual([]);
  const archiveMeta = await readMeta(page);
  expect(archiveMeta?.runHistory?.[0]?.dailyArchive).toBe(true);
  expect(archiveMeta?.runHistory?.[0]?.dailyPractice).toBe(true);
  expect(archiveMeta?.dailyAttempts).toEqual({});
  expect(errors).toEqual([]);
});
