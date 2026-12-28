import { test, expect, type Page } from '@playwright/test';
import { createRun, selectNode } from '../src/game/run';
import type { GameMap, RunState } from '../src/game/types';

const RUN_KEY = 'wildkin.run.v1';
const META_KEY = 'wildkin.meta.v1';

async function readRun(page: Page): Promise<RunState | null> {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null') as RunState | null, RUN_KEY);
}

async function readMeta(page: Page): Promise<Record<string, unknown> | null> {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null') as Record<string, unknown> | null, META_KEY);
}

/** Clear storage, load optional meta/run fixtures, then reload into the app. */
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

function utcDateKey(offsetDays = 0): string {
  return new Date(Date.now() + offsetDays * 86_400_000).toISOString().slice(0, 10);
}

/** Valid 13-floor path from the first floor-1 node to the boss. */
function bossPath(map: GameMap): string[] {
  let node = map.rows[0][0];
  const path = [node.id];
  while (node.next.length > 0) {
    node = map.nodes[node.next[0]];
    path.push(node.id);
  }
  return path;
}

function makeRewardRun(): RunState {
  const run = structuredClone(createRun('emberkit', { seed: 777 }));
  const node = run.map.rows[0][0];
  run.phase = 'reward';
  run.currentNodeId = node.id;
  run.reward = {
    nodeId: node.id,
    nodeType: node.type,
    gold: 24,
    cardChoices: ['riptide', 'flame_whip', 'static_nip'],
    cardChoiceMade: false,
    chosenCardId: null,
  };
  return run;
}

function makeEventRun(starterId: string, eventId: string, tweak?: (run: RunState) => void): RunState {
  const run = structuredClone(createRun(starterId, { seed: 777 }));
  const eventNode = Object.values(run.map.nodes).find((node) => node.type === 'event');
  if (!eventNode) throw new Error('Expected an event node on the seeded map');
  run.phase = 'event';
  run.currentNodeId = eventNode.id;
  run.eventVisit = { eventId, resolved: false };
  tweak?.(run);
  return run;
}

