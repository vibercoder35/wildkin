import { describe, expect, it } from 'vitest';
import { buildDefeatRecap, buildDefeatTimeline } from '../src/game/defeatRecap';
import { continueSummit, createRun, finalizeRun } from '../src/game/run';
import {
  RECAP_MAX_DECK,
  RECAP_MAX_TURN_ENTRIES,
  RECAP_TEXT_MAX,
  buildFinalTurns,
  buildRunRecap,
} from '../src/game/runRecap';
import { createDefaultMeta, exportSaveText, normalizeMeta, parseImportedSave } from '../src/game/save';
import { getRunSummitModifier } from '../src/game/summitModifiers';
import type { BattleLogEntry, BattleState, RunLogEntry } from '../src/game/types';

function logEntry(id: number, turn: number, kind: BattleLogEntry['kind'], text: string, detail?: string): BattleLogEntry {
  return { id, turn, kind, text, ...(detail ? { detail } : {}) };
}

function logForTurns(turns: number[]): BattleLogEntry[] {
  const entries: BattleLogEntry[] = [];
  let id = 1;
  for (const turn of turns) {
    entries.push(logEntry(id++, turn, 'system', `Turn ${turn} begins.`));
    entries.push(logEntry(id++, turn, 'card', `Played Ember Pounce on turn ${turn}.`));
    entries.push(logEntry(id++, turn, 'damage', `Dealt ${turn * 5} damage to Cindercub.`, `Base ${turn * 5} · Fire`));
  }
  return entries;
}

function baseEntry(patch: Partial<RunLogEntry> = {}): RunLogEntry {
  return {
    id: 'run-recap-1',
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
    ...patch,
  };
}

describe('run recap timeline helpers', () => {
  it('returns the last three turns in chronological order with grouped entries', () => {
    const log = logForTurns([1, 2, 3, 4, 5]);
    const turns = buildFinalTurns(log);
    expect(turns.map((turn) => turn.turn)).toEqual([3, 4, 5]);
    expect(turns[0].entries[0]).toMatchObject({ kind: 'system', text: 'Turn 3 begins.' });
    expect(turns[2].entries[2]).toMatchObject({
      kind: 'damage',
      text: 'Dealt 25 damage to Cindercub.',
      detail: 'Base 25 · Fire',
    });
    // No turn before the last three leaks into the recap.
    expect(turns.flatMap((turn) => turn.entries).some((entry) => entry.text.includes('turn 2'))).toBe(false);
  });

  it('handles missing, empty and old battle logs', () => {
    expect(buildFinalTurns(undefined)).toEqual([]);
    expect(buildFinalTurns([])).toEqual([]);
    expect(buildDefeatTimeline(undefined)).toEqual([]);
    expect(buildFinalTurns([logEntry(1, 1, 'system', '   ')])).toEqual([]);
  });

  it('caps total entries to the newest ones and trims long text and details', () => {
    const log: BattleLogEntry[] = [];
    let id = 1;
    for (let turn = 1; turn <= 3; turn += 1) {
      for (let i = 0; i < 12; i += 1) {
        log.push(logEntry(id++, turn, 'damage', `Hit ${turn}-${i} ` + 'x'.repeat(400), `detail ${turn}-${i} ` + 'y'.repeat(500)));
      }
    }
    const turns = buildFinalTurns(log);
    const entries = turns.flatMap((turn) => turn.entries);
    expect(entries).toHaveLength(RECAP_MAX_TURN_ENTRIES);
    expect(entries[entries.length - 1].text.startsWith('Hit 3-11')).toBe(true);
    expect(entries.every((entry) => entry.text.length <= RECAP_TEXT_MAX)).toBe(true);
    expect(entries.every((entry) => (entry.detail?.length ?? 0) <= 300)).toBe(true);
  });

  it('adds the last-turns timeline to the defeat recap and hides it when no log exists', () => {
    const run = createRun('emberkit', { seed: 9 });
    run.phase = 'lost';
    run.defeatReason = 'Cindercub';
    run.battle = {
      turn: 5,
      targetIndex: 0,
      enemies: [{ speciesId: 'cindercub', hp: 0 }],
      log: logForTurns([1, 2, 3, 4, 5]),
    } as unknown as BattleState;
    const recap = buildDefeatRecap(run);
    expect(recap?.timeline.map((turn) => turn.turn)).toEqual([3, 4, 5]);
    expect(recap?.timeline[1].entries[1].text).toBe('Played Ember Pounce on turn 4.');

    const oldRun = createRun('emberkit', { seed: 9 });
    oldRun.phase = 'lost';
    oldRun.defeatReason = 'Cindercub';
    oldRun.battle = { turn: 2, targetIndex: 0, enemies: [{ speciesId: 'cindercub', hp: 0 }] } as unknown as BattleState;
    expect(buildDefeatRecap(oldRun)?.timeline).toEqual([]);
  });
});

