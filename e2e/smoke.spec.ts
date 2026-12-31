import { test, expect, type Page } from '@playwright/test';

const RUN_KEY = 'wildkin.run.v1';
const META_KEY = 'wildkin.meta.v1';

interface SavedRun {
  version: number;
  seed: number;
  oath: number;
  isDaily: boolean;
  summitLeg: number;
  eventChoices: Record<string, string>;
  phase: string;
  seenSpecies: string[];
  gauntlet?: { round: number; totalRounds: number; cleared: number; order: string[] };
  map: unknown;
  battle: {
    enemies: Array<{ speciesId: string }>;
    hand: unknown[];
  } | null;
}

async function readRun(page: Page): Promise<SavedRun | null> {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null') as SavedRun | null, RUN_KEY);
}

async function readMeta(page: Page): Promise<Record<string, unknown> | null> {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null') as Record<string, unknown> | null, META_KEY);
}

/** Mirror of src/game/seed.ts getDailySeed() for the current UTC day. */
function expectedDailyCode(): string {
  const dateKey = new Date().toISOString().slice(0, 10);
  let hash = 0x811c9dc5;
  for (const ch of `wildkin-daily:${dateKey}`) {
    hash ^= ch.charCodeAt(0);
    hash = Math.imul(hash, 0x01000193);
  }
  return ((hash >>> 0) >>> 0).toString(36).toUpperCase();
}

async function resetToTitle(page: Page): Promise<void> {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.locator('.title-screen')).toBeVisible();
}