test('climb log, Oath records, Daily streak, copy, and replay work', async ({ page, context }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);

  const today = utcDateKey(0);
  const yesterday = utcDateKey(-1);
  const twoDaysAgo = utcDateKey(-2);
  const now = Date.now();
  const meta = {
    unlockedStarters: ['emberkit', 'tidepaw', 'mossling', 'voltfin'],
    bestScore: 1605,
    runsPlayed: 9,
    runsWon: 3,
    highestFloor: 16,
    totalCaught: 5,
    lastStarterId: 'emberkit',
    muted: false,
    seenSpecies: ['cindercub', 'magmaw', 'gloomstag'],
    caughtSpecies: ['cindercub'],
    starterRecords: {
      emberkit: { runs: 4, wins: 2, bestScore: 1240, bestFloor: 13 },
      tidepaw: { runs: 3, wins: 1, bestScore: 1605, bestFloor: 16 },
    },
    oathUnlocked: 2,
    dailyResults: {
      [today]: { date: today, starterId: 'mossling', score: 420, floor: 7, won: false },
      [yesterday]: { date: yesterday, starterId: 'emberkit', score: 800, floor: 13, won: true },
      [twoDaysAgo]: { date: twoDaysAgo, starterId: 'tidepaw', score: 300, floor: 5, won: false },
    },
    oathRecords: {
      '0': { runs: 4, wins: 1, bestScore: 1605, bestFloor: 16 },
      '2': { runs: 1, wins: 1, bestScore: 1240, bestFloor: 13 },
    },
    seedRecords: {
      '36': { seed: 36, starterId: 'tidepaw', oath: 0, score: 1605, floor: 16, won: true, at: now - 2000 },
      '123456789': { seed: 123456789, starterId: 'emberkit', oath: 2, score: 1240, floor: 13, won: true, at: now - 3000 },
      '999': { seed: 999, starterId: 'mossling', oath: 0, score: 420, floor: 7, won: false, at: now - 1000 },
    },
    runHistory: [
      {
        id: 'run-daily',
        finishedAt: now - 1000,
        starterId: 'mossling',
        seed: 999,
        oath: 0,
        isDaily: true,
        dailyDate: today,
        won: false,
        floor: 7,
        score: 420,
        caught: 0,
        relics: [],
        party: ['mossling'],
        summitLeg: 0,
      },
      {
        id: 'run-summit',
        finishedAt: now - 2000,
        starterId: 'tidepaw',
        seed: 36,
        oath: 0,
        isDaily: false,
        won: false,
        floor: 16,
        score: 1605,
        caught: 1,
        relics: [],
        party: ['tidepaw'],
        summitLeg: 1,
      },
      {
        id: 'run-win',
        finishedAt: now - 3000,
        starterId: 'emberkit',
        seed: 123456789,
        oath: 2,
        isDaily: false,
        won: true,
        floor: 13,
        score: 1240,
        caught: 2,
        relics: ['ember_charm'],
        party: ['emberkit', 'cindercub'],
        summitLeg: 0,
      },
    ],
    bestSummitFloor: 16,
  };

  await loadState(page, { meta });
  await expect(page.locator('.title-screen')).toBeVisible();

  // Start a run so Replay from the climb log must ask before replacing it.
  await page.locator('.title-start').click();
  await expect(page.locator('.map-screen')).toBeVisible();
  const initialRun = await readRun(page);
  expect(initialRun).not.toBeNull();
  await page.locator('button[aria-label="Open menu"]').click();
  const menu = page.getByRole('dialog', { name: 'Menu' });
  await menu.getByRole('button', { name: /Save & return to title/i }).click();
  await expect(page.locator('.title-screen')).toBeVisible();
  await expect(page.locator('.title-continue')).toBeVisible();

  await page.locator('.title-field-guide').click();
  const guide = page.getByRole('dialog', { name: 'Field Guide' });
  await expect(guide).toBeVisible();
  await guide.getByRole('tab', { name: /Records/i }).click();

  // Overall records include Summit depth and the current Daily streak.
  await expect(guide.locator('.fg-stat').filter({ hasText: 'Best Summit floor' })).toContainText('16');
  await expect(guide.locator('.fg-stat').filter({ hasText: 'Daily streak' })).toContainText('3');

  // Each Oath rank keeps its own records.
  const oath0 = guide.locator('tr[data-oath-rank="0"]');
  await expect(oath0.locator('td')).toHaveText(['4', '1', '1,605', '16']);
  const oath1 = guide.locator('tr[data-oath-rank="1"]');
  await expect(oath1.locator('td')).toHaveText(['0', '0', '—', '—']);
  const oath2 = guide.locator('tr[data-oath-rank="2"]');
  await expect(oath2).toContainText('Oath II');
  await expect(oath2.locator('td')).toHaveText(['1', '1', '1,240', '13']);

  // Best results by seed, sorted by score.
  await expect(guide.getByRole('heading', { name: 'Best by seed' })).toBeVisible();
  const seedRows = guide.locator('.fg-seed-list li');
  await expect(seedRows).toHaveCount(3);
  await expect(seedRows.nth(0)).toContainText('#10');
  await expect(seedRows.nth(0)).toContainText('Tidepaw');
  await expect(seedRows.nth(0)).toContainText('Warden down · Floor 16');
  await expect(seedRows.nth(0)).toContainText('1,605');
  await expect(seedRows.nth(1)).toContainText('#21I3V9');
  await expect(seedRows.nth(1)).toContainText('Oath II');
  await expect(seedRows.nth(1)).toContainText('1,240');

  // Climb log rows: base loss, Summit loss, and victory, with Replay and Copy on each.
  await expect(guide.getByRole('heading', { name: 'Climb log' })).toBeVisible();
  await expect(guide.locator('.fg-log-row')).toHaveCount(3);
  const dailyRow = guide.locator('.fg-log-row[data-run-id="run-daily"]');
  await expect(dailyRow).toContainText('Floor 7');
  await expect(dailyRow).toContainText(`Daily ${today}`);
  await expect(dailyRow.getByRole('button', { name: /Replay seed/ })).toBeVisible();
  await expect(dailyRow.getByRole('button', { name: /Copy result/ })).toBeVisible();

  const summitRow = guide.locator('.fg-log-row[data-run-id="run-summit"]');
  await expect(summitRow).toContainText('Summit 1 · Floor 16');
  await expect(summitRow).toContainText('Seed 10');
  await expect(summitRow).toContainText('1,605 pts');
  await expect(summitRow.getByRole('button', { name: /Replay seed/ })).toBeVisible();
  await expect(summitRow.getByRole('button', { name: /Copy result/ })).toBeVisible();

  const winRow = guide.locator('.fg-log-row[data-run-id="run-win"]');
  await expect(winRow).toContainText('Emberkit');
  await expect(winRow).toContainText('Victory');
  await expect(winRow).toContainText('Seed 21I3V9');
  await expect(winRow).toContainText('Oath II');
  await expect(winRow).toContainText('1,240 pts');

  // Copy puts the shared result text on the clipboard.
  await winRow.getByRole('button', { name: 'Copy result for seed 21I3V9' }).click();
  await expect(winRow.locator('.fg-log-btn.is-copied')).toHaveText('Copied!');
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard).toBe(
    'Wildkin — WIN with Emberkit (Oath II) · 1,240 pts · Seed 21I3V9\nPlay: https://wildkin-d17iwz-preview.freebuff.site',
  );

  // Daily summary, 14-day calendar, and today's cell.
  await expect(guide.locator('.fg-daily-summary')).toContainText('3 days');
  await expect(guide.locator('.fg-calendar > li')).toHaveCount(14);
  await expect(guide.locator('.fg-cal-day.is-today')).toHaveAttribute(
    'title',
    `${today}: Floor 7 with Mossling, 420 points`,
  );

  // Replay starts in a free climb slot, keeping the earlier climb, and uses the logged seed/starter/Oath.
  await winRow.getByRole('button', { name: 'Replay seed 21I3V9 with Emberkit at Oath II' }).click();
  await expect(page.getByRole('dialog', { name: 'Replace your climb with this replay?' })).toHaveCount(0);
  await expect(page.locator('.map-screen')).toBeVisible();
  await expect.poll(async () => (await readRun(page))?.seed).toBe(123456789);
  const replayed = await readRun(page);
  expect(replayed?.starterId).toBe('emberkit');
  expect(replayed?.oath).toBe(2);
  expect(replayed?.summitLeg).toBe(0);
  expect(replayed?.id).not.toBe(initialRun!.id);
  const savedSlots = await page.evaluate(
    () => JSON.parse(localStorage.getItem('wildkin.runs.v1') ?? '[]') as Array<{ id: string }>,
  );
  expect(savedSlots).toHaveLength(2);
  expect(savedSlots.some((slot) => slot.id === initialRun!.id)).toBe(true);
  expect(errors).toEqual([]);
});