describe('finalizeRun stores and updates a compact recap', () => {
  it('stores deck, stats, route and final turns for a lost climb', () => {
    const run = createRun('emberkit', { seed: 201 });
    run.phase = 'lost';
    run.path = [run.map.rows[0][0].id, run.map.rows[1][0].id];
    run.currentNodeId = run.map.rows[2][0].id;
    run.endedAt = 1_700_000_100_000;
    run.deck.push({ uid: 'recap-alt-card', cardId: 'ember_pounce', upgraded: true, upgradePath: 'b' });
    run.stats = {
      damageDealt: 72,
      cardsPlayed: 11,
      cardDamage: { ember_pounce: 44 },
      bondEarned: 3,
      damageTaken: 38,
      biggestHitTaken: { amount: 14, source: 'Ember Nip' },
    };
    run.battle = { log: logForTurns([1, 2, 3, 4]) } as unknown as BattleState;

    const finalized = finalizeRun(run, createDefaultMeta());
    const entry = finalized.meta.runHistory[0];
    expect(entry.id).toBe(run.id);
    expect(entry.recap).toBeDefined();
    expect(entry.recap?.deck).toHaveLength(run.deck.length);
    expect(entry.recap?.deck).toContainEqual({ cardId: 'ember_pounce', upgraded: true, upgradePath: 'b' });
    expect(entry.recap?.route).toEqual([
      run.map.rows[0][0].type,
      run.map.rows[1][0].type,
      run.map.rows[2][0].type,
    ]);
    expect(entry.recap?.stats).toEqual(run.stats);
    expect(entry.recap?.finalTurns.map((turn) => turn.turn)).toEqual([2, 3, 4]);
    expect(entry.recap?.summitModifierId).toBeUndefined();
  });

  it('replaces the recap on the same entry when a Summit continuation ends', () => {
    const base = createRun('emberkit', { seed: 4242 });
    base.phase = 'won';
    base.path = [base.map.rows[0][0].id, base.map.rows[1][0].id, 'boss'];
    base.endedAt = 1_700_000_200_000;
    base.battle = { log: logForTurns([1, 2, 3]) } as unknown as BattleState;
    base.stats = { damageDealt: 10, cardsPlayed: 2, cardDamage: {}, bondEarned: 1, damageTaken: 0, biggestHitTaken: null };

    const baseFinal = finalizeRun(base, createDefaultMeta());
    expect(baseFinal.meta.runHistory).toHaveLength(1);
    expect(baseFinal.meta.runHistory[0].recap?.finalTurns.map((turn) => turn.turn)).toEqual([1, 2, 3]);

    const started = continueSummit(baseFinal.run).run;
    const summitLoss = structuredClone(started);
    summitLoss.phase = 'lost';
    summitLoss.path = [summitLoss.map.rows[0][0].id];
    summitLoss.currentNodeId = summitLoss.map.rows[1][0].id;
    summitLoss.endedAt = 1_700_000_300_000;
    summitLoss.deck.push({ uid: 'summit-card', cardId: 'cinder_guard', upgraded: false });
    summitLoss.stats = {
      damageDealt: 30,
      cardsPlayed: 5,
      cardDamage: { cinder_guard: 12 },
      bondEarned: 2,
      damageTaken: 9,
      biggestHitTaken: { amount: 9, source: 'Magmaw Slam' },
    };
    summitLoss.battle = { log: logForTurns([4, 5, 6, 7]) } as unknown as BattleState;

    const summitFinal = finalizeRun(summitLoss, baseFinal.meta);
    expect(summitFinal.meta.runHistory).toHaveLength(1);
    const entry = summitFinal.meta.runHistory[0];
    expect(entry.id).toBe(base.id);
    expect(entry.summitLeg).toBe(1);
    expect(entry.won).toBe(false);
    expect(entry.recap?.finalTurns.map((turn) => turn.turn)).toEqual([5, 6, 7]);
    expect(entry.recap?.deck.some((card) => card.cardId === 'cinder_guard')).toBe(true);
    expect(entry.recap?.stats?.damageDealt).toBe(30);
    expect(entry.recap?.summitModifierId).toBe(getRunSummitModifier(summitLoss)?.id);
    expect(entry.recap?.route[0]).toBe(summitLoss.map.rows[0][0].type);
  });

  it('caps oversized decks when building a recap', () => {
    const run = createRun('emberkit', { seed: 77 });
    run.deck = Array.from({ length: RECAP_MAX_DECK + 15 }, (_, index) => ({
      uid: `c-${index}`,
      cardId: 'ember_pounce',
      upgraded: false,
    }));
    expect(buildRunRecap(run).deck).toHaveLength(RECAP_MAX_DECK);
  });
});