test('title shows new controls, custom seed starts a run, battle progress survives reload', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await resetToTitle(page);

  await expect(page.locator('.title-field-guide')).toBeVisible();
  await expect(page.locator('.title-backup')).toBeVisible();
  await expect(page.locator('.title-seed-input')).toBeVisible();
  await expect(page.locator('.title-daily-btn')).toBeVisible();
  await expect(page.locator('.starter-pick.is-selected')).toBeVisible();
  await expect(page.locator('.title-start')).toBeEnabled();

  // The input drops characters outside 0-9 / A-Z instead of showing the error state.
  await page.locator('.title-seed-input').fill('!!!');
  await expect(page.locator('.title-seed-input')).toHaveValue('');
  await expect(page.locator('.title-seed-error')).toHaveCount(0);
  await expect(page.locator('.title-start')).toBeEnabled();

  // A 7-character code that exceeds 32 bits (WILDKIN) is also valid.
  await page.locator('.title-seed-input').fill('wildkin');
  await expect(page.locator('.title-seed-input')).toHaveValue('WILDKIN');
  await expect(page.locator('.title-seed-error')).toHaveCount(0);
  await expect(page.locator('.seed-note')).toContainText('WILDKIN');
  await expect(page.locator('.title-start')).toBeEnabled();

  // A valid base-36 seed is accepted and shown back in uppercase.
  await page.locator('.title-seed-input').fill('test');
  await expect(page.locator('.title-seed-input')).toHaveValue('TEST');
  await expect(page.locator('.title-seed-error')).toHaveCount(0);
  await expect(page.locator('.seed-note')).toContainText('TEST');
  await expect(page.locator('.title-start')).toBeEnabled();

  const expectedSeed = parseInt('TEST', 36) >>> 0;

  await page.locator('.title-start').click();
  await expect(page.locator('.map-screen')).toBeVisible();
  await expect.poll(async () => (await readRun(page))?.seed).toBe(expectedSeed);

  const firstRun = await readRun(page);
  expect(firstRun).not.toBeNull();
  expect(firstRun!.version).toBe(7);
  expect(firstRun!.summitLeg).toBe(0);
  expect(firstRun!.eventChoices).toEqual({});
  expect(firstRun!.oath).toBe(0);
  expect(firstRun!.isDaily).toBe(false);
  const firstMap = JSON.stringify(firstRun!.map);

  // Travel into the first wild encounter.
  await page.locator('.map-node.is-available').first().click();
  await page.locator('.map-travel').click();
  await expect(page.locator('.battle-screen')).toBeVisible();
  await expect(page.locator('.hand-card').first()).toBeVisible();
  await expect(page.locator('.dock-endturn')).toBeVisible();

  await expect.poll(async () => (await readRun(page))?.phase).toBe('battle');
  const beforePlay = await readRun(page);
  expect(beforePlay?.battle).toBeTruthy();
  expect(beforePlay!.battle!.hand.length).toBeGreaterThan(0);
  expect(beforePlay!.seenSpecies).toContain(beforePlay!.battle!.enemies[0].speciesId);

  // Play one card when possible; otherwise end the turn and wait for the enemy.
  const playable = page.locator('.hand-card.is-playable').first();
  if ((await playable.count()) > 0) {
    await playable.evaluate((el) => (el as HTMLElement).click());
    const playButton = page.locator('.dock-play');
    await expect(playButton).toBeEnabled();
    await playButton.click();
    await page.waitForTimeout(500);
  } else {
    await page.locator('.dock-endturn').click();
    await page.waitForTimeout(1400);
  }

  // A card cannot end this full-health fight, so the battle screen stays up.
  await expect(page.locator('.battle-screen')).toBeVisible();
  await page.waitForTimeout(400);

  const savedBeforeReload = await readRun(page);
  expect(savedBeforeReload?.phase).toBe('battle');
  expect(savedBeforeReload!.battle).toBeTruthy();
  expect(savedBeforeReload!.battle!.hand.length).toBeLessThan(beforePlay!.battle!.hand.length);
  expect(errors).toEqual([]);

  // Reloading resumes the same battle from the saved run.
  await page.reload();
  await expect(page.locator('.battle-screen')).toBeVisible();
  await expect(page.locator('.hand-card')).toHaveCount(savedBeforeReload!.battle!.hand.length);
  const afterReload = await readRun(page);
  expect(afterReload?.battle?.enemies[0].speciesId).toBe(savedBeforeReload!.battle!.enemies[0].speciesId);

  // Return to title, start a second run with the same seed, and confirm the map matches.
  await page.locator('button[aria-label="Open menu"]').click();
  const menu = page.getByRole('dialog', { name: 'Menu' });
  await expect(menu).toBeVisible();
  await menu.getByRole('button', { name: /Save & return to title/i }).click();
  await expect(page.locator('.title-screen')).toBeVisible();
  await expect(page.locator('.title-continue')).toBeVisible();

  await expect(page.locator('.title-slot')).toHaveCount(1);
  await page.locator('.title-seed-input').fill('TEST');
  await page.locator('.title-start').click();
  // A second climb uses a free slot, so no replacement prompt appears.
  await expect(page.getByRole('dialog', { name: 'All climb slots are full' })).toHaveCount(0);
  await expect(page.locator('.map-screen')).toBeVisible();
  await expect.poll(async () => (await readRun(page))?.seed).toBe(expectedSeed);
  const secondRun = await readRun(page);
  expect(secondRun!.id).not.toBe(firstRun!.id);
  expect(JSON.stringify(secondRun!.map)).toBe(firstMap);
  const savedSlots = await page.evaluate(
    () => JSON.parse(localStorage.getItem('wildkin.runs.v1') ?? '[]') as Array<{ id: string }>,
  );
  expect(savedSlots).toHaveLength(2);
  expect(savedSlots.some((slot) => slot.id === firstRun!.id)).toBe(true);
  expect(errors).toEqual([]);
});