test('base win result offers Keep climbing and Summit state persists', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  const wonRun = structuredClone(createRun('emberkit', { seed: 4242, oath: 2 }));
  wonRun.phase = 'won';
  wonRun.path = bossPath(wonRun.map);
  expect(wonRun.path).toHaveLength(13);
  wonRun.battlesWon = 13;
  wonRun.totalCaught = 2;
  wonRun.relics = ['ember_charm'];
  wonRun.gold = 100;
  wonRun.seenSpecies = ['cindercub'];
  wonRun.caughtSpecies = ['cindercub'];
  wonRun.endedAt = 1_700_000_000_000;

  await loadState(page, { run: wonRun });
  await expect(page.locator('.result-screen')).toBeVisible();
  await expect(page.locator('.result-hero h1')).toHaveText('The Spire Blooms for You');
  await expect(page.locator('.result-stamp')).toHaveText('Victory');
  await expect(page.locator('.result-score__meta--oath')).toContainText('Best at Oath II:');
  await expect(page.locator('.result-share__preview')).toContainText('WIN with Emberkit (Oath II)');

  const summitButton = page.getByRole('button', { name: 'Keep climbing into Summit 1' });
  await expect(summitButton).toBeVisible();
  await expect(summitButton).toContainText('Keep climbing · Summit 1');

  const meta = await readMeta(page);
  expect(meta?.runHistory).toHaveLength(1);
  expect(meta?.oathRecords).toMatchObject({ '2': { runs: 1, wins: 1 } });

  await summitButton.click();
  await expect(page.locator('.map-screen')).toBeVisible();
  await expect.poll(async () => (await readRun(page))?.summitLeg).toBe(1);
  const summitRun = await readRun(page);
  expect(summitRun?.phase).toBe('map');
  expect(summitRun?.path).toEqual([]);
  expect(summitRun?.seed).toBe(4242);
  expect(summitRun?.starterId).toBe('emberkit');
  expect(summitRun?.oath).toBe(2);
  await expect(page.locator('.map-heading__kicker')).toHaveText('Summit 1');
  await expect(page.locator('.map-heading h2')).toHaveText('The Summit Above');
  await expect(page.locator('.run-hud__floor')).toContainText('Summit 1');
  await expect(page.locator('.run-hud__floor')).toContainText('Floor 1');

  // Reloading resumes the Summit climb, and the title card shows Summit plus the absolute floor.
  await page.reload();
  await expect(page.locator('.map-screen')).toBeVisible();
  await expect.poll(async () => (await readRun(page))?.summitLeg).toBe(1);
  await page.locator('button[aria-label="Open menu"]').click();
  const menu = page.getByRole('dialog', { name: 'Menu' });
  await menu.getByRole('button', { name: /Save & return to title/i }).click();
  await expect(page.locator('.title-screen')).toBeVisible();
  await expect(page.locator('.title-continue h2')).toContainText('Emberkit · Summit 1 · Floor 14');
  await page.locator('.title-continue').getByRole('button', { name: /Continue climb/i }).click();
  await expect(page.locator('.map-screen')).toBeVisible();
  await expect(page.locator('.map-heading__kicker')).toHaveText('Summit 1');
  expect(errors).toEqual([]);
});

