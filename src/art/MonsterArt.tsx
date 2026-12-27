import type { FC } from 'react';
import type { MonsterArtProps } from './types';
import { MONSTER_ART_A } from './MonsterArtA';
import { MONSTER_ART_B } from './MonsterArtB';
import { MONSTER_ART_C } from './MonsterArtC';
import { MONSTER_ART_D } from './MonsterArtD';

const ALL_ART: Record<string, FC<MonsterArtProps>> = {
  ...MONSTER_ART_A,
  ...MONSTER_ART_B,
  ...MONSTER_ART_C,
  ...MONSTER_ART_D,
};

const Fallback: FC<MonsterArtProps> = ({ className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false">
    <ellipse cx="120" cy="212" rx="62" ry="14" fill="#0d1f19" opacity="0.22" />
    <circle cx="120" cy="122" r="62" fill="#e9d8b4" stroke="#13251f" strokeWidth="6" />
    <circle cx="98" cy="112" r="8" fill="#13251f" />
    <circle cx="142" cy="112" r="8" fill="#13251f" />
    <path d="M100 148 Q120 166 140 148" fill="none" stroke="#13251f" strokeWidth="6" strokeLinecap="round" />
  </svg>
);

export interface MonsterArtImageProps extends MonsterArtProps {
  monsterId: string;
}

/** Dispatcher for every wildkin illustration. Renders a friendly fallback for unknown ids. */
export function MonsterArt({ monsterId, className }: MonsterArtImageProps) {
  const Art = ALL_ART[monsterId] ?? Fallback;
  return <Art className={className} />;
}

export { ALL_ART as MONSTER_ART };
