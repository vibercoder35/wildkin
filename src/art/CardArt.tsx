import { useId, type FC, type ReactNode } from 'react';
import type { CardArtKey, Element } from '../game/types';

const INK = '#13251f';

interface Palette {
  skyTop: string;
  skyBottom: string;
  glow: string;
  hot: string;
  deep: string;
  far: string;
  hill: string;
  ground: string;
  groundDeep: string;
  cream: string;
}

const PALETTES: Record<Element | 'none', Palette> = {
  fire: {
    skyTop: '#3b1624',
    skyBottom: '#903326',
    glow: '#ff8b4a',
    hot: '#ffd37a',
    deep: '#57202a',
    far: '#b6442e',
    hill: '#7c2b29',
    ground: '#47202a',
    groundDeep: '#2b131d',
    cream: '#fff1cc',
  },
  water: {
    skyTop: '#0c2a44',
    skyBottom: '#1e698b',
    glow: '#73d7f2',
    hot: '#c9f5ef',
    deep: '#0a2a41',
    far: '#1b5c7b',
    hill: '#134665',
    ground: '#0e344b',
    groundDeep: '#082437',
    cream: '#f2fbea',
  },
  grass: {
    skyTop: '#163226',
    skyBottom: '#527f47',
    glow: '#c7e477',
    hot: '#ffe8a3',
    deep: '#143126',
    far: '#3c6c41',
    hill: '#2c5939',
    ground: '#1d402d',
    groundDeep: '#112d22',
    cream: '#fff6d8',
  },
  electric: {
    skyTop: '#161a3a',
    skyBottom: '#3f4e86',
    glow: '#ffd24a',
    hot: '#fff0a8',
    deep: '#111530',
    far: '#32417a',
    hill: '#25305f',
    ground: '#1a2146',
    groundDeep: '#0d1128',
    cream: '#fff7da',
  },
  earth: {
    skyTop: '#2d1f14',
    skyBottom: '#8a5a2d',
    glow: '#f0b468',
    hot: '#ffe0a3',
    deep: '#261a11',
    far: '#6f4624',
    hill: '#57361f',
    ground: '#3a2517',
    groundDeep: '#1f130c',
    cream: '#fff0d2',
  },
  frost: {
    skyTop: '#102638',
    skyBottom: '#3f7f96',
    glow: '#a9e3f2',
    hot: '#e8fbff',
    deep: '#0c2233',
    far: '#2f657d',
    hill: '#214c65',
    ground: '#17384e',
    groundDeep: '#0b2233',
    cream: '#f2fcff',
  },
  none: {
    skyTop: '#30231a',
    skyBottom: '#9b6833',
    glow: '#ffd37a',
    hot: '#fff0bf',
    deep: '#3a281b',
    far: '#8b5b2e',
    hill: '#6f4a29',
    ground: '#4c3321',
    groundDeep: '#2c1d15',
    cream: '#fff4d3',
  },
};

function hashString(text: string): number {
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) hash = (hash * 31 + text.charCodeAt(i)) % 9973;
  return hash;
}

/* ------------------------------ helpers ---------------------------- */

const Star: FC<{
  cx: number;
  cy: number;
  r: number;
  fill: string;
  opacity?: number;
  stroke?: boolean;
  strokeWidth?: number;
}> = ({ cx, cy, r, fill, opacity = 1, stroke = false, strokeWidth = 2.4 }) => {
  const k = r * 0.2;
  return (
    <path
      d={`M0 ${-r} Q ${k} ${-k} ${r} 0 Q ${k} ${k} 0 ${r} Q ${-k} ${k} ${-r} 0 Q ${-k} ${-k} 0 ${-r} Z`}
      transform={`translate(${cx} ${cy})`}
      fill={fill}
      opacity={opacity}
      stroke={stroke ? INK : 'none'}
      strokeWidth={stroke ? strokeWidth : 0}
      strokeLinejoin="round"
    />
  );
};

interface MotifProps {
  p: Palette;
}

