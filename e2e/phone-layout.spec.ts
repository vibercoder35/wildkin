import fs from 'node:fs';
import path from 'node:path';
import { test, expect, type Page } from '@playwright/test';
import { createBattle } from '../src/game/combat';
import { createRun, selectNode } from '../src/game/run';
import { buildEnemy } from '../src/game/rules';
import type { RunState } from '../src/game/types';

/**
 * Phone layout checks.
 *
 * Runs on the production preview (see playwright.config.ts) at two portrait
 * phone sizes. Local runs save screenshots to qa/phone-layout/ for review;
 * CI saves nothing and uploads no artifacts. Each check fails when:
 *  - the page overflows sideways,
 *  - the battle hand covers the action dock or the End turn button,
 *  - a key control is missing from the viewport.
 *
 * History: on short portrait phones the raised/selected hand card used to
 * overlap the action dock and hide the Play / End turn buttons.
 */

const RUN_KEY = 'wildkin.run.v1';
const META_KEY = 'wildkin.meta.v1';
const SHOT_DIR = path.resolve(process.cwd(), 'qa', 'phone-layout');
const OVERLAP_TOLERANCE_PX = 3;
/** Local runs save screenshots; CI skips them so the build creates no files in qa/. */
const SAVE_SHOTS = !process.env.CI;

const BASE_META = {
  unlockedStarters: ['emberkit', 'tidepaw', 'mossling', 'voltfin'],
  tutorialDone: true,
  settings: { tipsEnabled: false },
};

interface PhoneSize {
  name: string;
  width: number;
  height: number;
}

/** Portrait phone sizes: a tall phone and a short phone. */
const PHONE_SIZES: PhoneSize[] = [
  { name: '390x844', width: 390, height: 844 },
  { name: '432x693', width: 432, height: 693 },
];

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

if (SAVE_SHOTS) fs.mkdirSync(SHOT_DIR, { recursive: true });

function screenshotPath(size: PhoneSize, screen: string): string {
  return path.join(SHOT_DIR, `${size.name}-${screen}.png`);
}

/** Save a screenshot for local review. CI does nothing here. */
async function saveShot(page: Page, size: PhoneSize, screen: string): Promise<void> {
  if (!SAVE_SHOTS) return;
  await page.screenshot({ path: screenshotPath(size, screen) });
}

/** Seed saved state through the legacy single-run key, as the other battle specs do. */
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

function wildBattleRun(seed = 777): RunState {
  const run = selectNode(createRun('emberkit', { seed }), 'n-0-0').run;
  if (!run.battle || run.phase !== 'battle') throw new Error('Expected a wild battle');
  return run;
}

/** A Grove Warden battle (Terravore, Tremor habit) for the habit chip layout. */
function wardenBattleRun(seed = 777): RunState {
  const base = createRun('emberkit', { seed });
  const battle = createBattle(base, [buildEnemy('boss', 12, 'terravore')], 'n-0-0');
  return { ...base, phase: 'battle', currentNodeId: 'n-0-0', battle };
}

async function waitForFonts(page: Page): Promise<void> {
  await page.evaluate(async () => {
    if (document.fonts?.ready) await document.fonts.ready;
  });
}

async function expectNoHorizontalOverflow(page: Page, label: string): Promise<void> {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
    innerWidth: window.innerWidth,
  }));
  expect(
    scrollWidth,
    `${label}: page content is ${scrollWidth}px wide but the viewport is ${innerWidth}px; it overflows sideways.`,
  ).toBeLessThanOrEqual(innerWidth + 1);
}

async function boxesFor(page: Page, selector: string): Promise<Box[]> {
  return page.evaluate((sel) => {
    return Array.from(document.querySelectorAll<HTMLElement>(sel))
      .map((el) => {
        const rect = el.getBoundingClientRect();
        return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
      })
      .filter((box) => box.width > 0 && box.height > 0);
  }, selector);
}

function overlapSize(a: Box, b: Box): { width: number; height: number } {
  return {
    width: Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x),
    height: Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y),
  };
}

function describeBox(box: Box): string {
  return `x ${Math.round(box.x)}–${Math.round(box.x + box.width)}, y ${Math.round(box.y)}–${Math.round(box.y + box.height)}`;
}

/** The hand cards must stay clear of the action dock (button row) and the End turn button. */
async function expectHandClearOfDock(page: Page, label: string): Promise<void> {
  const cards = await boxesFor(page, '.hand-card');
  expect(cards.length, `${label}: expected at least one card in hand`).toBeGreaterThan(0);

  for (const dockSelector of ['.dock-actions', '.dock-endturn']) {
    const docks = await boxesFor(page, dockSelector);
    expect(docks.length, `${label}: expected ${dockSelector} to be visible`).toBeGreaterThan(0);
    for (const dock of docks) {
      cards.forEach((card, index) => {
        const overlap = overlapSize(card, dock);
        const collides = overlap.width > OVERLAP_TOLERANCE_PX && overlap.height > OVERLAP_TOLERANCE_PX;
        expect(
          collides,
          `${label}: hand card ${index + 1} (${describeBox(card)}) overlaps ${dockSelector} (${describeBox(dock)}) by ${Math.round(overlap.width)}×${Math.round(overlap.height)}px.`,
        ).toBe(false);
      });
    }
  }
}

