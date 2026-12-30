import { describe, expect, it } from 'vitest';
import { createRun, selectNode } from '../src/game/run';
import { previewIncomingDamage } from '../src/game/preview';
import { getEnemyIntent } from '../src/game/rules';
import { getMonsterDef } from '../src/game/rules';

function battleRun() {
  const run = selectNode(createRun('emberkit', { seed: 777 }), 'n-0-0').run;
  if (!run.battle) throw new Error('Expected a battle on the first node for seed 777');
  return run;
}

describe('previewIncomingDamage', () => {
  it('matches the telegraphed intent and applies Block to the active wildkin', () => {
    const run = battleRun();
    const battle = run.battle!;
    const active = run.party.find((m) => m.uid === battle.activeUid)!;
    const intent = getEnemyIntent(battle.enemies[0], getMonsterDef(active.speciesId), battle.partyStatus[battle.activeUid]);
    const preview = previewIncomingDamage(run);
    expect(preview).not.toBeNull();
    expect(preview!.totalDamage).toBe(intent.totalDamage ?? 0);
    expect(preview!.blocked).toBe(Math.min(battle.partyStatus[battle.activeUid].block, preview!.totalDamage));
    expect(preview!.hpLeft).toBe(active.hp - preview!.hpLoss);

    const withBlock = structuredClone(run);
    withBlock.battle!.partyStatus[withBlock.battle!.activeUid].block = preview!.totalDamage + 3;
    const blockedPreview = previewIncomingDamage(withBlock)!;
    expect(blockedPreview.blocked).toBe(blockedPreview.totalDamage);
    expect(blockedPreview.hpLoss).toBe(0);
    expect(blockedPreview.hpLeft).toBe(active.hp);
    expect(blockedPreview.lethal).toBe(false);
  });

  it('shows a lethal warning when the hit would faint the active wildkin', () => {
    const run = battleRun();
    const battle = run.battle!;
    const active = run.party.find((m) => m.uid === battle.activeUid)!;
    active.hp = 1;
    battle.partyStatus[battle.activeUid].block = 0;
    const preview = previewIncomingDamage(run)!;
    if (preview.isAttack && preview.totalDamage > 0) {
      expect(preview.hpLoss).toBe(1);
      expect(preview.hpLeft).toBe(0);
      expect(preview.lethal).toBe(true);
    }
  });

  it('reports non-attack intents as no direct damage', () => {
    const run = battleRun();
    const battle = run.battle!;
    battle.enemies[0].speciesId = 'mossling';
    battle.enemies[0].kind = 'wild';
    battle.enemies[0].variant = 0;
    battle.enemies[0].floorRow = 0;
    battle.enemies[0].patternIndex = 2; // Drowsy Spores: applies Weak, deals no damage.
    battle.enemies[0].strength = 0;
    const preview = previewIncomingDamage(run)!;
    expect(preview.isAttack).toBe(false);
    expect(preview.totalDamage).toBe(0);
    expect(preview.hpLoss).toBe(0);
    expect(preview.lethal).toBe(false);
    expect(preview.intent.text).toContain('Weak');
  });
});
