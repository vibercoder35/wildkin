import type { FC } from 'react';
import type { EvolvedArtProps, MonsterArtProps } from './types';

const INK = '#13251f';

const Spark: FC<{ x: number; y: number; s?: number; fill?: string; opacity?: number }> = ({
  x,
  y,
  s = 1,
  fill = '#ffe27a',
  opacity = 1,
}) => (
  <path
    d="M0 -6 L1.6 -1.6 L6 0 L1.6 1.6 L0 6 L-1.6 1.6 L-6 0 L-1.6 -1.6 Z"
    transform={`translate(${x} ${y}) scale(${s})`}
    fill={fill}
    opacity={opacity}
  />
);

const Leaf: FC<{ x: number; y: number; r?: number; s?: number; fill?: string; opacity?: number }> = ({
  x,
  y,
  r = 0,
  s = 1,
  fill = '#8fc47a',
  opacity = 1,
}) => (
  <path
    d="M0 -8 C5 -5 7 2 0 8 C-7 2 -5 -5 0 -8 Z"
    transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}
    fill={fill}
    stroke={INK}
    strokeWidth="2.4"
    strokeLinejoin="round"
    opacity={opacity}
  />
);

const Blossom: FC<{ x: number; y: number; s?: number; petal?: string; center?: string }> = ({
  x,
  y,
  s = 1,
  petal = '#f6a6b8',
  center = '#ffd76a',
}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {[0, 72, 144, 216, 288].map((a) => (
      <ellipse
        key={a}
        cx="0"
        cy="-4.6"
        rx="3.2"
        ry="4.4"
        fill={petal}
        stroke={INK}
        strokeWidth="1.8"
        transform={`rotate(${a})`}
      />
    ))}
    <circle cx="0" cy="0" r="2.6" fill={center} stroke={INK} strokeWidth="1.8" />
  </g>
);

const Firefly: FC<{ x: number; y: number; s?: number; color?: string }> = ({
  x,
  y,
  s = 1,
  color = '#ffe27a',
}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <circle cx="0" cy="0" r="9" fill={color} opacity="0.16" />
    <circle cx="0" cy="0" r="4.6" fill={color} opacity="0.28" />
    <circle cx="0" cy="0" r="2.6" fill={color} />
    <circle cx="-0.8" cy="-0.8" r="1" fill="#fffbe8" />
  </g>
);

const Shroom: FC<{ x: number; y: number; s?: number; cap?: string; glow?: string }> = ({
  x,
  y,
  s = 1,
  cap = '#f29b9b',
  glow = '#ffd0c0',
}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <circle cx="0" cy="-7" r="16" fill={glow} opacity="0.18" />
    <path
      d="M-2 0 C-2 -5 -1 -9 0 -10 C1 -9 2 -5 2 0 Z"
      fill="#e9e1c4"
      stroke={INK}
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    <path
      d="M-10 -8 C-8 -17 8 -17 10 -8 C6 -5 -6 -5 -10 -8 Z"
      fill={cap}
      stroke={INK}
      strokeWidth="2.8"
      strokeLinejoin="round"
    />
    <circle cx="-3" cy="-11" r="1.6" fill="#fff4da" />
    <circle cx="4" cy="-10" r="1.3" fill="#fff4da" />
    <circle cx="-6" cy="-8" r="1" fill="#fff4da" />
  </g>
);

const Wisp: FC<{ x: number; y: number; s?: number; color?: string }> = ({
  x,
  y,
  s = 1,
  color = '#aef7d9',
}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <circle cx="0" cy="0" r="17" fill={color} opacity="0.13" />
    <path d="M-5 -14 C-10 -20 -16 -19 -18 -15" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" opacity="0.55" />
    <path
      d="M0 10 C-8 10 -12 4 -11 -2 C-10 -8 -4 -9 -5 -15 C-1 -12 3 -9 7 -6 C11 -2 11 6 5 9 C3 10 2 10 0 10 Z"
      fill={color}
      opacity="0.9"
    />
    <path d="M-4 3 C-3 -1 -1 -3 0 -5 C1 -2 4 0 4 3 C4 6 2 7 0 7 C-2 7 -4 6 -4 3 Z" fill="#f6fff7" opacity="0.85" />
  </g>
);