test('daily seed, field guide, and Oath picker work', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await resetToTitle(page);

  // Daily toggle fills in today's shared UTC seed, and clicking again clears it.
  await page.locator('.title-daily-btn').click();
  const dailyCode = await page.locator('.title-seed-input').inputValue();
  expect(dailyCode).toMatch(/^[0-9A-Z]{1,7}$/);
  expect(dailyCode).toBe(expectedDailyCode());
  await expect(page.locator('.seed-note')).toContainText('Daily Spire');
  await expect(page.locator('.title-daily-btn')).toHaveAttribute('aria-pressed', 'true');

  await page.locator('.title-daily-btn').click();
  await expect(page.locator('.title-seed-input')).toHaveValue('');
  await expect(page.locator('.seed-note')).toHaveCount(0);
  await expect(page.locator('.title-daily-btn')).toHaveAttribute('aria-pressed', 'false');

  await page.locator('.title-daily-btn').click();
  await expect(page.locator('.title-seed-input')).toHaveValue(dailyCode);

  // Field Guide opens, shows the unknown-wildkin journal and Records tab, and closes with Escape.
  await page.locator('.title-field-guide').click();
  const guide = page.getByRole('dialog', { name: 'Field Guide' });
  await expect(guide).toBeVisible();
  await expect(guide.locator('[data-species-id="emberkit"]')).toBeVisible();
  await expect(guide.locator('[data-species-id="cindercub"]')).toHaveAttribute('data-status', 'unknown');
  await guide.getByRole('tab', { name: /Records/i }).click();
  await expect(guide.getByRole('heading', { name: 'Starter records' })).toBeVisible();
  await expect(guide.getByRole('heading', { name: 'Daily Spire' })).toBeVisible();
  await expect(guide.getByText('No Daily Spire runs yet.', { exact: false })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(guide).toBeHidden();

  // Unlock two Oath ranks through meta and reload so the title reads the saved records.
  await page.evaluate(
    ({ key }) => {
      const current = JSON.parse(localStorage.getItem(key) ?? 'null') as Record<string, unknown> | null;
      localStorage.setItem(
        key,
        JSON.stringify({
          ...(current ?? {}),
          unlockedStarters: ['emberkit', 'tidepaw', 'mossling', 'voltfin'],
          oathUnlocked: 2,
          runsPlayed: 3,
          runsWon: 1,
          bestScore: 500,
          highestFloor: 13,
          totalCaught: 4,
        }),
      );
    },
    { key: META_KEY },
  );
  await page.reload();
  await expect(page.locator('.title-screen')).toBeVisible();

  await expect(page.locator('.oath-pick')).toHaveCount(11);
  await expect(page.locator('.oath-pick.is-locked')).toHaveCount(8);
  await expect(page.locator('.oath-pick:not(.is-locked)')).toHaveCount(3);
  await expect(page.locator('.oath-pick.is-locked').first()).toBeDisabled();

  await page.locator('.oath-pick[aria-label="Oath II"]').click();
  await expect(page.locator('.oath-pick[aria-label="Oath II"]')).toHaveAttribute('aria-pressed', 'true');
  // The compact summary names the active rules; full rule text opens on demand.
  const oathDetails = page.locator('.oath-details');
  await expect(oathDetails.locator('.oath-details__names')).toContainText('Thick Hide');
  await expect(oathDetails.locator('.oath-details__names')).toContainText('Thin Air');
  await expect(oathDetails.locator('.oath-details__names')).not.toContainText("Warden's Ferment");
  await expect(oathDetails.locator('.oath-rules')).toBeHidden();
  await oathDetails.locator('summary').click();
  await expect(oathDetails.locator('.oath-rules')).toContainText('Thick Hide');
  await expect(oathDetails.locator('.oath-rules')).toContainText('Thin Air');
  await expect(oathDetails.locator('.oath-rules')).not.toContainText("Warden's Ferment");

  // Reloading resets the title screen's local seed field, so reselect the Daily seed.
  await page.locator('.title-daily-btn').click();
  await expect(page.locator('.title-seed-input')).toHaveValue(dailyCode);
  await expect(page.locator('.seed-note')).toContainText('Daily Spire');

  // Start with the Daily seed at Oath II.
  await page.locator('.title-start').click();
  await expect(page.locator('.map-screen')).toBeVisible();
  await expect.poll(async () => (await readRun(page))?.oath).toBe(2);
  const run = await readRun(page);
  expect(run?.seed).toBe(parseInt(dailyCode, 36) >>> 0);
  expect(run?.isDaily).toBe(true);
  expect(run?.oath).toBe(2);
  expect(errors).toEqual([]);
});