describe('Climb log recap persistence and save normalization', () => {
  it('round-trips valid recaps through normalizeMeta and save export/import', () => {
    const valid = baseEntry({
      id: 'valid',
      recap: {
        deck: [
          { cardId: 'ember_pounce', upgraded: false },
          { cardId: 'cinder_guard', upgraded: true, upgradePath: 'b' },
          { cardId: 'not_a_card', upgraded: false },
        ],
        route: ['wild', 'shop', 'not-a-stop', 'boss'],
        finalTurns: [
          {
            turn: 4,
            entries: [
              { kind: 'card', text: 'Played Cinder Guard.', detail: 'Gained 5 Block.' },
              { kind: 'damage', text: 'Took 6 damage.' },
              { kind: 'bogus', text: 'Drop me.' },
            ],
          },
        ],
        stats: { damageDealt: 40, cardsPlayed: 8, cardDamage: { ember_pounce: 22 }, bondEarned: 2, damageTaken: 5 },
        summitModifierId: 'ashen_sky',
      },
    });
    const legacy = baseEntry({ id: 'legacy', finishedAt: 1_699_999_999_000 });
    const badRecap = baseEntry({ id: 'bad-recap', finishedAt: 1_699_999_998_000, recap: { deck: 'broken' } as never });
    const emptyDeck = baseEntry({
      id: 'empty-deck',
      finishedAt: 1_699_999_997_000,
      recap: { deck: [{ cardId: 'not_a_card', upgraded: false }], route: [], finalTurns: [] },
    });

    const meta = normalizeMeta({
      ...createDefaultMeta(),
      runHistory: [valid, legacy, badRecap, emptyDeck],
    });
    expect(meta.runHistory.map((entry) => entry.id)).toEqual(['valid', 'legacy', 'bad-recap', 'empty-deck']);

    const normalized = meta.runHistory.find((entry) => entry.id === 'valid');
    expect(normalized?.recap?.deck).toEqual([
      { cardId: 'ember_pounce', upgraded: false },
      { cardId: 'cinder_guard', upgraded: true, upgradePath: 'b' },
    ]);
    expect(normalized?.recap?.route).toEqual(['wild', 'shop', 'boss']);
    expect(normalized?.recap?.finalTurns).toEqual([
      {
        turn: 4,
        entries: [
          { kind: 'card', text: 'Played Cinder Guard.', detail: 'Gained 5 Block.' },
          { kind: 'damage', text: 'Took 6 damage.' },
        ],
      },
    ]);
    expect(normalized?.recap?.stats?.damageDealt).toBe(40);
    expect(normalized?.recap?.summitModifierId).toBe('ashen_sky');
    expect(meta.runHistory.find((entry) => entry.id === 'legacy')?.recap).toBeUndefined();
    expect(meta.runHistory.find((entry) => entry.id === 'bad-recap')?.recap).toBeUndefined();
    expect(meta.runHistory.find((entry) => entry.id === 'empty-deck')?.recap).toBeUndefined();

    const code = exportSaveText(meta, null);
    const imported = parseImportedSave(code);
    expect(imported.ok).toBe(true);
    if (imported.ok) {
      const roundTripped = imported.meta.runHistory.find((entry) => entry.id === 'valid');
      expect(roundTripped?.recap).toEqual(normalized?.recap);
    }
  });

  it('sanitizes damaged recap turns and keeps the Climb log capped at 30', () => {
    const entry = baseEntry({
      id: 'damaged-turns',
      recap: {
        deck: [{ cardId: 'ember_pounce', upgraded: false }],
        route: [],
        finalTurns: [
          { turn: -1, entries: [{ kind: 'system', text: 'Negative turn.' }] },
          { turn: 2, entries: [{ kind: 'system', text: '' }, { kind: 'status', text: 'Cindercub gains 1 Weak.' }] },
        ],
      },
    });
    const history = [entry];
    for (let i = 0; i < 35; i += 1) {
      history.push(baseEntry({ id: `old-${i}`, finishedAt: 1_600_000_000_000 - i * 1000 }));
    }
    const meta = normalizeMeta({ ...createDefaultMeta(), runHistory: history });
    expect(meta.runHistory).toHaveLength(30);
    const kept = meta.runHistory.find((item) => item.id === 'damaged-turns');
    expect(kept?.recap?.finalTurns).toEqual([
      { turn: 2, entries: [{ kind: 'status', text: 'Cindercub gains 1 Weak.' }] },
    ]);
  });
});
