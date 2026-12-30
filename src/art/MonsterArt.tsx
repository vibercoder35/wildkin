import type { FC } from 'react';
import type { EvolvedArtProps, MonsterArtProps } from './types';
import { useArtUid } from './artId';
import { EVOLVED_ART_A, MONSTER_ART_A } from './MonsterArtA';
import { EVOLVED_ART_B, MONSTER_ART_B } from './MonsterArtB';
import { EVOLVED_ART_C, MONSTER_ART_C } from './MonsterArtC';
import { EVOLVED_ART_D, MONSTER_ART_D } from './MonsterArtD';
import { EVOLVED_ART_E, MONSTER_ART_E } from './MonsterArtE';

const ALL_ART: Record<string, FC<MonsterArtProps>> = {
  ...MONSTER_ART_A,
  ...MONSTER_ART_B,
  ...MONSTER_ART_C,
  ...MONSTER_ART_D,
  ...MONSTER_ART_E,
};

const ALL_EVOLVED: Record<string, FC<EvolvedArtProps>> = {
  ...EVOLVED_ART_A,
  ...EVOLVED_ART_B,
  ...EVOLVED_ART_C,
  ...EVOLVED_ART_D,
  ...EVOLVED_ART_E,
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
  /** True for a bonded species at max bond: adds the species' evolved layer, golden aura, crown and sigil. */
  evolved?: boolean;
}

function EvolvedOverlay() {
  return (
    <span className="wk-art-evolved-overlay" aria-hidden="true">
      <svg viewBox="0 0 240 240" focusable="false">
        <circle cx="120" cy="122" r="106" fill="none" stroke="#ffd76a" strokeWidth="3.5" strokeDasharray="4 9" strokeLinecap="round" opacity="0.9" />
        <circle cx="120" cy="122" r="96" fill="none" stroke="#fff0b8" strokeWidth="1.6" opacity="0.55" />
        <path
          d="M86 46 L97 22 L110 38 L120 14 L130 38 L143 22 L154 46 L144 52 L120 42 L96 52 Z"
          fill="#ffd76a"
          stroke="#8a5a12"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path d="M54 150 Q28 120 46 88 Q58 112 70 122" fill="none" stroke="#ffe59a" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
        <path d="M186 150 Q212 120 194 88 Q182 112 170 122" fill="none" stroke="#ffe59a" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
        <path d="M120 8 l3.2 7 7.6 1 -5.6 5.4 1.6 7.6 -6.8 -3.8 -6.8 3.8 1.6 -7.6 -5.6 -5.4 7.6 -1 z" fill="#fff3c4" />
        <path d="M34 58 l2.2 4.8 5.2 0.7 -3.8 3.7 1.1 5.2 -4.7 -2.6 -4.7 2.6 1.1 -5.2 -3.8 -3.7 5.2 -0.7 z" fill="#ffe59a" opacity="0.9" />
        <path d="M204 64 l2 4.2 4.6 0.6 -3.4 3.3 1 4.6 -4.2 -2.3 -4.2 2.3 1 -4.6 -3.4 -3.3 4.6 -0.6 z" fill="#ffe59a" opacity="0.9" />
        <circle cx="78" cy="176" r="3" fill="#fff0b8" opacity="0.85" />
        <circle cx="164" cy="178" r="2.6" fill="#fff0b8" opacity="0.85" />
        <circle cx="48" cy="182" r="2.2" fill="#ffd76a" opacity="0.75" />
        <circle cx="194" cy="184" r="2.2" fill="#ffd76a" opacity="0.75" />
      </svg>
    </span>
  );
}

/**
 * Dispatcher for every wildkin illustration. Renders a friendly fallback for unknown ids.
 * In evolved mode, the species' unique evolved layer sits above the base art and below
 * the shared golden aura overlay. New gradient/filter ids in that layer use a per-instance
 * prefix (`uid`) so the same species shown twice never clashes.
 */
export function MonsterArt({ monsterId, className, evolved = false }: MonsterArtImageProps) {
  const uid = useArtUid(monsterId);
  const Art = ALL_ART[monsterId] ?? Fallback;
  if (!evolved) return <Art className={className} />;
  const EvolvedArt = ALL_EVOLVED[monsterId];
  return (
    <span className={`wk-art-shell wk-art-shell--evolved ${className ?? ''}`.trim()} data-evolved="true">
      <Art className="wk-art-base" />
      {EvolvedArt ? (
        <span className="wk-art-evolved-addon" aria-hidden="true">
          <EvolvedArt uid={uid} className="wk-art-addon-svg" />
        </span>
      ) : null}
      <EvolvedOverlay />
    </span>
  );
}

export { ALL_ART as MONSTER_ART };