test('wildkin encounters and reactive event options follow party, relics, and earlier choices', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  // Species encounter: owned Cindercub appears in the UI, and training falls back to 25 gold
  // because this deck has no un-upgraded Cindercub signature cards.
  const encounterRun = makeEventRun('emberkit', 'encounter_cindercub', (run) => {
    run.party.push({ uid: 'm-quest-1', speciesId: 'cindercub', hp: 46, maxHp: 46 });
  });
  await loadState(page, { run: encounterRun });
  await expect(page.locator('.event-screen')).toBeVisible();
  await expect(page.locator('.event-kicker')).toHaveText('Wildkin Encounter');
  await expect(page.locator('.event-card h1')).toHaveText('The Soot-Paw Trial');
  await expect(page.locator('.event-encounter-pill')).toContainText('Cindercub');

  const trainButton = page.getByRole('button', { name: /Roar back and coach its flame/ });
  await expect(trainButton).toBeVisible();
  await expect(trainButton).toBeEnabled();
  await trainButton.click();
  await expect(page.locator('.event-result')).toContainText('Choice made');
  await expect(page.locator('.event-result')).toContainText('Roar back and coach its flame');
  await expect.poll(async () => (await readRun(page))?.gold).toBe(65);
  const afterEncounter = await readRun(page);
  expect(afterEncounter?.eventVisit?.resolved).toBe(true);
  expect(afterEncounter?.eventChoices.encounter_cindercub).toBe('roar_together');
  await page.getByRole('button', { name: /Continue climb/i }).click();
  await expect(page.locator('.map-screen')).toBeVisible();

  // Standard event without a fire wildkin or Hearthleaf Tea hides those extra options.
  await loadState(page, { run: makeEventRun('tidepaw', 'ember_campfire') });
  await expect(page.locator('.event-screen')).toBeVisible();
  await expect(page.locator('.event-kicker')).toHaveText('Mystery Event');
  await expect(page.locator('.event-card h1')).toHaveText('The Ember Campfire');
  await expect(page.getByRole('button', { name: /Rest beside the embers/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Train beside the fire with a fire wildkin/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Brew Hearthleaf Tea at the embers/ })).toHaveCount(0);

  // A fire wildkin in the reserve opens the training option; holding Hearthleaf Tea opens the tea option.
  const fireAndTea = makeEventRun('tidepaw', 'ember_campfire', (run) => {
    run.relics.push('hearth_tea');
    run.reserve.push({ uid: 'm-reserve-1', speciesId: 'cindercub', hp: 46, maxHp: 46 });
  });
  await loadState(page, { run: fireAndTea });
  await expect(page.locator('.event-screen')).toBeVisible();
  await expect(page.getByRole('button', { name: /Rest beside the embers/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Train beside the fire with a fire wildkin/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Brew Hearthleaf Tea at the embers/ })).toBeVisible();

  // An earlier choice opens a later-event option.
  const choiceRun = makeEventRun('tidepaw', 'mossy_shrine', (run) => {
    run.eventChoices = { lost_satchel: 'leave_it' };
  });
  await loadState(page, { run: choiceRun });
  await expect(page.locator('.event-screen')).toBeVisible();
  await expect(page.getByRole('button', { name: /Thank the bramble that followed you/ })).toBeVisible();
  expect(errors).toEqual([]);
});

test.describe('keyword tips on reward cards (touch)', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('stay on screen, intercept taps, and do not choose the card', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));

    await loadState(page, { run: makeRewardRun() });
    await expect(page.locator('.reward-cards')).toBeVisible();

    const card = page.locator('.reward-card-btn').filter({ hasText: 'Riptide' });
    const keyword = card.locator('.kw', { hasText: 'Vulnerable' });
    const tip = page.locator('.kw-tip');

    // Keywords inside the card button stay plain spans, while the card's accessible name includes their definitions.
    await expect(card.locator('button.kw')).toHaveCount(0);
    await expect(keyword).toHaveJSProperty('tagName', 'SPAN');
    await expect(card).toHaveAccessibleName(
      /Keyword help: Vulnerable: A Vulnerable monster takes 50% more attack damage\./,
    );

    await keyword.tap();
    await expect(tip).toBeVisible();
    await expect(tip).toContainText('A Vulnerable monster takes 50% more attack damage.');
    await expect(tip).toContainText('Vulnerable drops by 1 at the end of its turn.');

    // The whole tip stays inside the viewport and its own text is not cut off.
    const metrics = await tip.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      return {
        left: rect.left,
        top: rect.top,
        right: rect.right,
        bottom: rect.bottom,
        vw: window.innerWidth,
        vh: window.innerHeight,
        scrollWidth: el.scrollWidth,
        clientWidth: el.clientWidth,
        scrollHeight: el.scrollHeight,
        clientHeight: el.clientHeight,
      };
    });
    expect(metrics.left).toBeGreaterThanOrEqual(8);
    expect(metrics.top).toBeGreaterThanOrEqual(8);
    expect(metrics.right).toBeLessThanOrEqual(metrics.vw - 8);
    expect(metrics.bottom).toBeLessThanOrEqual(metrics.vh - 8);
    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 1);
    expect(metrics.scrollHeight).toBeLessThanOrEqual(metrics.clientHeight + 1);

    // Reading a keyword does not pick the card, and tapping the tip itself must not pass through to the card.
    await expect(card).not.toHaveClass(/is-chosen/);
    await tip.tap();
    await expect(tip).toBeVisible();
    await expect(card).not.toHaveClass(/is-chosen/);
    expect((await readRun(page))?.reward?.cardChoiceMade).toBe(false);

    // Tapping elsewhere closes the tip.
    await page.locator('.reward-hero h1').tap();
    await expect(tip).toHaveCount(0);

    // Scrolling the keyword out of the carousel closes the tip.
    await keyword.tap();
    await expect(tip).toBeVisible();
    const carousel = page.locator('.reward-cards');
    await carousel.evaluate((el) => {
      el.scrollLeft = el.scrollWidth;
    });
    await expect(tip).toHaveCount(0);
    await expect(card).not.toHaveClass(/is-chosen/);
    await carousel.evaluate((el) => {
      el.scrollLeft = 0;
    });

    // The card still picks normally.
    await card.locator('.wk-card__name').tap();
    await expect(card).toHaveClass(/is-chosen/);
    expect(errors).toEqual([]);
  });
});

