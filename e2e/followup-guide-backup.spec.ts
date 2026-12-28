import { test, expect, type Page } from '@playwright/test';
import { createRun } from '../src/game/run';
import type { RunState } from '../src/game/types';

const RUN_KEY = 'wildkin.run.v1';
const RUNS_KEY = 'wildkin.runs.v1';
const ACTIVE_RUN_KEY = 'wildkin.active-run.v1';
const META_KEY = 'wildkin.meta.v1';
const BACKUP_KEY = 'wildkin.backups.v1';

async function readMeta(page: Page): Promise<Record<string, any> | null> {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null') as Record<string, any> | null, META_KEY);
}

async function loadState(page: Page, state: { meta?: unknown; run?: RunState | null }): Promise<void> {
  await page.goto('/');
  await page.evaluate(
    ({ runKey, runsKey, activeKey, metaKey, meta, run }) => {
      localStorage.clear();
      if (meta !== null) localStorage.setItem(metaKey, JSON.stringify(meta));
      if (run !== null) {
        localStorage.setItem(runsKey, JSON.stringify([run]));
        localStorage.setItem(runKey, JSON.stringify(run));
        localStorage.setItem(activeKey, run.id);
      }
    },
    {
      runKey: RUN_KEY,
      runsKey: RUNS_KEY,
      activeKey: ACTIVE_RUN_KEY,
      metaKey: META_KEY,
      meta: state.meta ?? null,
      run: state.run ?? null,
    },
  );
  await page.reload();
}

const BASE_META = {
  unlockedStarters: ['emberkit', 'tidepaw', 'mossling', 'voltfin'],
  tutorialDone: true,
  settings: { tipsEnabled: false },
};

const HISTORY_STAMP = Date.UTC(2026, 11, 20, 12, 0, 0);

function milestoneMeta() {
  return {
    ...BASE_META,
    caughtSpecies: ['cindercub'],
    runHistory: [
      {
        id: 'milestone-run',
        finishedAt: HISTORY_STAMP,
        starterId: 'emberkit',
        seed: 123,
        oath: 0,
        isDaily: false,
        won: true,
        floor: 13,
        score: 850,
        caught: 1,
        relics: ['ember_charm', 'tide_locket', 'moss_clasp', 'storm_coil', 'field_notes'],
        party: ['emberkit', 'cindercub', 'bubblefin'],
        partySize: 3,
        summitLeg: 0,
        deckSize: 25,
      },
      {
        id: 'assisted-run',
        finishedAt: HISTORY_STAMP + 1000,
        starterId: 'tidepaw',
        seed: 456,
        oath: 0,
        isDaily: false,
        won: false,
        floor: 3,
        score: 90,
        caught: 0,
        relics: [],
        party: ['tidepaw'],
        summitLeg: 0,
        assisted: true,
      },
      {
        id: 'archive-run',
        finishedAt: HISTORY_STAMP + 2000,
        starterId: 'mossling',
        seed: 789,
        oath: 0,
        isDaily: true,
        dailyDate: '2026-12-19',
        won: false,
        floor: 2,
        score: 60,
        caught: 0,
        relics: [],
        party: ['mossling'],
        summitLeg: 0,
        dailyPractice: true,
        dailyArchive: true,
      },
    ],
  };
}

test('Field Guide Milestones tab tracks progress, sets a profile title, and climb log tags unscored runs', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await loadState(page, { meta: milestoneMeta() });
  await expect(page.locator('.title-screen')).toBeVisible();

  // Loading syncs milestones and auto-equips the first unlocked title (First Friend -> Kindred).
  await expect.poll(async () => (await readMeta(page))?.equippedMilestone).toBe('first_catch');
  await expect(page.locator('.title-profile-badge')).toContainText('Kindred');

  await page.locator('.title-field-guide').click();
  const guide = page.getByRole('dialog', { name: 'Field Guide' });
  await expect(guide).toBeVisible();

  // Climb log rows mark Assisted and Daily archive runs.
  await guide.getByRole('tab', { name: /Records/ }).click();
  await expect(guide.locator('.fg-log-row[data-run-id="assisted-run"]')).toContainText('Assisted');
  await expect(guide.locator('.fg-log-row[data-run-id="archive-run"]')).toContainText('Daily archive');
  await expect(guide.locator('.fg-log-row[data-run-id="milestone-run"]')).toBeVisible();

  // Milestones tab shows unlocked and locked goals with progress.
  await guide.getByRole('tab', { name: /Milestones/ }).click();
  await expect(guide.locator('#fg-panel-milestones')).toBeVisible();
  for (const id of ['first_catch', 'first_win', 'collector', 'full_party', 'deck_master']) {
    await expect(guide.locator(`.fg-milestone[data-milestone-id="${id}"]`)).toHaveAttribute('data-unlocked', 'true');
  }
  const collector = guide.locator('.fg-milestone[data-milestone-id="collector"]');
  await expect(collector).toContainText('Treasure Hunter');
  await expect(collector).toContainText('Collector');
  await expect(collector).toContainText('5 / 5');
  const lockedStarters = guide.locator('.fg-milestone[data-milestone-id="all_starters"]');
  await expect(lockedStarters).toHaveAttribute('data-unlocked', 'false');
  await expect(lockedStarters).toContainText('1 / 4 starters won');

  // Pick the Collector title; it updates saved meta and the title badge.
  await collector.getByRole('button', { name: 'Show title: Collector' }).click();
  await expect.poll(async () => (await readMeta(page))?.equippedMilestone).toBe('collector');
  await expect(collector.locator('.fg-milestone-title-btn.is-active')).toHaveText('In use');

  await page.keyboard.press('Escape');
  await expect(guide).toBeHidden();
  await expect(page.locator('.title-profile-badge')).toContainText('Collector');

  // Clear the title from the Field Guide.
  await page.locator('.title-field-guide').click();
  const guideAgain = page.getByRole('dialog', { name: 'Field Guide' });
  await guideAgain.getByRole('tab', { name: /Milestones/ }).click();
  const collectorAgain = guideAgain.locator('.fg-milestone[data-milestone-id="collector"]');
  await collectorAgain.getByRole('button', { name: 'Clear title: Collector' }).click();
  await expect.poll(async () => (await readMeta(page))?.equippedMilestone).toBeUndefined();
  await page.keyboard.press('Escape');
  await expect(guideAgain).toBeHidden();
  await expect(page.locator('.title-profile-badge')).toHaveCount(0);

  expect(errors).toEqual([]);
});