test('backup export and restore round trip', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await resetToTitle(page);

  await page.evaluate(
    ({ key }) => {
      localStorage.setItem(
        key,
        JSON.stringify({
          unlockedStarters: ['emberkit', 'tidepaw', 'mossling', 'voltfin'],
          bestScore: 777,
          runsWon: 2,
          runsPlayed: 5,
          highestFloor: 12,
          totalCaught: 7,
          oathUnlocked: 3,
          seenSpecies: ['cindercub'],
          caughtSpecies: ['cindercub'],
          starterRecords: { emberkit: { runs: 3, wins: 1, bestScore: 777, bestFloor: 12 } },
          dailyResults: {},
        }),
      );
    },
    { key: META_KEY },
  );
  await page.reload();
  await expect(page.locator('.title-screen')).toBeVisible();

  // Export a save code from the title screen.
  await page.locator('.title-backup').click();
  const backup = page.getByRole('dialog', { name: 'Back up & restore' });
  await expect(backup).toBeVisible();
  const code = await backup.locator('.backup-export-text').inputValue();
  const parsed = JSON.parse(code) as {
    format: string;
    version: number;
    meta: { bestScore: number; unlockedStarters: string[]; oathUnlocked: number };
    run: unknown;
    runs: unknown[];
  };
  expect(parsed.format).toBe('wildkin-save');
  expect(parsed.version).toBe(7);
  expect(parsed.runs).toEqual([]);
  expect(parsed.meta.bestScore).toBe(777);
  expect(parsed.meta.oathUnlocked).toBe(3);
  expect(parsed.meta.unlockedStarters).toEqual(expect.arrayContaining(['emberkit', 'tidepaw', 'mossling', 'voltfin']));
  expect(parsed.run).toBeNull();
  await page.keyboard.press('Escape');
  await expect(backup).toBeHidden();

  // Change the records, then restore the exported code.
  await page.evaluate(
    ({ key }) => {
      const current = JSON.parse(localStorage.getItem(key) ?? 'null') as Record<string, unknown> | null;
      localStorage.setItem(key, JSON.stringify({ ...(current ?? {}), bestScore: 10, runsWon: 0, runsPlayed: 1, oathUnlocked: 0 }));
    },
    { key: META_KEY },
  );
  await page.reload();
  await expect(page.locator('.title-screen')).toBeVisible();
  await expect.poll(async () => (await readMeta(page))?.bestScore).toBe(10);

  await page.locator('.title-backup').click();
  await expect(backup).toBeVisible();
  await backup.locator('.backup-import-text').fill(code);
  await backup.locator('.backup-restore').click();
  await expect(backup.locator('.backup-confirm')).toBeVisible();
  await backup.locator('.backup-confirm-yes').click();
  await expect(backup.getByRole('status')).toContainText('Save restored');

  await expect.poll(async () => (await readMeta(page))?.bestScore).toBe(777);
  const restored = await readMeta(page);
  expect(restored?.oathUnlocked).toBe(3);
  expect(restored?.runsWon).toBe(2);
  expect(restored?.caughtSpecies).toEqual(['cindercub']);
  await page.keyboard.press('Escape');
  await expect(backup).toBeHidden();

  // Invalid input shows an error and leaves the restored records alone.
  await page.locator('.title-backup').click();
  await expect(backup).toBeVisible();
  await backup.locator('.backup-import-text').fill('not a save');
  await backup.locator('.backup-restore').click();
  await expect(backup.locator('.backup-confirm')).toBeVisible();
  await backup.locator('.backup-confirm-yes').click();
  await expect(backup.getByRole('alert')).toContainText('not a Wildkin save');
  expect((await readMeta(page))?.bestScore).toBe(777);
  expect(errors).toEqual([]);
});

const RECAP_ENTRY = {
  id: 'run-recap-smoke',
  finishedAt: 1_700_000_000_000,
  starterId: 'emberkit',
  seed: 4242,
  oath: 0,
  isDaily: false,
  won: false,
  floor: 3,
  score: 120,
  caught: 0,
  relics: ['ember_charm'],
  party: ['emberkit', 'cindercub'],
  summitLeg: 0,
  recap: {
    deck: [
      { cardId: 'ember_pounce', upgraded: false },
      { cardId: 'cinder_guard', upgraded: true },
    ],
    route: ['wild', 'shop', 'wild'],
    stats: {
      damageDealt: 72,
      cardsPlayed: 11,
      cardDamage: { ember_pounce: 44 },
      bondEarned: 3,
      damageTaken: 38,
      biggestHitTaken: { amount: 14, source: 'Ember Nip' },
    },
    finalTurns: [
      {
        turn: 2,
        entries: [
          { kind: 'card', text: 'Played Ember Pounce.' },
          { kind: 'damage', text: 'Dealt 8 damage to Cindercub.' },
        ],
      },
      {
        turn: 3,
        entries: [{ kind: 'damage', text: 'Took 6 damage from Cindercub.' }],
      },
    ],
  },
};