test('keyword buttons work from the keyboard and Escape only closes the tip', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await loadState(page, { run: makeRewardRun() });
  await expect(page.locator('.reward-cards')).toBeVisible();
  await page.getByRole('button', { name: /Open deck/ }).click();
  const dialog = page.getByRole('dialog', { name: /Your deck/ });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Close dialog' })).toBeFocused();

  // Keyboard Tab moves through the deck filters and reaches the first keyword as a real button.
  const keyword = dialog.locator('button.kw').first();
  let reachedKeyword = false;
  for (let step = 0; step < 60; step += 1) {
    await page.keyboard.press('Tab');
    if (await keyword.evaluate((el) => el === document.activeElement)) {
      reachedKeyword = true;
      break;
    }
  }
  expect(reachedKeyword).toBe(true);
  await expect(keyword).toBeFocused();
  await expect(keyword).toHaveText('Switch');

  await page.keyboard.press('Enter');
  const tip = page.locator('.kw-tip');
  await expect(tip).toBeVisible();
  await expect(tip).toContainText('Swapping the active wildkin costs 1 Energy. Switch cards do it for free.');
  await expect(keyword).toHaveAttribute('aria-expanded', 'true');
  const tipId = await keyword.getAttribute('aria-describedby');
  expect(tipId).toBeTruthy();
  await expect(tip).toHaveAttribute('id', tipId!);

  // Escape closes only the tip, not the deck dialog.
  await page.keyboard.press('Escape');
  await expect(tip).toHaveCount(0);
  await expect(dialog).toBeVisible();
  await expect(keyword).toBeFocused();
  await expect(keyword).toHaveAttribute('aria-expanded', 'false');

  // Space opens it again, and tabbing away closes it.
  await page.keyboard.press('Space');
  await expect(tip).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(tip).toHaveCount(0);

  // A second Escape closes the dialog now that no tip is open.
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();

  // Clicking a hovered keyword pins it open; a second click closes it even while the pointer stays over it.
  await page.getByRole('button', { name: /Open deck/ }).click();
  await expect(dialog).toBeVisible();
  const switchKeyword = dialog.locator('button.kw', { hasText: 'Switch' }).first();
  await switchKeyword.hover();
  await expect(tip).toBeVisible();
  await switchKeyword.click();
  await expect(tip).toBeVisible();
  await switchKeyword.click();
  await expect(tip).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('title keeps Start in view at 1280x800 with Daily streak data (fresh save)', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1280, height: 800 });

  const today = utcDateKey(0);
  const meta = {
    unlockedStarters: ['emberkit', 'tidepaw', 'mossling', 'voltfin'],
    oathUnlocked: 0,
    bestScore: 1240,
    runsPlayed: 5,
    runsWon: 1,
    highestFloor: 13,
    totalCaught: 2,
    lastStarterId: 'emberkit',
    dailyResults: {
      [today]: { date: today, starterId: 'emberkit', score: 420, floor: 7, won: false },
      [utcDateKey(-1)]: { date: utcDateKey(-1), starterId: 'emberkit', score: 800, floor: 13, won: true },
      [utcDateKey(-2)]: { date: utcDateKey(-2), starterId: 'tidepaw', score: 300, floor: 5, won: false },
    },
  };

  await loadState(page, { meta });
  await expect(page.locator('.title-screen')).toBeVisible();
  await expect(page.locator('.seed-daily-result')).toContainText('Streak 3 days');
  await expect(page.locator('.title-daily-streak')).toHaveText('3');

  const box = await page.locator('.title-start').boundingBox();
  expect(box).not.toBeNull();
  expect(box!.y).toBeGreaterThanOrEqual(0);
  expect(box!.y + box!.height).toBeLessThanOrEqual(800);
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(1280);
  await expect(page.locator('.title-start')).toBeEnabled();
  expect(errors).toEqual([]);
});

