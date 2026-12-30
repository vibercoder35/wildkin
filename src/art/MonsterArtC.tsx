import type { FC } from 'react';
import type { EvolvedArtProps, MonsterArtProps } from './types';

const INK = '#13251f';

const Star: FC<{ x: number; y: number; s?: number; fill?: string; opacity?: number }> = ({
  x,
  y,
  s = 1,
  fill = '#ffe27a',
  opacity = 1,
}) => (
  <path
    d="M0 -6 L1.7 -1.7 L6 0 L1.7 1.7 L0 6 L-1.7 1.7 L-6 0 L-1.7 -1.7 Z"
    transform={`translate(${x} ${y}) scale(${s})`}
    fill={fill}
    opacity={opacity}
  />
);

const Bubble: FC<{ x: number; y: number; r: number; opacity?: number }> = ({ x, y, r, opacity = 0.8 }) => (
  <g opacity={opacity}>
    <circle cx={x} cy={y} r={r} fill="#c9f6fa" fillOpacity="0.28" stroke="#e8fdff" strokeWidth={Math.max(1.4, r * 0.22)} />
    <circle cx={x - r * 0.32} cy={y - r * 0.34} r={Math.max(1.1, r * 0.22)} fill="#ffffff" />
  </g>
);

const Bolt: FC<{ x: number; y: number; s?: number; r?: number; fill?: string; opacity?: number }> = ({
  x,
  y,
  s = 1,
  r = 0,
  fill = '#ffd447',
  opacity = 1,
}) => (
  <path
    d="M2 -12 L-7 1 L-1 1 L-4 12 L8 -2 L2 -2 Z"
    transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}
    fill={fill}
    stroke={INK}
    strokeWidth="2.4"
    strokeLinejoin="round"
    opacity={opacity}
  />
);