const Backdrop: FC<{ element: Element | 'none'; uid: string; shift: number }> = ({ element, uid, shift }) => {
  const p = PALETTES[element];
  const sunX = 190 - shift * 16;
  const sunY = 30 + (shift % 2) * 5;
  return (
    <>
      <rect width="240" height="140" fill={`url(#${uid}-sky)`} />
      <g transform={`translate(${sunX} ${sunY})`} opacity="0.11" fill={p.cream}>
        {[0, 36, 72, 108, -36, -72].map((deg) => (
          <path key={deg} d="M0 0 L-9 -130 L9 -130 Z" transform={`rotate(${deg})`} />
        ))}
      </g>
      <circle cx={sunX} cy={sunY} r="44" fill={`url(#${uid}-halo)`} />
      <circle cx={sunX} cy={sunY} r="15" fill={p.hot} opacity="0.92" />
      <circle cx={sunX} cy={sunY} r="21" fill="none" stroke={p.cream} strokeWidth="1.6" opacity="0.35" />

      {element === 'fire' && (
        <g>
          <path d="M0 88 L34 64 L64 80 L102 52 L140 78 L178 60 L240 86 L240 140 L0 140 Z" fill={p.far} opacity="0.9" />
          <path d="M102 52 L116 68 L104 70 Z M34 64 L46 78 L34 80 Z M178 60 L190 74 L176 76 Z" fill={p.cream} opacity="0.35" />
          <path d="M0 104 L44 88 L84 102 L130 82 L180 102 L214 90 L240 98 L240 140 L0 140 Z" fill={p.hill} />
          <circle cx="48" cy="42" r="3" fill={p.hot} opacity="0.8" />
          <circle cx="78" cy="26" r="2" fill={p.cream} opacity="0.65" />
          <circle cx="132" cy="34" r="2.4" fill={p.hot} opacity="0.7" />
        </g>
      )}

      {element === 'electric' && (
        <g>
          <path d="M0 90 L30 70 L58 82 L88 58 L112 78 L144 52 L176 80 L206 64 L240 84 L240 140 L0 140 Z" fill={p.far} opacity="0.9" />
          <path d="M88 58 L98 72 L88 76 Z M144 52 L156 68 L144 72 Z M206 64 L216 76 L204 78 Z" fill={p.cream} opacity="0.4" />
          <path d="M0 104 L44 90 L84 102 L130 84 L180 102 L214 92 L240 98 L240 140 L0 140 Z" fill={p.hill} />
          <path d="M62 34 L84 26 L80 40 L98 34" fill="none" stroke={p.hot} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" opacity="0.7" />
          <path d="M120 44 L136 34 L132 48 L148 42" fill="none" stroke={p.hot} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" opacity="0.55" />
          <circle cx="48" cy="40" r="2.4" fill={p.hot} opacity="0.8" />
          <circle cx="86" cy="20" r="2" fill={p.cream} opacity="0.65" />
          <circle cx="128" cy="28" r="2.2" fill={p.hot} opacity="0.6" />
        </g>
      )}

      {element === 'water' && (
        <g>
          <path d="M0 88 Q20 78 40 88 T80 88 T120 88 T160 88 T200 88 T240 88 L240 140 L0 140 Z" fill={p.far} opacity="0.9" />
          <path d="M0 102 Q24 92 48 102 T96 102 T144 102 T192 102 T240 102 L240 140 L0 140 Z" fill={p.hill} />
          <path d="M20 96 Q32 92 44 96 M92 96 Q104 92 116 96 M168 96 Q180 92 192 96" fill="none" stroke={p.cream} strokeWidth="2" strokeLinecap="round" opacity="0.35" />
          <circle cx="52" cy="38" r="2.6" fill={p.cream} opacity="0.7" />
          <circle cx="86" cy="22" r="1.8" fill={p.cream} opacity="0.55" />
          <circle cx="132" cy="44" r="2" fill={p.hot} opacity="0.65" />
        </g>
      )}

      {element === 'grass' && (
        <g>
          <path d="M0 96 C30 70 62 72 96 90 C126 68 166 68 194 88 C214 82 230 86 240 92 L240 140 L0 140 Z" fill={p.far} opacity="0.92" />
          <path d="M0 108 C34 92 70 96 102 106 C140 92 176 94 206 104 C222 100 234 102 240 106 L240 140 L0 140 Z" fill={p.hill} />
          <path d="M30 94 C36 88 42 88 48 92 M146 88 C152 82 160 82 166 88 M210 98 C214 94 220 94 226 98" fill="none" stroke={p.cream} strokeWidth="2.2" strokeLinecap="round" opacity="0.35" />
          <circle cx="56" cy="40" r="2.4" fill={p.cream} opacity="0.75" />
          <circle cx="94" cy="24" r="2" fill={p.hot} opacity="0.75" />
          <circle cx="136" cy="38" r="2.2" fill={p.cream} opacity="0.6" />
        </g>
      )}

      {element === 'earth' && (
        <g>
          <path d="M0 92 L22 70 L50 74 L62 58 L98 62 L112 80 L150 66 L186 72 L208 60 L240 84 L240 140 L0 140 Z" fill={p.far} opacity="0.92" />
          <path d="M62 58 L74 66 L62 70 Z M112 80 L126 74 L124 86 Z M208 60 L220 70 L206 74 Z" fill={p.cream} opacity="0.32" />
          <path d="M0 104 L40 88 L82 98 L128 84 L176 100 L216 90 L240 96 L240 140 L0 140 Z" fill={p.hill} />
          <path d="M14 96 L56 82 M96 96 L132 86 M164 100 L206 90" fill="none" stroke={p.cream} strokeWidth="2" strokeLinecap="round" opacity="0.28" />
          <circle cx="50" cy="40" r="2.6" fill={p.cream} opacity="0.7" />
          <circle cx="92" cy="26" r="2" fill={p.hot} opacity="0.6" />
          <circle cx="138" cy="36" r="2.2" fill={p.cream} opacity="0.55" />
        </g>
      )}

      {element === 'frost' && (
        <g>
          <path d="M0 90 L28 70 L52 80 L86 52 L112 74 L146 50 L180 78 L212 62 L240 84 L240 140 L0 140 Z" fill={p.far} opacity="0.9" />
          <path d="M86 52 L98 66 L86 70 Z M146 50 L158 66 L146 70 Z M212 62 L222 74 L210 76 Z" fill={p.cream} opacity="0.45" />
          <path d="M0 104 L44 90 L84 102 L130 84 L180 102 L214 92 L240 98 L240 140 L0 140 Z" fill={p.hill} />
          <path d="M0 114 C36 104 74 112 118 108 C160 105 196 114 240 105 L240 140 L0 140 Z" fill={p.cream} opacity="0.14" />
          <g fill="none" stroke={p.cream} strokeWidth="2" strokeLinecap="round" opacity="0.55">
            <path d="M58 34v10M53 36.5l10 5M63 36.5l-10 5" />
            <path d="M126 24v8M122 26l8 4M130 26l-8 4" />
          </g>
          <circle cx="96" cy="44" r="2.2" fill={p.cream} opacity="0.7" />
          <circle cx="164" cy="34" r="2" fill={p.hot} opacity="0.7" />
        </g>
      )}

      {element === 'none' && (
        <g>
          <path d="M0 92 C28 74 58 74 88 90 C120 72 154 70 188 88 C208 82 226 86 240 92 L240 140 L0 140 Z" fill={p.far} opacity="0.88" />
          <path d="M0 106 C34 92 68 96 104 106 C142 94 184 96 216 104 C226 101 234 102 240 104 L240 140 L0 140 Z" fill={p.hill} />
          <path d="M24 34 C38 24 58 24 72 34 C62 32 54 32 48 36 C42 32 34 32 24 34 Z" fill={p.cream} opacity="0.25" />
          <path d="M112 22 C124 14 142 14 154 22 C146 20 138 20 133 24 C128 20 120 20 112 22 Z" fill={p.cream} opacity="0.2" />
          <circle cx="56" cy="48" r="2.2" fill={p.cream} opacity="0.65" />
          <circle cx="96" cy="36" r="1.8" fill={p.cream} opacity="0.5" />
        </g>
      )}

      {/* shared foreground bank */}
      <path d="M0 113 C36 102 74 112 118 108 C160 104 196 114 240 103 L240 140 L0 140 Z" fill={p.ground} />
      <path d="M0 125 C48 115 92 128 140 122 C182 117 212 124 240 118 L240 140 L0 140 Z" fill={p.groundDeep} opacity="0.72" />
      {element === 'grass' && (
        <g fill="none" stroke={p.glow} strokeWidth="2.4" strokeLinecap="round" opacity="0.5">
          <path d="M22 136 C24 128 27 124 31 120 M26 136 C30 130 34 128 39 126 M214 134 C214 127 217 122 221 119 M217 134 C220 129 224 127 229 126" />
        </g>
      )}
      {element === 'water' && (
        <g fill="none" stroke={p.glow} strokeWidth="2" strokeLinecap="round" opacity="0.42">
          <path d="M16 128 Q28 123 40 128 M72 132 Q84 127 96 132 M188 130 Q200 125 212 130" />
        </g>
      )}
      {element === 'fire' && (
        <g fill={p.hot} opacity="0.55">
          <path d="M18 134 C20 128 22 124 26 121 C25 127 27 130 29 134 Z" />
          <path d="M210 132 C212 127 214 123 218 120 C217 126 219 129 221 132 Z" />
        </g>
      )}
      {element === 'electric' && (
        <g fill="none" stroke={p.hot} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" opacity="0.6">
          <path d="M20 130 L28 125 L25 134 L34 128 M206 130 L214 125 L211 134 L220 128" />
        </g>
      )}
      {element === 'earth' && (
        <g fill="none" stroke={p.glow} strokeWidth="2.2" strokeLinecap="round" opacity="0.5">
          <path d="M20 132 L34 128 L48 133 M190 130 L204 127 L220 132" />
          <path d="M60 136 h14 M166 136 h12" />
        </g>
      )}
      {element === 'frost' && (
        <g fill={p.cream} opacity="0.7">
          <circle cx="28" cy="126" r="2.2" />
          <circle cx="78" cy="132" r="1.6" />
          <circle cx="146" cy="130" r="2" />
          <circle cx="206" cy="126" r="2.2" />
        </g>
      )}
    </>
  );
};

