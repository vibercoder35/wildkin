import type { Element } from '../game/types';

export interface MonsterArtProps {
  /** Tailwind / CSS class applied to the root <svg>. */
  className?: string;
}

export interface ElementIconProps {
  element: Element | 'none';
  className?: string;
}
