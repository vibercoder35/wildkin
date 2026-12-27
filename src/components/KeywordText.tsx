import type { ReactNode } from 'react';

export const KEYWORD_TIPS: Record<string, string> = {
  'Super effective': 'Fire beats Grass, Grass beats Water, Water beats Fire, and Electric beats Water. Super effective hits deal 1.5× damage. The reverse matchup deals 0.75×.',
  Block: 'Block absorbs damage. Your Block resets at the start of your next turn. Enemy Block resets at the start of the enemy’s turn.',
  Burn: 'At the end of that monster’s turn, it takes damage equal to its Burn (this ignores Block). Then Burn drops by 1.',
  Weak: 'A Weak monster deals 25% less attack damage. Weak drops by 1 at the end of its turn.',
  Vulnerable: 'A Vulnerable monster takes 50% more attack damage. Vulnerable drops by 1 at the end of its turn.',
  Strength: 'Each point of Strength adds +1 damage to every attack hit. It lasts for the whole battle.',
  Energy: 'Energy pays for cards. You get 3 Energy at the start of every turn. Swapping wildkin costs 1 Energy.',
  Exhaust: 'After you play an Exhaust card, it is removed from your deck for the rest of this battle.',
  Capture: 'When a wild enemy is below 30% HP, play a Capture Orb or press Catch to recruit it and add its cards to your deck.',
  Catch: 'When a wild enemy is below 30% HP, play a Capture Orb or press Catch to recruit it and add its cards to your deck.',
  Switch: 'Swapping the active wildkin costs 1 Energy. Switch cards do it for free.',
};

export const KEYWORD_SHORT: Record<string, string> = {
  'Super effective': '1.5× damage',
  Block: 'absorbs damage, resets next turn',
  Burn: 'damage at end of turn, ignores Block',
  Weak: 'deals 25% less damage',
  Vulnerable: 'takes 50% more damage',
  Strength: '+1 damage per attack hit',
  Energy: 'pays for cards',
  Exhaust: 'removed after play this battle',
  Capture: 'recruit a wild enemy below 30% HP',
  Catch: 'recruit a wild enemy below 30% HP',
  Switch: 'free swap without spending Energy',
};

const KEYWORD_RE = /(Super effective|Vulnerable|Strength|Capture|Exhaust|Energy|Switch|Block|Burn|Weak|Catch)/g;

export interface KeywordTextProps {
  text: string;
  className?: string;
}

/** Renders rules text with hoverable keyword explanations. */
export function KeywordText({ text, className }: KeywordTextProps) {
  const parts: ReactNode[] = [];
  let last = 0;
  let match: RegExpExecArray | null;
  const re = new RegExp(KEYWORD_RE.source, 'g');
  let key = 0;

  while ((match = re.exec(text)) !== null) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    const word = match[0];
    parts.push(
      <span key={`kw-${key}`} className="kw" data-tip={KEYWORD_TIPS[word]}>
        {word}
      </span>,
    );
    key += 1;
    last = match.index + word.length;
  }
  if (last < text.length) parts.push(text.slice(last));

  return <span className={className}>{parts}</span>;
}

/** Unique keyword tips that appear in a piece of rules text (used in compact touch UI). */
export function keywordTipsIn(text: string): Array<{ word: string; tip: string; short: string }> {
  const found: Array<{ word: string; tip: string; short: string }> = [];
  const seen = new Set<string>();
  const re = new RegExp(KEYWORD_RE.source, 'g');
  let match: RegExpExecArray | null;
  while ((match = re.exec(text)) !== null) {
    const word = match[0];
    if (seen.has(word)) continue;
    seen.add(word);
    const tip = KEYWORD_TIPS[word];
    if (tip) found.push({ word, tip, short: `${word}: ${KEYWORD_SHORT[word] ?? tip}` });
  }
  return found;
}