/* ---------------------------- foreground motifs -------------------- */

function burstPath(cx: number, cy: number, outer: number, inner: number, points: number): string {
  const coords: string[] = [];
  for (let i = 0; i < points * 2; i += 1) {
    const angle = (Math.PI * i) / points - Math.PI / 2;
    const radius = i % 2 === 0 ? outer : inner;
    coords.push(`${(cx + Math.cos(angle) * radius).toFixed(1)} ${(cy + Math.sin(angle) * radius).toFixed(1)}`);
  }
  return `M${coords.join(' L')} Z`;
}

const SlashMotif: FC<MotifProps> = ({ p }) => (
  <>
    <path
      d="M40 116 C56 66 102 34 196 22 C150 44 118 72 102 120 C84 110 62 110 40 116 Z"
      fill={p.glow}
      stroke={INK}
      strokeWidth="4"
      strokeLinejoin="round"
    />
    <path d="M72 112 C88 78 120 52 170 34" fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round" opacity="0.3" />
    <path d="M72 112 C88 78 120 52 170 34" fill="none" stroke={p.cream} strokeWidth="4.5" strokeLinecap="round" />
    <path d="M142 108 C156 88 174 72 198 60 C180 80 168 96 160 112 Z" fill={p.hot} stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
    <path d="M124 104 L140 86 L136 102 L160 84" fill="none" stroke={p.cream} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
    <Star cx={54} cy={50} r={10} fill={p.hot} stroke />
    <Star cx={198} cy={104} r={6} fill={p.cream} />
    <Star cx={190} cy={22} r={5} fill={p.cream} />
  </>
);

const GuardMotif: FC<MotifProps> = ({ p }) => (
  <>
    <path d="M70 118 C92 126 148 126 170 118 C162 130 146 134 120 134 C94 134 78 130 70 118 Z" fill={p.groundDeep} opacity="0.7" />
    <path
      d="M120 16 C138 28 158 32 178 34 C178 80 164 108 120 126 C76 108 62 80 62 34 C82 32 102 28 120 16 Z"
      fill={p.glow}
      stroke={INK}
      strokeWidth="4"
      strokeLinejoin="round"
    />
    <path d="M120 29 C134 38 148 41 163 43 C162 77 151 98 120 112 C89 98 78 77 77 43 C92 41 106 38 120 29 Z" fill={p.hot} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
    <path d="M78 42 C78 62 82 80 92 94" fill="none" stroke={p.cream} strokeWidth="4" strokeLinecap="round" opacity="0.9" />
    <path d="M120 42 L138 64 L120 96 L102 64 Z" fill={p.cream} stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
    <path d="M120 49 L120 88 M109 64 L131 64" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
    <Star cx={56} cy={40} r={7} fill={p.hot} stroke strokeWidth={2} />
    <Star cx={188} cy={48} r={5} fill={p.cream} />
    <Star cx={184} cy={106} r={4} fill={p.hot} />
  </>
);

const HowlMotif: FC<MotifProps> = ({ p }) => (
  <>
    <ellipse cx="84" cy="70" rx="30" ry="25" fill={p.deep} stroke={INK} strokeWidth="3.6" />
    <path d="M44 52 C58 28 96 22 126 42 L110 54 L99 42 L87 56 L76 46 L62 58 Z" fill={p.glow} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    <path d="M44 88 C58 112 96 118 126 98 L110 86 L99 98 L87 84 L76 94 L62 82 Z" fill={p.glow} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    <path d="M60 56 L66 44 L72 54 M82 48 L88 38 L94 46 M104 48 L112 40 L118 48" fill={p.cream} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
    <path d="M178 46 C192 58 192 82 178 94 M160 36 C182 52 182 88 160 104 M138 28 C170 48 170 92 138 112" fill="none" stroke={p.cream} strokeWidth="5" strokeLinecap="round" opacity="0.9" />
    <path d="M138 28 C170 48 170 92 138 112" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" opacity="0.25" />
    <path d="M84 70 C94 62 110 64 116 72" fill="none" stroke={p.glow} strokeWidth="4" strokeLinecap="round" opacity="0.7" />
    <Star cx={200} cy={70} r={6} fill={p.hot} />
  </>
);

const OrbMotif: FC<MotifProps> = ({ p }) => (
  <>
    <circle cx="120" cy="68" r="48" fill={p.glow} opacity="0.18" />
    <circle cx="120" cy="68" r="42" fill="none" stroke={p.cream} strokeWidth="1.6" opacity="0.35" strokeDasharray="3 7" />
    <circle cx="120" cy="68" r="34" fill={p.deep} stroke={INK} strokeWidth="4" />
    <circle cx="120" cy="68" r="26" fill={p.glow} stroke={INK} strokeWidth="3" />
    <path d="M103 73 C107 55 135 53 141 68 C146 83 127 93 115 83 C107 75 115 63 127 65" fill="none" stroke={p.cream} strokeWidth="5" strokeLinecap="round" />
    <ellipse cx="108" cy="54" rx="10" ry="6" transform="rotate(-28 108 54)" fill={p.cream} opacity="0.9" />
    <path d="M120 19 L120 30 M120 106 L120 117 M71 68 L82 68 M158 68 L169 68" stroke={p.hot} strokeWidth="3.2" strokeLinecap="round" />
    <path d="M86 34 L91 40 M154 36 L149 42 M86 102 L91 96 M154 100 L149 94" stroke={p.cream} strokeWidth="3" strokeLinecap="round" opacity="0.85" />
    <Star cx={52} cy={46} r={8} fill={p.hot} stroke strokeWidth={2} />
    <Star cx={192} cy={90} r={7} fill={p.cream} stroke strokeWidth={2} />
    <Star cx={186} cy={28} r={5} fill={p.hot} />
  </>
);

const SwitchMotif: FC<MotifProps> = ({ p }) => (
  <>
    <path d="M64 70 C58 38 92 22 124 28 C138 31 148 40 154 52" fill="none" stroke={INK} strokeWidth="15" strokeLinecap="round" />
    <path d="M64 70 C58 38 92 22 124 28 C138 31 148 40 154 52" fill="none" stroke={p.glow} strokeWidth="8" strokeLinecap="round" />
    <path d="M140 44 L172 56 L148 74 Z" fill={p.hot} stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
    <path d="M176 70 C182 102 148 118 116 112 C102 109 92 100 86 88" fill="none" stroke={INK} strokeWidth="15" strokeLinecap="round" />
    <path d="M176 70 C182 102 148 118 116 112 C102 109 92 100 86 88" fill="none" stroke={p.cream} strokeWidth="8" strokeLinecap="round" />
    <path d="M100 96 L68 84 L92 66 Z" fill={p.hot} stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
    <path d="M101 32 C93 44 90 56 92 68" fill="none" stroke={p.cream} strokeWidth="3.4" strokeLinecap="round" opacity="0.8" />
    <Star cx={120} cy={70} r={11} fill={p.cream} stroke strokeWidth={2.4} />
    <Star cx={48} cy={38} r={6} fill={p.hot} stroke strokeWidth={2} />
    <Star cx={194} cy={100} r={6} fill={p.hot} stroke strokeWidth={2} />
  </>
);