// With Oath unlocked and today's Daily result shown, the compact short-desktop layout
// keeps Start above the fold at 1280x800.
test('title keeps Start in view at 1280x800 when Oath is unlocked and today has a Daily result', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1280, height: 800 });

  const today = utcDateKey(0);
  const meta = {
    unlockedStarters: ['emberkit', 'tidepaw', 'mossling', 'voltfin'],
    oathUnlocked: 2,
    bestScore: 1240,
    runsPlayed: 5,
    runsWon: 1,
    highestFloor: 13,
    totalCaught: 2,
    lastStarterId: 'emberkit',
    dailyResults: {
      [today]: { date: today, starterId: 'emberkit', score: 420, floor: 7, won: false },
      [utcDateKey(-1)]: { date: utcDateKey(-1), starterId: 'emberkit', score: 800, floor: 13, won: true },
      [utcDateKey(-2)]: { date: utcDateKey(-2), starterId: 'tidepaw', score: 300, floor: 5, won: false },
    },
  };

  await loadState(page, { meta });
  await expect(page.locator('.title-screen')).toBeVisible();
  await expect(page.locator('.seed-daily-result')).toContainText('Streak 3 days');
  await expect(page.locator('.title-daily-streak')).toHaveText('3');

  // Rich title state: Oath unlocked, today's Daily result, and a typed seed hint.
  await page.locator('#title-seed-input').fill('ABC123');
  await expect(page.locator('.seed-box__hint')).toContainText('Seed ABC123');
  for (const viewport of [
    { width: 1280, height: 800 },
    { width: 1366, height: 768 },
    { width: 1024, height: 768 },
  ]) {
    await page.setViewportSize(viewport);
    const label = `${viewport.width}x${viewport.height}`;
    const box = await page.locator('.title-start').boundingBox();
    expect(box, label).not.toBeNull();
    expect(box!.y, label).toBeGreaterThanOrEqual(0);
    expect(box!.y + box!.height, label).toBeLessThanOrEqual(viewport.height);
  }
  expect(errors).toEqual([]);
});