/* ----------------------------- BRAMBLEHORN ----------------------------- */
const Bramblehorn: FC<MonsterArtProps> = ({ className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid meet">
    <defs>
      <radialGradient id="bramblehorn-aura" cx="50%" cy="50%" r="50%">
        <stop offset="0" stopColor="#b9d77a" stopOpacity="0.34" />
        <stop offset="1" stopColor="#b9d77a" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="bramblehorn-wool" x1="0.1" y1="0" x2="0.7" y2="1">
        <stop offset="0" stopColor="#7c9a4c" />
        <stop offset="0.55" stopColor="#56733a" />
        <stop offset="1" stopColor="#334b2d" />
      </linearGradient>
      <linearGradient id="bramblehorn-wool-dark" x1="0" y1="0" x2="0.2" y2="1">
        <stop offset="0" stopColor="#5d7a41" />
        <stop offset="1" stopColor="#2a4128" />
      </linearGradient>
      <linearGradient id="bramblehorn-horn" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#d8b784" />
        <stop offset="0.45" stopColor="#a8774c" />
        <stop offset="1" stopColor="#5d3d2a" />
      </linearGradient>
      <linearGradient id="bramblehorn-bark" x1="0" y1="0" x2="0.6" y2="1">
        <stop offset="0" stopColor="#8b5b3a" />
        <stop offset="1" stopColor="#452b20" />
      </linearGradient>
      <linearGradient id="bramblehorn-face" x1="0.1" y1="0" x2="0.7" y2="1">
        <stop offset="0" stopColor="#c39a68" />
        <stop offset="0.6" stopColor="#96683f" />
        <stop offset="1" stopColor="#5b3b28" />
      </linearGradient>
      <linearGradient id="bramblehorn-moss" x1="0" y1="0" x2="0.2" y2="1">
        <stop offset="0" stopColor="#a6cd6f" />
        <stop offset="1" stopColor="#507a3c" />
      </linearGradient>
      <radialGradient id="bramblehorn-eye" cx="45%" cy="40%" r="60%">
        <stop offset="0" stopColor="#fff6b8" />
        <stop offset="0.55" stopColor="#ffc84a" />
        <stop offset="1" stopColor="#d96a1f" />
      </radialGradient>
    </defs>

    <ellipse cx="124" cy="215" rx="94" ry="13" fill="#081c17" opacity="0.26" />
    <ellipse cx="120" cy="146" rx="112" ry="98" fill="url(#bramblehorn-aura)" />

    {/* drifting leaves & blossoms behind */}
    <Leaf x={22} y={92} r={-32} s={0.72} fill="#8fc47a" opacity={0.75} />
    <Leaf x={214} y={128} r={36} s={0.68} fill="#6fa25e" opacity={0.75} />
    <Leaf x={196} y={54} r={64} s={0.58} fill="#b6d783" opacity={0.7} />
    <Blossom x={30} y={60} s={0.72} petal="#f4a7b9" />
    <Blossom x={210} y={88} s={0.6} petal="#ffd5a0" center="#f08a5a" />
    <Spark x={46} y={140} s={0.7} fill="#ffe9a8" opacity={0.75} />
    <Spark x={190} y={178} s={0.6} fill="#ffe9a8" opacity={0.7} />

    {/* rear legs */}
    <g stroke={INK} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
      <path d="M100 172 C96 184 96 196 98 206 L112 206 C112 196 114 184 116 174 Z" fill="url(#bramblehorn-bark)" />
      <path d="M150 176 C150 188 152 198 154 208 L170 208 C168 198 166 186 166 174 Z" fill="url(#bramblehorn-bark)" />
      <path d="M96 202 L114 202 L114 212 L94 212 C91 212 90 206 96 202 Z" fill="#2d2520" />
      <path d="M152 204 L170 204 L171 213 L151 213 C148 213 148 207 152 204 Z" fill="#2d2520" />
    </g>
    {/* little cloven hoof lines */}
    <path d="M104 203 L104 211 M161 205 L161 212" stroke="#6b5443" strokeWidth="2" strokeLinecap="round" />

    {/* tail tuft */}
    <g stroke={INK} strokeWidth="4" strokeLinejoin="round">
      <Leaf x={192} y={140} r={48} s={1.25} fill="url(#bramblehorn-moss)" />
      <Leaf x={198} y={150} r={72} s={1.05} fill="#6e9a51" />
    </g>

    {/* body mass */}
    <ellipse cx="132" cy="148" rx="62" ry="44" fill="url(#bramblehorn-wool)" stroke={INK} strokeWidth="5.2" />
    <path
      d="M78 152 C74 126 98 108 128 106 C154 104 180 116 188 138 C172 126 146 122 124 130 C104 136 92 148 86 164 Z"
      fill="url(#bramblehorn-wool-dark)"
      stroke={INK}
      strokeWidth="4.6"
      strokeLinejoin="round"
    />

    {/* shading, rim light & wool texture */}
    <ellipse cx="136" cy="170" rx="48" ry="24" fill="#0b1f19" opacity="0.16" />
    <path d="M86 124 C96 110 114 104 134 105 C114 111 102 120 95 134 Z" fill="#fff6dc" opacity="0.22" />
    <g fill="none" stroke="#e2efc6" strokeWidth="2.2" strokeLinecap="round" opacity="0.32">
      <path d="M110 142 C114 147 120 148 126 145" />
      <path d="M132 136 C136 141 142 142 148 139" />
      <path d="M156 148 C160 153 165 154 170 151" />
      <path d="M100 166 C104 170 109 171 114 169" />
      <path d="M126 172 C130 176 135 177 140 175" />
    </g>

    {/* scalloped wool clouds along the belly */}
    <g fill="url(#bramblehorn-wool)" stroke={INK} strokeWidth="4.2">
      <circle cx="102" cy="180" r="14" />
      <circle cx="124" cy="186" r="15" />
      <circle cx="148" cy="184" r="14" />
      <circle cx="170" cy="176" r="13" />
    </g>
    <path
      d="M94 170 C102 176 110 178 118 176 M132 181 C140 183 148 182 154 178 M164 172 C170 170 176 168 180 164"
      fill="none"
      stroke="#c2da92"
      strokeWidth="2.6"
      strokeLinecap="round"
      opacity="0.65"
    />

    {/* moss cloak draped across the back */}
    <path
      d="M88 122 C104 104 140 98 168 108 C184 114 192 126 194 140 C184 132 172 130 164 136 C158 126 146 126 142 138 C134 128 122 128 116 140 C110 130 100 128 94 140 C92 132 90 126 88 122 Z"
      fill="url(#bramblehorn-moss)"
      stroke={INK}
      strokeWidth="4.6"
      strokeLinejoin="round"
    />
    <path d="M104 116 C122 108 142 106 160 110 M116 126 C128 120 140 120 150 122" fill="none" stroke="#d6eba6" strokeWidth="2.4" strokeLinecap="round" opacity="0.7" />
    {/* hanging moss tendrils */}
    <g fill="none" stroke={INK} strokeWidth="4.6" strokeLinecap="round">
      <path d="M142 134 C140 146 142 152 138 160" />
      <path d="M166 130 C168 142 164 148 168 156" />
      <path d="M180 132 C186 140 184 148 188 152" />
    </g>
    <g fill="none" stroke="#83b25f" strokeWidth="2.2" strokeLinecap="round">
      <path d="M142 134 C140 146 142 152 138 160" />
      <path d="M166 130 C168 142 164 148 168 156" />
      <path d="M180 132 C186 140 184 148 188 152" />
    </g>

    {/* leafy vines + blossoms on the back */}
    <g fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round">
      <path d="M100 112 C112 100 128 100 138 104" />
      <path d="M148 108 C160 104 172 112 178 122" />
    </g>
    <Leaf x={108} y={102} r={-48} s={0.8} fill="#b9dc7f" />
    <Leaf x={154} y={103} r={-18} s={0.75} fill="#8fbe68" />
    <Leaf x={174} y={118} r={36} s={0.7} fill="#b9dc7f" />
    <Blossom x={128} y={101} s={0.85} petal="#f4a7b9" />
    <Blossom x={164} y={113} s={0.72} petal="#ffe1ae" center="#f08a5a" />
    <Blossom x={93} y={130} s={0.6} petal="#f4a7b9" />

    {/* far-side briar horn */}
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path
        d="M76 111 C54 104 36 88 34 68 C32 48 48 34 64 38 C78 42 82 58 70 66 C62 71 53 65 56 57"
        stroke={INK}
        strokeWidth="23"
      />
      <path
        d="M76 111 C54 104 36 88 34 68 C32 48 48 34 64 38 C78 42 82 58 70 66 C62 71 53 65 56 57"
        stroke="url(#bramblehorn-horn)"
        strokeWidth="15"
      />
      <path
        d="M70 103 C52 94 42 82 41 68 C40 54 50 44 61 44"
        stroke="#f0d6a8"
        strokeWidth="3.2"
        opacity="0.65"
      />
      {/* twigs & thorns on left horn */}
      <path d="M44 86 C34 82 28 76 24 66 M36 62 C28 58 24 50 24 42" stroke={INK} strokeWidth="6" />
      <path d="M44 86 C34 82 28 76 24 66 M36 62 C28 58 24 50 24 42" stroke="#a8774c" strokeWidth="2.6" />
      <path d="M30 70 L22 68 L29 76 Z M48 46 L44 37 L54 42 Z M64 35 L66 26 L70 37 Z" fill="#d8b784" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M34 66 C30 60 32 52 38 48" stroke="#6b4a30" strokeWidth="2.4" opacity="0.6" />
    </g>
    <Leaf x={25} y={62} r={-58} s={0.75} fill="#9fcd74" />
    <Leaf x={25} y={42} r={-20} s={0.62} fill="#b9dc7f" />
    <Blossom x={38} y={50} s={0.72} petal="#f4a7b9" />

    {/* near-side great briar horn */}
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path
        d="M104 106 C132 88 148 62 142 38 C135 14 102 10 89 29 C79 44 89 62 104 58 C113 55 114 45 106 41"
        stroke={INK}
        strokeWidth="27"
      />
      <path
        d="M104 106 C132 88 148 62 142 38 C135 14 102 10 89 29 C79 44 89 62 104 58 C113 55 114 45 106 41"
        stroke="url(#bramblehorn-horn)"
        strokeWidth="18"
      />
      <path
        d="M111 98 C132 82 141 60 136 41 C130 23 108 18 97 29"
        stroke="#f3dcb2"
        strokeWidth="4"
        opacity="0.7"
      />
      <path d="M128 76 C130 86 128 94 122 102 M128 44 C138 46 148 42 156 34 M120 20 C118 10 122 4 130 2" stroke={INK} strokeWidth="6.4" />
      <path d="M128 76 C130 86 128 94 122 102 M128 44 C138 46 148 42 156 34 M120 20 C118 10 122 4 130 2" stroke="#a8774c" strokeWidth="2.8" />
      {/* ring grooves */}
      <path d="M118 84 C127 84 132 78 132 70 M138 52 C140 45 137 37 130 32 M118 24 C112 28 104 31 98 30" stroke="#6b4a30" strokeWidth="2.4" opacity="0.65" />
      {/* briar thorns */}
      <path d="M144 62 L154 58 L146 70 Z M136 24 L143 15 L130 18 Z M92 44 L82 40 L90 52 Z M108 96 L114 87 L116 99 Z M154 36 L162 42 L150 44 Z" fill="#d8b784" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
    </g>
    <Leaf x={156} y={32} r={38} s={0.8} fill="#a9d278" />
    <Leaf x={134} y={6} r={-14} s={0.68} fill="#c1e28e" />
    <Blossom x={150} y={48} s={0.86} petal="#f4a7b9" />
    <Blossom x={118} y={16} s={0.64} petal="#ffe1ae" center="#f08a5a" />
    <Blossom x={86} y={38} s={0.7} petal="#f4a7b9" />

    {/* front legs (near foreleg lifted in a pawing step) */}
    <g stroke={INK} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
      <g transform="rotate(28 88 166)">
        <path d="M82 164 C78 180 78 194 80 206 L98 206 C98 194 100 182 102 168 Z" fill="url(#bramblehorn-bark)" />
        <path d="M80 202 L99 202 L99 213 L77 213 C73 213 73 206 80 202 Z" fill="#2d2520" />
        <path d="M89 203 L89 212" stroke="#6b5443" strokeWidth="2.2" strokeLinecap="round" />
      </g>
      <path d="M126 168 C124 182 126 196 128 207 L147 207 C146 196 144 182 144 168 Z" fill="url(#bramblehorn-bark)" />
      <path d="M127 203 L147 203 L148 214 L127 214 C123 214 123 207 127 203 Z" fill="#2d2520" />
    </g>
    <path d="M137 204 L137 213" stroke="#6b5443" strokeWidth="2.2" strokeLinecap="round" />
    {/* leg tufts */}
    <g fill="url(#bramblehorn-moss)" stroke={INK} strokeWidth="3.6">
      <circle cx="86" cy="180" r="8" />
      <circle cx="94" cy="188" r="6.5" />
      <circle cx="140" cy="182" r="8" />
      <circle cx="134" cy="190" r="6" />
    </g>

    {/* head */}
    <g transform="rotate(-7 96 140)">
      {/* ear behind horn */}
      <path
        d="M102 120 C114 118 124 122 130 130 C120 138 108 138 99 132 Z"
        fill="url(#bramblehorn-face)"
        stroke={INK}
        strokeWidth="4.6"
        strokeLinejoin="round"
      />
      <path d="M106 125 C113 125 118 127 122 130" fill="none" stroke="#f0cfa0" strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />
      {/* jaw / cheek */}
      <path
        d="M66 116 C76 99 106 100 114 119 C119 133 111 148 96 156 C88 168 69 177 54 172 C42 168 38 156 46 146 C46 134 54 123 66 116 Z"
        fill="url(#bramblehorn-face)"
        stroke={INK}
        strokeWidth="5.2"
        strokeLinejoin="round"
      />
      {/* lighter muzzle */}
      <path
        d="M46 148 C56 140 76 140 88 148 C94 152 92 162 82 167 C68 174 52 172 45 164 C41 158 42 152 46 148 Z"
        fill="#e2bd8c"
        stroke={INK}
        strokeWidth="4"
        strokeLinejoin="round"
      />
      {/* nose */}
      <path d="M45 157 C48 150 62 150 66 156 C66 164 56 168 49 166 C45 164 44 160 45 157 Z" fill="#3a2a24" stroke={INK} strokeWidth="3.2" />
      <ellipse cx="52" cy="157" rx="2.4" ry="1.6" fill="#f5dcb8" opacity="0.7" />
      {/* mouth & chin */}
      <path d="M64 164 C70 168 76 168 82 164 M60 171 C67 176 78 175 86 168" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <circle cx="78" cy="176" r="3.4" fill="#86ad5c" stroke={INK} strokeWidth="2.2" />
      {/* cheek fluff */}
      <path d="M94 134 C102 138 108 144 106 152 C100 150 94 150 90 154 Z" fill="url(#bramblehorn-wool)" stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
      {/* forehead wool tuft */}
      <g fill="url(#bramblehorn-wool)" stroke={INK} strokeWidth="4">
        <circle cx="84" cy="112" r="10" />
        <circle cx="96" cy="114" r="9" />
        <circle cx="74" cy="118" r="7.5" />
      </g>
      {/* eye */}
      <circle cx="78" cy="133" r="12" fill="#c9ef8e" opacity="0.16" />
      <ellipse cx="78" cy="133" rx="10" ry="8" fill="#2a1c18" stroke={INK} strokeWidth="3.4" />
      <ellipse cx="79" cy="133" rx="6.5" ry="5.2" fill="url(#bramblehorn-eye)" />
      <ellipse cx="79" cy="133" rx="2" ry="4.6" fill="#2a1c18" />
      <circle cx="76.5" cy="130.5" r="1.8" fill="#fffbe8" />
      <path d="M68 124 C74 120 82 121 88 126" fill="none" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
      {/* brow leaf */}
      <Leaf x={91} y={122} r={30} s={0.55} fill="#a9d278" />
      {/* grass tell: sprig tucked behind the ear & drifting petals */}
      <g fill="none" strokeLinecap="round">
        <path d="M110 132 C116 124 122 118 130 114" stroke={INK} strokeWidth="4" />
        <path d="M110 132 C116 124 122 118 130 114" stroke="#8fc77a" strokeWidth="1.8" />
      </g>
      <Leaf x={132} y={112} r={-34} s={0.46} fill="#c9ef8e" />
      <Leaf x={117} y={120} r={22} s={0.36} fill="#9fcd74" />
      <circle cx="112" cy="150" r="1.7" fill="#f7d3dc" opacity="0.85" />
      <circle cx="121" cy="142" r="1.3" fill="#ffe9a8" opacity="0.8" />
    </g>

    {/* ground grass tufts */}
    <g fill="#6f9f56" stroke={INK} strokeWidth="2.6" strokeLinejoin="round">
      <path d="M40 216 C40 208 44 204 48 200 C48 208 50 212 52 216 Z" />
      <path d="M194 216 C194 207 198 203 202 200 C202 208 204 213 206 216 Z" />
      <path d="M182 217 C184 212 186 210 190 208 C190 212 190 215 191 217 Z" />
    </g>
    <Shroom x={36} y={209} s={0.62} cap="#f4a7b9" />
    <Shroom x={205} y={203} s={0.55} cap="#ffd58a" glow="#ffe9b8" />
  </svg>
);

/* ------------------------------ STORMTALON ----------------------------- */
const Stormtalon: FC<MonsterArtProps> = ({ className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid meet">
    <defs>
      <radialGradient id="stormtalon-aura" cx="50%" cy="50%" r="50%">
        <stop offset="0" stopColor="#ffe27a" stopOpacity="0.28" />
        <stop offset="0.55" stopColor="#7fc8ff" stopOpacity="0.12" />
        <stop offset="1" stopColor="#7fc8ff" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="stormtalon-wing" x1="0.1" y1="0" x2="0.8" y2="1">
        <stop offset="0" stopColor="#5d6f9d" />
        <stop offset="0.5" stopColor="#34446d" />
        <stop offset="1" stopColor="#1a2442" />
      </linearGradient>
      <linearGradient id="stormtalon-wing-light" x1="0" y1="0" x2="0.6" y2="1">
        <stop offset="0" stopColor="#8d9ec8" />
        <stop offset="0.6" stopColor="#566998" />
        <stop offset="1" stopColor="#2c3a62" />
      </linearGradient>
      <linearGradient id="stormtalon-feather" x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0" stopColor="#6c7eac" />
        <stop offset="0.55" stopColor="#3a4b78" />
        <stop offset="1" stopColor="#1b2644" />
      </linearGradient>
      <linearGradient id="stormtalon-body" x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0" stopColor="#546591" />
        <stop offset="0.55" stopColor="#2e3d66" />
        <stop offset="1" stopColor="#17213c" />
      </linearGradient>
      <linearGradient id="stormtalon-gold" x1="0.1" y1="0" x2="0.8" y2="1">
        <stop offset="0" stopColor="#fff2a6" />
        <stop offset="0.42" stopColor="#ffd055" />
        <stop offset="1" stopColor="#e68d22" />
      </linearGradient>
      <linearGradient id="stormtalon-beak" x1="0" y1="0" x2="0.7" y2="1">
        <stop offset="0" stopColor="#ffe88e" />
        <stop offset="0.55" stopColor="#f7b637" />
        <stop offset="1" stopColor="#c76a1c" />
      </linearGradient>
      <linearGradient id="stormtalon-crest" x1="0" y1="1" x2="0.4" y2="0">
        <stop offset="0" stopColor="#34446d" />
        <stop offset="0.55" stopColor="#4d6090" />
        <stop offset="1" stopColor="#ffd055" />
      </linearGradient>
      <radialGradient id="stormtalon-eye" cx="45%" cy="40%" r="60%">
        <stop offset="0" stopColor="#fffde0" />
        <stop offset="0.5" stopColor="#ffe26a" />
        <stop offset="1" stopColor="#f08a22" />
      </radialGradient>
    </defs>

    <ellipse cx="120" cy="219" rx="64" ry="10" fill="#081c17" opacity="0.24" />
    <ellipse cx="120" cy="136" rx="116" ry="106" fill="url(#stormtalon-aura)" />

    {/* storm arcs behind */}
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 132 L26 120 L21 110 L34 102" stroke={INK} strokeWidth="6" />
      <path d="M14 132 L26 120 L21 110 L34 102" stroke="#ffe06a" strokeWidth="2.6" />
      <path d="M226 140 L214 128 L220 117 L208 108" stroke={INK} strokeWidth="6" />
      <path d="M226 140 L214 128 L220 117 L208 108" stroke="#ffe06a" strokeWidth="2.6" />
      <path d="M20 38 L30 46 L26 54 L38 58" stroke={INK} strokeWidth="5" />
      <path d="M20 38 L30 46 L26 54 L38 58" stroke="#a6e1ff" strokeWidth="2.2" />
      <path d="M216 34 L206 42 L212 50 L202 56" stroke={INK} strokeWidth="5" />
      <path d="M216 34 L206 42 L212 50 L202 56" stroke="#a6e1ff" strokeWidth="2.2" />
    </g>

    {/* tail fan */}
    <g stroke={INK} strokeWidth="4.6" strokeLinejoin="round">
      <path d="M112 170 C102 186 91 198 82 206 C94 206 108 198 118 180 Z" fill="url(#stormtalon-feather)" />
      <path d="M116 176 C111 192 104 208 98 216 C110 214 120 202 124 182 Z" fill="url(#stormtalon-feather)" />
      <path d="M124 176 C129 192 136 208 142 216 C130 214 120 202 116 182 Z" fill="url(#stormtalon-feather)" />
      <path d="M128 170 C138 186 149 198 158 206 C146 206 132 198 122 180 Z" fill="url(#stormtalon-feather)" />
    </g>
    <path d="M90 200 C102 192 112 184 118 174 M106 208 C114 198 120 188 122 180 M134 208 C126 198 120 188 118 180 M150 200 C138 192 128 184 122 174" fill="none" stroke="#ffe06a" strokeWidth="2.6" strokeLinecap="round" opacity="0.8" />

    {/* left wing + mirrored right wing (banked: left low, right high) */}
    <g transform="rotate(-5 120 112)">
      <path
        d="M108 106 C92 88 66 62 36 44 C24 38 16 46 22 58 C16 66 20 78 28 84 C24 94 30 104 40 108 C38 118 46 128 56 130 C56 140 66 146 76 140 C86 138 98 124 108 114 Z"
        fill="url(#stormtalon-wing)"
        stroke={INK}
        strokeWidth="5.4"
        strokeLinejoin="round"
      />
      {/* cloud shoulder scallops */}
      <g fill="url(#stormtalon-wing-light)" stroke={INK} strokeWidth="4.2">
        <circle cx="48" cy="64" r="13" />
        <circle cx="66" cy="64" r="14" />
        <circle cx="82" cy="78" r="13" />
        <circle cx="94" cy="94" r="12" />
      </g>
      <path d="M40 58 C46 51 56 52 60 58 M62 57 C68 52 76 56 78 64 M80 72 C86 68 92 72 93 79 M92 88 C97 84 103 88 103 94" fill="none" stroke="#d5e3ff" strokeWidth="2.4" strokeLinecap="round" opacity="0.55" />
      {/* feather blades */}
      <g stroke={INK} strokeWidth="4.4" strokeLinejoin="round">
        <path d="M42 96 C34 110 26 122 20 134 C34 132 48 120 56 104 Z" fill="url(#stormtalon-feather)" />
        <path d="M58 108 C50 124 42 140 36 152 C50 148 64 136 72 118 Z" fill="url(#stormtalon-feather)" />
        <path d="M74 114 C68 130 62 146 56 158 C70 152 84 138 90 122 Z" fill="url(#stormtalon-feather)" />
        <path d="M92 116 C88 128 84 140 80 150 C92 142 102 130 106 120 Z" fill="url(#stormtalon-feather)" />
      </g>
      <path d="M49 101 C43 111 37 120 32 127 M65 112 C59 124 53 136 48 143 M81 118 C77 129 72 140 67 148 M96 120 C93 128 90 135 87 141" fill="none" stroke="#ffe06a" strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />
      <path d="M96 102 C84 96 72 86 62 78" fill="none" stroke="#ffe06a" strokeWidth="3.4" strokeLinecap="round" opacity="0.85" />
      <g fill="none" stroke="#e6eeff" strokeWidth="2" strokeLinecap="round" opacity="0.32">
        <path d="M52 72 C56 77 58 83 57 89" />
        <path d="M68 76 C72 81 74 87 73 93" />
        <path d="M44 96 C48 102 50 108 49 114" />
      </g>
    </g>
    <g transform="translate(240 -6) scale(-1 1) rotate(6 120 108)">
      <path
        d="M108 106 C92 88 66 62 36 44 C24 38 16 46 22 58 C16 66 20 78 28 84 C24 94 30 104 40 108 C38 118 46 128 56 130 C56 140 66 146 76 140 C86 138 98 124 108 114 Z"
        fill="url(#stormtalon-wing)"
        stroke={INK}
        strokeWidth="5.4"
        strokeLinejoin="round"
      />
      <g fill="url(#stormtalon-wing-light)" stroke={INK} strokeWidth="4.2">
        <circle cx="48" cy="64" r="13" />
        <circle cx="66" cy="64" r="14" />
        <circle cx="82" cy="78" r="13" />
        <circle cx="94" cy="94" r="12" />
      </g>
      <path d="M40 58 C46 51 56 52 60 58 M62 57 C68 52 76 56 78 64 M80 72 C86 68 92 72 93 79 M92 88 C97 84 103 88 103 94" fill="none" stroke="#d5e3ff" strokeWidth="2.4" strokeLinecap="round" opacity="0.55" />
      <g stroke={INK} strokeWidth="4.4" strokeLinejoin="round">
        <path d="M42 96 C34 110 26 122 20 134 C34 132 48 120 56 104 Z" fill="url(#stormtalon-feather)" />
        <path d="M58 108 C50 124 42 140 36 152 C50 148 64 136 72 118 Z" fill="url(#stormtalon-feather)" />
        <path d="M74 114 C68 130 62 146 56 158 C70 152 84 138 90 122 Z" fill="url(#stormtalon-feather)" />
        <path d="M92 116 C88 128 84 140 80 150 C92 142 102 130 106 120 Z" fill="url(#stormtalon-feather)" />
      </g>
      <path d="M49 101 C43 111 37 120 32 127 M65 112 C59 124 53 136 48 143 M81 118 C77 129 72 140 67 148 M96 120 C93 128 90 135 87 141" fill="none" stroke="#ffe06a" strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />
      <path d="M96 102 C84 96 72 86 62 78" fill="none" stroke="#ffe06a" strokeWidth="3.4" strokeLinecap="round" opacity="0.85" />
      <g fill="none" stroke="#e6eeff" strokeWidth="2" strokeLinecap="round" opacity="0.32">
        <path d="M52 72 C56 77 58 83 57 89" />
        <path d="M68 76 C72 81 74 87 73 93" />
        <path d="M44 96 C48 102 50 108 49 114" />
      </g>
    </g>

    {/* torso */}
    <path d="M120 106 C100 108 88 126 90 152 C92 174 104 188 120 190 C136 188 148 174 150 152 C152 126 140 108 120 106 Z" fill="url(#stormtalon-body)" stroke={INK} strokeWidth="5.4" strokeLinejoin="round" />
    {/* lower-body shadow, rim light & feather texture */}
    <path d="M94 150 C96 170 106 184 120 188 C136 184 146 170 148 150 C142 170 134 178 120 181 C106 178 98 170 94 150 Z" fill="#0b1f19" opacity="0.2" />
    {/* golden chest feathers */}
    <path d="M120 120 C108 122 101 134 102 150 C103 166 110 177 120 180 C130 177 137 166 138 150 C139 134 132 122 120 120 Z" fill="url(#stormtalon-gold)" stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
    <g fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" opacity="0.72">
      <path d="M108 134 C113 140 127 140 132 134 M105 146 C112 153 128 153 135 146 M107 158 C113 164 127 164 133 158 M112 169 C116 173 124 173 128 169" />
    </g>
    <path d="M112 130 C116 134 124 134 128 130 M109 142 C115 147 125 147 131 142" fill="none" stroke="#fff6cc" strokeWidth="2.2" strokeLinecap="round" opacity="0.8" />
    {/* flank feathers */}
    <path d="M92 140 C88 148 88 158 92 166 M148 140 C152 148 152 158 148 166" fill="none" stroke="#7b8fbe" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
    <g fill="none" stroke="#c9d6f7" strokeWidth="2" strokeLinecap="round" opacity="0.3">
      <path d="M96 132 C99 136 101 141 101 146" />
      <path d="M144 132 C141 136 139 141 139 146" />
    </g>
    <Leaf x={98} y={176} r={42} s={0.72} fill="#3f5282" />
    <Leaf x={142} y={176} r={-42} s={0.72} fill="#3f5282" />

    {/* legs & lightning talons */}
    <g stroke={INK} strokeLinejoin="round" strokeLinecap="round">
      <path d="M113 174 C109 180 104 186 100 190 L94 186 L100 198 L92 208 L106 204 L110 196 L118 184 Z" fill="url(#stormtalon-gold)" strokeWidth="4.6" />
      <path d="M127 174 C131 180 136 186 140 190 L146 186 L140 198 L148 208 L134 204 L130 196 L122 184 Z" fill="url(#stormtalon-gold)" strokeWidth="4.6" />
      <path d="M102 190 L110 186 M138 190 L130 186" fill="none" strokeWidth="3.2" />
    </g>
    <path d="M104 182 C106 178 110 176 114 174 M136 182 C134 178 130 176 126 174" fill="none" stroke="#fff4bd" strokeWidth="2.4" strokeLinecap="round" opacity="0.75" />
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M62 202 L72 194 L68 184 L80 178" stroke={INK} strokeWidth="5" />
      <path d="M62 202 L72 194 L68 184 L80 178" stroke="#ffe06a" strokeWidth="2.4" />
      <path d="M178 202 L168 194 L172 184 L160 178" stroke={INK} strokeWidth="5" />
      <path d="M178 202 L168 194 L172 184 L160 178" stroke="#ffe06a" strokeWidth="2.4" />
    </g>

    {/* head */}
    <g>
      {/* spiky storm crest */}
      <g stroke={INK} strokeWidth="4.6" strokeLinejoin="round">
        <path d="M104 80 C96 68 89 56 84 44 C95 50 105 60 112 72 Z" fill="url(#stormtalon-crest)" />
        <path d="M112 74 C108 60 108 46 110 34 C118 44 124 58 124 72 Z" fill="url(#stormtalon-crest)" />
        <path d="M126 74 C130 60 137 48 145 38 C144 51 141 64 135 78 Z" fill="url(#stormtalon-crest)" />
        <path d="M138 82 C146 72 155 66 164 62 C160 73 153 83 144 90 Z" fill="url(#stormtalon-crest)" />
      </g>
      <path d="M92 48 C98 54 104 62 108 70 M112 44 C115 52 117 60 118 68 M139 48 C138 58 135 66 132 73" fill="none" stroke="#ffe06a" strokeWidth="2.6" strokeLinecap="round" opacity="0.85" />
      {/* head base */}
      <path d="M95 82 C97 64 110 58 122 60 C136 62 146 74 144 90 C142 106 132 114 120 114 C106 114 94 102 95 82 Z" fill="url(#stormtalon-wing-light)" stroke={INK} strokeWidth="5.2" strokeLinejoin="round" />
      <path d="M100 76 C104 68 112 64 121 63 C113 67 106 72 103 80 Z" fill="#fff6dc" opacity="0.26" />
      {/* dark mask band */}
      <path d="M98 82 C106 75 114 75 120 79 C127 75 135 76 142 83 L138 95 C131 90 126 89 120 92 C114 89 108 90 101 95 Z" fill="#1d2a4a" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
      {/* golden cheek discs */}
      <path d="M96 86 C102 82 109 84 111 92 C109 100 102 104 96 100 C92 96 92 90 96 86 Z" fill="url(#stormtalon-gold)" stroke={INK} strokeWidth="3.4" />
      <path d="M144 86 C138 82 131 84 129 92 C131 100 138 104 144 100 C148 96 148 90 144 86 Z" fill="url(#stormtalon-gold)" stroke={INK} strokeWidth="3.4" />
      {/* eyes */}
      <ellipse cx="104" cy="91" rx="5.2" ry="5.6" fill="#182238" stroke={INK} strokeWidth="2.6" />
      <ellipse cx="104" cy="91" rx="3.6" ry="4.2" fill="url(#stormtalon-eye)" />
      <ellipse cx="104.5" cy="91" rx="1.2" ry="3.2" fill="#182238" />
      <circle cx="102.8" cy="89" r="1.2" fill="#fffbe8" />
      <ellipse cx="136" cy="91" rx="5.2" ry="5.6" fill="#182238" stroke={INK} strokeWidth="2.6" />
      <ellipse cx="136" cy="91" rx="3.6" ry="4.2" fill="url(#stormtalon-eye)" />
      <ellipse cx="135.5" cy="91" rx="1.2" ry="3.2" fill="#182238" />
      <circle cx="133.8" cy="89" r="1.2" fill="#fffbe8" />
      {/* angry golden brows */}
      <path d="M96 81 L111 87 M144 81 L129 87" fill="none" stroke="#ffe06a" strokeWidth="4.2" strokeLinecap="round" />
      <path d="M96 81 L111 87 M144 81 L129 87" fill="none" stroke={INK} strokeWidth="1.4" strokeLinecap="round" opacity="0.55" />
      {/* hooked beak */}
      <path d="M111 94 C116 91 124 91 129 94 C131 100 128 108 124 115 C121 121 116 121 114 114 C110 108 108 100 111 94 Z" fill="url(#stormtalon-beak)" stroke={INK} strokeWidth="4.4" strokeLinejoin="round" />
      <path d="M112 99 C116 97 123 97 127 99" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <path d="M115 104 C114 108 115 112 117 115" fill="none" stroke="#fff3bd" strokeWidth="2.4" strokeLinecap="round" opacity="0.85" />
      <circle cx="116" cy="96" r="1.3" fill={INK} opacity="0.7" />
      {/* forehead spark gem */}
      <path d="M120 68 L124 76 L120 84 L116 76 Z" fill="#ffe06a" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M120 71 L120 81" stroke="#fffbe8" strokeWidth="1.6" strokeLinecap="round" />
      {/* electric tell: spark arcs crackling off the cheeks */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M88 88 L80 82 L84 75 L75 68" stroke={INK} strokeWidth="5.2" />
        <path d="M88 88 L80 82 L84 75 L75 68" stroke="#ffe06a" strokeWidth="2.4" />
        <path d="M152 88 L160 82 L156 75 L165 68" stroke={INK} strokeWidth="5.2" />
        <path d="M152 88 L160 82 L156 75 L165 68" stroke="#ffe06a" strokeWidth="2.4" />
      </g>
    </g>

    {/* foreground cloud wisps & sparks */}
    <g fill="#8fa2ce" stroke={INK} strokeWidth="3.6" opacity="0.9">
      <path d="M22 216 C22 208 30 204 37 207 C40 199 52 198 56 207 C64 205 70 212 67 218 L25 218 C22 218 21 217 22 216 Z" />
      <path d="M184 218 C182 210 189 204 197 206 C201 197 214 198 216 208 C223 208 226 214 222 219 L187 219 Z" />
    </g>
    <Spark x={46} y={190} s={0.85} fill="#ffe06a" opacity={0.9} />
    <Spark x={190} y={172} s={0.75} fill="#ffe06a" opacity={0.9} />
    <Spark x={34} y={80} s={0.7} fill="#fff3bd" opacity={0.85} />
    <Spark x={208} y={72} s={0.65} fill="#fff3bd" opacity={0.85} />
    <circle cx="58" cy="184" r="2.2" fill="#ffe06a" opacity="0.8" />
    <circle cx="182" cy="190" r="2" fill="#ffe06a" opacity="0.8" />
  </svg>
);

/* ------------------------------- GLOOMSTAG ------------------------------ */
const Gloomstag: FC<MonsterArtProps> = ({ className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid meet">
    <defs>
      <radialGradient id="gloomstag-aura" cx="50%" cy="50%" r="50%">
        <stop offset="0" stopColor="#9ff2d4" stopOpacity="0.36" />
        <stop offset="0.55" stopColor="#4cc4a2" stopOpacity="0.16" />
        <stop offset="1" stopColor="#4cc4a2" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="gloomstag-halo" cx="50%" cy="45%" r="55%">
        <stop offset="0" stopColor="#fff2b0" stopOpacity="0.26" />
        <stop offset="0.6" stopColor="#8ff5d0" stopOpacity="0.1" />
        <stop offset="1" stopColor="#8ff5d0" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="gloomstag-antler" x1="0" y1="1" x2="0.4" y2="0">
        <stop offset="0" stopColor="#7a6b4c" />
        <stop offset="0.45" stopColor="#b9a57a" />
        <stop offset="1" stopColor="#ecdcae" />
      </linearGradient>
      <linearGradient id="gloomstag-body" x1="0.15" y1="0" x2="0.8" y2="1">
        <stop offset="0" stopColor="#3c7663" />
        <stop offset="0.5" stopColor="#1e4c43" />
        <stop offset="1" stopColor="#0c2928" />
      </linearGradient>
      <linearGradient id="gloomstag-body-dark" x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0" stopColor="#2b5b50" />
        <stop offset="1" stopColor="#092220" />
      </linearGradient>
      <linearGradient id="gloomstag-face" x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0" stopColor="#6fa389" />
        <stop offset="0.55" stopColor="#35685a" />
        <stop offset="1" stopColor="#173c37" />
      </linearGradient>
      <linearGradient id="gloomstag-moss" x1="0" y1="0" x2="0.25" y2="1">
        <stop offset="0" stopColor="#b7e38a" />
        <stop offset="0.55" stopColor="#76ad63" />
        <stop offset="1" stopColor="#3f7250" />
      </linearGradient>
      <linearGradient id="gloomstag-leg" x1="0" y1="0" x2="1" y2="0.6">
        <stop offset="0" stopColor="#2e6054" />
        <stop offset="1" stopColor="#102e2d" />
      </linearGradient>
      <radialGradient id="gloomstag-eye" cx="45%" cy="40%" r="65%">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="0.45" stopColor="#d8fff0" />
        <stop offset="1" stopColor="#4fe0b4" />
      </radialGradient>
      <linearGradient id="gloomstag-rune" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#f6ffe0" />
        <stop offset="0.5" stopColor="#9ff2d4" />
        <stop offset="1" stopColor="#3bbf9d" />
      </linearGradient>
    </defs>

    <ellipse cx="120" cy="219" rx="98" ry="13" fill="#061714" opacity="0.3" />
    <ellipse cx="120" cy="118" rx="122" ry="118" fill="url(#gloomstag-aura)" />
    <ellipse cx="120" cy="82" rx="92" ry="76" fill="url(#gloomstag-halo)" />
    {/* faint crown rings behind antlers */}
    <g fill="none" stroke="#c8ffe9" strokeLinecap="round">
      <circle cx="120" cy="82" r="72" strokeWidth="1.6" opacity="0.24" strokeDasharray="2 9" />
      <circle cx="120" cy="82" r="56" strokeWidth="1.4" opacity="0.18" strokeDasharray="1 7" />
      <path d="M40 68 C48 44 68 24 92 14 M200 68 C192 44 172 24 148 14" strokeWidth="2.2" opacity="0.22" />
    </g>

    {/* ------------------------------------------------ crown antlers (tilted as if turning its head) */}
    <g transform="rotate(3.2 120 112)">
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      {/* left beam & tines: ink underlay */}
      <g stroke={INK}>
        <path d="M111 110 C104 94 92 78 82 62 C74 48 68 34 60 22" strokeWidth="12" />
        <path d="M93 79 C79 75 63 69 49 59 C41 53 33 45 24 35" strokeWidth="9.6" />
        <path d="M82 62 C72 54 60 46 48 36 C42 30 36 22 31 13" strokeWidth="9" />
        <path d="M74 46 C66 36 60 26 55 13" strokeWidth="8" />
        <path d="M61 23 C55 18 48 15 41 11" strokeWidth="7" />
        <path d="M71 53 C79 42 86 30 88 15" strokeWidth="8" />
        <path d="M85 68 C90 56 96 44 102 32" strokeWidth="7.4" />
        <path d="M98 86 C100 72 105 58 113 45" strokeWidth="7.4" />
        <path d="M93 79 C90 70 86 62 82 56" strokeWidth="6" />
        <path d="M142 86 C144 74 140 61 132 50" strokeWidth="7" />
        <path d="M49 59 C44 62 39 66 36 72" strokeWidth="6" />
      </g>
      {/* right beam & tines: ink underlay */}
      <g stroke={INK}>
        <path d="M129 110 C136 94 148 78 158 62 C166 48 172 34 180 22" strokeWidth="12" />
        <path d="M147 79 C161 75 177 69 191 59 C199 53 207 45 216 35" strokeWidth="9.6" />
        <path d="M158 62 C168 54 180 46 192 36 C198 30 204 22 209 13" strokeWidth="9" />
        <path d="M166 46 C174 36 180 26 185 13" strokeWidth="8" />
        <path d="M179 23 C185 18 192 15 199 11" strokeWidth="7" />
        <path d="M169 53 C161 42 154 30 152 15" strokeWidth="8" />
        <path d="M155 68 C150 56 144 44 138 32" strokeWidth="7.4" />
        <path d="M142 86 C140 72 135 58 127 45" strokeWidth="7.4" />
        <path d="M147 79 C150 70 154 62 158 56" strokeWidth="6" />
        <path d="M191 59 C196 62 201 66 204 72" strokeWidth="6" />
      </g>
      {/* antler inner wood (left) */}
      <g stroke="url(#gloomstag-antler)">
        <path d="M111 110 C104 94 92 78 82 62 C74 48 68 34 60 22" strokeWidth="6.6" />
        <path d="M93 79 C79 75 63 69 49 59 C41 53 33 45 24 35" strokeWidth="5" />
        <path d="M82 62 C72 54 60 46 48 36 C42 30 36 22 31 13" strokeWidth="4.6" />
        <path d="M74 46 C66 36 60 26 55 13" strokeWidth="3.8" />
        <path d="M61 23 C55 18 48 15 41 11" strokeWidth="3.2" />
        <path d="M71 53 C79 42 86 30 88 15" strokeWidth="3.8" />
        <path d="M85 68 C90 56 96 44 102 32" strokeWidth="3.4" />
        <path d="M98 86 C100 72 105 58 113 45" strokeWidth="3.4" />
        <path d="M93 79 C90 70 86 62 82 56" strokeWidth="2.8" />
        <path d="M142 86 C144 74 140 61 132 50" strokeWidth="3.2" />
        <path d="M49 59 C44 62 39 66 36 72" strokeWidth="2.8" />
      </g>
      {/* antler inner wood (right) */}
      <g stroke="url(#gloomstag-antler)">
        <path d="M129 110 C136 94 148 78 158 62 C166 48 172 34 180 22" strokeWidth="6.6" />
        <path d="M147 79 C161 75 177 69 191 59 C199 53 207 45 216 35" strokeWidth="5" />
        <path d="M158 62 C168 54 180 46 192 36 C198 30 204 22 209 13" strokeWidth="4.6" />
        <path d="M166 46 C174 36 180 26 185 13" strokeWidth="3.8" />
        <path d="M179 23 C185 18 192 15 199 11" strokeWidth="3.2" />
        <path d="M169 53 C161 42 154 30 152 15" strokeWidth="3.8" />
        <path d="M155 68 C150 56 144 44 138 32" strokeWidth="3.4" />
        <path d="M142 86 C140 72 135 58 127 45" strokeWidth="3.4" />
        <path d="M147 79 C150 70 154 62 158 56" strokeWidth="2.8" />
        <path d="M191 59 C196 62 201 66 204 72" strokeWidth="2.8" />
      </g>
      {/* pale edge highlights on antlers */}
      <g stroke="#fff3cd" opacity="0.62">
        <path d="M108 104 C101 90 91 78 83 65" strokeWidth="2" />
        <path d="M89 77 C76 73 62 67 50 58" strokeWidth="1.8" />
        <path d="M80 59 C70 51 60 44 50 35" strokeWidth="1.8" />
        <path d="M132 104 C139 90 149 78 157 65" strokeWidth="2" />
        <path d="M151 77 C164 73 178 67 190 58" strokeWidth="1.8" />
        <path d="M160 59 C170 51 180 44 190 35" strokeWidth="1.8" />
      </g>
      {/* woven crown arch between the antlers */}
      <path d="M88 17 C98 30 104 38 120 40 C136 38 142 30 152 17" stroke={INK} strokeWidth="7.4" />
      <path d="M88 17 C98 30 104 38 120 40 C136 38 142 30 152 17" stroke="#ffe9a8" strokeWidth="3.2" />
      <path d="M94 22 C102 32 110 36 120 37 C130 36 138 32 146 22" stroke="#fffbe8" strokeWidth="1.4" opacity="0.8" />
      <path d="M120 40 L120 52 M120 44 C114 44 110 40 108 36 M120 44 C126 44 130 40 132 36" stroke={INK} strokeWidth="5.6" />
      <path d="M120 40 L120 52 M120 44 C114 44 110 40 108 36 M120 44 C126 44 130 40 132 36" stroke="#ffe9a8" strokeWidth="2.4" />
      {/* dangling moss from antlers */}
      <g stroke={INK} strokeWidth="5.4">
        <path d="M72 54 C68 66 74 74 70 86" />
        <path d="M50 68 C48 78 52 84 48 92" />
        <path d="M158 50 C160 62 156 70 162 80" />
        <path d="M194 66 C198 76 194 84 200 92" />
        <path d="M112 46 C108 54 112 60 108 68" />
      </g>
      <g stroke="#8fc77a" strokeWidth="2.4">
        <path d="M72 54 C68 66 74 74 70 86" />
        <path d="M50 68 C48 78 52 84 48 92" />
        <path d="M158 50 C160 62 156 70 162 80" />
        <path d="M194 66 C198 76 194 84 200 92" />
        <path d="M112 46 C108 54 112 60 108 68" />
      </g>
    </g>
    {/* fireflies woven through the crown */}
    <Firefly x={34} y={26} s={0.85} />
    <Firefly x={62} y={78} s={0.65} color="#aef7d9" />
    <Firefly x={112} y={16} s={0.75} color="#fff2a6" />
    <Firefly x={152} y={64} s={0.6} color="#ffd3e2" />
    <Firefly x={198} y={50} s={0.8} />
    <Firefly x={224} y={92} s={0.6} color="#aef7d9" />
    <Firefly x={30} y={106} s={0.6} color="#ffd3e2" />
    {/* mushrooms & blossoms growing from the antlers */}
    <Shroom x={46} y={50} s={0.82} cap="#f29b9b" glow="#ffd0c0" />
    <Shroom x={188} y={44} s={0.76} cap="#8feadb" glow="#c8fff4" />
    <Shroom x={150} y={34} s={0.62} cap="#f29b9b" glow="#ffd0c0" />
    <Shroom x={90} y={44} s={0.58} cap="#ffe19a" glow="#fff2c4" />
    <Shroom x={204} y={64} s={0.52} cap="#f29b9b" glow="#ffd0c0" />
    <Blossom x={76} y={66} s={0.78} petal="#f7b3c4" />
    <Blossom x={166} y={60} s={0.72} petal="#fff0b8" center="#f2a25a" />
    <Blossom x={134} y={46} s={0.6} petal="#f7b3c4" />
    <Blossom x={108} y={70} s={0.58} petal="#c8fff0" center="#ffe9a8" />
    <Leaf x={62} y={38} r={-44} s={0.74} fill="#a9d985" />
    <Leaf x={178} y={32} r={38} s={0.72} fill="#a9d985" />
    <Leaf x={138} y={54} r={-20} s={0.6} fill="#c2e79a" />
    <Leaf x={96} y={62} r={24} s={0.62} fill="#8fc77a" />
    </g>

    {/* ------------------------------------------------ body & legs */}
    {/* far hindquarter & rear leg */}
    <path d="M152 154 C178 152 194 166 192 188 C191 198 188 206 187 214 L172 214 C176 200 176 188 168 182 Z" fill="url(#gloomstag-body-dark)" stroke={INK} strokeWidth="5.2" strokeLinejoin="round" />
    <path d="M170 208 L188 208 L189 219 L169 219 C165 219 165 212 170 208 Z" fill="#13211f" stroke={INK} strokeWidth="4.4" strokeLinejoin="round" />
    {/* main body */}
    <path d="M104 130 C128 122 158 132 170 156 C178 174 172 194 152 200 C136 206 114 204 102 194 C88 182 86 158 92 144 Z" fill="url(#gloomstag-body)" stroke={INK} strokeWidth="5.6" strokeLinejoin="round" />
    {/* body shading crescent */}
    <path d="M150 194 C164 190 172 176 172 160 C174 180 164 196 148 200 C128 206 108 200 98 188 C112 198 134 200 150 194 Z" fill="#071e1c" opacity="0.24" />
    {/* front legs */}
    <g stroke={INK} strokeWidth="5.2" strokeLinejoin="round" strokeLinecap="round">
      <path d="M98 180 C94 192 93 204 94 214 L112 214 C112 204 114 192 116 182 Z" fill="url(#gloomstag-leg)" />
      <path d="M128 184 C127 196 130 206 132 216 L151 216 C150 204 148 192 148 180 Z" fill="url(#gloomstag-leg)" />
      <path d="M92 211 L113 211 L113 221 L91 221 C87 221 87 215 92 211 Z" fill="#13211f" />
      <path d="M131 212 L152 212 L153 222 L131 222 C127 222 127 216 131 212 Z" fill="#13211f" />
    </g>
    <path d="M101 212 L101 220 M141 213 L141 221" stroke="#577a68" strokeWidth="2.2" strokeLinecap="round" />
    {/* glowing runes on legs */}
    <path d="M102 192 C104 190 106 190 108 192 M102 198 L108 198 M138 194 C140 192 142 192 144 194 M138 200 L144 200" fill="none" stroke="#9ff2d4" strokeWidth="2.4" strokeLinecap="round" opacity="0.85" />
    {/* chest shading + moss mantle */}
    <path d="M108 142 C118 136 136 136 146 144 C152 156 148 172 138 180 C130 186 116 186 106 178 C98 168 100 152 108 142 Z" fill="#3e7c66" opacity="0.5" />
    <path
      d="M96 144 C104 132 126 128 144 132 C158 136 168 144 172 156 C162 150 152 148 146 154 C138 146 126 146 120 156 C112 148 102 150 96 160 C92 154 93 148 96 144 Z"
      fill="url(#gloomstag-moss)"
      stroke={INK}
      strokeWidth="4.8"
      strokeLinejoin="round"
    />
    <path d="M108 138 C122 132 140 134 154 140" fill="none" stroke="#e2f5b8" strokeWidth="2.4" strokeLinecap="round" opacity="0.7" />
    {/* moss & bark texture strokes */}
    <g fill="none" stroke="#a9d6b6" strokeWidth="2" strokeLinecap="round" opacity="0.3">
      <path d="M104 122 C108 120 112 120 116 122" />
      <path d="M104 128 C108 126 112 126 115 128" />
      <path d="M164 168 C168 172 170 178 170 184" />
      <path d="M154 188 C158 190 162 190 166 188" />
      <path d="M110 150 C114 152 118 152 122 150" />
    </g>
    {/* hanging moss tendrils on chest */}
    <g fill="none" strokeLinecap="round">
      <path d="M108 156 C106 168 110 176 106 186" stroke={INK} strokeWidth="5.4" />
      <path d="M108 156 C106 168 110 176 106 186" stroke="#8fc77a" strokeWidth="2.4" />
      <path d="M142 154 C146 166 142 174 148 182" stroke={INK} strokeWidth="5.4" />
      <path d="M142 154 C146 166 142 174 148 182" stroke="#8fc77a" strokeWidth="2.4" />
      <path d="M158 152 C164 160 160 168 166 174" stroke={INK} strokeWidth="5.4" />
      <path d="M158 152 C164 160 160 168 166 174" stroke="#8fc77a" strokeWidth="2.4" />
    </g>
    {/* vines and glowing heart-knot on flank */}
    <g fill="none" strokeLinecap="round">
      <path d="M150 158 C160 164 162 176 156 188 C152 194 158 198 166 196" stroke={INK} strokeWidth="5.4" />
      <path d="M150 158 C160 164 162 176 156 188 C152 194 158 198 166 196" stroke="#76ad63" strokeWidth="2.6" />
      <path d="M106 170 C112 176 122 178 132 176" stroke={INK} strokeWidth="4.6" />
      <path d="M106 170 C112 176 122 178 132 176" stroke="#76ad63" strokeWidth="2.2" />
    </g>
    <Leaf x={160} y={162} r={38} s={0.78} fill="#a9d985" />
    <Leaf x={158} y={182} r={78} s={0.7} fill="#8fc77a" />
    <Leaf x={166} y={198} r={24} s={0.62} fill="#c2e79a" />
    <Leaf x={116} y={166} r={-42} s={0.64} fill="#8fc77a" />
    {/* glowing rune diamond at chest center */}
    <g>
      <circle cx="127" cy="166" r="12" fill="#9ff2d4" opacity="0.2" />
      <path d="M127 156 L134 166 L127 176 L120 166 Z" fill="url(#gloomstag-rune)" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M127 160 L127 172 M123 166 L131 166" stroke="#fffbe8" strokeWidth="1.6" strokeLinecap="round" />
    </g>
    <Shroom x={160} y={148} s={0.8} cap="#8feadb" glow="#c8fff4" />
    <Shroom x={94} y={150} s={0.68} cap="#f29b9b" glow="#ffd0c0" />
    <Blossom x={173} y={152} s={0.68} petal="#f7b3c4" />
    <Blossom x={143} y={136} s={0.6} petal="#c8fff0" center="#ffe9a8" />

    {/* ------------------------------------------------ head & face */}
    {/* long leaf ears behind head */}
    <g stroke={INK} strokeWidth="4.8" strokeLinejoin="round">
      <path d="M104 116 C92 108 80 102 66 98 C74 110 86 122 102 128 Z" fill="url(#gloomstag-body)" />
      <path d="M136 116 C148 108 160 102 174 98 C166 110 154 122 138 128 Z" fill="url(#gloomstag-body)" />
    </g>
    <path d="M98 117 C88 111 80 107 73 104 C80 112 88 119 98 123 Z" fill="#f0a9b9" opacity="0.8" />
    <path d="M142 117 C152 111 160 107 167 104 C160 112 152 119 142 123 Z" fill="#f0a9b9" opacity="0.8" />
    {/* neck */}
    <path d="M102 118 C104 132 100 144 94 156 C104 150 112 148 120 148 C128 148 136 150 146 156 C140 144 136 132 138 118 Z" fill="url(#gloomstag-body-dark)" stroke={INK} strokeWidth="5.2" strokeLinejoin="round" />
    {/* face */}
    <path d="M120 94 C104 96 95 110 98 126 C100 134 107 138 109 146 C109 157 113 164 120 166 C127 164 131 157 131 146 C133 138 140 134 142 126 C145 110 136 96 120 94 Z" fill="url(#gloomstag-face)" stroke={INK} strokeWidth="5.2" strokeLinejoin="round" />
    <path d="M104 116 C106 106 114 100 124 98 C116 102 109 107 107 117 Z" fill="#e8fff5" opacity="0.22" />
    {/* pale muzzle */}
    <path d="M111 140 C115 136 125 136 129 140 C131 150 126 161 120 164 C114 161 109 150 111 140 Z" fill="#d7e4c2" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
    <path d="M113 143 C117 141 123 141 127 143" fill="none" stroke="#f6ffe8" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
    {/* nose & mouth */}
    <path d="M114 153 C116 150 124 150 126 153 C126 158 123 161 120 162 C117 161 114 158 114 153 Z" fill="#1d2f2c" stroke={INK} strokeWidth="2.6" />
    <path d="M120 162 L120 166 M113 166 C116 169 120 169 122 167 C124 169 128 169 131 166" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
    <circle cx="117" cy="154.5" r="1.2" fill="#c8fff0" opacity="0.7" />
    {/* grass tell: verdant breath mist below the muzzle */}
    <circle cx="120" cy="176" r="13" fill="#aef7d9" opacity="0.14" />
    {/* cheek moss fluff */}
    <g fill="url(#gloomstag-moss)" stroke={INK} strokeWidth="3.6">
      <circle cx="100" cy="132" r="8" />
      <circle cx="140" cy="132" r="8" />
      <circle cx="105" cy="142" r="6" />
      <circle cx="135" cy="142" r="6" />
    </g>
    {/* grass tell: fresh sprig from the cheek moss & pollen motes */}
    <g fill="none" strokeLinecap="round">
      <path d="M140 140 C146 136 150 130 152 124" stroke={INK} strokeWidth="4" />
      <path d="M140 140 C146 136 150 130 152 124" stroke="#9fdc84" strokeWidth="1.8" />
    </g>
    <Leaf x={153} y={122} r={-24} s={0.44} fill="#c9ef8e" />
    <Leaf x={132} y={146} r={44} s={0.34} fill="#8fc77a" />
    <circle cx="130" cy="104" r="2" fill="#c9ef8e" opacity="0.85" />
    <circle cx="108" cy="92" r="1.6" fill="#fff2a6" opacity="0.85" />
    {/* luminous eyes */}
    <g>
      <circle cx="107" cy="122" r="13" fill="#aef7d9" opacity="0.22" />
      <circle cx="133" cy="122" r="13" fill="#aef7d9" opacity="0.22" />
      <path d="M98 121 C102 114 112 114 116 122 C111 128 102 128 98 121 Z" fill="url(#gloomstag-eye)" stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
      <path d="M142 121 C138 114 128 114 124 122 C129 128 138 128 142 121 Z" fill="url(#gloomstag-eye)" stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
      <ellipse cx="107" cy="121" rx="1.8" ry="4.6" fill="#143a35" />
      <ellipse cx="133" cy="121" rx="1.8" ry="4.6" fill="#143a35" />
      <circle cx="105.6" cy="118.6" r="1.4" fill="#ffffff" />
      <circle cx="131.6" cy="118.6" r="1.4" fill="#ffffff" />
      <path d="M96 112 C102 108 111 109 117 115 M144 112 C138 108 129 109 123 115" fill="none" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
    </g>
    {/* forehead mark & moss crown */}
    <path d="M120 102 L125 110 L120 118 L115 110 Z" fill="url(#gloomstag-rune)" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
    <path d="M120 105 L120 115" stroke="#fffbe8" strokeWidth="1.6" strokeLinecap="round" />
    <g fill="url(#gloomstag-moss)" stroke={INK} strokeWidth="3.8">
      <circle cx="112" cy="100" r="8" />
      <circle cx="122" cy="98" r="9" />
      <circle cx="131" cy="102" r="7" />
    </g>
    <Leaf x={102} y={100} r={-62} s={0.62} fill="#b7e38a" />
    <Leaf x={138} y={100} r={62} s={0.62} fill="#b7e38a" />
    <Blossom x={123} y={95} s={0.66} petal="#f7b3c4" />

    {/* ------------------------------------------------ spirit wisps & foreground */}
    <Wisp x={34} y={160} s={0.88} color="#aef7d9" />
    <Wisp x={208} y={150} s={0.8} color="#ffe9a8" />
    <Wisp x={50} y={204} s={0.56} color="#c8fff0" />
    <Wisp x={195} y={198} s={0.6} color="#aef7d9" />
    <Wisp x={24} y={58} s={0.52} color="#ffd3e2" />
    <Wisp x={218} y={70} s={0.5} color="#fff2a6" />

    {/* low forest mist */}
    <ellipse cx="120" cy="214" rx="104" ry="16" fill="#9ff2d4" opacity="0.08" />
    <path d="M26 216 C34 208 48 208 56 214 C64 206 82 206 90 215 C98 210 112 210 118 217 L26 217 Z" fill="#c8fff0" opacity="0.12" />
    <path d="M150 218 C158 210 174 210 182 216 C190 208 208 210 214 217 L150 218 Z" fill="#c8fff0" opacity="0.12" />

    {/* ground grass & little night mushrooms */}
    <g fill="#5b8f6e" stroke={INK} strokeWidth="2.6" strokeLinejoin="round">
      <path d="M28 216 C28 207 32 202 38 197 C38 206 40 212 43 217 Z" />
      <path d="M42 217 C44 211 47 208 52 205 C52 211 52 214 54 217 Z" />
      <path d="M198 217 C198 208 202 203 208 198 C208 207 210 213 213 217 Z" />
      <path d="M186 217 C188 212 191 210 195 207 C195 212 196 215 197 217 Z" />
    </g>
    <g fill="#4b7b60" stroke={INK} strokeWidth="2.4" strokeLinejoin="round">
      <path d="M62 219 C64 214 67 212 71 210 C71 214 72 217 73 219 Z" />
      <path d="M168 219 C170 214 174 212 178 211 C177 215 177 217 178 219 Z" />
    </g>
    <Shroom x={24} y={214} s={0.72} cap="#f29b9b" glow="#ffd0c0" />
    <Shroom x={220} y={212} s={0.66} cap="#8feadb" glow="#c8fff4" />
    <Shroom x={176} y={215} s={0.52} cap="#ffe19a" glow="#fff3c4" />

    {/* foreground fireflies, petals & starlight */}
    <Firefly x={64} y={196} s={0.62} color="#fff2a6" />
    <Firefly x={182} y={182} s={0.58} color="#aef7d9" />
    <Firefly x={16} y={128} s={0.55} color="#ffd3e2" />
    <Firefly x={226} y={124} s={0.55} color="#fff2a6" />
    <Leaf x={26} y={184} r={-38} s={0.62} fill="#8fc77a" opacity={0.8} />
    <Leaf x={212} y={188} r={34} s={0.58} fill="#b7e38a" opacity={0.8} />
    <Blossom x={210} y={204} s={0.56} petal="#f7b3c4" />
    <Blossom x={22} y={144} s={0.5} petal="#c8fff0" center="#ffe9a8" />
    <Spark x={72} y={22} s={0.72} fill="#fff2a6" opacity={0.85} />
    <Spark x={172} y={20} s={0.66} fill="#c8fff0" opacity={0.85} />
    <Spark x={44} y={92} s={0.55} fill="#fff7d6" opacity={0.8} />
    <Spark x={196} y={98} s={0.58} fill="#fff7d6" opacity={0.8} />
    <circle cx="120" cy="70" r="2.2" fill="#fff7d6" opacity="0.9" />
    <circle cx="108" cy="60" r="1.6" fill="#fff7d6" opacity="0.75" />
    <circle cx="132" cy="62" r="1.6" fill="#fff7d6" opacity="0.75" />
    <circle cx="20" cy="30" r="1.8" fill="#fff2a6" opacity="0.8" />
    <circle cx="222" cy="22" r="1.8" fill="#c8fff0" opacity="0.8" />
  </svg>
);

export const MONSTER_ART_D: Record<string, FC<MonsterArtProps>> = {
  bramblehorn: Bramblehorn,
  stormtalon: Stormtalon,
  gloomstag: Gloomstag,
};

/* --------------------------- EVOLVED ART ---------------------------- */

const EvolvedBramblehorn: FC<EvolvedArtProps> = ({ uid, className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={`${uid}-bloom`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fff0b8" />
        <stop offset="0.5" stopColor="#f7a8bd" />
        <stop offset="1" stopColor="#c977b4" />
      </linearGradient>
      <linearGradient id={`${uid}-vine`} x1="0" y1="1" x2="1" y2="0">
        <stop offset="0" stopColor="#3f7250" />
        <stop offset="0.55" stopColor="#8fc77a" />
        <stop offset="1" stopColor="#e2f5b8" />
      </linearGradient>
      <radialGradient id={`${uid}-glow`} cx="50%" cy="50%" r="50%">
        <stop offset="0" stopColor="#ffe9a8" stopOpacity="0.4" />
        <stop offset="1" stopColor="#ffe9a8" stopOpacity="0" />
      </radialGradient>
    </defs>
    <ellipse cx="100" cy="120" rx="112" ry="104" fill={`url(#${uid}-glow)`} opacity="0.55" />
    {/* flowering wreath crowning the horns */}
    <g transform="rotate(-7 96 140)">
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M62 20 C74 4 92 -2 108 6" stroke={INK} strokeWidth="6.4" />
        <path d="M62 20 C74 4 92 -2 108 6" stroke={`url(#${uid}-vine)`} strokeWidth="3" />
        <path d="M132 4 C148 0 162 10 168 24" stroke={INK} strokeWidth="6.4" />
        <path d="M132 4 C148 0 162 10 168 24" stroke={`url(#${uid}-vine)`} strokeWidth="3" />
      </g>
      <path d="M84 10 C88 2 96 0 100 4 C104 0 112 2 116 10 C108 14 92 14 84 10 Z" fill={`url(#${uid}-bloom)`} stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
      <path d="M118 20 C124 12 134 12 138 18 C134 26 124 28 118 20 Z" fill={`url(#${uid}-bloom)`} stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
      <path d="M52 38 C58 30 68 30 72 36 C68 44 58 46 52 38 Z" fill={`url(#${uid}-bloom)`} stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
      <Blossom x={76} y={6} s={0.9} petal="#fff0b8" center="#f2a25a" />
      <Blossom x={104} y={2} s={0.7} petal="#f7a8bd" />
      <Blossom x={148} y={8} s={0.76} petal="#f7a8bd" />
      <Blossom x={166} y={26} s={0.62} petal="#ffe1ae" center="#f08a5a" />
      <Leaf x={90} y={-2} r={-30} s={0.6} fill="#c9ef8e" />
      <Leaf x={130} y={0} r={24} s={0.58} fill="#9fcd74" />
      {/* loose petals drifting down */}
      <circle cx="60" cy="54" r="2.4" fill="#f7c3d0" opacity="0.85" />
      <circle cx="140" cy="46" r="2" fill="#ffe9a8" opacity="0.85" />
      <circle cx="92" cy="34" r="1.8" fill="#f7c3d0" opacity="0.8" />
    </g>
    <Spark x={52} y={14} s={0.65} fill="#fff3c4" opacity={0.9} />
    <Spark x={176} y={40} s={0.6} fill="#fff3c4" opacity={0.9} />
  </svg>
);

const EvolvedStormtalon: FC<EvolvedArtProps> = ({ uid, className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id={`${uid}-halo`} cx="50%" cy="50%" r="50%">
        <stop offset="0" stopColor="#fff2a6" stopOpacity="0.42" />
        <stop offset="0.6" stopColor="#8fd6ff" stopOpacity="0.18" />
        <stop offset="1" stopColor="#8fd6ff" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${uid}-bolt`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fff6c4" />
        <stop offset="0.5" stopColor="#ffd455" />
        <stop offset="1" stopColor="#ff9f2e" />
      </linearGradient>
    </defs>
    <circle cx="120" cy="84" r="88" fill={`url(#${uid}-halo)`} />
    {/* grand lightning crest crowning the head */}
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M108 52 L94 26 L106 30 L100 8" stroke={INK} strokeWidth="10" />
      <path d="M108 52 L94 26 L106 30 L100 8" stroke={`url(#${uid}-bolt)`} strokeWidth="5" />
      <path d="M120 46 L120 4" stroke={INK} strokeWidth="11" />
      <path d="M120 46 L120 4" stroke={`url(#${uid}-bolt)`} strokeWidth="5.6" />
      <path d="M132 52 L146 26 L134 30 L140 8" stroke={INK} strokeWidth="10" />
      <path d="M132 52 L146 26 L134 30 L140 8" stroke={`url(#${uid}-bolt)`} strokeWidth="5" />
    </g>
    <path d="M92 54 C102 40 112 34 120 32 C128 34 138 40 148 54 C138 46 128 42 120 42 C112 42 102 46 92 54 Z" fill={`url(#${uid}-bolt)`} stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
    <circle cx="120" cy="27" r="5.5" fill="#fff6c4" stroke={INK} strokeWidth="3" />
    <circle cx="120" cy="27" r="2.2" fill="#fffbe8" />
    {/* storm arcs racing along the banked wings */}
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M26 84 L42 88 L36 100 L56 104 L50 118 L70 124" stroke={INK} strokeWidth="7" />
      <path d="M26 84 L42 88 L36 100 L56 104 L50 118 L70 124" stroke={`url(#${uid}-bolt)`} strokeWidth="3" />
      <path d="M214 68 L198 74 L204 86 L184 90 L190 104 L170 110" stroke={INK} strokeWidth="7" />
      <path d="M214 68 L198 74 L204 86 L184 90 L190 104 L170 110" stroke={`url(#${uid}-bolt)`} strokeWidth="3" />
    </g>
    {/* wing-tip lightning feathers */}
    <g fill={`url(#${uid}-bolt)`} stroke={INK} strokeWidth="3.6" strokeLinejoin="round">
      <path d="M16 140 C28 146 38 152 48 160 C36 158 24 152 16 140 Z" />
      <path d="M224 118 C212 126 200 132 190 140 C202 138 214 130 224 118 Z" />
    </g>
    <Spark x={52} y={32} s={0.65} fill="#fff3bd" opacity={0.9} />
    <Spark x={190} y={28} s={0.65} fill="#fff3bd" opacity={0.9} />
  </svg>
);

const EvolvedGloomstag: FC<EvolvedArtProps> = ({ uid, className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id={`${uid}-haze`} cx="50%" cy="50%" r="50%">
        <stop offset="0" stopColor="#d8fff0" stopOpacity="0.22" />
        <stop offset="0.55" stopColor="#4cc4a2" stopOpacity="0.16" />
        <stop offset="1" stopColor="#4cc4a2" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${uid}-rune`} x1="0" y1="1" x2="0.4" y2="0">
        <stop offset="0" stopColor="#3bbf9d" />
        <stop offset="0.5" stopColor="#9ff2d4" />
        <stop offset="1" stopColor="#f6ffe0" />
      </linearGradient>
      <linearGradient id={`${uid}-gold`} x1="0" y1="1" x2="1" y2="0">
        <stop offset="0" stopColor="#ffe9a8" />
        <stop offset="1" stopColor="#fffbe8" />
      </linearGradient>
    </defs>
    {/* night-grove aura ring */}
    <circle cx="120" cy="118" r="110" fill={`url(#${uid}-haze)`} />
    <circle cx="120" cy="112" r="104" fill="none" stroke={`url(#${uid}-rune)`} strokeWidth="2.4" strokeDasharray="3 10" strokeLinecap="round" opacity="0.8" />
    <circle cx="120" cy="112" r="94" fill="none" stroke="#fff2a6" strokeWidth="1.2" opacity="0.4" />
    {/* glowing rune veins along the antlers + greater golden crown spire */}
    <g transform="rotate(3.2 120 112)" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M111 110 C104 94 92 78 82 62 C74 48 68 34 60 22" stroke={`url(#${uid}-rune)`} strokeWidth="7" opacity="0.28" />
      <path d="M111 110 C104 94 92 78 82 62 C74 48 68 34 60 22" stroke={`url(#${uid}-rune)`} strokeWidth="2.6" />
      <path d="M129 110 C136 94 148 78 158 62 C166 48 172 34 180 22" stroke={`url(#${uid}-rune)`} strokeWidth="7" opacity="0.28" />
      <path d="M129 110 C136 94 148 78 158 62 C166 48 172 34 180 22" stroke={`url(#${uid}-rune)`} strokeWidth="2.6" />
      <path d="M93 79 C79 75 63 69 49 59" stroke={`url(#${uid}-rune)`} strokeWidth="2.2" opacity="0.9" />
      <path d="M147 79 C161 75 177 69 191 59" stroke={`url(#${uid}-rune)`} strokeWidth="2.2" opacity="0.9" />
      <path d="M120 40 C117 30 112 22 104 14" stroke={INK} strokeWidth="9" />
      <path d="M120 40 C117 30 112 22 104 14" stroke={`url(#${uid}-gold)`} strokeWidth="4.4" />
      <path d="M120 40 C123 30 128 22 136 14" stroke={INK} strokeWidth="9" />
      <path d="M120 40 C123 30 128 22 136 14" stroke={`url(#${uid}-gold)`} strokeWidth="4.4" />
      <path d="M120 38 L120 6" stroke={INK} strokeWidth="10" />
      <path d="M120 38 L120 6" stroke={`url(#${uid}-gold)`} strokeWidth="5" />
      <path d="M96 24 C102 18 108 14 116 12 M144 24 C138 18 132 14 124 12" stroke={`url(#${uid}-rune)`} strokeWidth="2.4" />
    </g>
    {/* floating rune glyphs above the crown */}
    <g>
      <circle cx="126" cy="14" r="11" fill="#9ff2d4" opacity="0.22" />
      <path d="M126 5 L132 14 L126 23 L120 14 Z" fill={`url(#${uid}-gold)`} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
      <circle cx="86" cy="24" r="8" fill="#9ff2d4" opacity="0.16" />
      <path d="M86 18 L91 24 L86 30 L81 24 Z" fill={`url(#${uid}-rune)`} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      <circle cx="158" cy="24" r="8" fill="#9ff2d4" opacity="0.16" />
      <path d="M158 18 L163 24 L158 30 L153 24 Z" fill={`url(#${uid}-rune)`} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
    </g>
    {/* drifting starlight */}
    <g fill="#fff2a6">
      <circle cx="68" cy="6" r="2" opacity="0.9" />
      <circle cx="174" cy="6" r="2" opacity="0.9" />
      <circle cx="44" cy="34" r="1.6" opacity="0.8" />
      <circle cx="196" cy="34" r="1.6" opacity="0.8" />
      <circle cx="14" cy="90" r="1.8" opacity="0.75" />
      <circle cx="226" cy="90" r="1.8" opacity="0.75" />
    </g>
    <Spark x={120} y={72} s={0.7} fill="#fffbe8" opacity={0.9} />
  </svg>
);

export const EVOLVED_ART_D: Record<string, FC<EvolvedArtProps>> = {
  bramblehorn: EvolvedBramblehorn,
  stormtalon: EvolvedStormtalon,
  gloomstag: EvolvedGloomstag,
};