/* ------------------------------ CORALISK ------------------------------ */
const Coralisk: FC<MonsterArtProps> = ({ className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid meet">
    <defs>
      <radialGradient id="coralisk-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0" stopColor="#6fe3e6" stopOpacity="0.38" />
        <stop offset="1" stopColor="#6fe3e6" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="coralisk-body" x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0" stopColor="#63d9d6" />
        <stop offset="0.5" stopColor="#229bb8" />
        <stop offset="1" stopColor="#155a91" />
      </linearGradient>
      <linearGradient id="coralisk-belly" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff2cc" />
        <stop offset="1" stopColor="#ffb39d" />
      </linearGradient>
      <linearGradient id="coralisk-fin" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ffb09a" />
        <stop offset="0.55" stopColor="#ff7f96" />
        <stop offset="1" stopColor="#d44f7e" />
      </linearGradient>
      <linearGradient id="coralisk-crown" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor="#ff7f96" />
        <stop offset="0.6" stopColor="#ffb07f" />
        <stop offset="1" stopColor="#ffe6a6" />
      </linearGradient>
      <linearGradient id="coralisk-water" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#9bf3f0" stopOpacity="0.25" />
        <stop offset="0.5" stopColor="#d8fcff" stopOpacity="0.85" />
        <stop offset="1" stopColor="#71d8ea" stopOpacity="0.2" />
      </linearGradient>
    </defs>

    <ellipse cx="120" cy="215" rx="86" ry="12" fill="#081c17" opacity="0.24" />
    <circle cx="122" cy="128" r="104" fill="url(#coralisk-glow)" />

    {/* drifting water ribbons */}
    <path
      d="M14 198 C38 172 58 210 86 200 C108 192 124 202 144 210"
      fill="none"
      stroke="url(#coralisk-water)"
      strokeWidth="9"
      strokeLinecap="round"
    />
    <path
      d="M164 50 C184 30 210 44 210 64 C210 80 192 86 182 76 C176 70 180 62 186 64"
      fill="none"
      stroke="#8fe9ee"
      strokeWidth="5.5"
      strokeLinecap="round"
      opacity="0.65"
    />
    <path d="M26 154 C14 146 10 134 16 122" fill="none" stroke="#9beef2" strokeWidth="4.5" strokeLinecap="round" opacity="0.55" />

    {/* water droplets */}
    <Bubble x={38} y={72} r={7} />
    <Bubble x={198} y={108} r={5} />
    <Bubble x={208} y={166} r={8} opacity={0.65} />
    <Bubble x={58} y={40} r={4.5} opacity={0.7} />
    <Bubble x={22} y={112} r={4} opacity={0.7} />

    {/* dorsal fin frills */}
    <g fill="url(#coralisk-fin)" stroke={INK} strokeWidth="4.6" strokeLinejoin="round">
      <path d="M170 126 C192 116 208 128 206 142 C196 138 184 140 174 148 Z" />
      <path d="M179 148 C202 148 212 164 204 178 C194 168 182 166 170 172 Z" />
      <path d="M170 172 C190 178 196 194 184 204 C176 194 164 188 152 190 Z" />
    </g>
    <g fill="none" stroke="#ffd4c2" strokeWidth="2.6" strokeLinecap="round" opacity="0.8">
      <path d="M182 132 L198 136 M188 155 L202 166 M178 180 L184 194" />
    </g>

    {/* tail fluke (swept up slightly) */}
    <g transform="rotate(-6 98 170)">
      <path
        d="M92 162 C70 152 48 160 40 180 C58 176 70 184 78 198 C86 184 100 176 114 180 Z"
        fill="url(#coralisk-fin)"
        stroke={INK}
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path d="M54 172 C66 172 76 180 80 190" fill="none" stroke="#ffd4c2" strokeWidth="2.8" strokeLinecap="round" opacity="0.8" />
    </g>

    {/* thick S-curve body */}
    <path
      d="M136 118 C168 130 186 154 174 178 C162 199 126 204 102 192 C86 184 78 168 88 154"
      fill="none"
      stroke={INK}
      strokeWidth="52"
      strokeLinecap="round"
    />
    <path
      d="M136 118 C168 130 186 154 174 178 C162 199 126 204 102 192 C86 184 78 168 88 154"
      fill="none"
      stroke="url(#coralisk-body)"
      strokeWidth="41"
      strokeLinecap="round"
    />
    <path
      d="M140 124 C164 136 178 154 170 174"
      fill="none"
      stroke="#b6f8ef"
      strokeWidth="6"
      strokeLinecap="round"
      opacity="0.45"
    />

    {/* belly scutes */}
    <g fill="none" stroke="url(#coralisk-belly)" strokeWidth="9" strokeLinecap="round">
      <path d="M112 142 C120 148 126 156 128 166" />
      <path d="M98 166 C104 176 114 184 128 188" />
      <path d="M136 190 C146 190 156 186 164 180" />
    </g>
    <g fill="none" stroke="#8c3f5c" strokeWidth="2" strokeLinecap="round" opacity="0.45">
      <path d="M112 140 C119 146 124 152 126 160" />
      <path d="M98 163 C103 172 112 180 124 185" />
    </g>

    {/* scale glints along the back */}
    <g fill="#d5fbf4" opacity="0.8">
      <circle cx="168" cy="138" r="3.2" />
      <circle cx="183" cy="148" r="2.6" />
      <circle cx="190" cy="164" r="3.4" />
      <circle cx="182" cy="186" r="2.6" />
      <circle cx="156" cy="196" r="2.8" />
      <circle cx="132" cy="198" r="2.2" />
    </g>
    <g fill="none" stroke="#0f4d76" strokeWidth="2.8" strokeLinecap="round" opacity="0.55">
      <path d="M156 146 C162 150 166 156 168 162" />
      <path d="M172 158 C176 164 178 170 178 176" />
      <path d="M146 186 C152 188 156 190 160 190" />
    </g>

    {/* shading, texture strokes and water droplets */}
    <path d="M98 194 C120 206 152 204 170 186 C158 200 126 208 100 201 Z" fill="#0b1f19" opacity="0.18" />
    <path d="M142 124 C160 132 174 146 178 162" fill="none" stroke="#fff6dc" strokeWidth="6" strokeLinecap="round" opacity="0.22" />
    <g fill="none" stroke="#0f4d76" strokeWidth="2.4" strokeLinecap="round" opacity="0.34">
      <path d="M146 152 C153 158 158 166 160 174" />
      <path d="M160 164 C165 171 167 178 167 185" />
      <path d="M116 196 C124 199 133 199 142 196" />
      <path d="M104 146 C110 152 114 159 116 166" />
    </g>
    <Bubble x={64} y={128} r={5.5} opacity={0.8} />
    <Bubble x={38} y={138} r={3.6} opacity={0.7} />

    {/* curled tail tuft */}
    <path
      d="M90 154 C88 141 102 134 113 143 C122 151 116 166 104 164"
      fill="none"
      stroke={INK}
      strokeWidth="13"
      strokeLinecap="round"
    />
    <path
      d="M90 154 C88 141 102 134 113 143 C122 151 116 166 104 164"
      fill="none"
      stroke="#ff8b9c"
      strokeWidth="7"
      strokeLinecap="round"
    />

    {/* head + crown tilt up slightly for a prouder neck arch */}
    <g transform="translate(-2 -3) rotate(-5 108 86)">
    {/* head */}
    <g transform="rotate(-12 108 86)">
      <path d="M88 74 C82 56 94 46 112 48" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" />
      <ellipse cx="110" cy="86" rx="36" ry="30" fill="url(#coralisk-body)" stroke={INK} strokeWidth="5.4" />
      <path d="M96 60 C108 54 124 56 134 68" fill="none" stroke="#b8f8ef" strokeWidth="5" strokeLinecap="round" opacity="0.5" />
      {/* tubular snout */}
      <path
        d="M83 84 C66 84 52 90 43 96 C39 102 42 110 51 114 C53 115 56 116 60 116 C74 115 88 110 98 104 Z"
        fill="url(#coralisk-body)"
        stroke={INK}
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <ellipse cx="46" cy="104" rx="11" ry="13" fill="#ffa0a3" stroke={INK} strokeWidth="4.4" />
      <ellipse cx="45" cy="105" rx="6" ry="7.8" fill="#591a36" stroke={INK} strokeWidth="2.4" />
      <path d="M56 93 C64 90 72 92 78 96" fill="none" stroke="#b6f8ef" strokeWidth="3.2" strokeLinecap="round" opacity="0.6" />
      {/* cheek fin */}
      <path d="M130 92 C144 90 152 98 150 108 C140 106 132 104 124 106 Z" fill="url(#coralisk-fin)" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      {/* eye */}
      <ellipse cx="108" cy="79" rx="12.5" ry="13.5" fill="#fff8e3" stroke={INK} strokeWidth="4" />
      <circle cx="105.5" cy="80.5" r="6.6" fill="#f2a93b" stroke={INK} strokeWidth="2.4" />
      <ellipse cx="104.5" cy="80.5" rx="2.8" ry="4.6" fill={INK} />
      <circle cx="102.2" cy="77.2" r="2.2" fill="#ffffff" />
      <circle cx="105.4" cy="72.6" r="1.8" fill="#9bf3f0" opacity="0.95" />
      <path d="M96 66 C104 62 114 63 121 68" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="92" cy="95" rx="5.5" ry="3" fill="#ff8b9c" opacity="0.55" />
      {/* cheek scales */}
      <path d="M118 94 C124 91 130 92 134 96 M120 101 C126 98 131 99 135 102" fill="none" stroke="#0f4d76" strokeWidth="2.4" strokeLinecap="round" opacity="0.5" />
    </g>

    {/* branching coral crown */}
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <g stroke={INK}>
        <path d="M100 60 C95 44 82 42 72 27" strokeWidth="13" />
        <path d="M87 42 C79 44 70 48 60 45" strokeWidth="13" />
        <path d="M82 36 C80 26 84 18 91 11" strokeWidth="13" />
        <path d="M121 56 C125 39 138 31 147 19" strokeWidth="13" />
        <path d="M132 38 C141 40 149 44 158 37" strokeWidth="13" />
        <path d="M140 28 C142 20 148 14 155 11" strokeWidth="13" />
        <path d="M111 58 C110 46 108 36 108 26" strokeWidth="12" />
      </g>
      <g stroke="url(#coralisk-crown)">
        <path d="M100 60 C95 44 82 42 72 27" strokeWidth="6.4" />
        <path d="M87 42 C79 44 70 48 60 45" strokeWidth="6.4" />
        <path d="M82 36 C80 26 84 18 91 11" strokeWidth="6.4" />
        <path d="M121 56 C125 39 138 31 147 19" strokeWidth="6.4" />
        <path d="M132 38 C141 40 149 44 158 37" strokeWidth="6.4" />
        <path d="M140 28 C142 20 148 14 155 11" strokeWidth="6.4" />
        <path d="M111 58 C110 46 108 36 108 26" strokeWidth="5.6" />
      </g>
    </g>
    <g fill="#fff2c4" stroke={INK} strokeWidth="2.4">
      <circle cx="72" cy="27" r="4.6" />
      <circle cx="60" cy="45" r="4" />
      <circle cx="91" cy="11" r="4.6" />
      <circle cx="147" cy="19" r="4.6" />
      <circle cx="158" cy="37" r="4" />
      <circle cx="155" cy="11" r="4.6" />
      <circle cx="108" cy="25" r="4.2" />
    </g>
    <g fill="#ff8b9c" stroke={INK} strokeWidth="2">
      <circle cx="82" cy="52" r="3.4" />
      <circle cx="134" cy="52" r="3.4" />
    </g>
    </g>

    <Star x={70} y={112} s={0.7} fill="#bff9f5" opacity={0.85} />
    <Star x={172} y={70} s={0.55} fill="#ffd9c4" opacity={0.8} />
  </svg>
);

/* ------------------------------- ZAPROOK ------------------------------- */
const Zaprook: FC<MonsterArtProps> = ({ className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid meet">
    <defs>
      <radialGradient id="zaprook-storm" cx="50%" cy="50%" r="50%">
        <stop offset="0" stopColor="#ffd447" stopOpacity="0.28" />
        <stop offset="0.6" stopColor="#5d72d8" stopOpacity="0.14" />
        <stop offset="1" stopColor="#5d72d8" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="zaprook-cloud" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#58658f" />
        <stop offset="1" stopColor="#232946" />
      </linearGradient>
      <linearGradient id="zaprook-wing" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#4c4a86" />
        <stop offset="0.55" stopColor="#2a2c58" />
        <stop offset="1" stopColor="#161a36" />
      </linearGradient>
      <linearGradient id="zaprook-body" x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0" stopColor="#4a4a88" />
        <stop offset="0.5" stopColor="#2a2c5c" />
        <stop offset="1" stopColor="#12152f" />
      </linearGradient>
      <linearGradient id="zaprook-chest" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f7e08b" />
        <stop offset="0.45" stopColor="#f4b93e" />
        <stop offset="1" stopColor="#b86822" />
      </linearGradient>
      <linearGradient id="zaprook-beak" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ffe680" />
        <stop offset="1" stopColor="#f0a52e" />
      </linearGradient>
      <linearGradient id="zaprook-arc" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fff4a8" />
        <stop offset="1" stopColor="#ffc22e" />
      </linearGradient>
    </defs>

    <ellipse cx="120" cy="216" rx="72" ry="11" fill="#081c17" opacity="0.24" />
    <circle cx="120" cy="126" r="112" fill="url(#zaprook-storm)" />

    {/* storm clouds behind the rook */}
    <g fill="url(#zaprook-cloud)" stroke={INK} strokeWidth="4.6" strokeLinejoin="round">
      <path d="M16 78 C6 68 12 52 28 54 C30 38 52 34 62 48 C76 42 92 54 88 70 C82 82 64 86 50 82 C38 88 22 88 16 78 Z" />
      <path d="M224 70 C234 62 232 46 216 46 C216 32 196 28 186 42 C170 36 156 48 160 64 C166 76 182 80 196 76 C206 82 220 80 224 70 Z" />
    </g>
    <path d="M36 82 C38 96 44 100 42 110" fill="none" stroke="#f7d24a" strokeWidth="4.5" strokeLinecap="round" />
    <path d="M196 74 C204 86 198 94 204 102" fill="none" stroke="#f7d24a" strokeWidth="4" strokeLinecap="round" opacity="0.8" />

    {/* ambient electricity */}
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M38 114 L20 100 L32 94 L14 78" stroke={INK} strokeWidth="8" opacity="0.55" />
      <path d="M38 114 L20 100 L32 94 L14 78" stroke="#ffd447" strokeWidth="4" />
      <path d="M200 110 L218 96 L208 90 L226 74" stroke={INK} strokeWidth="8" opacity="0.55" />
      <path d="M200 110 L218 96 L208 90 L226 74" stroke="#ffd447" strokeWidth="4" />
      <path d="M86 42 L94 30 L102 38 L112 20" stroke={INK} strokeWidth="7" opacity="0.5" />
      <path d="M86 42 L94 30 L102 38 L112 20" stroke="#ffe06b" strokeWidth="3.4" />
    </g>

    {/* tail feathers */}
    <g fill="url(#zaprook-wing)" stroke={INK} strokeWidth="4.6" strokeLinejoin="round">
      <path d="M108 176 C98 192 90 204 82 212 C98 212 110 202 116 188 Z" />
      <path d="M120 180 C120 196 120 208 120 218 C130 210 134 196 132 180 Z" />
      <path d="M134 176 C144 192 152 204 160 212 C144 212 132 202 126 188 Z" />
    </g>
    <path d="M92 204 L108 190 M148 204 L132 190" fill="none" stroke="#6a6fb3" strokeWidth="3" strokeLinecap="round" opacity="0.7" />

    {/* left wing (lifted into an upstroke) */}
    <g transform="rotate(8 112 140)">
      <path
        d="M112 126 C92 98 62 84 22 96 C40 104 54 114 60 128 C40 124 26 134 20 150 C42 146 60 152 72 164 C54 164 42 174 38 190 C62 180 88 174 108 158 Z"
        fill="url(#zaprook-wing)"
        stroke={INK}
        strokeWidth="5.4"
        strokeLinejoin="round"
      />
      <path d="M34 112 C58 104 84 112 102 130" fill="none" stroke="#ffd447" strokeWidth="6" strokeLinecap="round" />
      <path d="M38 142 C58 138 78 144 96 152" fill="none" stroke="#ffd447" strokeWidth="5" strokeLinecap="round" opacity="0.9" />
      <path d="M56 174 C70 162 86 156 100 154" fill="none" stroke="#ffd447" strokeWidth="4.4" strokeLinecap="round" opacity="0.8" />
      <g fill="none" stroke="#6d71b6" strokeWidth="2.8" strokeLinecap="round" opacity="0.7">
        <path d="M54 122 C70 120 84 124 96 132" />
        <path d="M72 132 C82 134 90 138 96 144" />
        <path d="M70 166 C80 160 90 156 98 154" />
      </g>
    </g>

    {/* right wing (lifted into an upstroke) */}
    <g transform="rotate(-8 128 140)">
      <path
        d="M128 126 C148 98 178 84 218 96 C200 104 186 114 180 128 C200 124 214 134 220 150 C198 146 180 152 168 164 C186 164 198 174 202 190 C178 180 152 174 132 158 Z"
        fill="url(#zaprook-wing)"
        stroke={INK}
        strokeWidth="5.4"
        strokeLinejoin="round"
      />
      <path d="M206 112 C182 104 156 112 138 130" fill="none" stroke="#ffd447" strokeWidth="6" strokeLinecap="round" />
      <path d="M202 142 C182 138 162 144 144 152" fill="none" stroke="#ffd447" strokeWidth="5" strokeLinecap="round" opacity="0.9" />
      <path d="M184 174 C170 162 154 156 140 154" fill="none" stroke="#ffd447" strokeWidth="4.4" strokeLinecap="round" opacity="0.8" />
      <g fill="none" stroke="#6d71b6" strokeWidth="2.8" strokeLinecap="round" opacity="0.7">
        <path d="M186 122 C170 120 156 124 144 132" />
        <path d="M168 132 C158 134 150 138 144 144" />
        <path d="M170 166 C160 160 150 156 142 154" />
      </g>
    </g>

    {/* feet / golden talons */}
    <g fill="url(#zaprook-beak)" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" strokeLinecap="round">
      <path d="M101 194 C94 200 88 204 82 204 C90 208 98 208 106 204 Z" />
      <path d="M108 196 C104 204 102 208 98 212 C106 212 112 208 116 200 Z" />
      <path d="M139 194 C146 200 152 204 158 204 C150 208 142 208 134 204 Z" />
      <path d="M132 196 C136 204 138 208 142 212 C134 212 128 208 124 200 Z" />
    </g>

    {/* body */}
    <ellipse cx="120" cy="146" rx="36" ry="48" fill="url(#zaprook-body)" stroke={INK} strokeWidth="5.6" />
    <path d="M104 160 C108 180 114 190 120 194 C126 190 132 180 136 160 Z" fill="url(#zaprook-wing)" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    {/* chest breast with storm zigzag */}
    <path
      d="M96 128 C104 142 112 148 120 148 C128 148 136 142 144 128 C142 152 136 174 120 184 C104 174 98 152 96 128 Z"
      fill="url(#zaprook-chest)"
      stroke={INK}
      strokeWidth="4.4"
      strokeLinejoin="round"
    />
    <path d="M120 152 L113 164 L121 164 L116 176 L130 160 L122 160 L127 152 Z" fill="#fff3a8" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
    <path d="M100 132 C98 148 102 164 108 174 M140 132 C142 148 138 164 132 174" fill="none" stroke="#7a431d" strokeWidth="2.6" strokeLinecap="round" opacity="0.5" />

    {/* head */}
    <g transform="rotate(3 120 92)">
      {/* jagged lightning crest */}
      <path
        d="M102 62 L94 36 L110 46 L114 18 L128 44 L144 28 L140 54 L158 46 L142 70 Z"
        fill="url(#zaprook-arc)"
        stroke={INK}
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path d="M114 48 L122 62 M130 52 L136 62" fill="none" stroke="#fff4b0" strokeWidth="2.8" strokeLinecap="round" opacity="0.8" />
      {/* head shape */}
      <path
        d="M86 86 C82 64 100 52 122 54 C144 54 162 68 160 90 C158 108 142 118 122 118 C102 118 88 106 86 86 Z"
        fill="url(#zaprook-body)"
        stroke={INK}
        strokeWidth="5.6"
        strokeLinejoin="round"
      />
      {/* brow / mask highlight */}
      <path d="M110 64 C126 62 144 70 150 84" fill="none" stroke="#7679c2" strokeWidth="5" strokeLinecap="round" opacity="0.55" />
      {/* golden beak */}
      <path
        d="M96 88 C82 86 66 90 54 98 C68 102 82 104 96 102 C102 108 96 116 88 118 C102 122 116 116 122 106 C114 100 106 94 96 88 Z"
        fill="url(#zaprook-beak)"
        stroke={INK}
        strokeWidth="4.8"
        strokeLinejoin="round"
      />
      <path d="M62 98 C74 98 86 98 98 98" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <path d="M76 91 C84 91 90 93 96 95" fill="none" stroke="#fff4b0" strokeWidth="2.6" strokeLinecap="round" opacity="0.8" />
      {/* eye */}
      <ellipse cx="116" cy="82" rx="13" ry="12.2" fill="#fff7d6" stroke={INK} strokeWidth="4" />
      <circle cx="112.6" cy="83" r="6.8" fill="#ffc62e" stroke={INK} strokeWidth="2.4" />
      <ellipse cx="111.8" cy="83" rx="2.6" ry="5" fill={INK} />
      <circle cx="109" cy="79.4" r="2.3" fill="#ffffff" />
      <circle cx="116.4" cy="77.8" r="1.7" fill="#fff8c8" opacity="0.95" />
      <path d="M102 70 C110 65 122 66 130 72" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      {/* cheek spark */}
      <path d="M142 98 C146 94 150 94 154 96" fill="none" stroke="#ffd447" strokeWidth="3.4" strokeLinecap="round" />
      {/* small feather tufts */}
      <path d="M88 108 C82 114 80 120 82 126 M94 114 C90 122 90 128 92 134" fill="none" stroke={INK} strokeWidth="4.6" strokeLinecap="round" />
    </g>

    {/* chest saddle feathers */}
    <g fill="#3d3d78" stroke={INK} strokeWidth="3.4" strokeLinejoin="round">
      <path d="M88 114 C96 120 102 126 106 136 C98 132 90 126 84 120 Z" />
      <path d="M152 114 C144 120 138 126 134 136 C142 132 150 126 156 120 Z" />
    </g>

    {/* shading, feather texture and cheek sparks */}
    <path d="M104 172 C112 190 128 190 136 172 C134 188 128 196 120 196 C112 196 106 188 104 172 Z" fill="#0b1f19" opacity="0.18" />
    <path d="M92 62 C100 56 112 54 124 56" fill="none" stroke="#fff6dc" strokeWidth="5" strokeLinecap="round" opacity="0.22" />
    <g fill="none" stroke="#8b8fd6" strokeWidth="2.6" strokeLinecap="round" opacity="0.32">
      <path d="M78 120 C90 124 100 130 108 138" />
      <path d="M162 120 C150 124 140 130 132 138" />
      <path d="M112 168 C116 174 119 180 120 186" />
      <path d="M128 168 C124 174 121 180 120 186" />
    </g>
    <g fill="none" stroke="#ffe06b" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M64 78 L56 74 L60 82 L52 84" />
      <path d="M150 104 L158 100 L154 110 L162 112" />
    </g>

    {/* sparks */}
    <Bolt x={34} y={64} s={0.8} r={-14} />
    <Bolt x={206} y={58} s={0.72} r={16} />
    <Bolt x={196} y={194} s={0.6} r={10} />
    <Star x={70} y={30} s={0.65} fill="#fff2a8" opacity={0.9} />
    <Star x={172} y={24} s={0.55} fill="#fff2a8" opacity={0.85} />
    <Star x={16} y={166} s={0.55} fill="#ffe680" opacity={0.85} />
    <circle cx="216" cy="150" r="2.6" fill="#ffe680" />
    <circle cx="48" cy="98" r="2.2" fill="#ffe680" />
  </svg>
);

/* -------------------------------- MAGMAW ------------------------------- */
const Magmaw: FC<MonsterArtProps> = ({ className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid meet">
    <defs>
      <radialGradient id="magmaw-heat" cx="50%" cy="50%" r="50%">
        <stop offset="0" stopColor="#ff8a3d" stopOpacity="0.5" />
        <stop offset="0.55" stopColor="#ff6a2a" stopOpacity="0.2" />
        <stop offset="1" stopColor="#ff6a2a" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="magmaw-rock" x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0" stopColor="#6c5b5c" />
        <stop offset="0.5" stopColor="#443a45" />
        <stop offset="1" stopColor="#221c28" />
      </linearGradient>
      <linearGradient id="magmaw-rock-light" x1="0" y1="0" x2="0.6" y2="1">
        <stop offset="0" stopColor="#8f7a72" />
        <stop offset="0.55" stopColor="#5c4c54" />
        <stop offset="1" stopColor="#392f3d" />
      </linearGradient>
      <linearGradient id="magmaw-magma" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff0a0" />
        <stop offset="0.5" stopColor="#ff9a34" />
        <stop offset="1" stopColor="#d9431f" />
      </linearGradient>
      <radialGradient id="magmaw-belly" cx="50%" cy="38%" r="70%">
        <stop offset="0" stopColor="#fff6b8" />
        <stop offset="0.45" stopColor="#ffb13b" />
        <stop offset="1" stopColor="#df4d22" />
      </radialGradient>
      <radialGradient id="magmaw-eye" cx="45%" cy="40%" r="65%">
        <stop offset="0" stopColor="#fffbd2" />
        <stop offset="0.5" stopColor="#ffc24a" />
        <stop offset="1" stopColor="#f05a25" />
      </radialGradient>
    </defs>

    <ellipse cx="120" cy="219" rx="98" ry="13" fill="#081c17" opacity="0.26" />
    <circle cx="120" cy="154" r="118" fill="url(#magmaw-heat)" />

    {/* steam puffs behind the toad */}
    <g fill="#ddd4c2">
      <circle cx="44" cy="88" r="17" opacity="0.28" />
      <circle cx="28" cy="76" r="11" opacity="0.22" />
      <circle cx="60" cy="70" r="10" opacity="0.2" />
      <circle cx="196" cy="82" r="18" opacity="0.28" />
      <circle cx="212" cy="68" r="12" opacity="0.22" />
      <circle cx="180" cy="62" r="10" opacity="0.2" />
      <circle cx="118" cy="48" r="9" opacity="0.18" />
    </g>

    {/* glowing lava pool underfoot */}
    <ellipse cx="120" cy="213" rx="88" ry="10" fill="url(#magmaw-magma)" opacity="0.55" />

    {/* volcanic back spires */}
    <g fill="url(#magmaw-rock)" stroke={INK} strokeWidth="5.4" strokeLinejoin="round">
      <path d="M48 122 L42 84 L68 100 Z" />
      <path d="M92 108 L108 64 L126 100 Z" />
      <path d="M142 104 L164 74 L184 116 Z" />
    </g>
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M46 106 L46 94 L50 90" stroke={INK} strokeWidth="7" />
      <path d="M46 106 L46 94 L50 90" stroke="#ffb03b" strokeWidth="3.2" />
      <path d="M106 92 L109 78 L114 86" stroke={INK} strokeWidth="7" />
      <path d="M106 92 L109 78 L114 86" stroke="#ffb03b" strokeWidth="3.2" />
      <path d="M160 102 L164 88 L170 96" stroke={INK} strokeWidth="7" />
      <path d="M160 102 L164 88 L170 96" stroke="#ffb03b" strokeWidth="3.2" />
    </g>

    {/* hind legs */}
    <g fill="url(#magmaw-rock)" stroke={INK} strokeWidth="5.6" strokeLinejoin="round">
      <path d="M56 190 C32 186 20 170 28 154 C38 138 62 142 70 160 L76 198 Z" />
      <path d="M184 190 C208 186 220 170 212 154 C202 138 178 142 170 160 L164 198 Z" />
    </g>
    <path d="M34 164 C42 158 52 158 60 166" fill="none" stroke="url(#magmaw-magma)" strokeWidth="4" strokeLinecap="round" />
    <path d="M206 164 C198 158 188 158 180 166" fill="none" stroke="url(#magmaw-magma)" strokeWidth="4" strokeLinecap="round" />

    {/* massive body */}
    <path
      d="M38 172 C32 140 56 110 92 104 C110 98 130 98 148 104 C184 110 208 140 202 172 C198 202 164 218 120 218 C76 218 42 202 38 172 Z"
      fill="url(#magmaw-rock)"
      stroke={INK}
      strokeWidth="6"
      strokeLinejoin="round"
    />
    <path d="M62 132 C78 116 98 108 118 106" fill="none" stroke="#9b847a" strokeWidth="6" strokeLinecap="round" opacity="0.4" />
    <path d="M60 198 C90 216 152 216 184 196 C162 212 84 214 60 198 Z" fill="#0b1f19" opacity="0.18" />
    <path d="M56 130 C70 113 92 103 114 100" fill="none" stroke="#fff6dc" strokeWidth="5" strokeLinecap="round" opacity="0.2" />
    <g fill="none" stroke="#1c141c" strokeWidth="2.6" strokeLinecap="round" opacity="0.32">
      <path d="M76 176 C82 180 86 186 88 192" />
      <path d="M164 176 C158 180 154 186 152 192" />
      <path d="M100 104 C106 106 112 110 116 114" />
      <path d="M140 106 C136 110 134 114 132 118" />
    </g>

    {/* rock plates on shoulders and brow */}
    <g fill="url(#magmaw-rock-light)" stroke={INK} strokeWidth="4.6" strokeLinejoin="round">
      <path d="M44 166 C42 144 56 124 78 114 L92 130 L84 150 L62 160 Z" />
      <path d="M196 166 C198 144 184 124 162 114 L148 130 L156 150 L178 160 Z" />
      <path d="M94 116 L106 102 L120 112 L134 102 L146 116 L138 126 L102 126 Z" />
      <path d="M58 196 C64 188 76 186 86 190 L84 202 L62 204 Z" opacity="0.9" />
      <path d="M182 196 C176 188 164 186 154 190 L156 202 L178 204 Z" opacity="0.9" />
    </g>

    {/* glowing magma seams */}
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <g stroke={INK} strokeWidth="8" opacity="0.9">
        <path d="M50 154 C60 146 68 138 72 126" />
        <path d="M190 154 C180 146 172 138 168 126" />
        <path d="M40 178 C48 170 58 168 66 168" />
        <path d="M200 178 C192 170 182 168 174 168" />
        <path d="M88 196 C98 190 108 190 116 194" />
        <path d="M152 196 C142 190 132 190 124 194" />
      </g>
      <g stroke="url(#magmaw-magma)" strokeWidth="4.2">
        <path d="M50 154 C60 146 68 138 72 126" />
        <path d="M190 154 C180 146 172 138 168 126" />
        <path d="M40 178 C48 170 58 168 66 168" />
        <path d="M200 178 C192 170 182 168 174 168" />
        <path d="M88 196 C98 190 108 190 116 194" />
        <path d="M152 196 C142 190 132 190 124 194" />
      </g>
    </g>
    <circle cx="72" cy="126" r="3.4" fill="#fff0a0" />
    <circle cx="168" cy="126" r="3.4" fill="#fff0a0" />

    {/* eye sockets and glowing eyes */}
    <circle cx="89" cy="140" r="24" fill="#ff9a34" opacity="0.22" />
    <circle cx="151" cy="140" r="24" fill="#ff9a34" opacity="0.22" />
    <ellipse cx="89" cy="140" rx="22" ry="18" fill="#18131d" stroke={INK} strokeWidth="5" />
    <ellipse cx="151" cy="140" rx="22" ry="18" fill="#18131d" stroke={INK} strokeWidth="5" />
    <ellipse cx="89" cy="141" rx="14.5" ry="10.8" fill="url(#magmaw-eye)" stroke={INK} strokeWidth="3.2" />
    <ellipse cx="151" cy="141" rx="14.5" ry="10.8" fill="url(#magmaw-eye)" stroke={INK} strokeWidth="3.2" />
    <ellipse cx="90" cy="141" rx="3.8" ry="8.8" fill={INK} />
    <ellipse cx="150" cy="141" rx="3.8" ry="8.8" fill={INK} />
    <circle cx="86" cy="137" r="2.6" fill="#fffbe6" />
    <circle cx="146" cy="137" r="2.6" fill="#fffbe6" />
    <circle cx="93" cy="146" r="1.9" fill="#ffd166" opacity="0.9" />
    <circle cx="153" cy="146" r="1.9" fill="#ffd166" opacity="0.9" />
    {/* heavy rocky brows */}
    <path d="M64 132 C74 118 98 115 112 124 L108 134 C96 127 82 130 72 140 Z" fill="url(#magmaw-rock-light)" stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
    <path d="M176 132 C166 118 142 115 128 124 L132 134 C144 127 158 130 168 140 Z" fill="url(#magmaw-rock-light)" stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />

    {/* forehead plate and gem */}
    <path d="M110 128 L120 114 L130 128 L126 148 L114 148 Z" fill="url(#magmaw-rock-light)" stroke={INK} strokeWidth="4.4" strokeLinejoin="round" />
    <circle cx="120" cy="132" r="5.4" fill="url(#magmaw-magma)" stroke={INK} strokeWidth="2.6" />
    <circle cx="118.6" cy="130.4" r="1.6" fill="#fff6c0" />

    {/* nostrils */}
    <ellipse cx="112" cy="155" rx="4.2" ry="2.8" fill={INK} />
    <ellipse cx="128" cy="155" rx="4.2" ry="2.8" fill={INK} />
    <path d="M109 153 C110 150 114 150 115 153 M125 153 C126 150 130 150 131 153" fill="none" stroke="#ffb03b" strokeWidth="2.2" strokeLinecap="round" opacity="0.8" />
    {/* fire tell: flame wisps rising off the brow */}
    <path d="M76 116 C70 106 76 98 72 88 C82 94 86 104 84 114 Z" fill="#ffb03b" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
    <path d="M164 116 C170 106 164 98 168 88 C158 94 154 104 156 114 Z" fill="#ffb03b" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
    <circle cx="76" cy="82" r="2.4" fill="#ffe27a" />
    <circle cx="164" cy="82" r="2.4" fill="#ffe27a" />

    {/* mouth and furnace throat */}
    <ellipse cx="120" cy="191" rx="48" ry="25" fill="#ff8a2e" opacity="0.26" />
    <ellipse cx="120" cy="190" rx="37" ry="17" fill="url(#magmaw-belly)" stroke={INK} strokeWidth="5" />
    <g fill="none" stroke="#a8391b" strokeWidth="3" strokeLinecap="round" opacity="0.55">
      <path d="M98 188 C100 196 102 201 106 205" />
      <path d="M108 184 C110 194 111 200 113 207" />
      <path d="M120 183 L120 208" />
      <path d="M132 184 C130 194 129 200 127 207" />
      <path d="M142 188 C140 196 138 201 134 205" />
    </g>
    <path d="M66 163 C88 181 152 181 174 163 C158 173 82 173 66 163 Z" fill="#291318" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
    <path d="M78 166 C96 173 144 173 162 166" fill="none" stroke="#ff8a2e" strokeWidth="3.2" strokeLinecap="round" opacity="0.8" />
    {/* magma drips */}
    <path d="M82 175 C77 181 79 188 84 188 C89 188 89 181 82 175 Z" fill="#ffb03b" stroke={INK} strokeWidth="2.4" />
    <path d="M158 175 C153 181 155 188 160 188 C165 188 165 181 158 175 Z" fill="#ffb03b" stroke={INK} strokeWidth="2.4" />

    {/* heavy forelimbs — the right fist is raised */}
    <path
      d="M64 152 C44 150 27 164 24 186 C21 203 32 216 52 216 C70 216 82 205 80 190 C78 178 72 170 72 154 Z"
      fill="url(#magmaw-rock)"
      stroke={INK}
      strokeWidth="5.6"
      strokeLinejoin="round"
    />
    <path d="M36 188 C44 178 58 176 70 182" fill="none" stroke="#9b847a" strokeWidth="5" strokeLinecap="round" opacity="0.45" />
    <g fill="url(#magmaw-rock-light)" stroke={INK} strokeWidth="4.2" strokeLinejoin="round">
      <path d="M28 202 C36 194 52 194 62 200 L58 212 L32 212 Z" />
    </g>
    <g fill="none" strokeLinecap="round">
      <path d="M34 190 C42 184 50 184 56 190" stroke={INK} strokeWidth="8" />
      <path d="M34 190 C42 184 50 184 56 190" stroke="#ffb03b" strokeWidth="3.6" />
    </g>
    <g fill="url(#magmaw-rock-light)" stroke={INK} strokeWidth="3.8">
      <ellipse cx="31" cy="212" rx="8" ry="6.5" />
      <ellipse cx="47" cy="215" rx="8.4" ry="6.5" />
      <ellipse cx="62" cy="212" rx="7.4" ry="6" />
    </g>
    <g transform="rotate(-30 168 162)">
      <path
        d="M176 152 C196 150 213 164 216 186 C219 203 208 216 188 216 C170 216 158 205 160 190 C162 178 168 170 168 154 Z"
        fill="url(#magmaw-rock)"
        stroke={INK}
        strokeWidth="5.6"
        strokeLinejoin="round"
      />
      <path d="M204 188 C196 178 182 176 170 182" fill="none" stroke="#9b847a" strokeWidth="5" strokeLinecap="round" opacity="0.45" />
      <path d="M212 202 C204 194 188 194 178 200 L182 212 L208 212 Z" fill="url(#magmaw-rock-light)" stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
      <g fill="none" strokeLinecap="round">
        <path d="M206 190 C198 184 190 184 184 190" stroke={INK} strokeWidth="8" />
        <path d="M206 190 C198 184 190 184 184 190" stroke="#ffb03b" strokeWidth="3.6" />
      </g>
      <g fill="url(#magmaw-rock-light)" stroke={INK} strokeWidth="3.8">
        <ellipse cx="209" cy="212" rx="8" ry="6.5" />
        <ellipse cx="193" cy="215" rx="8.4" ry="6.5" />
        <ellipse cx="178" cy="212" rx="7.4" ry="6" />
      </g>
    </g>

    {/* embers and sparks */}
    <g fill="#ffc24a">
      <circle cx="78" cy="72" r="9" opacity="0.18" />
      <circle cx="78" cy="72" r="3" />
      <circle cx="150" cy="56" r="8" opacity="0.18" />
      <circle cx="150" cy="56" r="2.6" />
      <circle cx="206" cy="118" r="8" opacity="0.18" />
      <circle cx="206" cy="118" r="2.6" />
      <circle cx="28" cy="128" r="7" opacity="0.18" />
      <circle cx="28" cy="128" r="2.4" />
      <circle cx="98" cy="38" r="6" opacity="0.2" />
      <circle cx="98" cy="38" r="2" />
      <circle cx="190" cy="42" r="6" opacity="0.2" />
      <circle cx="190" cy="42" r="2" />
    </g>
    <Star x={70} y={102} s={0.7} fill="#ffd166" opacity={0.9} />
    <Star x={186} y={52} s={0.65} fill="#ffb03b" opacity={0.85} />
    <Star x={130} y={36} s={0.55} fill="#ffe27a" opacity={0.85} />
  </svg>
);

/* ------------------------------- TIDALON ------------------------------- */
const Tidalon: FC<MonsterArtProps> = ({ className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid meet">
    <defs>
      <radialGradient id="tidalon-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0" stopColor="#7fe8f2" stopOpacity="0.42" />
        <stop offset="0.6" stopColor="#3e9be0" stopOpacity="0.16" />
        <stop offset="1" stopColor="#3e9be0" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="tidalon-body" x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0" stopColor="#69d3f2" />
        <stop offset="0.5" stopColor="#2684c8" />
        <stop offset="1" stopColor="#134b8a" />
      </linearGradient>
      <linearGradient id="tidalon-belly" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff8e4" />
        <stop offset="0.55" stopColor="#ffe4a8" />
        <stop offset="1" stopColor="#e7b25b" />
      </linearGradient>
      <linearGradient id="tidalon-tail" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#2b8fd0" />
        <stop offset="0.6" stopColor="#195f9f" />
        <stop offset="1" stopColor="#0f3a70" />
      </linearGradient>
      <linearGradient id="tidalon-gold" x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#fff4b8" />
        <stop offset="0.45" stopColor="#f8c84e" />
        <stop offset="1" stopColor="#c48422" />
      </linearGradient>
      <linearGradient id="tidalon-wave" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#d8fdff" />
        <stop offset="0.45" stopColor="#76dff0" />
        <stop offset="1" stopColor="#2f98d2" />
      </linearGradient>
      <linearGradient id="tidalon-fin" x1="0" y1="0" x2="0.8" y2="1">
        <stop offset="0" stopColor="#74dcee" />
        <stop offset="0.55" stopColor="#2b8bcc" />
        <stop offset="1" stopColor="#154f8c" />
      </linearGradient>
    </defs>

    <ellipse cx="120" cy="219" rx="90" ry="12" fill="#081c17" opacity="0.25" />
    <circle cx="120" cy="122" r="112" fill="url(#tidalon-glow)" />

    {/* rising water arcs behind the king */}
    <path d="M16 156 C2 124 20 94 52 90" fill="none" stroke="#82e6ef" strokeWidth="6" strokeLinecap="round" opacity="0.5" />
    <path d="M224 156 C238 124 220 94 188 90" fill="none" stroke="#82e6ef" strokeWidth="6" strokeLinecap="round" opacity="0.5" />
    <path d="M30 66 C42 52 60 46 78 52" fill="none" stroke="#b9f5fa" strokeWidth="4.5" strokeLinecap="round" opacity="0.55" />
    <path d="M210 66 C198 52 180 46 162 52" fill="none" stroke="#b9f5fa" strokeWidth="4.5" strokeLinecap="round" opacity="0.55" />
    <Bubble x={42} y={58} r={6.5} />
    <Bubble x={198} y={60} r={7.5} />
    <Bubble x={216} y={128} r={5} opacity={0.75} />
    <Bubble x={26} y={118} r={4} opacity={0.7} />
    <Bubble x={72} y={36} r={4.2} opacity={0.7} />
    <Bubble x={176} y={32} r={3.4} opacity={0.65} />

    {/* sweeping sea-lion tail with fluke (swept up slightly) */}
    <g transform="rotate(-7 152 190)">
      <path
        d="M112 184 C112 210 146 220 174 210 C196 202 198 178 178 171 C164 166 152 177 156 189"
        fill="none"
        stroke={INK}
        strokeWidth="44"
        strokeLinecap="round"
      />
      <path
        d="M112 184 C112 210 146 220 174 210 C196 202 198 178 178 171 C164 166 152 177 156 189"
        fill="none"
        stroke="url(#tidalon-tail)"
        strokeWidth="33"
        strokeLinecap="round"
      />
      <path d="M128 202 C140 210 156 212 170 208" fill="none" stroke="#7fe2f5" strokeWidth="4.5" strokeLinecap="round" opacity="0.5" />
      <g fill="none" stroke="#0d376a" strokeWidth="2.8" strokeLinecap="round" opacity="0.55">
        <path d="M136 196 C142 200 150 202 158 202" />
        <path d="M164 202 C172 200 178 196 182 190" />
      </g>
      <g fill="url(#tidalon-fin)" stroke={INK} strokeWidth="4.6" strokeLinejoin="round">
        <path d="M158 188 C142 176 130 178 120 186 C134 192 144 202 148 214 C158 210 168 202 174 192 Z" />
        <path d="M160 188 C172 174 188 170 200 178 C188 186 180 198 178 210 C168 204 162 198 158 194 Z" />
      </g>
      <path d="M134 186 C142 190 148 198 150 206 M188 180 C182 188 178 196 178 204" fill="none" stroke="#bff7fa" strokeWidth="2.8" strokeLinecap="round" opacity="0.65" />
    </g>

    {/* rolling wave mane behind the shoulders */}
    <path
      d="M96 92 C82 78 56 74 34 88 C46 92 54 100 56 112 C38 106 20 118 14 138 C38 128 62 134 76 150 C78 130 86 112 100 102 Z"
      fill="url(#tidalon-wave)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path
      d="M144 92 C158 78 184 74 206 88 C194 92 186 100 184 112 C202 106 220 118 226 138 C202 128 178 134 164 150 C162 130 154 112 140 102 Z"
      fill="url(#tidalon-wave)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M40 92 C50 88 58 92 62 100 C52 98 44 102 40 110" stroke={INK} strokeWidth="5" />
      <path d="M40 92 C50 88 58 92 62 100 C52 98 44 102 40 110" stroke="#eefeff" strokeWidth="2.6" />
      <path d="M24 132 C38 124 54 128 64 140" stroke="#eefeff" strokeWidth="3.6" opacity="0.8" />
      <path d="M200 92 C190 88 182 92 178 100 C188 98 196 102 200 110" stroke={INK} strokeWidth="5" />
      <path d="M200 92 C190 88 182 92 178 100 C188 98 196 102 200 110" stroke="#eefeff" strokeWidth="2.6" />
      <path d="M216 132 C202 124 186 128 176 140" stroke="#eefeff" strokeWidth="3.6" opacity="0.8" />
    </g>

    {/* upright armored torso */}
    <path
      d="M84 122 C82 100 100 88 120 88 C140 88 158 100 156 122 C164 146 158 176 144 194 C134 206 106 206 96 194 C82 176 76 146 84 122 Z"
      fill="url(#tidalon-body)"
      stroke={INK}
      strokeWidth="5.6"
      strokeLinejoin="round"
    />
    <path d="M94 116 C100 104 110 98 122 96" fill="none" stroke="#b8f5ff" strokeWidth="5" strokeLinecap="round" opacity="0.45" />
    <path d="M150 138 C154 154 150 172 142 186" fill="none" stroke="#0d3f77" strokeWidth="3.4" strokeLinecap="round" opacity="0.6" />
    <path d="M92 184 C104 200 136 202 148 184 C140 198 108 202 96 194 Z" fill="#0b1f19" opacity="0.18" />
    <path d="M90 134 C86 118 94 102 110 94" fill="none" stroke="#fff6dc" strokeWidth="5" strokeLinecap="round" opacity="0.22" />
    <g fill="none" stroke="#0d3f77" strokeWidth="2.4" strokeLinecap="round" opacity="0.34">
      <path d="M146 158 C147 166 146 174 142 182" />
      <path d="M88 160 C86 168 88 176 92 184" />
      <path d="M132 192 C138 196 146 198 154 198" />
      <path d="M116 200 C124 205 134 208 144 208" />
    </g>

    {/* cream chest plates */}
    <path
      d="M98 128 C104 120 136 120 142 128 C148 148 144 174 134 190 C126 198 114 198 106 190 C96 174 92 148 98 128 Z"
      fill="url(#tidalon-belly)"
      stroke={INK}
      strokeWidth="4"
      strokeLinejoin="round"
    />
    <g fill="none" stroke="#b88434" strokeWidth="2.8" strokeLinecap="round" opacity="0.55">
      <path d="M98 144 C108 150 132 150 142 144" />
      <path d="M96 162 C108 168 132 168 144 162" />
      <path d="M102 180 C112 186 128 186 138 180" />
    </g>

    {/* golden shoulder pauldrons */}
    <g fill="url(#tidalon-gold)" stroke={INK} strokeWidth="4.6" strokeLinejoin="round">
      <path d="M86 118 C68 110 52 122 54 140 C64 136 78 138 90 148 C94 136 94 126 86 118 Z" />
      <path d="M154 118 C172 110 188 122 186 140 C176 136 162 138 150 148 C146 136 146 126 154 118 Z" />
    </g>
    <path d="M64 126 C72 122 80 124 86 130" fill="none" stroke="#fff6cc" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
    <path d="M176 126 C168 122 160 124 154 130" fill="none" stroke="#fff6cc" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
    <circle cx="68" cy="128" r="4.4" fill="#fff6dc" stroke={INK} strokeWidth="2.4" />
    <circle cx="172" cy="128" r="4.4" fill="#fff6dc" stroke={INK} strokeWidth="2.4" />

    {/* front flippers with gold cuffs */}
    <g fill="url(#tidalon-fin)" stroke={INK} strokeWidth="4.8" strokeLinejoin="round">
      <path d="M70 144 C54 152 42 168 44 186 C60 182 76 172 86 158 Z" />
      <path d="M170 144 C186 152 198 168 196 186 C180 182 164 172 154 158 Z" />
    </g>
    <path d="M58 162 C66 160 74 156 80 150 M52 174 C62 170 70 166 78 160" fill="none" stroke="#bff7fa" strokeWidth="2.6" strokeLinecap="round" opacity="0.65" />
    <path d="M182 162 C174 160 166 156 160 150 M188 174 C178 170 170 166 162 160" fill="none" stroke="#bff7fa" strokeWidth="2.6" strokeLinecap="round" opacity="0.65" />
    <g fill="none" strokeLinecap="round">
      <path d="M52 176 C62 171 70 165 78 158" stroke={INK} strokeWidth="10" />
      <path d="M52 176 C62 171 70 165 78 158" stroke="url(#tidalon-gold)" strokeWidth="6" />
      <path d="M188 176 C178 171 170 165 162 158" stroke={INK} strokeWidth="10" />
      <path d="M188 176 C178 171 170 165 162 158" stroke="url(#tidalon-gold)" strokeWidth="6" />
    </g>

    {/* trident medallion on the chest */}
    <circle cx="120" cy="148" r="12.5" fill="url(#tidalon-gold)" stroke={INK} strokeWidth="3.4" />
    <g fill="none" stroke="#5b3a15" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M120 140 L120 156 M113 143 L113 151 M127 143 L127 151 M113 143 C114 139 119 139 120 143 C121 139 126 139 127 143 M115 151 L125 151" />
    </g>

    {/* ear fins, head and crown share a slight proud tilt */}
    <g transform="rotate(-4 120 128)">
    {/* ear fins */}
    <g fill="url(#tidalon-fin)" stroke={INK} strokeWidth="4.6" strokeLinejoin="round">
      <path d="M88 82 C74 68 58 68 50 78 C62 82 68 92 68 104 C78 100 86 94 92 88 Z" />
      <path d="M152 82 C166 68 182 68 190 78 C178 82 172 92 172 104 C162 100 154 94 148 88 Z" />
    </g>
    <path d="M60 80 C68 78 76 82 82 88 M180 80 C172 78 164 82 158 88" fill="none" stroke="#bff7fa" strokeWidth="2.6" strokeLinecap="round" opacity="0.7" />

    {/* regal sea-lion head */}
    <ellipse cx="120" cy="86" rx="35" ry="31" fill="url(#tidalon-body)" stroke={INK} strokeWidth="5.6" />
    <path d="M94 76 C100 66 112 62 124 62" fill="none" stroke="#b8f5ff" strokeWidth="4.5" strokeLinecap="round" opacity="0.5" />
    <ellipse cx="120" cy="97" rx="24" ry="16" fill="url(#tidalon-belly)" stroke={INK} strokeWidth="4.2" />
    <path d="M112 87 C114 82 126 82 128 87 C128 92 124 95 120 95 C116 95 112 92 112 87 Z" fill="#17314c" stroke={INK} strokeWidth="3.2" />
    <circle cx="117" cy="86" r="2" fill="#9cecf3" opacity="0.85" />
    <path d="M120 95 L120 100 M120 100 C115 106 108 106 103 103 M120 100 C125 106 132 106 137 103" fill="none" stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
    {/* whiskers */}
    <g fill="none" strokeLinecap="round">
      <path d="M100 96 C88 92 80 94 72 98 M100 101 C88 102 80 106 74 112" stroke={INK} strokeWidth="4.4" />
      <path d="M100 96 C88 92 80 94 72 98 M100 101 C88 102 80 106 74 112" stroke="#fff2cf" strokeWidth="2.1" />
      <path d="M140 96 C152 92 160 94 168 98 M140 101 C152 102 160 106 166 112" stroke={INK} strokeWidth="4.4" />
      <path d="M140 96 C152 92 160 94 168 98 M140 101 C152 102 160 106 166 112" stroke="#fff2cf" strokeWidth="2.1" />
    </g>
    {/* proud eyes */}
    <ellipse cx="104" cy="79" rx="8.8" ry="8.4" fill="#fff8e4" stroke={INK} strokeWidth="3.6" />
    <ellipse cx="136" cy="79" rx="8.8" ry="8.4" fill="#fff8e4" stroke={INK} strokeWidth="3.6" />
    <circle cx="104.6" cy="79.8" r="4.8" fill="#2fa9c9" stroke={INK} strokeWidth="2" />
    <circle cx="135.4" cy="79.8" r="4.8" fill="#2fa9c9" stroke={INK} strokeWidth="2" />
    <ellipse cx="104.6" cy="79.8" rx="2" ry="4.2" fill={INK} />
    <ellipse cx="135.4" cy="79.8" rx="2" ry="4.2" fill={INK} />
    <circle cx="102.6" cy="77.2" r="1.9" fill="#ffffff" />
    <circle cx="133.4" cy="77.2" r="1.9" fill="#ffffff" />
    <circle cx="106.6" cy="76.6" r="1.4" fill="#bff9fa" opacity="0.95" />
    <circle cx="137.4" cy="76.6" r="1.4" fill="#bff9fa" opacity="0.95" />
    <path d="M95 71 C100 67 108 67 113 71 M127 71 C132 67 140 67 145 71" fill="none" stroke={INK} strokeWidth="4.6" strokeLinecap="round" />
    <ellipse cx="94" cy="92" rx="4.5" ry="2.5" fill="#ff9f9f" opacity="0.45" />
    <ellipse cx="146" cy="92" rx="4.5" ry="2.5" fill="#ff9f9f" opacity="0.45" />
    {/* forehead gem */}
    <path d="M120 66 L125 72 L120 78 L115 72 Z" fill="#7de8f0" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
    <circle cx="118.6" cy="70.6" r="1.4" fill="#ffffff" opacity="0.9" />

    {/* golden trident crown */}
    <g fill="url(#tidalon-gold)" stroke={INK} strokeWidth="4.4" strokeLinejoin="round">
      <path d="M104 50 C96 44 88 34 84 20 C92 26 98 28 104 26 C104 36 110 42 116 46 L114 54 Z" />
      <path d="M136 50 C144 44 152 34 156 20 C148 26 142 28 136 26 C136 36 130 42 124 46 L126 54 Z" />
      <path d="M110 52 C111 40 113 32 116 26 L120 8 L124 26 C127 32 129 40 130 52 Z" />
      <path d="M98 50 C108 58 132 58 142 50 L146 61 C132 70 108 70 94 61 Z" />
    </g>
    <path d="M120 16 C118 28 118 38 120 50" fill="none" stroke="#fff6cc" strokeWidth="2.8" strokeLinecap="round" opacity="0.85" />
    <path d="M98 56 C108 62 132 62 142 56" fill="none" stroke="#a96b1e" strokeWidth="2.4" strokeLinecap="round" opacity="0.6" />
    <g fill="#fff6dc" stroke={INK} strokeWidth="2.6">
      <circle cx="84" cy="20" r="4.8" />
      <circle cx="156" cy="20" r="4.8" />
      <circle cx="104" cy="60" r="3.2" />
      <circle cx="136" cy="60" r="3.2" />
    </g>
    <circle cx="120" cy="57" r="6.4" fill="#7de8f0" stroke={INK} strokeWidth="3" />
    <circle cx="118" cy="55" r="1.8" fill="#ffffff" opacity="0.9" />
    {/* water tell: cool droplets flanking the crown */}
    <path d="M70 34 C68 40 72 44 76 42 C80 40 78 34 74 32 Z" fill="#9ff1f7" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
    <path d="M168 40 C166 46 170 50 174 48 C178 46 176 40 172 38 Z" fill="#9ff1f7" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
    </g>

    {/* foreground curling wave */}
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 206 C40 190 68 214 104 212 C138 210 158 188 190 198 C208 203 220 199 230 190" stroke={INK} strokeWidth="13" />
      <path d="M12 206 C40 190 68 214 104 212 C138 210 158 188 190 198 C208 203 220 199 230 190" stroke="url(#tidalon-wave)" strokeWidth="8" />
      <path d="M206 196 C210 201 216 199 216 194 C216 190 211 190 210 193" stroke={INK} strokeWidth="5" />
      <path d="M206 196 C210 201 216 199 216 194 C216 190 211 190 210 193" stroke="#eefeff" strokeWidth="2.4" />
    </g>
    <g fill="#fff6dc" stroke={INK} strokeWidth="2.4">
      <circle cx="22" cy="200" r="5" />
      <circle cx="44" cy="199" r="3.4" />
      <circle cx="198" cy="195" r="4.4" />
      <circle cx="226" cy="187" r="4.8" />
    </g>
    <g fill="#bff7fa">
      <circle cx="66" cy="206" r="3" />
      <circle cx="158" cy="204" r="3.4" />
      <circle cx="180" cy="198" r="2.4" />
    </g>

    <Star x={70} y={112} s={0.7} fill="#fff1a8" opacity={0.9} />
    <Star x={178} y={112} s={0.6} fill="#c8fbff" opacity={0.85} />
    <Star x={28} y={86} s={0.55} fill="#ffe27a" opacity={0.85} />
    <Star x={212} y={86} s={0.5} fill="#ffe27a" opacity={0.85} />
  </svg>
);

/* --------------------------- EVOLVED ART C ---------------------------- */

type EvolvedCProps = EvolvedArtProps;

const EvolvedCoralisk: FC<EvolvedCProps> = ({ uid, className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={`${uid}-crown`} x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor="#ff7f96" />
        <stop offset="0.6" stopColor="#ffb07f" />
        <stop offset="1" stopColor="#ffe6a6" />
      </linearGradient>
      <linearGradient id={`${uid}-ribbon`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#d8fcff" stopOpacity="0.92" />
        <stop offset="0.55" stopColor="#7de3ee" stopOpacity="0.8" />
        <stop offset="1" stopColor="#2f9fd0" stopOpacity="0.55" />
      </linearGradient>
    </defs>
    {/* taller branching coral crown */}
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <g stroke={INK}>
        <path d="M96 52 C86 38 70 34 60 20 C50 10 40 8 30 10" strokeWidth="12" />
        <path d="M64 26 C56 28 48 34 40 32" strokeWidth="10" />
        <path d="M118 48 C122 32 134 20 142 6" strokeWidth="12" />
        <path d="M134 24 C146 16 160 12 176 12" strokeWidth="12" />
        <path d="M158 16 C166 8 176 4 188 4" strokeWidth="10" />
      </g>
      <g stroke={`url(#${uid}-crown)`}>
        <path d="M96 52 C86 38 70 34 60 20 C50 10 40 8 30 10" strokeWidth="6" />
        <path d="M64 26 C56 28 48 34 40 32" strokeWidth="5" />
        <path d="M118 48 C122 32 134 20 142 6" strokeWidth="6" />
        <path d="M134 24 C146 16 160 12 176 12" strokeWidth="6" />
        <path d="M158 16 C166 8 176 4 188 4" strokeWidth="5" />
      </g>
    </g>
    <g fill="#fff2c4" stroke={INK} strokeWidth="2.4">
      <circle cx="30" cy="10" r="4.4" />
      <circle cx="40" cy="32" r="3.6" />
      <circle cx="142" cy="6" r="4.4" />
      <circle cx="176" cy="12" r="4.4" />
      <circle cx="188" cy="4" r="3.8" />
    </g>
    {/* fin ribbons */}
    <path
      d="M182 132 C206 126 222 110 228 86 C214 102 198 110 184 112 Z"
      fill={`url(#${uid}-ribbon)`}
      stroke={INK}
      strokeWidth="4.4"
      strokeLinejoin="round"
    />
    <path
      d="M170 194 C194 206 220 200 234 182 C218 190 196 190 178 184 Z"
      fill={`url(#${uid}-ribbon)`}
      stroke={INK}
      strokeWidth="4.4"
      strokeLinejoin="round"
    />
    <path
      d="M194 118 C204 110 212 100 217 90 M184 190 C198 194 210 192 221 186"
      fill="none"
      stroke="#ffffff"
      strokeWidth="2.2"
      strokeLinecap="round"
      opacity="0.75"
    />
    <circle cx="60" cy="44" r="2.6" fill="#ffe6a6" />
    <circle cx="156" cy="24" r="2.6" fill="#ffe6a6" />
  </svg>
);

const EvolvedZaprook: FC<EvolvedCProps> = ({ uid, className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={`${uid}-cloud`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#7683bd" />
        <stop offset="0.55" stopColor="#454c86" />
        <stop offset="1" stopColor="#1f2444" />
      </linearGradient>
      <linearGradient id={`${uid}-arc`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fff4a8" />
        <stop offset="1" stopColor="#ffc22e" />
      </linearGradient>
    </defs>
    {/* storm-cloud crown flanking the lightning crest */}
    <g fill={`url(#${uid}-cloud)`} stroke={INK} strokeWidth="4.2" strokeLinejoin="round">
      <path d="M24 42 C16 30 28 18 42 24 C46 10 68 8 74 22 C88 18 96 32 86 42 C74 52 52 48 42 44 C34 50 26 48 24 42 Z" />
      <path d="M152 34 C150 20 168 12 182 20 C190 6 214 10 216 24 C232 22 236 38 224 46 C212 54 190 50 182 44 C170 52 156 46 152 34 Z" />
    </g>
    <path
      d="M40 34 C48 28 58 28 66 32 M182 32 C192 26 204 26 212 32"
      fill="none"
      stroke="#9aa6dd"
      strokeWidth="2.6"
      strokeLinecap="round"
      opacity="0.6"
    />
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M56 48 L64 58 L58 60 L68 70" stroke={INK} strokeWidth="7" />
      <path d="M56 48 L64 58 L58 60 L68 70" stroke={`url(#${uid}-arc)`} strokeWidth="3.2" />
      <path d="M190 48 L182 58 L188 60 L178 70" stroke={INK} strokeWidth="7" />
      <path d="M190 48 L182 58 L188 60 L178 70" stroke={`url(#${uid}-arc)`} strokeWidth="3.2" />
      <path d="M28 24 C20 12 26 4 40 2" stroke={INK} strokeWidth="7" />
      <path d="M28 24 C20 12 26 4 40 2" stroke={`url(#${uid}-arc)`} strokeWidth="3.2" />
      <path d="M212 24 C220 12 214 4 200 2" stroke={INK} strokeWidth="7" />
      <path d="M212 24 C220 12 214 4 200 2" stroke={`url(#${uid}-arc)`} strokeWidth="3.2" />
    </g>
    <path d="M50 34 L54 28 L58 34 L54 40 Z" fill="#ffe680" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
    <path d="M180 30 L184 24 L188 30 L184 36 Z" fill="#ffe680" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
    <circle cx="74" cy="40" r="2.4" fill="#fff4b0" />
    <circle cx="158" cy="36" r="2.4" fill="#fff4b0" />
  </svg>
);

const EvolvedMagmaw: FC<EvolvedCProps> = ({ uid, className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={`${uid}-obsidian`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#5a4a5c" />
        <stop offset="0.55" stopColor="#33283a" />
        <stop offset="1" stopColor="#170f1c" />
      </linearGradient>
      <linearGradient id={`${uid}-lava`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fff0a0" />
        <stop offset="0.5" stopColor="#ff9a34" />
        <stop offset="1" stopColor="#d9431f" />
      </linearGradient>
    </defs>
    {/* obsidian wing-plates rising from the shoulders */}
    <g fill={`url(#${uid}-obsidian)`} stroke={INK} strokeWidth="5.2" strokeLinejoin="round">
      <path d="M52 120 C30 104 18 76 28 48 C40 70 54 80 68 92 C62 102 58 112 62 124 Z" />
      <path d="M188 120 C210 104 222 76 212 48 C200 70 186 80 172 92 C178 102 182 112 178 124 Z" />
    </g>
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M42 96 C38 82 38 70 40 60" stroke={INK} strokeWidth="7" />
      <path d="M42 96 C38 82 38 70 40 60" stroke={`url(#${uid}-lava)`} strokeWidth="3.2" />
      <path d="M198 96 C202 82 202 70 200 60" stroke={INK} strokeWidth="7" />
      <path d="M198 96 C202 82 202 70 200 60" stroke={`url(#${uid}-lava)`} strokeWidth="3.2" />
      <path d="M52 108 C48 100 48 92 52 84" stroke={`url(#${uid}-lava)`} strokeWidth="2.8" />
      <path d="M188 108 C192 100 192 92 188 84" stroke={`url(#${uid}-lava)`} strokeWidth="2.8" />
    </g>
    {/* lava vents on the brow */}
    <g stroke={INK} strokeWidth="2.4" strokeLinejoin="round">
      <path d="M104 106 C98 96 104 86 100 78 C110 84 114 96 112 106 Z" fill={`url(#${uid}-lava)`} />
      <path d="M136 106 C142 96 136 86 140 78 C130 84 126 96 128 106 Z" fill={`url(#${uid}-lava)`} />
    </g>
    <circle cx="120" cy="72" r="3.2" fill="#fff0a0" />
    <circle cx="92" cy="62" r="2.4" fill="#ffb03b" />
    <circle cx="148" cy="62" r="2.4" fill="#ffb03b" />
    <circle cx="200" cy="46" r="2.8" fill="#fff0a0" />
    <circle cx="30" cy="46" r="2.8" fill="#fff0a0" />
  </svg>
);

const EvolvedTidalon: FC<EvolvedCProps> = ({ uid, className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={`${uid}-wave`} x1="0" y1="1" x2="1" y2="0">
        <stop offset="0" stopColor="#2f98d2" />
        <stop offset="0.5" stopColor="#76dff0" />
        <stop offset="1" stopColor="#e8feff" />
      </linearGradient>
      <linearGradient id={`${uid}-gold`} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#fff4b8" />
        <stop offset="0.45" stopColor="#f8c84e" />
        <stop offset="1" stopColor="#c48422" />
      </linearGradient>
    </defs>
    {/* towering tidal wings */}
    <g fill={`url(#${uid}-wave)`} stroke={INK} strokeWidth="5" strokeLinejoin="round">
      <path d="M80 116 C44 102 20 72 24 34 C38 54 58 60 76 62 C64 80 68 100 88 110 Z" />
      <path d="M160 116 C196 102 220 72 216 34 C202 54 182 60 164 62 C176 80 172 100 152 110 Z" />
    </g>
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M40 58 C46 76 56 92 72 104" stroke="#eefeff" strokeWidth="3.2" opacity="0.85" />
      <path d="M200 58 C194 76 184 92 168 104" stroke="#eefeff" strokeWidth="3.2" opacity="0.85" />
      <path d="M34 40 C34 52 40 64 50 72" stroke="#ffffff" strokeWidth="2.4" opacity="0.7" />
      <path d="M206 40 C206 52 200 64 190 72" stroke="#ffffff" strokeWidth="2.4" opacity="0.7" />
    </g>
    {/* golden crest rays behind the crown */}
    <g fill={`url(#${uid}-gold)`} stroke={INK} strokeWidth="4" strokeLinejoin="round">
      <path d="M98 52 C84 42 70 28 64 8 C76 20 88 24 100 26 C94 36 94 44 100 54 Z" />
      <path d="M142 52 C156 42 170 28 176 8 C164 20 152 24 140 26 C146 36 146 44 140 54 Z" />
    </g>
    <circle cx="64" cy="8" r="4" fill="#fff6dc" stroke={INK} strokeWidth="2.4" />
    <circle cx="176" cy="8" r="4" fill="#fff6dc" stroke={INK} strokeWidth="2.4" />
    <circle cx="120" cy="4" r="4.6" fill="#7de8f0" stroke={INK} strokeWidth="2.6" />
    <Bubble x={50} y={94} r={4.5} opacity={0.8} />
    <Bubble x={190} y={94} r={4.5} opacity={0.8} />
  </svg>
);

export const MONSTER_ART_C: Record<string, FC<MonsterArtProps>> = {
  coralisk: Coralisk,
  zaprook: Zaprook,
  magmaw: Magmaw,
  tidalon: Tidalon,
};

export const EVOLVED_ART_C: Record<string, FC<EvolvedArtProps>> = {
  coralisk: EvolvedCoralisk,
  zaprook: EvolvedZaprook,
  magmaw: EvolvedMagmaw,
  tidalon: EvolvedTidalon,
};