const FlameMotif: FC<MotifProps> = ({ p }) => (
  <>
    <path
      d="M120 118 C86 118 66 96 71 73 C75 53 95 44 100 24 C110 35 113 47 111 58 C119 50 125 39 125 24 C144 41 158 58 162 78 C166 99 148 118 120 118 Z"
      fill={p.glow}
      stroke={INK}
      strokeWidth="4"
      strokeLinejoin="round"
    />
    <path d="M122 104 C107 104 97 93 99 81 C102 69 112 64 115 51 C124 61 133 67 136 80 C140 92 133 104 122 104 Z" fill={p.hot} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
    <path d="M117 95 C110 95 106 89 108 83 C110 79 114 76 117 71 C121 77 125 82 123 88 C122 92 120 95 117 95 Z" fill={p.cream} />
    <path d="M56 56 C64 52 68 56 66 62 C62 62 58 60 56 56 Z" fill={p.hot} opacity="0.85" />
    <path d="M181 50 C190 54 192 60 188 65 C184 62 182 56 181 50 Z" fill={p.hot} opacity="0.85" />
    <path d="M62 92 l7 4 M178 86 l7 -4" stroke={p.hot} strokeWidth="3.6" strokeLinecap="round" />
    <Star cx={60} cy={36} r={6} fill={p.hot} stroke strokeWidth={2} />
    <Star cx={190} cy={102} r={5} fill={p.cream} />
  </>
);

const WaveMotif: FC<MotifProps> = ({ p }) => (
  <>
    <path
      d="M18 108 C40 92 58 66 92 48 C120 33 156 35 172 58 C184 75 172 94 153 94 C137 94 128 77 141 64 C124 68 114 88 101 102 C83 120 46 118 18 108 Z"
      fill={p.glow}
      stroke={INK}
      strokeWidth="4"
      strokeLinejoin="round"
    />
    <path d="M52 100 C72 80 94 62 122 52" fill="none" stroke={p.cream} strokeWidth="5" strokeLinecap="round" opacity="0.9" />
    <path d="M78 106 C92 92 104 78 118 66" fill="none" stroke={p.hot} strokeWidth="3.4" strokeLinecap="round" opacity="0.8" />
    <circle cx="173" cy="57" r="9" fill={p.cream} stroke={INK} strokeWidth="3.2" />
    <circle cx="184" cy="69" r="6" fill={p.cream} stroke={INK} strokeWidth="3" />
    <circle cx="162" cy="43" r="6" fill={p.cream} stroke={INK} strokeWidth="3" />
    <path d="M190 104 C200 98 210 100 218 108 C210 112 198 112 190 104 Z" fill={p.hot} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
    <path d="M30 94 C22 88 18 80 20 72" fill="none" stroke={p.cream} strokeWidth="3.6" strokeLinecap="round" opacity="0.65" />
    <Star cx={60} cy={38} r={6} fill={p.hot} stroke strokeWidth={2} />
  </>
);

const LeafMotif: FC<MotifProps> = ({ p }) => (
  <>
    <path
      d="M44 108 C52 56 94 26 184 24 C178 82 142 116 82 112 C68 111 54 110 44 108 Z"
      fill={p.glow}
      stroke={INK}
      strokeWidth="4"
      strokeLinejoin="round"
    />
    <path d="M52 104 C84 78 118 54 168 36" fill="none" stroke={p.deep} strokeWidth="4.6" strokeLinecap="round" />
    <path d="M84 82 C92 64 102 52 114 42 M102 72 C116 74 130 70 142 62 M78 96 C94 94 110 96 122 102 M118 60 C130 60 142 56 152 50" fill="none" stroke={p.cream} strokeWidth="3.2" strokeLinecap="round" opacity="0.85" />
    <path d="M190 98 C172 88 158 72 160 48 C182 54 198 70 200 90 C196 96 194 98 190 98 Z" fill={p.hot} stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
    <path d="M166 56 C174 68 180 80 184 92" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
    <path d="M58 48 C48 42 42 34 40 24 C52 28 60 36 62 46 Z" fill={p.hot} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
    <Star cx={48} cy={84} r={5} fill={p.cream} />
    <Star cx={206} cy={34} r={5} fill={p.hot} />
  </>
);

const SparkMotif: FC<MotifProps> = ({ p }) => (
  <>
    <path d="M152 26 L140 44 L151 44 L134 68" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M152 26 L140 44 L151 44 L134 68" fill="none" stroke={p.hot} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    <Star cx={120} cy={68} r={38} fill={p.glow} stroke strokeWidth={4} />
    <Star cx={120} cy={68} r={20} fill={p.cream} />
    <Star cx={62} cy={44} r={13} fill={p.hot} stroke strokeWidth={3} />
    <Star cx={184} cy={94} r={11} fill={p.hot} stroke strokeWidth={3} />
    <Star cx={72} cy={102} r={6} fill={p.cream} stroke strokeWidth={2} />
    <Star cx={176} cy={38} r={5} fill={p.cream} />
    <circle cx="46" cy="82" r="3.2" fill={p.cream} />
    <circle cx="196" cy="60" r="2.8" fill={p.cream} />
  </>
);

const StormMotif: FC<MotifProps> = ({ p }) => (
  <>
    <g fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M118 72 L104 96 L118 94 L106 122 L146 88 L128 90 L140 70 Z" />
      <path d="M166 76 L158 92 L166 92 L160 108 L178 86 L168 88 L174 76 Z" />
    </g>
    <path d="M118 72 L104 96 L118 94 L106 122 L146 88 L128 90 L140 70 Z" fill={p.hot} stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
    <path d="M166 76 L158 92 L166 92 L160 108 L178 86 L168 88 L174 76 Z" fill={p.cream} stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
    <path d="M66 76 C48 76 38 64 42 50 C46 36 60 32 72 38 C78 22 98 18 112 28 C122 12 148 14 156 32 C172 24 190 34 192 50 C208 50 214 64 204 76 C194 84 172 82 156 78 L84 80 C76 80 70 78 66 76 Z" fill={p.far} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    <path d="M62 56 C68 44 82 40 94 46 M108 36 C118 28 132 28 142 38 M162 44 C172 40 182 44 186 52" fill="none" stroke={p.cream} strokeWidth="4" strokeLinecap="round" opacity="0.7" />
    <path d="M54 86 L48 98 M86 86 L80 98 M136 84 L132 94 M194 82 L200 94" stroke={p.glow} strokeWidth="3.4" strokeLinecap="round" opacity="0.8" />
    <ellipse cx="120" cy="60" rx="42" ry="12" fill={p.hot} opacity="0.22" />
    <Star cx={54} cy={32} r={7} fill={p.hot} stroke strokeWidth={2} />
    <Star cx={204} cy={108} r={5} fill={p.cream} />
  </>
);