test('Back up & restore lists automatic backups and restores an abandoned climb after confirmation', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  const run = createRun('emberkit', { seed: 777 });
  await loadState(page, { meta: BASE_META, run });
  await expect(page.locator('.map-screen')).toBeVisible();

  // Return to the title screen, then abandon the only saved climb.
  await page.locator('button[aria-label="Open menu"]').click();
  await page.getByRole('dialog', { name: 'Menu' }).getByRole('button', { name: /Save & return to title/i }).click();
  await expect(page.locator('.title-screen')).toBeVisible();
  await expect(page.locator('.title-slot')).toHaveCount(1);

  // Drop the autosave that matched the current state, so the forced snapshot taken
  // before abandoning is stored as its own "Before abandoning a climb" row.
  await page.evaluate((key) => localStorage.removeItem(key), BACKUP_KEY);

  await page.getByRole('button', { name: /Abandon saved climb: Emberkit/ }).click();
  const deleteDialog = page.getByRole('dialog', { name: 'Abandon saved climb?' });
  await deleteDialog.getByRole('button', { name: 'Abandon climb' }).click();
  await expect(page.locator('.title-slot')).toHaveCount(0);
  await expect
    .poll(async () => page.evaluate((key) => (JSON.parse(localStorage.getItem(key) ?? '[]') as unknown[]).length, RUNS_KEY))
    .toBe(0);
  await expect
    .poll(async () => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '[]').length as number, BACKUP_KEY))
    .toBeGreaterThan(0);

  // Open Back up & restore and find the forced backup taken before abandoning.
  await page.locator('.title-backup').click();
  const backupDialog = page.getByRole('dialog', { name: 'Back up & restore' });
  await expect(backupDialog).toBeVisible();
  await expect(backupDialog.getByRole('heading', { name: 'Automatic backups' })).toBeVisible();
  const abandonRow = backupDialog.locator('.backup-auto-row[data-reason="before-abandon"]').first();
  await expect(abandonRow).toBeVisible();
  await expect(abandonRow).toContainText('Before abandoning a climb');
  await expect(abandonRow).toContainText('1 saved climb');
  await expect(abandonRow).toContainText('Active: Emberkit');

  // First open the inline confirm and cancel it; nothing changes.
  await abandonRow.locator('.backup-auto-restore').click();
  const confirm = abandonRow.locator('.backup-auto-confirm');
  await expect(confirm).toBeVisible();
  await expect(confirm).toContainText('snapshotted first');
  await confirm.locator('.backup-auto-confirm-cancel').click();
  await expect(confirm).toBeHidden();
  await expect
    .poll(async () => page.evaluate((key) => (JSON.parse(localStorage.getItem(key) ?? '[]') as unknown[]).length, RUNS_KEY))
    .toBe(0);

  // Confirm the restore: the saved climb returns and becomes active again.
  await abandonRow.locator('.backup-auto-restore').click();
  await abandonRow.locator('.backup-auto-confirm-yes').click();
  await expect(backupDialog.locator('.backup-auto-status')).toContainText('Backup restored. Your earlier saves are back.');
  await expect
    .poll(async () =>
      page.evaluate(
        ({ runsKey, activeKey }) => {
          const runs = JSON.parse(localStorage.getItem(runsKey) ?? '[]') as Array<{ id: string; seed: number }>;
          return { seeds: runs.map((item) => item.seed), active: localStorage.getItem(activeKey) };
        },
        { runsKey: RUNS_KEY, activeKey: ACTIVE_RUN_KEY },
      ),
    )
    .toEqual({ seeds: [777], active: run.id });

  await page.keyboard.press('Escape');
  await expect(backupDialog).toBeHidden();
  await expect(page.locator('.title-screen')).toBeVisible();
  await expect(page.locator('.title-slot')).toHaveCount(1);
  await page.locator('.title-continue').getByRole('button', { name: /Continue climb/i }).click();
  await expect(page.locator('.map-screen')).toBeVisible();
  expect(errors).toEqual([]);
});
