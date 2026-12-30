import type { Element } from '../game/types';

export interface MonsterArtProps {
  /** Tailwind / CSS class applied to the root <svg>. */
  className?: string;
}

export interface EvolvedArtProps {
  /**
   * Unique per-instance prefix (from useArtUid) for every gradient or filter id
   * inside the evolved add-on. Reference them as `url(#${uid}-name)`.
   */
  uid: string;
  /** CSS class applied to the add-on's root <svg>. */
  className?: string;
}

export interface ElementIconProps {
  element: Element | 'none';
  className?: string;
}