test('three climb slots, active rule badges, full-slot replacement, and backups keep every climb', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const runsKey = 'wildkin.runs.v1';
  const activeKey = 'wildkin.active-run.v1';
  const today = utcDateKey(0);
  const first = createRun('emberkit', { seed: 111, oath: 2, isDaily: true, dailyDate: today });
  const second = createRun('tidepaw', { seed: 222 });
  const third = createRun('mossling', { seed: 333 });

  await page.goto('/');
  await page.evaluate(
    ({ first, second, third, runsKey, activeKey, runKey, metaKey }) => {
      localStorage.clear();
      localStorage.setItem(
        metaKey,
        JSON.stringify({ unlockedStarters: ['emberkit', 'tidepaw', 'mossling', 'voltfin'], oathUnlocked: 2, lastStarterId: 'emberkit' }),
      );
      localStorage.setItem(runsKey, JSON.stringify([first, second, third]));
      localStorage.setItem(activeKey, first.id);
      localStorage.setItem(runKey, JSON.stringify(first));
    },
    { first, second, third, runsKey, activeKey, runKey: RUN_KEY, metaKey: META_KEY },
  );
  await page.reload();
  await expect(page.locator('.map-screen')).toBeVisible();

  // Active Oath and Daily badges show in the run header, with full rules in the menu.
  await expect(page.locator('.hud-badge--oath')).toContainText('Oath II');
  await expect(page.locator('.hud-badge--daily')).toContainText('Daily');
  const future = page.locator('.map-node.is-future').last();
  await future.click();
  await expect(page.locator('.map-stop h2')).not.toHaveText('Choose your path');
  await expect(page.locator('.map-stop__hint')).not.toContainText('not connected');
  await expect(page.locator('.map-route').first()).toBeVisible();

  await page.locator('button[aria-label="Open menu"]').click();
  const menu = page.getByRole('dialog', { name: 'Menu' });
  const oathRules = menu.getByLabel('Active Oath rules');
  await expect(oathRules).toContainText('Oath II');
  await expect(oathRules).toContainText('Thick Hide');
  await expect(oathRules).toContainText('Thin Air');
  await expect(menu.getByLabel('Daily Spire active')).toContainText('Shared seed');
  await menu.getByRole('button', { name: /Save & return to title/i }).click();
  await expect(page.locator('.title-screen')).toBeVisible();
  await expect(page.locator('.title-slot')).toHaveCount(3);
  await expect(page.locator('.title-continue h2')).toContainText('Emberkit');

  // Backups include all three climbs.
  await page.locator('.title-backup').click();
  const backup = page.getByRole('dialog', { name: 'Back up & restore' });
  const code = await backup.locator('.backup-export-text').inputValue();
  const payload = JSON.parse(code) as {
    version: number;
    run: { id: string } | null;
    runs: Array<{ id: string; starterId: string }>;
  };
  expect(payload.version).toBe(6);
  expect(payload.runs.map((run) => run.starterId)).toEqual(['emberkit', 'tidepaw', 'mossling']);
  expect(payload.run?.id).toBe(first.id);
  await page.keyboard.press('Escape');
  await expect(backup).toBeHidden();
  await expect(page.locator('.title-backup')).toBeFocused();

  // Starter opening deck and signature cards open in full, and focus returns to the trigger.
  const fullDeckButton = page.getByRole('button', { name: /View full opening deck and signature cards for Emberkit/ });
  await fullDeckButton.click();
  const deckDialog = page.getByRole('dialog', { name: /Emberkit · opening deck/ });
  await expect(deckDialog.locator('.starter-deck-row')).toHaveCount(6);
  await expect(deckDialog.locator('.starter-deck-row').first()).toContainText('×2');
  await expect(deckDialog.locator('.starter-sig-grid .wk-card')).toHaveCount(4);
  await page.keyboard.press('Escape');
  await expect(deckDialog).toBeHidden();
  await expect(fullDeckButton).toBeFocused();

  // Pick another slot and continue that climb.
  await page.locator('.title-slot__main', { hasText: 'Tidepaw' }).click();
  await expect(page.locator('.title-continue h2')).toContainText('Tidepaw');
  await page.locator('.title-continue').getByRole('button', { name: /Continue climb/i }).click();
  await expect(page.locator('.map-screen')).toBeVisible();
  await expect.poll(async () => (await readRun(page))?.seed).toBe(222);
  await expect(page.locator('.hud-badge--oath')).toHaveCount(0);

  // Abandon one slot from the title screen, then fill the free slot with a new climb.
  await page.locator('button[aria-label="Open menu"]').click();
  await page.getByRole('dialog', { name: 'Menu' }).getByRole('button', { name: /Save & return to title/i }).click();
  await expect(page.locator('.title-screen')).toBeVisible();
  await expect(page.locator('.title-continue h2')).toContainText('Tidepaw');
  await page.getByRole('button', { name: /Abandon saved climb: Mossling/ }).click();
  const deleteDialog = page.getByRole('dialog', { name: 'Abandon saved climb?' });
  await deleteDialog.getByRole('button', { name: 'Abandon climb' }).click();
  await expect(page.locator('.title-slot')).toHaveCount(2);

  await page.locator('.title-start').click();
  await expect(page.locator('.map-screen')).toBeVisible();
  await expect
    .poll(async () => page.evaluate((key) => (JSON.parse(localStorage.getItem(key) ?? '[]') as unknown[]).length, runsKey))
    .toBe(3);
  const freeSlotRun = await readRun(page);
  expect(freeSlotRun).not.toBeNull();
  const freeSlotSeed = freeSlotRun!.seed;

  // With every slot full, a new run asks before replacing the selected climb.
  await page.locator('button[aria-label="Open menu"]').click();
  await page.getByRole('dialog', { name: 'Menu' }).getByRole('button', { name: /Save & return to title/i }).click();
  await expect(page.locator('.title-slot')).toHaveCount(3);
  await page.locator('.title-slot__main', { hasText: 'Tidepaw' }).click();
  await page.locator('.title-start').click();
  const fullDialog = page.getByRole('dialog', { name: 'All climb slots are full' });
  await expect(fullDialog).toContainText('Tidepaw');
  await fullDialog.getByRole('button', { name: /Replace climb & start/i }).click();
  await expect(page.locator('.map-screen')).toBeVisible();
  const afterReplace = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? '[]') as Array<{ seed: number }>,
    runsKey,
  );
  expect(afterReplace).toHaveLength(3);
  expect(afterReplace.some((run) => run.seed === 222)).toBe(false);
  expect(afterReplace.some((run) => run.seed === 333)).toBe(false);
  expect(afterReplace.some((run) => run.seed === 111)).toBe(true);
  expect(afterReplace.some((run) => run.seed === freeSlotSeed)).toBe(true);

  // Restoring the earlier backup brings all three climbs back.
  await page.locator('button[aria-label="Open menu"]').click();
  await page.getByRole('dialog', { name: 'Menu' }).getByRole('button', { name: /Save & return to title/i }).click();
  await expect(page.locator('.title-screen')).toBeVisible();
  await page.locator('.title-backup').click();
  const restoreBackup = page.getByRole('dialog', { name: 'Back up & restore' });
  await restoreBackup.locator('.backup-import-text').fill(code);
  await restoreBackup.locator('.backup-restore').click();
  await restoreBackup.locator('.backup-confirm-yes').click();
  await expect(restoreBackup.getByRole('status')).toContainText('Save restored');
  const restoredRuns = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? '[]') as Array<{ seed: number }>,
    runsKey,
  );
  expect(restoredRuns.map((run) => run.seed)).toEqual([111, 222, 333]);
  await page.keyboard.press('Escape');
  await expect(restoreBackup).toBeHidden();
  await expect(page.locator('.title-slot')).toHaveCount(3);
  expect(errors).toEqual([]);
});

