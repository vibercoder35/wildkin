import { test, expect, type Page } from '@playwright/test';
import { createRun, selectNode } from '../src/game/run';
import type { RunState } from '../src/game/types';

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

function wildBattleRun(seed = 777): RunState {
  const run = selectNode(createRun('emberkit', { seed }), 'n-0-0').run;
  if (!run.battle) throw new Error('Expected a wild battle');
  return run;
}

test('battle log opens from the dock, lists actions newest first, and expands damage math; the active Wildkin request is visible', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  const run = wildBattleRun();
  run.requests = {
    active: {
      defId: 'emberkit_three_flames',
      speciesId: 'emberkit',
      progress: 2,
      target: 3,
      ready: false,
    },
    completed: [],
    lastResult: null,
  };
  run.battle!.log = [
    { id: 1, turn: 1, kind: 'system', text: 'Emberkit faces a wild wildkin.' },
    { id: 2, turn: 1, kind: 'card', text: 'Played Ember Pounce (1 Energy).' },
    {
      id: 3,
      turn: 1,
      kind: 'damage',
      text: 'Ember Pounce deals 7 damage to the wild wildkin.',
      detail: 'Base 7 + 0 Strength = 7; neutral ×1 → 7 per hit. Enemy Block absorbs 0; 7 HP lost.',
    },
  ];

  await loadState(page, { meta: BASE_META, run });
  await expect(page.locator('.battle-screen')).toBeVisible();

  // Current Wildkin request is shown in the battle screen.
  const requestChip = page.locator('.battle-request');
  await expect(requestChip).toBeVisible();
  await expect(requestChip).toContainText('Emberkit');
  await expect(requestChip).toContainText('Keep the Hearth Lit');
  await expect(requestChip).toContainText('2 / 3');

  // Log button opens the modal.
  const logButton = page.locator('.battle-log-btn');
  await expect(logButton).toBeVisible();
  await logButton.click();
  const dialog = page.getByRole('dialog', { name: 'Battle log' });
  await expect(dialog).toBeVisible();
  const entries = dialog.locator('.battle-log-entry');
  await expect(entries).toHaveCount(3);
  await expect(entries.first()).toContainText('Ember Pounce deals 7 damage');
  await expect(dialog.locator('.battle-log-detail')).toBeHidden();

  // A damage entry expands to show the calculation.
  const damageEntry = dialog.locator('.battle-log-entry[data-kind="damage"]');
  await expect(damageEntry).toHaveAttribute('data-has-detail', 'true');
  await damageEntry.locator('button.battle-log-entry__toggle').click();
  await expect(damageEntry.locator('.battle-log-detail')).toBeVisible();
  await expect(damageEntry.locator('.battle-log-detail')).toContainText('Base 7 + 0 Strength = 7');
  await expect(damageEntry.locator('.battle-log-detail')).toContainText('7 HP lost');
  await expect(damageEntry.locator('button.battle-log-entry__toggle')).toHaveAttribute('aria-expanded', 'true');

  // Close with Escape; the keyboard shortcut opens it again.
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await page.keyboard.press('l');
  await expect(page.getByRole('dialog', { name: 'Battle log' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('reward screen shows bond gains, bond level-ups and a completed Wildkin request', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  const run = wildBattleRun();
  const result = {
    defId: 'emberkit_three_flames',
    speciesId: 'emberkit',
    title: 'Keep the Hearth Lit',
    rewardText: '+3 bond with Emberkit',
  };
  run.phase = 'reward';
  run.reward = {
    nodeId: 'n-0-0',
    nodeType: 'wild',
    gold: 26,
    cardChoices: ['ember_pounce', 'cinder_claw', 'warm_coat'],
    cardChoiceMade: false,
    chosenCardId: null,
    requestResult: result,
  };
  run.requests = {
    active: null,
    completed: ['emberkit_three_flames'],
    lastResult: result,
  };
  run.recentBondGains = { emberkit: 3 };
  run.bondLevelUps = [{ speciesId: 'emberkit', fromLevel: 1, toLevel: 2 }];

  await loadState(page, {
    meta: { ...BASE_META, bonds: { emberkit: 8 } },
    run,
  });
  await expect(page.locator('.reward-screen')).toBeVisible();

  const bonds = page.locator('.reward-bonds');
  await expect(bonds).toBeVisible();
  await expect(bonds.getByRole('heading', { name: 'Bonds grow' })).toBeVisible();
  await expect(bonds.locator('.reward-bond')).toHaveCount(1);
  await expect(bonds.locator('.reward-bond')).toContainText('Emberkit');
  await expect(bonds.locator('.reward-bond')).toContainText('+3 bond');
  await expect(bonds.locator('.reward-bond')).toContainText('Bonded');
  await expect(bonds.locator('.reward-bond__bar')).toHaveAttribute('aria-valuenow', '0');

  const levelUp = bonds.locator('.reward-bond-up');
  await expect(levelUp).toHaveCount(1);
  await expect(levelUp).toContainText('Emberkit reached Bonded!');
  await expect(levelUp).toContainText('Future runs start with Emberkit’s signature cards upgraded.');

  const request = page.locator('.reward-request');
  await expect(request).toBeVisible();
  await expect(request).toHaveClass(/is-complete/);
  await expect(request).toContainText('Wildkin request complete');
  await expect(request).toContainText('Emberkit: Keep the Hearth Lit');
  await expect(request).toContainText('+3 bond with Emberkit');
  expect(errors).toEqual([]);
});

test('reward screen shows an active Wildkin request with progress when no request finished', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  const run = wildBattleRun();
  run.phase = 'reward';
  run.reward = {
    nodeId: 'n-0-0',
    nodeType: 'wild',
    gold: 18,
    cardChoices: ['ember_pounce', 'cinder_claw', 'warm_coat'],
    cardChoiceMade: false,
    chosenCardId: null,
  };
  run.requests = {
    active: {
      defId: 'emberkit_three_flames',
      speciesId: 'emberkit',
      progress: 1,
      target: 3,
      ready: false,
    },
    completed: [],
    lastResult: null,
  };
  run.recentBondGains = {};
  run.bondLevelUps = [];

  await loadState(page, { meta: BASE_META, run });
  await expect(page.locator('.reward-screen')).toBeVisible();
  await expect(page.locator('.reward-bonds')).toHaveCount(0);

  const request = page.locator('.reward-request');
  await expect(request).toBeVisible();
  await expect(request).toHaveClass(/is-active/);
  await expect(request).toContainText('Wildkin request · in progress');
  await expect(request).toContainText('Emberkit: Keep the Hearth Lit');
  await expect(request).toContainText('Play 3 Fire cards in one battle.');
  await expect(request).toContainText('Reward: +3 bond');
  await expect(request).toContainText('1 / 3');
  await expect(request.locator('.reward-request__bar')).toHaveAttribute('aria-valuenow', '1');
  expect(errors).toEqual([]);
});
