import { describe, expect, it } from 'vitest';
import { formatRunLogShareText } from '../src/game/records';
import { buildReplayOptions, formatShareText, PLAY_URL } from '../src/game/seed';
import { createRun, finalizeRun } from '../src/game/run';
import { createDefaultMeta, normalizeMeta } from '../src/game/save';
import type { RunLogEntry } from '../src/game/types';

const play = `\nPlay: ${PLAY_URL}`;

function logEntry(overrides: Partial<RunLogEntry> = {}): RunLogEntry {
  return {
    id: 'run-1',
    finishedAt: 1_700_000_000_000,
    starterId: 'emberkit',
    seed: 123456789,
    oath: 2,
    isDaily: false,
    won: false,
    floor: 8,
    score: 1240,
    caught: 1,
    relics: [],
    party: ['emberkit'],
    summitLeg: 0,
    challengeId: 'no_relics',
    starterLoadout: 'alternate',
    ...overrides,
  };
}

describe('full setup replay options', () => {
  it('keeps challenge, opening deck and active assists', () => {
    expect(
      buildReplayOptions({
        seed: 123456789,
        oath: 2,
        challengeId: 'no_relics',
        starterLoadout: 'alternate',
        assists: { extraHp: true, softerEnemies: false },
      }),
    ).toEqual({
      seed: 123456789,
      oath: 2,
      challengeId: 'no_relics',
      loadout: 'alternate',
      assists: { extraHp: true, softerEnemies: false },
    });
  });

  it('defaults old entries to a classic deck with no challenge or assists', () => {
    expect(
      buildReplayOptions({
        seed: 36,
        oath: 0,
        challengeId: null,
        starterLoadout: undefined,
        assists: { extraHp: false, softerEnemies: false },
      }),
    ).toEqual({ seed: 36, oath: 0, challengeId: null, loadout: 'classic' });
  });
});

describe('share text includes the full setup', () => {
  it('keeps the old exact text when no challenge or alternate deck was used', () => {
    expect(
      formatShareText({ starterName: 'Emberkit', seed: 123456789, score: 1240, floor: 8, won: false, oath: 2 }),
    ).toBe(`Wildkin — Floor 8 with Emberkit (Oath II) · 1,240 pts · Seed 21I3V9${play}`);
  });

  it('adds challenge, alternate deck and Assisted markers', () => {
    expect(
      formatShareText({
        starterName: 'Emberkit',
        seed: 123456789,
        score: 1240,
        floor: 8,
        won: false,
        oath: 2,
        challengeName: 'Empty Paws',
        loadoutName: 'Twin Flame',
        assisted: true,
      }),
    ).toBe(
      `Wildkin — Floor 8 with Emberkit (Oath II) · 1,240 pts · Seed 21I3V9 · Challenge: Empty Paws · Deck: Twin Flame · Assisted${play}`,
    );
  });

  it('formats Climb log share text with the challenge and alternate deck', () => {
    const text = formatRunLogShareText(logEntry({ assisted: true, assists: { extraHp: true, softerEnemies: false } }));
    expect(text).toContain('Challenge: Empty Paws');
    expect(text).toContain('Deck: Twin Flame');
    expect(text).toContain(' · Assisted');
    expect(text).toContain('Play: ');
  });
});

describe('Climb log keeps setup fields', () => {
  it('writes challenge, alternate loadout and assists from a finished run', () => {
    const run = createRun('emberkit', {
      seed: 4242,
      oath: 2,
      challengeId: 'no_relics',
      loadout: 'alternate',
      bondLevels: { emberkit: 2 },
      assists: { extraHp: true, softerEnemies: false },
    });
    run.phase = 'lost';
    run.endedAt = 1_700_000_000_000;
    const result = finalizeRun(run, createDefaultMeta());
    const entry = result.meta.runHistory[0];
    expect(entry).toMatchObject({
      challengeId: 'no_relics',
      starterLoadout: 'alternate',
      assists: { extraHp: true, softerEnemies: false },
      assisted: true,
    });
  });

  it('writes alternate loadout on scored runs without assists', () => {
    const run = createRun('tidepaw', {
      seed: 5150,
      challengeId: 'strong_elites',
      loadout: 'alternate',
      bondLevels: { tidepaw: 2 },
    });
    run.phase = 'lost';
    run.endedAt = 1_700_000_000_000;
    const result = finalizeRun(run, createDefaultMeta());
    const entry = result.meta.runHistory[0];
    expect(entry).toMatchObject({ challengeId: 'strong_elites', starterLoadout: 'alternate' });
    expect(entry.assists).toBeUndefined();
  });

  it('round-trips setup fields through save normalization and loads old entries', () => {
    const meta = createDefaultMeta();
    meta.runHistory = [
      logEntry({ id: 'new', finishedAt: 200, assists: { extraHp: true, softerEnemies: true } }),
    ];
    const restored = normalizeMeta(JSON.parse(JSON.stringify(meta)));
    expect(restored.runHistory[0]).toMatchObject({
      id: 'new',
      challengeId: 'no_relics',
      starterLoadout: 'alternate',
      assists: { extraHp: true, softerEnemies: true },
    });

    const old = logEntry({ id: 'old', finishedAt: 100 });
    delete old.challengeId;
    delete old.starterLoadout;
    delete old.assists;
    const oldMeta = normalizeMeta({ runHistory: [old] });
    expect(oldMeta.runHistory[0].starterLoadout).toBeUndefined();
    expect(oldMeta.runHistory[0].assists).toBeUndefined();

    const broken = normalizeMeta({
      runHistory: [
        {
          ...old,
          id: 'broken',
          starterLoadout: 'invalid',
          assists: { extraHp: 'yes', softerEnemies: false },
        },
      ],
    });
    expect(broken.runHistory[0].starterLoadout).toBeUndefined();
    expect(broken.runHistory[0].assists).toBeUndefined();
  });
});
