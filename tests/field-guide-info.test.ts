import { describe, expect, it } from 'vitest';
import { EVENTS } from '../src/data/events';
import { BOSS_IDS, EARLY_WILD_IDS, ELITE_IDS, LATE_WILD_IDS, MONSTERS, STARTER_IDS } from '../src/data/monsters';
import { FOE_TRAITS } from '../src/game/foeTraits';
import {
  getBattleNotes,
  getBondRoadmap,
  getBondUnlockText,
  getMoveSummary,
  getSpeciesEncounterFloors,
  getWhereToFind,
  hasBattleNotes,
} from '../src/game/fieldGuideInfo';
import { getBondProgress, isBondableSpecies } from '../src/game/progression';
import { STRONG_AGAINST, getWeaknesses } from '../src/game/rules';
import { SUMMIT_ALT_PATTERNS } from '../src/game/summit';

const ALL_IDS = [...STARTER_IDS, ...EARLY_WILD_IDS, ...LATE_WILD_IDS, ...ELITE_IDS, ...BOSS_IDS];
const WILD_IDS = [...EARLY_WILD_IDS, ...LATE_WILD_IDS];

describe('Field Guide: where to find', () => {
  it('returns at least one accurate line for every one of the 25 species', () => {
    expect(ALL_IDS).toHaveLength(25);
    for (const id of ALL_IDS) {
      const lines = getWhereToFind(id);
      expect(lines.length, `${id} needs where-to-find lines`).toBeGreaterThan(0);
      for (const line of lines) expect(line.trim().length).toBeGreaterThan(0);
    }
    expect(getWhereToFind('not-a-species')).toEqual([]);
  });

  it('lists early and late wild stop floors and matches the encounter floor windows in EVENTS', () => {
    for (const id of EARLY_WILD_IDS) {
      const lines = getWhereToFind(id).join(' ');
      expect(lines).toContain('floors 1–5');
      const event = EVENTS.find((item) => item.speciesId === id);
      expect(event, `${id} needs a species encounter`).toBeTruthy();
      expect(getSpeciesEncounterFloors(id)).toEqual({ minFloor: event!.minFloor, maxFloor: event!.maxFloor });
      expect(getSpeciesEncounterFloors(id)).toEqual({ minFloor: 2, maxFloor: 6 });
      expect(lines).toContain('floors 2–6');
      expect(lines).toContain('party or reserve');
    }
    for (const id of LATE_WILD_IDS) {
      const lines = getWhereToFind(id).join(' ');
      expect(lines).toContain('floors 6–11');
      expect(getSpeciesEncounterFloors(id)).toEqual({ minFloor: 6, maxFloor: 11 });
      expect(lines).toContain('floors 6–11');
    }
    for (const id of WILD_IDS) {
      expect(getWhereToFind(id).join(' ')).toContain('Wildkin Nest');
    }
  });

  it('explains starters, elite stops and the Warden crown without guessing', () => {
    for (const id of STARTER_IDS) {
      expect(getWhereToFind(id).join(' ')).toContain('title screen');
      expect(getSpeciesEncounterFloors(id)).toBeNull();
    }
    expect(getWhereToFind('voltfin').join(' ')).toContain('first Warden win');
    expect(getWhereToFind('emberkit').join(' ')).not.toContain('Warden win');

    for (const id of ELITE_IDS) {
      const text = getWhereToFind(id).join(' ');
      expect(text).toContain('floors 2–11');
      expect(text).toContain(`${ELITE_IDS.length} trainer elites`);
    }
    for (const id of BOSS_IDS) {
      const text = getWhereToFind(id).join(' ');
      expect(text).toContain('floor 13');
      expect(text).toContain('seed picks');
    }
  });
});