const BloomMotif: FC<MotifProps> = ({ p }) => (
  <>
    <path d="M120 106 C120 118 116 126 108 134" fill="none" stroke={p.deep} strokeWidth="6" strokeLinecap="round" />
    <path d="M120 106 C120 118 116 126 108 134" fill="none" stroke={p.glow} strokeWidth="2.6" strokeLinecap="round" />
    <path d="M121 110 C134 98 150 96 162 102 C150 116 134 118 121 110 Z" fill={p.glow} stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
    <path d="M126 110 C138 106 148 104 156 103" fill="none" stroke={p.deep} strokeWidth="2.4" strokeLinecap="round" />
    <path d="M109 112 C96 108 84 112 76 124 C90 128 104 124 109 112 Z" fill={p.hot} stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
    <g transform="translate(120 64)" stroke={INK} strokeWidth="4" strokeLinejoin="round">
      {[0, 60, 120, 180, 240, 300].map((deg) => (
        <path key={deg} d="M0 2 C-17 -12 -19 -34 -1 -48 C17 -34 16 -12 0 2 Z" fill={p.glow} transform={`rotate(${deg})`} />
      ))}
      {[30, 90, 150, 210, 270, 330].map((deg) => (
        <path key={deg} d="M0 2 C-11 -9 -12 -25 -1 -35 C11 -25 10 -9 0 2 Z" fill={p.hot} strokeWidth="2.8" transform={`rotate(${deg})`} />
      ))}
      <path d="M0 -18 C-9 -27 -9 -38 0 -44 C9 -38 9 -27 0 -18 Z" fill={p.cream} stroke="none" opacity="0.7" transform="rotate(0)" />
      <circle cx="0" cy="0" r="14" fill={p.cream} strokeWidth="3.8" />
      <circle cx="-4" cy="-3" r="2.2" fill={p.hot} stroke="none" />
      <circle cx="5" cy="2" r="2.2" fill={p.hot} stroke="none" />
      <circle cx="-2" cy="6" r="1.8" fill={p.glow} stroke="none" />
    </g>
    <Star cx={50} cy={42} r={7} fill={p.hot} stroke strokeWidth={2} />
    <Star cx={190} cy={46} r={6} fill={p.cream} stroke strokeWidth={2} />
    <Star cx={44} cy={92} r={4} fill={p.cream} />
    <circle cx="196" cy="94" r="3.2" fill={p.hot} />
  </>
);

const FangMotif: FC<MotifProps> = ({ p }) => (
  <>
    <g fill="none" stroke={p.cream} strokeWidth="3.2" strokeLinecap="round" opacity="0.4">
      <path d="M34 54 L56 54 M30 70 L50 70 M204 58 L184 58 M208 74 L190 74" />
    </g>
    <path d="M42 44 C74 88 164 92 198 42 C192 86 158 122 120 122 C82 122 48 88 42 44 Z" fill={p.deep} opacity="0.72" stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
    <path d="M68 28 C88 42 116 68 152 110 C114 96 84 78 60 58 C56 48 60 36 68 28 Z" fill={p.cream} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    <path d="M74 40 C94 58 114 76 136 94" fill="none" stroke={p.glow} strokeWidth="4.4" strokeLinecap="round" opacity="0.8" />
    <path d="M172 28 C152 42 124 68 88 110 C126 96 156 78 180 58 C184 48 180 36 172 28 Z" fill={p.glow} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    <path d="M166 40 C146 58 126 76 104 94" fill="none" stroke={p.cream} strokeWidth="4.4" strokeLinecap="round" opacity="0.85" />
    <path d="M120 104 C120 104 130 116 120 124 C110 116 120 104 120 104 Z" fill={p.hot} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
    <path d="M64 44 L66 56 M76 58 L80 68 M160 58 L156 68 M176 44 L174 56" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" opacity="0.5" />
    <Star cx={54} cy={30} r={6} fill={p.hot} stroke strokeWidth={2} />
    <Star cx={190} cy={30} r={5} fill={p.cream} />
  </>
);

const ShellMotif: FC<MotifProps> = ({ p }) => (
  <>
    <path d="M54 116 C82 124 154 126 188 112 C176 128 152 134 120 134 C90 134 66 128 54 116 Z" fill={p.deep} opacity="0.55" />
    <path
      d="M96 110 C64 102 46 78 52 52 C58 24 92 14 128 20 C164 26 192 54 186 86 C182 106 162 118 138 116 C154 106 166 88 160 68 C152 42 118 32 92 46 C68 60 66 90 90 102 C102 108 118 108 132 102 Z"
      fill={p.cream}
      stroke={INK}
      strokeWidth="4"
      strokeLinejoin="round"
    />
    <path d="M132 102 C148 94 154 76 146 62 C136 46 112 42 94 54 C82 64 80 84 94 94" fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" opacity="0.55" />
    <path d="M100 108 C118 112 140 110 156 100 C146 114 118 122 100 108 Z" fill={p.glow} opacity="0.55" />
    <path d="M72 56 C82 46 98 42 112 42" fill="none" stroke={p.glow} strokeWidth="5" strokeLinecap="round" opacity="0.75" />
    <path d="M166 72 L176 68 M170 84 L180 84 M72 82 L62 86 M78 94 L68 98" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" opacity="0.55" />
    <path d="M64 34 L70 40 M80 24 L84 32 M100 18 L102 26 M122 16 L122 24 M144 20 L142 28 M164 28 L160 36 M180 42 L174 48" fill="none" stroke={p.hot} strokeWidth="3.4" strokeLinecap="round" />
    <circle cx="182" cy="40" r="11" fill={p.glow} stroke={INK} strokeWidth="3.4" />
    <circle cx="178" cy="36" r="3.4" fill={p.cream} opacity="0.9" />
    <circle cx="200" cy="64" r="6" fill={p.cream} stroke={INK} strokeWidth="3" />
    <circle cx="44" cy="104" r="5" fill={p.hot} stroke={INK} strokeWidth="2.6" />
    <Star cx={52} cy={36} r={6} fill={p.hot} stroke strokeWidth={2} />
  </>
);