test('high contrast setting, Warden Gauntlet start, and run recap work', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await resetToTitle(page);
  await expect(page.locator('.app')).not.toHaveClass(/game-high-contrast/);

  // High contrast switches on from Settings, changes real control styles, and saves.
  await page.locator('.title-settings').click();
  const settings = page.getByRole('dialog', { name: 'Settings' });
  await expect(settings).toBeVisible();
  const contrast = settings.getByRole('switch', { name: 'High contrast' });
  await expect(contrast).toHaveAttribute('aria-checked', 'false');
  await contrast.click();
  await expect(contrast).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('.app')).toHaveClass(/game-high-contrast/);
  await expect.poll(async () => (await readMeta(page))?.settings).toMatchObject({ highContrast: true });
  const contrastBorder = await page
    .locator('.title-gauntlet__btn')
    .evaluate((el) => `${getComputedStyle(el).borderTopWidth} ${getComputedStyle(el).borderTopColor}`);
  expect(contrastBorder).toBe('2px rgb(255, 243, 196)');
  await page.keyboard.press('Escape');
  await expect(settings).toBeHidden();

  // Add one finished climb with a saved recap to the records, then reload to check persistence.
  await page.evaluate(
    ({ key, entry }) => {
      const current = JSON.parse(localStorage.getItem(key) ?? 'null') as Record<string, unknown> | null;
      localStorage.setItem(key, JSON.stringify({ ...(current ?? {}), tutorialDone: true, runHistory: [entry] }));
    },
    { key: META_KEY, entry: RECAP_ENTRY },
  );
  await page.reload();
  await expect(page.locator('.title-screen')).toBeVisible();
  await expect(page.locator('.app')).toHaveClass(/game-high-contrast/);

  // The Field Guide Climb log opens a read-only recap with stats, deck and final turns.
  await page.locator('.title-field-guide').click();
  const guide = page.getByRole('dialog', { name: 'Field Guide' });
  await expect(guide).toBeVisible();
  await guide.getByRole('tab', { name: /Records/i }).click();
  const row = guide.locator('.fg-log-row[data-run-id="run-recap-smoke"]');
  await expect(row).toContainText('Emberkit');
  await expect(row).toContainText('120 pts');
  await row.locator('.fg-log-btn--recap').click();
  const recap = page.getByRole('dialog', { name: 'Run recap · Emberkit' });
  await expect(recap).toBeVisible();
  await expect(recap.locator('.run-recap__hero')).toContainText('Emberkit');
  await expect(recap.locator('.run-recap__score strong')).toHaveText('120');
  await expect(recap.locator('.run-recap__stats')).toContainText('72');
  await expect(recap.locator('.run-recap__stats')).toContainText('Damage dealt');
  await expect(recap.locator('.run-recap__deck')).toContainText('Ember Pounce');
  await expect(recap.locator('.run-recap__deck')).toContainText('Cinder Guard');
  await expect(recap.getByRole('heading', { name: 'Last turns before the fall' })).toBeVisible();
  await expect(recap.locator('.recap-timeline__turn')).toHaveCount(2);
  await expect(recap.locator('.recap-timeline')).toContainText('Played Ember Pounce.');
  await expect(recap.locator('.recap-timeline')).toContainText('Took 6 damage from Cindercub.');

  // Escape closes only the recap, returning focus to its button; a second Escape closes the guide.
  await page.keyboard.press('Escape');
  await expect(recap).toBeHidden();
  await expect(guide).toBeVisible();
  await expect(row.locator('.fg-log-btn--recap')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(guide).toBeHidden();

  // Starting a Warden Gauntlet opens the first Warden battle with the compact HUD labels.
  await page.locator('.title-gauntlet__btn').click();
  await expect(page.locator('.battle-screen')).toBeVisible();
  await expect.poll(async () => (await readRun(page))?.gauntlet?.round).toBe(1);
  const gauntletRun = await readRun(page);
  expect(gauntletRun?.gauntlet).toMatchObject({ round: 1, totalRounds: 3, cleared: 0 });
  expect(gauntletRun?.phase).toBe('battle');
  expect(gauntletRun?.oath).toBe(0);
  expect(gauntletRun?.isDaily).toBe(false);
  expect(gauntletRun?.summitLeg).toBe(0);
  await expect(page.locator('.run-hud__floor')).toContainText('Gauntlet 1/3');
  await expect(page.locator('.run-hud__sub')).toContainText('Grove Warden');
  await expect(page.locator('.hud-badge--gauntlet')).toContainText('Gauntlet 0/3');
  await expect(page.locator('.app')).toHaveClass(/game-high-contrast/);
  expect(errors).toEqual([]);
});