describe('Field Guide: battle notes', () => {
  it('exists only for the 9 trainer elites and Grove Wardens', () => {
    for (const id of [...STARTER_IDS, ...WILD_IDS]) {
      expect(getBattleNotes(id), `${id} should not have battle notes`).toBeNull();
      expect(hasBattleNotes(id)).toBe(false);
    }
    for (const id of [...ELITE_IDS, ...BOSS_IDS]) {
      expect(FOE_TRAITS[id], `${id} needs a battle habit`).toBeTruthy();
      expect(hasBattleNotes(id)).toBe(true);
      expect(getBattleNotes(id), `${id} needs battle notes`).not.toBeNull();
    }
    expect(getBattleNotes('not-a-species')).toBeNull();
  });

  it('lists every base move in pattern order with a base-number summary', () => {
    for (const id of [...ELITE_IDS, ...BOSS_IDS]) {
      const def = MONSTERS[id];
      const notes = getBattleNotes(id)!;
      const patternIds = def.movePattern;
      const noteIds = notes.moves.map((move) => move.id);
      // Pattern moves come first, in order, and no listed move is skipped.
      expect(noteIds.slice(0, patternIds.length)).toEqual(patternIds);
      for (const move of def.moves) {
        expect(noteIds, `${id} is missing move ${move.id}`).toContain(move.id);
      }
      expect(new Set(noteIds).size).toBe(noteIds.length);
      for (const move of notes.moves) {
        expect(move.name.length).toBeGreaterThan(0);
        expect(move.summary.length).toBeGreaterThan(0);
        expect(move.summary).not.toBe('No attack or effect');
        expect(move.description.length).toBeGreaterThan(0);
      }
    }
  });

  it('builds summaries from base move values', () => {
    expect(getMoveSummary({ id: 'a', name: 'A', damage: 12 })).toBe('Attack 12');
    expect(getMoveSummary({ id: 'a', name: 'A', damage: 4, hits: 2, applyPlayer: { vulnerable: 1 } })).toBe(
      'Attack 4 × 2 + Inflict 1 Vulnerable',
    );
    expect(getMoveSummary({ id: 'a', name: 'A', block: 10, strength: 1 })).toBe('Gain 10 Block + Gain 1 Strength');
    expect(getMoveSummary({ id: 'a', name: 'A', damage: 5, applyPlayer: { burn: 3 } })).toBe('Attack 5 + Inflict 3 Burn');
    expect(getMoveSummary({ id: 'a', name: 'A', heal: 6 })).toBe('Heal 6 HP');
    expect(getMoveSummary({ id: 'a', name: 'A', hits: 1 })).toBe('No attack or effect');
  });

  it('shows the real habit, matchups, Warden enrage line and Summit note', () => {
    for (const id of [...ELITE_IDS, ...BOSS_IDS]) {
      const def = MONSTERS[id];
      const notes = getBattleNotes(id)!;
      expect(notes.trait).toBe(FOE_TRAITS[id]);
      expect(notes.weakTo).toEqual(getWeaknesses(def.element));
      expect(notes.weakTo.length).toBeGreaterThan(0);
      expect(notes.strongAgainst).toEqual(STRONG_AGAINST[def.element]);
      expect(notes.summitNote).toBe(SUMMIT_ALT_PATTERNS[id] ? 'In the Summit, it may use a different move set.' : null);
      if (def.role === 'boss') {
        expect(notes.enrageLine).toBe(
          'At 50% HP or less: enrages once and gains +2 Strength. At Oath IX+ it enrages at 65% HP.',
        );
      } else {
        expect(notes.enrageLine).toBeNull();
      }
    }
  });
});

describe('Field Guide: bond overview', () => {
  it('lists all 16 catchable species and no one else', () => {
    const roadmap = getBondRoadmap(undefined);
    expect(roadmap.total).toBe(16);
    expect(roadmap.rows.map((row) => row.speciesId)).toEqual([...STARTER_IDS, ...EARLY_WILD_IDS, ...LATE_WILD_IDS]);
    expect(roadmap.starters).toHaveLength(4);
    expect(roadmap.wilds).toHaveLength(12);
    for (const row of roadmap.rows) {
      expect(isBondableSpecies(row.speciesId)).toBe(true);
      expect(row.nextUnlock.length).toBeGreaterThan(0);
      expect(MONSTERS[row.speciesId]).toBeTruthy();
    }
    for (const id of [...ELITE_IDS, ...BOSS_IDS]) {
      expect(roadmap.rows.some((row) => row.speciesId === id)).toBe(false);
    }
    expect(roadmap.bondedCount).toBe(0);
    expect(roadmap.ascendedCount).toBe(0);
  });

  it('shows points left to Bonded and Ascended from saved bond totals', () => {
    const roadmap = getBondRoadmap({ emberkit: 15, cindercub: 8, tidepaw: 3, mossling: 7, gloomstag: 99 });
    const byId = new Map(roadmap.rows.map((row) => [row.speciesId, row]));
    expect(roadmap.bondedCount).toBe(2); // emberkit (Lv 3) and cindercub (Lv 2); mossling at 7 is still Lv 1
    expect(roadmap.ascendedCount).toBe(1); // emberkit
    expect(byId.get('emberkit')?.progress.level).toBe(3);
    expect(byId.get('emberkit')?.nextUnlock).toBe('Max bond · Ascended look unlocked.');
    expect(byId.get('mossling')?.progress.level).toBe(1);
    expect(byId.get('mossling')?.nextUnlock).toBe('1 pt to Bonded (Lv 2): signature cards start upgraded and the alternate deck unlocks.');
    expect(byId.get('tidepaw')?.nextUnlock).toBe('5 pts to Bonded (Lv 2): signature cards start upgraded and the alternate deck unlocks.');
    expect(byId.get('cindercub')?.progress.level).toBe(2);
    expect(byId.get('cindercub')?.nextUnlock).toBe('7 pts to Ascended (Lv 3): evolved look.');
    // Wild species do not mention the starter-only alternate deck.
    expect(byId.get('bubblefin')?.nextUnlock).toBe('8 pts to Bonded (Lv 2): signature cards start upgraded.');
    // Non-catchable species never count, even if a stale save held points for them.
    expect(byId.has('gloomstag')).toBe(false);
  });

  it('gives a correct unlock line for each bond level', () => {
    expect(getBondUnlockText('emberkit', getBondProgress(0))).toBe(
      '8 pts to Bonded (Lv 2): signature cards start upgraded and the alternate deck unlocks.',
    );
    expect(getBondUnlockText('cindercub', getBondProgress(3))).toBe('5 pts to Bonded (Lv 2): signature cards start upgraded.');
    expect(getBondUnlockText('cindercub', getBondProgress(8))).toBe('7 pts to Ascended (Lv 3): evolved look.');
    expect(getBondUnlockText('cindercub', getBondProgress(15))).toBe('Max bond · Ascended look unlocked.');
    expect(getBondUnlockText('gloomstag', getBondProgress(0))).toBe('');
  });
});