const MendMotif: FC<MotifProps> = ({ p }) => (
  <>
    <circle cx="120" cy="66" r="48" fill={p.glow} opacity="0.16" />
    <circle cx="120" cy="66" r="42" fill="none" stroke={p.cream} strokeWidth="1.8" strokeDasharray="2 8" strokeLinecap="round" opacity="0.55" />
    <path d="M92 94 C72 84 62 64 68 44 C88 52 100 70 98 92 Z" fill={p.glow} stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
    <path d="M148 94 C168 84 178 64 172 44 C152 52 140 70 142 92 Z" fill={p.glow} stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
    <path d="M76 54 C84 64 90 76 92 88 M164 54 C156 64 150 76 148 88" fill="none" stroke={p.deep} strokeWidth="2.6" strokeLinecap="round" opacity="0.7" />
    <circle cx="120" cy="66" r="31" fill={p.glow} stroke={INK} strokeWidth="4" />
    <circle cx="120" cy="66" r="23" fill={p.cream} stroke={INK} strokeWidth="2.8" />
    <path d="M120 51 L120 81 M105 66 L135 66" fill="none" stroke={p.glow} strokeWidth="11" strokeLinecap="round" />
    <path d="M120 53 L120 79 M107 66 L133 66" fill="none" stroke={p.cream} strokeWidth="3" strokeLinecap="round" />
    <path d="M104 48 C108 42 114 38 120 37" fill="none" stroke={p.cream} strokeWidth="4" strokeLinecap="round" opacity="0.9" />
    <Star cx={56} cy={38} r={8} fill={p.hot} stroke strokeWidth={2} />
    <Star cx={186} cy={42} r={6} fill={p.hot} stroke strokeWidth={2} />
    <Star cx={182} cy={104} r={5} fill={p.cream} />
    <path d="M50 74 h7 M50 82 h5 M186 72 h6" stroke={p.cream} strokeWidth="3" strokeLinecap="round" opacity="0.75" />
  </>
);

const SeedMotif: FC<MotifProps> = ({ p }) => (
  <>
    <circle cx="132" cy="62" r="40" fill={p.glow} opacity="0.15" />
    <path d="M120 88 C118 72 122 58 132 46" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" />
    <path d="M120 88 C118 72 122 58 132 46" fill="none" stroke={p.glow} strokeWidth="3.4" strokeLinecap="round" />
    <path d="M117 60 C98 66 80 56 74 36 C96 34 112 44 117 60 Z" fill={p.glow} stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
    <path d="M82 42 C94 46 104 52 112 58" fill="none" stroke={p.deep} strokeWidth="2.8" strokeLinecap="round" />
    <path d="M128 52 C132 34 148 24 168 26 C164 46 148 58 128 52 Z" fill={p.hot} stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
    <path d="M136 48 C144 40 152 34 162 31" fill="none" stroke={p.deep} strokeWidth="2.8" strokeLinecap="round" />
    <path d="M120 92 C132 78 148 76 158 82 C148 96 132 100 120 92 Z" fill={p.glow} stroke={INK} strokeWidth="3.4" strokeLinejoin="round" opacity="0.95" />
    <path d="M34 118 C52 100 84 96 110 104 C136 94 174 98 206 118 C170 130 70 130 34 118 Z" fill={p.deep} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    <ellipse cx="120" cy="100" rx="15" ry="20" transform="rotate(-22 120 100)" fill={p.hot} stroke={INK} strokeWidth="3.8" />
    <path d="M112 90 C116 96 120 106 122 114" fill="none" stroke={p.cream} strokeWidth="3" strokeLinecap="round" opacity="0.8" />
    <path d="M136 42 C142 44 146 42 148 38" fill="none" stroke={p.cream} strokeWidth="3.2" strokeLinecap="round" />
    <Star cx={62} cy={34} r={7} fill={p.hot} stroke strokeWidth={2} />
    <Star cx={190} cy={64} r={6} fill={p.cream} stroke strokeWidth={2} />
    <circle cx="56" cy="102" r="3" fill={p.glow} />
    <circle cx="196" cy="102" r="2.6" fill={p.glow} />
  </>
);

const CinderMotif: FC<MotifProps> = ({ p }) => (
  <>
    <ellipse cx="114" cy="62" rx="62" ry="34" fill={p.glow} opacity="0.2" />
    <path d="M76 38 C58 34 50 48 56 58 C42 62 38 78 52 86 C62 92 74 88 82 82 C92 94 112 96 124 86 C138 96 160 92 170 80 C186 84 202 74 198 60 C196 48 182 42 170 48 C162 32 142 28 130 38 C116 26 92 26 76 38 Z" fill={p.deep} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    <path d="M92 52 C104 40 132 40 144 54 C154 66 148 82 130 86 C112 90 94 82 88 68 C86 62 88 56 92 52 Z" fill={p.glow} stroke={INK} strokeWidth="3" opacity="0.95" />
    <path d="M100 60 L112 66 L106 76 M120 52 L128 64 L142 60 M120 72 L132 80 L128 86 M100 72 L94 80" fill="none" stroke={p.hot} strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M106 62 L110 66 M126 59 L130 64" fill="none" stroke={p.cream} strokeWidth="2.6" strokeLinecap="round" />
    <path d="M60 58 C68 52 78 52 84 58 M142 40 C152 36 162 40 166 48" fill="none" stroke={p.cream} strokeWidth="3.6" strokeLinecap="round" opacity="0.45" />
    <path d="M46 106 C52 98 58 96 64 98 C60 106 54 110 46 106 Z" fill={p.hot} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
    <path d="M182 96 C188 86 194 84 200 86 C196 96 190 100 182 96 Z" fill={p.hot} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
    <circle cx="52" cy="74" r="4" fill={p.hot} stroke={INK} strokeWidth="2.2" />
    <circle cx="70" cy="102" r="3" fill={p.cream} />
    <circle cx="190" cy="68" r="3.4" fill={p.hot} />
    <Star cx={54} cy={36} r={6} fill={p.hot} stroke strokeWidth={2} />
    <Star cx={196} cy={38} r={5} fill={p.cream} />
  </>
);

const TideMotif: FC<MotifProps> = ({ p }) => (
  <>
    <path d="M0 90 Q20 80 40 90 T80 90 T120 90 T160 90 T200 90 T240 90 L240 140 L0 140 Z" fill={p.far} opacity="0.55" />
    <path d="M176 16 A25 25 0 1 0 196 64 A20 20 0 1 1 176 16 Z" fill={p.hot} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    <path d="M168 33 C163 42 164 52 169 59" fill="none" stroke={p.cream} strokeWidth="3.2" strokeLinecap="round" opacity="0.8" />
    <g fill="none" stroke={p.cream} strokeWidth="2.2" strokeLinecap="round" opacity="0.65">
      <path d="M150 82 Q160 78 170 82 M156 90 Q166 86 176 90 M144 98 Q154 94 164 98" />
    </g>
    <path d="M8 118 C40 108 62 82 94 76 C118 72 134 86 124 98 C116 108 98 104 100 92 C86 98 78 114 62 126 C44 130 24 126 8 118 Z" fill={p.glow} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    <path d="M30 112 C50 100 66 86 88 82" fill="none" stroke={p.cream} strokeWidth="4.4" strokeLinecap="round" opacity="0.85" />
    <circle cx="126" cy="83" r="7" fill={p.cream} stroke={INK} strokeWidth="3" />
    <circle cx="134" cy="92" r="4.6" fill={p.cream} stroke={INK} strokeWidth="2.6" />
    <path d="M128 122 C150 112 168 98 186 100 C202 102 210 92 224 96 C208 114 180 126 148 128 Z" fill={p.hot} stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
    <path d="M164 116 C178 108 192 102 208 102" fill="none" stroke={p.cream} strokeWidth="3.4" strokeLinecap="round" opacity="0.85" />
    <Star cx={54} cy={32} r={7} fill={p.hot} stroke strokeWidth={2} />
    <Star cx={88} cy={48} r={5} fill={p.cream} stroke strokeWidth={1.8} />
    <Star cx={128} cy={26} r={4} fill={p.cream} />
    <circle cx="40" cy="54" r="2.6" fill={p.cream} opacity="0.85" />
    <circle cx="106" cy="34" r="2" fill={p.hot} opacity="0.85" />
  </>
);

