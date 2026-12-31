import { describe, expect, it } from 'vitest';
import {
  enqueueAnnouncement,
  formatCombatEvents,
  formatTurnEnd,
  formatTurnStart,
  joinAnnouncements,
  takeAnnouncementBatch,
} from '../src/game/a11y';
import type { CombatEvent } from '../src/game/types';

describe('battle screen-reader announcements', () => {
  it('announces a card play with its cost and remaining Energy', () => {
    const events: CombatEvent[] = [
      {
        type: 'cardPlayed',
        cardId: 'ember_pounce',
        cardName: 'Ember Pounce',
        cost: 1,
        element: 'fire',
        cardType: 'attack',
        upgraded: false,
      },
    ];
    expect(formatCombatEvents(events, { energyAfter: 2 })).toBe('Played Ember Pounce for 1 Energy. 2 Energy left.');
    expect(formatCombatEvents(events, { energyAfter: 0 })).toBe('Played Ember Pounce for 1 Energy. 0 Energy left.');
  });

  it('names the targets and explains damage, Block, statuses and effectiveness', () => {
    const events: CombatEvent[] = [
      {
        type: 'damage',
        target: 'enemy',
        amount: 12,
        blocked: 3,
        effectiveness: 'super',
        source: 'attack',
      },
      { type: 'block', target: 'player', amount: 5 },
      { type: 'status', target: 'enemy', status: 'weak', amount: 2 },
      { type: 'status', target: 'player', status: 'strength', amount: 1 },
      { type: 'heal', target: 'player', amount: 4 },
    ];
    const text = formatCombatEvents(events, { enemyName: 'Thistleback', playerName: 'Emberkit' });
    expect(text).toBe(
      'Thistleback takes 12 damage, 3 blocked by Block, super effective. Emberkit gains 5 Block. Thistleback gains 2 Weak. Emberkit gains 1 Strength. Emberkit heals 4 HP.',
    );
  });

  it('announces enemy moves, Burn, switching, capture, exhaust and the result', () => {
    const events: CombatEvent[] = [
      { type: 'enemyMove', moveName: 'Ember Pounce', monsterName: 'Cindercub' },
      { type: 'damage', target: 'player', amount: 4, blocked: 0, effectiveness: 'neutral', source: 'burn' },
      { type: 'switch', toUid: 'm2', toName: 'Tidepaw', automatic: true },
      { type: 'exhaust', cardName: 'Tag Out' },
      { type: 'capture', success: true, name: 'Sparkit', speciesId: 'sparkit' },
      { type: 'victory', reason: 'capture' },
    ];
    const text = formatCombatEvents(events, { playerName: 'Emberkit', enemyName: 'Sparkit' });
    expect(text).toContain('Cindercub uses Ember Pounce.');
    expect(text).toContain('Emberkit takes 4 Burn damage.');
    expect(text).toContain('Tidepaw steps in automatically.');
    expect(text).toContain('Tag Out is exhausted.');
    expect(text).toContain('Sparkit caught!');
    expect(text).toContain('Victory! Wildkin caught.');
  });

  it('announces turn start, intent and turn end', () => {
    expect(formatTurnStart(2, 3, { playerName: 'Emberkit', enemyName: 'Sparkit', intentText: 'Attack 6.' })).toBe(
      'Turn 2. Emberkit is active. 3 Energy. Sparkit: Attack 6.',
    );
    expect(formatTurnStart(1, 3)).toBe('Turn 1. 3 Energy.');
    expect(formatTurnEnd('Sparkit')).toBe('Turn ended. Sparkit acts.');
    expect(formatTurnEnd()).toBe('Turn ended.');
  });

  it('limits long announcements at a sentence boundary', () => {
    const joined = joinAnnouncements(['One. Two.', 'Three Four Five Six Seven Eight Nine Ten.'], 20);
    expect(joined).toBe('One. Two.');
    expect(joinAnnouncements(['', null, '  Same  text.  '])).toBe('Same text.');
  });

  it('queues enemy-turn events and the next turn start in order', () => {
    const enemyEvents = formatCombatEvents(
      [
        { type: 'enemyMove', moveName: 'Ember Pounce', monsterName: 'Cindercub' },
        { type: 'damage', target: 'player', amount: 4, blocked: 0, effectiveness: 'neutral', source: 'attack' },
      ],
      { playerName: 'Emberkit', enemyName: 'Cindercub' },
    );
    const turnStart = formatTurnStart(2, 3, {
      playerName: 'Emberkit',
      enemyName: 'Cindercub',
      intentText: 'Attack 6.',
    });

    let queue = enqueueAnnouncement([], formatTurnEnd('Cindercub'));
    queue = enqueueAnnouncement(queue, enemyEvents);
    queue = enqueueAnnouncement(queue, turnStart);
    expect(queue).toEqual([
      'Turn ended. Cindercub acts.',
      'Cindercub uses Ember Pounce. Emberkit takes 4 damage.',
      'Turn 2. Emberkit is active. 3 Energy. Cindercub: Attack 6.',
    ]);

    const batch = takeAnnouncementBatch(queue);
    expect(batch.remaining).toEqual([]);
    expect(batch.message).toBe(
      'Turn ended. Cindercub acts. Cindercub uses Ember Pounce. Emberkit takes 4 damage. Turn 2. Emberkit is active. 3 Energy. Cindercub: Attack 6.',
    );
  });

  it('ignores blank announcements and keeps repeated messages in order', () => {
    let queue = enqueueAnnouncement([], '   ');
    expect(queue).toEqual([]);
    queue = enqueueAnnouncement(queue, null);
    expect(queue).toEqual([]);
    queue = enqueueAnnouncement(queue, 'Played Tag Out for 0 Energy.');
    queue = enqueueAnnouncement(queue, '  Played   Tag Out for 0 Energy.  ');
    expect(queue).toEqual(['Played Tag Out for 0 Energy.', 'Played Tag Out for 0 Energy.']);
    expect(takeAnnouncementBatch([])).toEqual({ message: '', remaining: [] });
  });

  it('leaves overflow messages queued in order for the next batch', () => {
    const queue = ['First message.', 'Second message.', 'Third message.'];
    const first = takeAnnouncementBatch(queue, 15);
    expect(first.message).toBe('First message.');
    expect(first.remaining).toEqual(['Second message.', 'Third message.']);

    const second = takeAnnouncementBatch(first.remaining, 15);
    expect(second.message).toBe('Second message.');
    expect(second.remaining).toEqual(['Third message.']);

    const third = takeAnnouncementBatch(second.remaining, 15);
    expect(third.message).toBe('Third message.');
    expect(third.remaining).toEqual([]);
  });
});