for (const size of PHONE_SIZES) {
  test.describe(`phone layout ${size.name}`, () => {
    test.use({ viewport: { width: size.width, height: size.height } });

    test('title screen fits with no sideways overflow', async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));

      await loadState(page, { meta: BASE_META });
      await expect(page.locator('.title-screen')).toBeVisible();
      await expect(page.locator('.title-start')).toBeVisible();
      await waitForFonts(page);
      await page.waitForTimeout(600);

      await saveShot(page, size, 'title');

      await expectNoHorizontalOverflow(page, `${size.name} title`);
      const start = await page.locator('.title-start').boundingBox();
      expect(start, `${size.name} title: Start button has no box`).not.toBeNull();
      expect(start!.x, `${size.name} title: Start button is cut off on the left`).toBeGreaterThanOrEqual(-1);
      expect(start!.x + start!.width, `${size.name} title: Start button is cut off on the right`).toBeLessThanOrEqual(
        size.width + 1,
      );
      expect(errors, `${size.name} title: uncaught page errors`).toEqual([]);
    });

    test('battle hand stays clear of the action dock before and after selecting a card', async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));

      await loadState(page, { meta: BASE_META, run: wildBattleRun() });
      await expect(page.locator('.battle-screen')).toBeVisible();
      await expect(page.locator('.hand-card').first()).toBeVisible();
      await expect(page.locator('.dock-endturn')).toBeEnabled();
      await expect(page.locator('.battle-log-btn')).toBeVisible();
      await waitForFonts(page);
      // Let the staggered hand-deal animation finish before measuring.
      await page.waitForTimeout(900);

      await saveShot(page, size, 'battle');

      await expectNoHorizontalOverflow(page, `${size.name} battle`);
      await expectHandClearOfDock(page, `${size.name} battle (no selection)`);
      const endTurn = await page.locator('.dock-endturn').boundingBox();
      expect(endTurn, `${size.name} battle: End turn has no box`).not.toBeNull();
      expect(endTurn!.y + endTurn!.height, `${size.name} battle: End turn is below the screen`).toBeLessThanOrEqual(
        size.height + 1,
      );

      // Select a card: the card lifts and the selection bar grows. This was the
      // state where the hand covered the dock on short portrait phones. The fan
      // overlaps its cards, so the last card is the topmost one and the only
      // card whose centre is always clickable at narrow widths.
      const topCard = page.locator('.hand-card').last();
      await topCard.click();
      await expect(page.locator('.hand-card.is-selected')).toHaveCount(1);
      await expect(topCard).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('.selection-bar.has-selection')).toBeVisible();
      await expect(page.locator('.dock-endturn')).toBeVisible();
      await page.waitForTimeout(400);

      await saveShot(page, size, 'battle-selected');

      await expectNoHorizontalOverflow(page, `${size.name} battle (selected card)`);
      await expectHandClearOfDock(page, `${size.name} battle (selected card)`);
      await expect(page.locator('.dock-endturn')).toBeEnabled();
      expect(errors, `${size.name} battle: uncaught page errors`).toEqual([]);
    });

    test('Warden battle shows the habit chip, opens its rule on tap, and keeps the hand clear', async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));

      await loadState(page, { meta: BASE_META, run: wardenBattleRun() });
      await expect(page.locator('.battle-screen')).toBeVisible();
      await expect(page.locator('.hand-card').first()).toBeVisible();
      const trait = page.locator('.enemy-trait');
      await expect(trait).toBeVisible();
      await expect(trait).toContainText('Tremor');
      await waitForFonts(page);
      await page.waitForTimeout(900);

      await saveShot(page, size, 'battle-warden');
      await expectNoHorizontalOverflow(page, `${size.name} Warden battle`);
      await expectHandClearOfDock(page, `${size.name} Warden battle (habit closed)`);

      // Tap the habit chip: the full rule opens under the enemy bar.
      await trait.click();
      const detail = page.locator('.enemy-trait-detail');
      await expect(detail).toBeVisible();
      await expect(detail).toContainText('Every third card you play each turn deals 3 damage');
      await page.waitForTimeout(300);

      await saveShot(page, size, 'battle-warden-trait');
      await expectNoHorizontalOverflow(page, `${size.name} Warden battle (habit open)`);
      await expectHandClearOfDock(page, `${size.name} Warden battle (habit open)`);
      expect(errors, `${size.name} Warden battle: uncaught page errors`).toEqual([]);
    });

    test('field guide dialog fits the phone screen', async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));

      await loadState(page, { meta: BASE_META });
      await expect(page.locator('.title-screen')).toBeVisible();
      await page.locator('.title-field-guide').click();
      const guide = page.getByRole('dialog', { name: 'Field Guide' });
      await expect(guide).toBeVisible();
      await expect(guide.locator('.fg-species').first()).toBeVisible();
      await waitForFonts(page);
      await page.waitForTimeout(500);

      await saveShot(page, size, 'field-guide');

      await expectNoHorizontalOverflow(page, `${size.name} field guide`);
      const dialogBox = await guide.boundingBox();
      expect(dialogBox, `${size.name} field guide: dialog has no box`).not.toBeNull();
      expect(dialogBox!.x, `${size.name} field guide: dialog is cut off on the left`).toBeGreaterThanOrEqual(-1);
      expect(
        dialogBox!.x + dialogBox!.width,
        `${size.name} field guide: dialog is wider than the screen`,
      ).toBeLessThanOrEqual(size.width + 1);

      // Bonds tab: all 16 catchable species in one list with next-unlock text.
      await guide.getByRole('tab', { name: /Bonds/ }).click();
      const bondsPanel = guide.locator('#fg-panel-bonds');
      await expect(bondsPanel).toBeVisible();
      await expect(bondsPanel.locator('.fg-bond-row')).toHaveCount(16);
      await page.waitForTimeout(300);
      await saveShot(page, size, 'field-guide-bonds');
      await expectNoHorizontalOverflow(page, `${size.name} field guide bonds`);
      expect(errors, `${size.name} field guide: uncaught page errors`).toEqual([]);
    });
  });
}