const BoltMotif: FC<MotifProps> = ({ p }) => (
  <>
    <g fill="none" stroke={p.cream} strokeWidth="3" strokeLinecap="round" opacity="0.4">
      <path d="M40 34 L66 34 M30 52 L56 52 M186 100 L208 100 M178 114 L198 114" />
    </g>
    <path d="M152 18 L92 72 L124 72 L99 128 L179 57 L142 57 L170 18 Z" fill={p.glow} opacity="0.55" stroke={p.glow} strokeWidth="8" strokeLinejoin="round" />
    <path d="M146 14 L88 70 L120 70 L94 126 L170 58 L134 58 L164 14 Z" fill={p.hot} stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
    <path d="M140 28 L110 59 L130 59 M126 78 L104 110 L124 112" fill="none" stroke={p.cream} strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M186 70 L170 92 L182 92 L170 114 L200 84 L186 84 L196 70 Z" fill={p.cream} stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
    <path d="M46 82 L36 96 L50 98 L40 114 L64 92 L52 92 L62 82 Z" fill={p.glow} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
    <Star cx={188} cy={34} r={8} fill={p.hot} stroke strokeWidth={2} />
    <Star cx={58} cy={46} r={6} fill={p.cream} stroke strokeWidth={2} />
    <Star cx={200} cy={116} r={5} fill={p.cream} />
    <circle cx="76" cy="30" r="3" fill={p.hot} />
    <circle cx="46" cy="126" r="2.6" fill={p.cream} />
  </>
);

const RootMotif: FC<MotifProps> = ({ p }) => (
  <>
    <ellipse cx="120" cy="74" rx="92" ry="42" fill={p.glow} opacity="0.1" />
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M96 50 C84 72 56 78 52 100 C50 114 34 116 24 128" stroke={INK} strokeWidth="14" />
      <path d="M112 54 C108 78 88 88 88 110 C88 120 78 126 70 134" stroke={INK} strokeWidth="14" />
      <path d="M130 54 C132 78 154 80 150 102 C148 112 160 124 166 132" stroke={INK} strokeWidth="14" />
      <path d="M146 50 C160 70 188 74 192 96 C194 108 208 112 218 122" stroke={INK} strokeWidth="14" />
      <path d="M96 50 C84 72 56 78 52 100 C50 114 34 116 24 128" stroke={p.glow} strokeWidth="7.5" />
      <path d="M112 54 C108 78 88 88 88 110 C88 120 78 126 70 134" stroke={p.hot} strokeWidth="7.5" />
      <path d="M130 54 C132 78 154 80 150 102 C148 112 160 124 166 132" stroke={p.hot} strokeWidth="7.5" />
      <path d="M146 50 C160 70 188 74 192 96 C194 108 208 112 218 122" stroke={p.glow} strokeWidth="7.5" />
      <path d="M78 74 C68 84 62 98 68 110 M100 78 C100 90 96 98 94 108 M140 80 C146 92 138 102 142 112 M172 78 C178 92 190 94 200 102" stroke={INK} strokeWidth="4" />
      <path d="M60 74 C50 78 42 86 38 98 M186 82 C194 88 198 96 198 106" stroke={p.hot} strokeWidth="3.6" />
    </g>
    <path d="M88 26 C96 32 144 32 152 26 L158 46 C156 56 142 60 120 60 C98 60 84 56 82 46 Z" fill={p.hill} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    <ellipse cx="120" cy="26" rx="32" ry="10" fill={p.hot} stroke={INK} strokeWidth="4" />
    <ellipse cx="120" cy="26" rx="19" ry="5.6" fill="none" stroke={p.deep} strokeWidth="2.6" />
    <ellipse cx="120" cy="26" rx="7" ry="2.4" fill={p.deep} opacity="0.75" />
    <path d="M88 44 C102 50 136 50 152 44" fill="none" stroke={p.glow} strokeWidth="3.4" strokeLinecap="round" opacity="0.65" />
    <path d="M56 94 C62 86 72 84 78 88 C72 98 64 100 56 94 Z" fill={p.glow} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
    <path d="M176 94 C184 86 194 86 200 92 C192 100 184 100 176 94 Z" fill={p.glow} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
    <path d="M150 60 C158 54 168 56 172 64 C162 68 154 66 150 60 Z" fill={p.hot} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
    <Star cx={54} cy={42} r={7} fill={p.hot} stroke strokeWidth={2} />
    <Star cx={188} cy={40} r={5} fill={p.cream} />
    <circle cx="34" cy="106" r="3" fill={p.hot} />
    <circle cx="204" cy="112" r="3" fill={p.cream} />
  </>
);

const DashMotif: FC<MotifProps> = ({ p }) => (
  <>
    <g fill="none" stroke={p.cream} strokeWidth="3" strokeLinecap="round" opacity="0.4">
      <path d="M176 92 L200 84 M166 108 L196 102 M60 36 L84 26" />
    </g>
    <path d="M210 16 C178 32 148 56 122 82 L102 104 L88 114 C110 88 142 54 184 26 Z" fill={p.hot} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    <path d="M200 24 C172 42 146 66 122 92" fill="none" stroke={p.cream} strokeWidth="4.4" strokeLinecap="round" opacity="0.85" />
    <circle cx="84" cy="116" r="13" fill={p.hot} stroke={INK} strokeWidth="4" />
    <path d="M78 111 C81 107 87 106 92 108" fill="none" stroke={p.cream} strokeWidth="3.4" strokeLinecap="round" />
    <path d="M198 58 C176 72 154 92 136 114 L122 122 C142 100 168 76 188 60 Z" fill={p.glow} stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
    <path d="M180 12 C160 22 140 38 124 54 L110 70 C128 50 152 32 172 20 Z" fill={p.cream} stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
    <path d="M54 86 L38 96 L54 104" fill="none" stroke={INK} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M54 86 L38 96 L54 104" fill="none" stroke={p.cream} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M64 58 L50 66 L64 74" fill="none" stroke={p.hot} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="58" cy="128" r="7" fill={p.cream} opacity="0.5" />
    <circle cx="72" cy="132" r="4.5" fill={p.cream} opacity="0.4" />
    <Star cx={52} cy={34} r={6} fill={p.hot} stroke strokeWidth={2} />
    <Star cx={196} cy={100} r={5} fill={p.cream} />
  </>
);