test('battle previews, pile and Scout viewers, keyboard play, HP marks, and deck review work', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const battleRun = selectNode(createRun('emberkit', { seed: 777 }), 'n-0-0').run;
  await loadState(page, { run: battleRun });
  await expect(page.locator('.battle-screen')).toBeVisible();
  await expect(page.locator('.hand-card').first()).toBeVisible();

  // Wild enemy HP bar marks the catch threshold, and both upcoming enemy moves are shown.
  await expect(page.locator('.enemy-info .hp-bar__mark--catch')).toContainText('Catch 30%');
  await expect(page.locator('.enemy-info .hp-bar__mark--catch')).toHaveAttribute('data-mark-percent', '30');
  await expect(page.locator('.intent-next__item')).toHaveCount(2);

  // Pile viewer is grouped, hides draw order, traps Tab, and restores focus to its trigger.
  const drawButton = page.locator('.pile-wrap--left');
  await drawButton.click();
  const drawDialog = page.getByRole('dialog', { name: /Draw pile/ });
  await expect(drawDialog).toBeVisible();
  await expect(drawDialog.locator('.pile-view__order')).toContainText('Draw order hidden');
  await expect(drawDialog.locator('.pile-group').first()).toBeVisible();
  await expect(drawDialog.getByRole('button', { name: 'Close dialog' })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  expect(await page.evaluate(() => Boolean(document.activeElement?.closest('[role="dialog"]')))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(drawDialog).toBeHidden();
  await expect(drawButton).toBeFocused();

  // Keyboard shortcuts open the pile, Scout, and keys dialogs.
  await page.keyboard.press('d');
  await expect(drawDialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(drawDialog).toBeHidden();
  await page.keyboard.press('s');
  const scout = page.getByRole('dialog', { name: /Scout ·/ });
  await expect(scout).toBeVisible();
  await expect(scout.locator('.scout-destination')).toContainText(/party|reserve/i);
  await expect(scout.locator('.scout-cards .wk-card')).toHaveCount(4);
  await page.keyboard.press('Escape');
  await expect(scout).toBeHidden();
  await page.keyboard.press('k');
  const keysDialog = page.getByRole('dialog', { name: 'Battle keys' });
  await expect(keysDialog).toBeVisible();
  await expect(keysDialog.locator('dt')).toHaveCount(10);
  await page.keyboard.press('Escape');
  await expect(keysDialog).toBeHidden();

  // Number keys select, the preview shows real results, and P plays the selected card.
  const playableIndex = await page
    .locator('.hand-card')
    .evaluateAll((els) => els.findIndex((el) => el.classList.contains('is-playable')));
  expect(playableIndex).toBeGreaterThanOrEqual(0);
  await page.keyboard.press(String(playableIndex + 1));
  await expect(page.locator('.hand-card').nth(playableIndex)).toHaveClass(/is-selected/);
  await expect(page.locator('.dock-preview')).toBeVisible();
  await page.keyboard.press('p');
  await expect.poll(async () => (await readRun(page))?.battle?.cardsPlayed ?? 0).toBeGreaterThan(0);

  // Deck review groups copies, previews upgrades, filters, and restores focus on close.
  const deckButton = page.getByRole('button', { name: /Open deck/ });
  await deckButton.click();
  const deckDialog = page.getByRole('dialog', { name: /Your deck/ });
  await expect(deckDialog).toBeVisible();
  const emberGroup = deckDialog.locator('.deck-group[data-card-id="ember_pounce"]');
  await expect(emberGroup).toHaveAttribute('data-count', '2');
  await expect(emberGroup.locator('.deck-group__count')).toHaveText('×2');
  await emberGroup.locator('.deck-upgrade-preview').click();
  await expect(deckDialog.locator('.deck-group--previewing')).toContainText('Upgrade preview');
  await expect(deckDialog.locator('.deck-group--previewing .wk-card.is-upgraded')).toBeVisible();
  await deckDialog.locator('select').nth(0).selectOption('attack');
  await expect(deckDialog.locator('.deck-result-count')).toContainText('Showing');
  await expect(deckDialog.locator('.deck-group[data-card-id="capture_orb"]')).toHaveCount(0);
  await deckDialog.getByRole('button', { name: /Clear filters/i }).first().click();
  await expect(deckDialog.locator('.deck-group[data-card-id="capture_orb"]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(deckDialog).toBeHidden();
  await expect(deckButton).toBeFocused();
  expect(errors).toEqual([]);
});

test('shop card removal reuses grouped copies, filters, and upgrade previews', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const shopRun = createRun('emberkit', { seed: 777 });
  shopRun.gold = 100;
  const shopNode = Object.values(shopRun.map.nodes).find((node) => node.type === 'shop');
  if (!shopNode) throw new Error('Expected a shop on the seeded map');
  shopRun.phase = 'shop';
  shopRun.currentNodeId = shopNode.id;
  shopRun.shop = {
    nodeId: shopNode.id,
    relicIds: [],
    cardIds: [],
    soldRelics: [],
    soldCards: [],
    removeCost: 50,
    removeUsed: false,
  };
  await loadState(page, { run: shopRun });
  await expect(page.locator('.shop-screen')).toBeVisible();

  await page.getByRole('button', { name: 'Remove a card' }).click();
  const dialog = page.getByRole('dialog', { name: /Remove a card/ });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('select')).toHaveCount(3);
  const emberGroup = dialog.locator('.deck-group[data-card-id="ember_pounce"]');
  await expect(emberGroup).toHaveAttribute('data-count', '2');
  await expect(emberGroup.locator('.deck-group__count')).toHaveText('×2');
  await expect(emberGroup.locator('.deck-upgrade-preview')).toBeVisible();

  await emberGroup.locator('.deck-group__select').click();
  const confirm = dialog.getByRole('button', { name: 'Remove Ember Pounce' });
  await expect(confirm).toBeEnabled();
  await confirm.click();
  await expect(dialog).toBeHidden();
  await expect.poll(async () => (await readRun(page))?.deck.length).toBe(8);
  await expect.poll(async () => (await readRun(page))?.gold).toBe(50);
  expect(errors).toEqual([]);
});