const RoarMotif: FC<MotifProps> = ({ p }) => (
  <>
    <path d={burstPath(120, 68, 48, 26, 12)} fill={p.glow} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    <path d={burstPath(120, 68, 33, 18, 10)} fill={p.hot} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" transform="rotate(18 120 68)" />
    <circle cx="120" cy="68" r="17" fill={p.deep} stroke={INK} strokeWidth="3.6" />
    <path d="M158 38 C176 52 176 84 158 98 M170 28 C194 48 194 88 170 108 M182 18 C214 44 214 92 182 118" fill="none" stroke={p.cream} strokeWidth="4.8" strokeLinecap="round" opacity="0.85" />
    <path d="M108 60 L128 64 L124 70 L132 76 L110 76 Z" fill={p.cream} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
    <path d="M50 68 L66 68 M56 54 L70 58 M56 82 L70 78" fill="none" stroke={p.hot} strokeWidth="4" strokeLinecap="round" />
    <Star cx={52} cy={34} r={7} fill={p.hot} stroke strokeWidth={2} />
    <Star cx={64} cy={102} r={5} fill={p.cream} stroke strokeWidth={1.8} />
    <Star cx={190} cy={22} r={5} fill={p.cream} />
    <circle cx="196" cy="114" r="3.4" fill={p.hot} />
  </>
);

const PrismMotif: FC<MotifProps> = ({ p }) => (
  <>
    <circle cx="120" cy="66" r="52" fill={p.glow} opacity="0.16" />
    <g opacity="0.16" fill={p.cream}>
      <path d="M120 18 L48 0 L78 0 Z" />
      <path d="M120 18 L192 0 L162 0 Z" />
      <path d="M120 18 L16 28 L30 48 Z" />
      <path d="M120 18 L224 28 L210 48 Z" />
    </g>
    <path d="M78 62 L96 46 L108 66 L102 104 L84 98 Z" fill={p.glow} stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
    <path d="M96 46 L108 66 L94 78 Z" fill={p.cream} opacity="0.55" />
    <path d="M146 58 L164 50 L176 72 L162 102 L146 92 Z" fill={p.glow} stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
    <path d="M146 58 L176 72 L156 80 Z" fill={p.cream} opacity="0.45" />
    <path d="M120 12 L148 40 L140 104 L120 120 L100 104 L92 40 Z" fill={p.hot} stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
    <path d="M120 12 L92 40 L120 58 Z" fill={p.cream} opacity="0.78" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
    <path d="M120 12 L148 40 L120 58 Z" fill={p.glow} opacity="0.95" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
    <path d="M92 40 L120 58 L100 104 Z" fill={p.glow} opacity="0.55" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
    <path d="M148 40 L120 58 L140 104 Z" fill={p.cream} opacity="0.4" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
    <path d="M100 104 L120 58 L120 120 Z" fill={p.deep} opacity="0.32" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
    <path d="M140 104 L120 58 L120 120 Z" fill={p.hot} opacity="0.9" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
    <path d="M130 32 L139 40 L132 48" fill="none" stroke={p.cream} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M106 86 L112 80" fill="none" stroke={p.cream} strokeWidth="3" strokeLinecap="round" opacity="0.8" />
    <Star cx={64} cy={82} r={8} fill={p.hot} stroke strokeWidth={2} />
    <Star cx={184} cy={38} r={7} fill={p.cream} stroke strokeWidth={2} />
    <Star cx={190} cy={112} r={5} fill={p.hot} />
    <circle cx="48" cy="54" r="3" fill={p.cream} opacity="0.8" />
  </>
);

const MOTIFS: Record<CardArtKey, FC<MotifProps>> = {
  slash: SlashMotif,
  guard: GuardMotif,
  howl: HowlMotif,
  orb: OrbMotif,
  switch: SwitchMotif,
  flame: FlameMotif,
  wave: WaveMotif,
  leaf: LeafMotif,
  spark: SparkMotif,
  storm: StormMotif,
  bloom: BloomMotif,
  fang: FangMotif,
  shell: ShellMotif,
  mend: MendMotif,
  seed: SeedMotif,
  cinder: CinderMotif,
  tide: TideMotif,
  bolt: BoltMotif,
  root: RootMotif,
  dash: DashMotif,
  roar: RoarMotif,
  prism: PrismMotif,
};

const FallbackMotif: FC<MotifProps> = ({ p }) => (
  <>
    <circle cx="120" cy="68" r="38" fill={p.glow} stroke={INK} strokeWidth="4" />
    <circle cx="120" cy="68" r="22" fill={p.hot} stroke={INK} strokeWidth="3" />
    <Star cx={120} cy={68} r={13} fill={p.cream} />
    <Star cx={58} cy={42} r={7} fill={p.hot} stroke strokeWidth={2} />
    <Star cx={186} cy={94} r={7} fill={p.cream} stroke strokeWidth={2} />
  </>
);

/* ------------------------------ component -------------------------- */

export interface CardArtProps {
  art: CardArtKey;
  element: Element | 'none';
  className?: string;
}

/**
 * Inline-SVG card illustration: an element-tinted storybook landscape with a
 * bold foreground motif. Every CardArtKey maps to a distinct composition.
 */
export function CardArt({ art, element, className }: CardArtProps) {
  const rawId = useId();
  const uid = `ca-${rawId.replace(/[^a-zA-Z0-9]/g, '')}`;
  const p = PALETTES[element];
  const shift = hashString(art) % 3;
  const Motif = MOTIFS[art] ?? FallbackMotif;

  let speckles: ReactNode = null;
  const dots = [
    [18, 22, 1.4], [46, 14, 1], [70, 30, 1.6], [96, 12, 1.2], [148, 18, 1.3], [214, 24, 1.5],
    [226, 46, 1], [26, 68, 1.2], [206, 72, 1.3], [34, 118, 1.2], [212, 122, 1.4], [128, 126, 1.1],
    [84, 52, 0.9], [166, 106, 1], [12, 48, 0.9], [230, 98, 0.9],
  ];
  speckles = (
    <g fill={p.cream} opacity="0.24">
      {dots.map(([x, y, r]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />
      ))}
    </g>
  );

  return (
    <svg
      viewBox="0 0 240 140"
      preserveAspectRatio="xMidYMid slice"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0.25" y2="1">
          <stop offset="0" stopColor={p.skyTop} />
          <stop offset="1" stopColor={p.skyBottom} />
        </linearGradient>
        <radialGradient id={`${uid}-halo`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={p.hot} stopOpacity="0.55" />
          <stop offset="0.55" stopColor={p.glow} stopOpacity="0.22" />
          <stop offset="1" stopColor={p.glow} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-vig`} cx="0.5" cy="0.47" r="0.74">
          <stop offset="0" stopColor="#06120f" stopOpacity="0" />
          <stop offset="0.72" stopColor="#06120f" stopOpacity="0.06" />
          <stop offset="1" stopColor="#06120f" stopOpacity="0.58" />
        </radialGradient>
      </defs>

      <Backdrop element={element} uid={uid} shift={shift} />

      {/* soft shadow under the motif */}
      <ellipse cx="120" cy="116" rx="62" ry="11" fill={p.deep} opacity="0.45" />

      <Motif p={p} />

      {speckles}

      {/* top sheen and vignette */}
      <path d="M0 0 L240 0 L240 18 C168 8 90 14 0 30 Z" fill={p.cream} opacity="0.07" />
      <rect width="240" height="140" fill={`url(#${uid}-vig)`} />
    </svg>
  );
}

export default CardArt;
