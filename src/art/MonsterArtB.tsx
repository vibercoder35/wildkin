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
    d="M0 -7 C5 -4 6 2 0 7 C-6 2 -5 -4 0 -7 Z"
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
      <ellipse key={a} cx="0" cy="-4.6" rx="3.2" ry="4.4" fill={petal} stroke={INK} strokeWidth="1.8" transform={`rotate(${a})`} />
    ))}
    <circle cx="0" cy="0" r="2.6" fill={center} stroke={INK} strokeWidth="1.8" />
  </g>
);

const Firefly: FC<{ x: number; y: number; s?: number; color?: string }> = ({ x, y, s = 1, color = '#ffe27a' }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <circle cx="0" cy="0" r="9" fill={color} opacity="0.16" />
    <circle cx="0" cy="0" r="2.8" fill={color} />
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
    <path d="M-2 0 C-2 -5 -1 -9 0 -10 C1 -9 2 -5 2 0 Z" fill="#e9e1c4" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
    <path d="M-10 -8 C-8 -17 8 -17 10 -8 C6 -5 -6 -5 -10 -8 Z" fill={cap} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
    <circle cx="-3" cy="-11" r="1.6" fill="#fff4da" />
    <circle cx="4" cy="-10" r="1.3" fill="#fff4da" />
    <circle cx="-6" cy="-8" r="1" fill="#fff4da" />
  </g>
);

const Wisp: FC<{ x: number; y: number; s?: number; color?: string }> = ({ x, y, s = 1, color = '#aef7d9' }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <circle cx="0" cy="0" r="16" fill={color} opacity="0.14" />
    <path d="M-5 -14 C-10 -20 -16 -19 -18 -15" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" opacity="0.55" />
    <path
      d="M0 10 C-8 10 -12 4 -11 -2 C-10 -8 -4 -9 -5 -15 C-1 -12 3 -9 7 -6 C11 -2 11 6 5 9 C3 10 2 10 0 10 Z"
      fill={color}
      opacity="0.9"
    />
    <path d="M-4 3 C-3 -1 -1 -3 0 -5 C1 -2 4 0 4 3 C4 6 2 7 0 7 C-2 7 -4 6 -4 3 Z" fill="#f6fff7" opacity="0.85" />
  </g>
);

/** Tiny five-petal blossom used as a grass element tell. */
const Petal: FC<{ x: number; y: number; s?: number; r?: number }> = ({ x, y, s = 1, r = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
    <circle cx="0" cy="0" r="14" fill="#ffe9a8" opacity="0.22" />
    {[0, 72, 144, 216, 288].map((a) => (
      <ellipse
        key={a}
        cx="0"
        cy="-6.4"
        rx="3.4"
        ry="4.8"
        fill="#ffd3dc"
        stroke={INK}
        strokeWidth="1.8"
        transform={`rotate(${a})`}
      />
    ))}
    <circle cx="0" cy="0" r="3" fill="#ffe27a" stroke={INK} strokeWidth="1.8" />
  </g>
);

/* ------------------------------ PYRELASH ------------------------------ */
const Pyrelash: FC<MonsterArtProps> = ({ className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id="pyrelash-heat" cx="50%" cy="50%" r="50%">
        <stop offset="0" stopColor="#ff8a3d" stopOpacity="0.34" />
        <stop offset="1" stopColor="#ff8a3d" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="pyrelash-body" x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#564250" />
        <stop offset="1" stopColor="#221a27" />
      </linearGradient>
      <linearGradient id="pyrelash-lava" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ffd166" />
        <stop offset="0.5" stopColor="#ff7a2f" />
        <stop offset="1" stopColor="#d9431f" />
      </linearGradient>
      <linearGradient id="pyrelash-belly" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffc35c" />
        <stop offset="1" stopColor="#f0722f" />
      </linearGradient>
      <linearGradient id="pyrelash-flame" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor="#ff5b25" />
        <stop offset="0.55" stopColor="#ff9a3c" />
        <stop offset="1" stopColor="#ffe27a" />
      </linearGradient>
    </defs>

    <ellipse cx="120" cy="213" rx="90" ry="13" fill="#081c17" opacity="0.24" />
    <ellipse cx="118" cy="160" rx="98" ry="72" fill="url(#pyrelash-heat)" />
    <Spark x={52} y={62} s={1.1} fill="#ffb13b" opacity={0.85} />
    <Spark x={212} y={92} s={0.8} fill="#ffd166" opacity={0.8} />
    <circle cx="80" cy="98" r="2.4" fill="#ffb13b" opacity="0.8" />
    <circle cx="160" cy="74" r="1.8" fill="#ffd166" opacity="0.7" />
    <circle cx="222" cy="124" r="2" fill="#ff8a3d" opacity="0.7" />

    {/* secondary tail */}
    <path d="M86 184 C66 198 46 192 44 174 C43 164 38 158 32 156" fill="none" stroke={INK} strokeWidth="23" strokeLinecap="round" />
    <path d="M86 184 C66 198 46 192 44 174 C43 164 38 158 32 156" fill="none" stroke="url(#pyrelash-lava)" strokeWidth="13" strokeLinecap="round" />
    <path d="M34 160 C20 152 22 140 32 134 C30 124 38 116 46 116 C44 126 52 132 46 146 C42 154 38 158 34 160 Z" fill="url(#pyrelash-flame)" stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />

    {/* main tail */}
    <path d="M84 168 C56 176 38 154 44 132 C48 118 40 108 32 104" fill="none" stroke={INK} strokeWidth="27" strokeLinecap="round" />
    <path d="M84 168 C56 176 38 154 44 132 C48 118 40 108 32 104" fill="none" stroke="url(#pyrelash-lava)" strokeWidth="16" strokeLinecap="round" />
    <path d="M76 166 C58 168 48 154 50 138" fill="none" stroke="#ffe09a" strokeWidth="3" strokeLinecap="round" opacity="0.75" />
    <path d="M30 112 C16 100 22 86 34 82 C30 72 40 60 50 58 C48 70 58 78 52 92 C48 102 40 110 30 112 Z" fill="url(#pyrelash-flame)" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    <path d="M34 98 C32 90 36 84 40 82 C40 88 44 92 40 98 Z" fill="#fff3b0" opacity="0.85" />

    {/* back leg */}
    <ellipse cx="84" cy="184" rx="23" ry="21" fill="url(#pyrelash-body)" stroke={INK} strokeWidth="4.5" />
    <path d="M72 188 C66 196 64 202 66 208 L92 210 C94 202 90 194 88 186 Z" fill="#332834" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
    <ellipse cx="80" cy="208" rx="19" ry="8" fill="#3e3040" stroke={INK} strokeWidth="4.2" />
    <path d="M65 208 L59 211 L66 213 M78 214 L74 218 L82 216 M92 208 L98 211 L92 213" fill="none" stroke="#ffb13b" strokeWidth="2.8" strokeLinecap="round" />

    {/* torso */}
    <path d="M62 184 C62 160 88 145 118 145 C146 144 170 154 182 176 C186 190 170 201 144 203 C114 205 82 201 62 184 Z" fill="url(#pyrelash-body)" stroke={INK} strokeWidth="5.5" strokeLinejoin="round" />
    <path d="M82 192 C98 177 140 175 162 190 C154 200 136 203 118 203 C102 203 90 199 82 192 Z" fill="url(#pyrelash-belly)" stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
    <path d="M98 185 C100 191 100 195 98 199 M116 180 C118 187 118 193 116 200 M134 180 C136 186 136 192 134 199 M150 185 C151 190 150 194 148 197" fill="none" stroke="#b84a20" strokeWidth="2.4" strokeLinecap="round" opacity="0.75" />

    {/* shading pass: lower-body shadow, top-left light and basalt scale texture */}
    <path d="M72 188 C92 202 142 205 170 190 C162 202 136 207 112 206 C94 205 80 199 72 188 Z" fill="#0b0d14" opacity="0.3" />
    <path d="M68 174 C72 158 88 147 108 146 C96 152 82 162 77 178 Z" fill="#fff6dc" opacity="0.22" />
    <path d="M94 150 C110 142 140 143 160 156 C142 148 112 147 96 155 Z" fill="#fff6dc" opacity="0.16" />
    <g fill="none" strokeLinecap="round">
      <path d="M96 162 l7 5 M112 157 l8 4 M127 166 l7 5 M141 159 l7 4 M77 177 l6 4 M158 177 l6 4" stroke="#fff6dc" strokeWidth="2" opacity="0.24" />
      <path d="M101 176 l6 -5 M118 180 l6 -5 M135 174 l7 -5 M88 166 l6 -4 M150 170 l6 -4" stroke="#120c15" strokeWidth="2.6" opacity="0.4" />
    </g>

    {/* back ridges */}
    <path d="M108 148 C102 134 108 122 118 118 C116 128 122 134 118 148 Z" fill="url(#pyrelash-flame)" stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
    <path d="M130 146 C126 130 134 118 146 114 C142 126 148 132 142 148 Z" fill="url(#pyrelash-flame)" stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
    <path d="M152 150 C150 136 158 126 168 122 C164 134 170 140 164 154 Z" fill="url(#pyrelash-flame)" stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />

    {/* lava cracks */}
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M92 164 L100 172 L112 168 L122 176" stroke="#ff7a2f" strokeWidth="7" opacity="0.3" />
      <path d="M92 164 L100 172 L112 168 L122 176" stroke="#ff9a3c" strokeWidth="3.4" />
      <path d="M142 160 L152 168 L146 178 L158 184" stroke="#ff7a2f" strokeWidth="7" opacity="0.3" />
      <path d="M142 160 L152 168 L146 178 L158 184" stroke="#ff9a3c" strokeWidth="3.4" />
      <path d="M120 158 L128 168 L122 174" stroke="#ffe27a" strokeWidth="2" />
      <path d="M52 164 L46 152 L54 142" stroke="#ff9a3c" strokeWidth="3" />
    </g>
    <path d="M74 160 L86 152 L94 156 L84 166 Z" fill="#6a5261" opacity="0.8" />
    <path d="M154 162 L164 168 L160 178 L150 170 Z" fill="#6a5261" opacity="0.65" />

    {/* front leg — lifted and thrust forward in a ready-to-strike pose */}
    <g transform="translate(4 0) rotate(-8 176 180)">
    <path d="M158 180 C164 190 174 198 178 206 L204 206 C206 198 196 186 182 174 Z" fill="url(#pyrelash-body)" stroke={INK} strokeWidth="4.8" strokeLinejoin="round" />
    <path d="M172 190 l8 4 M184 194 l7 4" fill="none" stroke="#fff6dc" strokeWidth="1.9" strokeLinecap="round" opacity="0.22" />
    <ellipse cx="192" cy="208" rx="20" ry="8.5" fill="#3e3040" stroke={INK} strokeWidth="4.4" />
    <path d="M176 208 L170 212 L178 213 M190 214 L186 218 L195 216 M206 208 L212 211 L205 213" fill="none" stroke="#ffb13b" strokeWidth="2.8" strokeLinecap="round" />
    </g>
    <path d="M150 216 L144 221 M162 220 L158 225" fill="none" stroke="#ffb13b" strokeWidth="2.4" strokeLinecap="round" opacity="0.55" />

    {/* head — tilted up for a bolder, ready-to-strike pose */}
    <g transform="rotate(-5 162 162)">
    <path d="M164 154 C166 134 182 120 200 121 C212 121 221 130 222 144 C223 158 214 172 198 176 C182 180 166 170 164 154 Z" fill="url(#pyrelash-body)" stroke={INK} strokeWidth="5.5" strokeLinejoin="round" />
    <path d="M168 160 C180 170 200 172 214 162 C210 172 200 177 190 176 C180 175 172 170 168 160 Z" fill="#f2a24a" opacity="0.85" />
    <path d="M186 124 C184 112 192 102 202 100 C199 110 204 114 198 124 Z" fill="url(#pyrelash-flame)" stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
    <path d="M172 130 C166 120 172 112 180 110 C177 118 180 122 178 130 Z" fill="url(#pyrelash-flame)" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
    <path d="M172 140 C176 146 174 152 178 156" fill="none" stroke="#ff9a3c" strokeWidth="3" strokeLinecap="round" />
    <circle cx="197" cy="145" r="7" fill="#ffe27a" stroke={INK} strokeWidth="3.2" />
    <ellipse cx="198" cy="145" rx="2.2" ry="5.4" fill="#2a1620" />
    <circle cx="195" cy="142" r="1.8" fill="#fffbe8" />
    <path d="M184 136 C190 132 200 133 206 138" fill="none" stroke={INK} strokeWidth="4.2" strokeLinecap="round" />
    <path d="M206 162 C212 164 217 160 219 155" fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
    <ellipse cx="214" cy="148" rx="2.2" ry="1.5" fill={INK} />
    <circle cx="182" cy="156" r="4" fill="#ff9a3c" opacity="0.6" />
    <path d="M176 158 L182 162 L180 168" fill="none" stroke="#ff9a3c" strokeWidth="2.8" strokeLinecap="round" />

    {/* shading pass: head shadow, top-left light, scale strokes */}
    <path d="M170 162 C182 175 204 180 218 166 C212 178 196 181 184 178 C176 175 170 169 170 162 Z" fill="#0b0d14" opacity="0.24" />
    <path d="M168 146 C174 130 190 123 204 126 C190 128 178 136 172 150 Z" fill="#fff6dc" opacity="0.22" />
    <g fill="none" strokeLinecap="round">
      <path d="M184 132 l6 -4 M194 124 l6 -3 M206 132 l5 -2 M188 158 l6 2 M206 158 l6 -2" stroke="#140e18" strokeWidth="2.4" opacity="0.4" />
      <path d="M178 140 l5 -3 M210 142 l5 -1" stroke="#fff6dc" strokeWidth="1.8" opacity="0.26" />
    </g>
    {/* fire tell: warm eye glint and a glowing ember wisp at the snout */}
    <circle cx="200" cy="148" r="1.7" fill="#fff3b0" />
    <path d="M186 136 l-5 -4 M207 134 l4 -5" fill="none" stroke="#ffe27a" strokeWidth="2" strokeLinecap="round" opacity="0.75" />
    <circle cx="226" cy="158" r="11" fill="#ff9a3c" opacity="0.22" />
    <path d="M223 162 C230 154 234 150 236 140 C239 149 235 159 230 167 C226 173 220 170 223 162 Z" fill="url(#pyrelash-flame)" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
    <circle cx="233" cy="138" r="2" fill="#ffe27a" />
    <circle cx="229" cy="176" r="1.8" fill="#ffb13b" opacity="0.9" />
    </g>

    <ellipse cx="60" cy="196" rx="10" ry="4" fill="#ff7a2f" opacity="0.18" />
    <Spark x={96} y={84} s={0.7} fill="#ffd166" opacity={0.75} />
  </svg>
);

/* ------------------------------ CORALISK ------------------------------ */
const Coralisk: FC<MonsterArtProps> = ({ className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id="coralisk-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0" stopColor="#8ff5ef" stopOpacity="0.32" />
        <stop offset="1" stopColor="#8ff5ef" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="coralisk-body" x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0" stopColor="#7bf0e4" />
        <stop offset="0.45" stopColor="#22a4b6" />
        <stop offset="1" stopColor="#144f7c" />
      </linearGradient>
      <linearGradient id="coralisk-coral" x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#ffd0c2" />
        <stop offset="0.55" stopColor="#ff98a0" />
        <stop offset="1" stopColor="#e56f86" />
      </linearGradient>
      <linearGradient id="coralisk-fin" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#b4fbf1" />
        <stop offset="0.6" stopColor="#57ced4" />
        <stop offset="1" stopColor="#2c8fba" />
      </linearGradient>
      <linearGradient id="coralisk-belly" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#2f7fa6" />
        <stop offset="1" stopColor="#1a4f78" />
      </linearGradient>
    </defs>

    <ellipse cx="120" cy="222" rx="72" ry="9" fill="#081c17" opacity="0.24" />
    <ellipse cx="126" cy="132" rx="104" ry="94" fill="url(#coralisk-glow)" />

    {/* water swirls behind */}
    <path d="M14 194 C38 172 62 200 98 208 C146 218 196 202 224 176" fill="none" stroke="#7ce7ef" strokeWidth="4" strokeLinecap="round" opacity="0.42" />
    <path d="M34 212 C66 224 104 220 132 226 C170 228 202 214 228 192" fill="none" stroke="#b9f7f3" strokeWidth="2.6" strokeLinecap="round" opacity="0.42" />
    <path d="M36 152 C44 122 70 104 90 114" fill="none" stroke="#5dd5e2" strokeWidth="9" strokeLinecap="round" opacity="0.28" />
    <path d="M210 138 C200 114 180 102 160 112" fill="none" stroke="#5dd5e2" strokeWidth="8" strokeLinecap="round" opacity="0.28" />

    {/* far bubbles */}
    <g fill="#a9f4f0" fillOpacity="0.16" stroke="#dbffff" strokeWidth="2" strokeOpacity="0.75">
      <circle cx="48" cy="64" r="8" />
      <circle cx="62" cy="44" r="5" />
      <circle cx="202" cy="102" r="6" />
      <circle cx="214" cy="86" r="3.5" />
      <circle cx="38" cy="92" r="4" />
      <circle cx="92" cy="34" r="4.5" />
    </g>
    <path d="M43 60 C45 57 48 56 51 56" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.85" />
    <path d="M198 99 C200 97 202 96 204 96" fill="none" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" opacity="0.85" />

    {/* tail tip */}
    <path d="M74 186 C56 196 42 188 44 174 C45 165 55 162 62 168 C54 174 58 182 70 180 Z" fill="url(#coralisk-fin)" stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
    <path d="M52 174 C56 170 60 170 64 172" fill="none" stroke="#dbffff" strokeWidth="2.4" strokeLinecap="round" opacity="0.7" />

    {/* serpentine body */}
    <path d="M70 188 C96 200 148 202 162 178 C172 158 148 146 120 150 C92 154 72 142 74 120 C76 100 104 92 130 86 C146 82 154 72 160 62" fill="none" stroke={INK} strokeWidth="48" strokeLinecap="round" />
    <path d="M70 188 C96 200 148 202 162 178 C172 158 148 146 120 150 C92 154 72 142 74 120 C76 100 104 92 130 86 C146 82 154 72 160 62" fill="none" stroke="url(#coralisk-body)" strokeWidth="37" strokeLinecap="round" />
    <path d="M70 188 C96 200 148 202 162 178 C172 158 148 146 120 150 C92 154 72 142 74 120 C76 100 104 92 130 86 C146 82 154 72 160 62" fill="none" stroke="url(#coralisk-belly)" strokeWidth="17" strokeLinecap="round" strokeDasharray="2 34" strokeDashoffset="10" opacity="0.55" />

    {/* body highlights */}
    <g fill="none" stroke="#c8fcf6" strokeLinecap="round" opacity="0.62">
      <path d="M98 143 C112 138 128 138 142 143" strokeWidth="4" />
      <path d="M80 118 C82 104 96 94 112 90" strokeWidth="4" />
      <path d="M140 190 C150 186 158 178 162 168" strokeWidth="3.6" />
      <path d="M122 160 C136 158 152 166 158 178" strokeWidth="3" opacity="0.5" />
    </g>
    <g fill="none" stroke="#a5b9d6" strokeLinecap="round" opacity="0.2">
      <path d="M52 158 L60 170 M128 200 L130 213 M170 192 L182 200 M94 213 L98 224 M56 132 L46 134 M94 76 L92 66" strokeWidth="5" />
    </g>

    {/* belly scutes */}
    <g fill="none" stroke="#ffd5c6" strokeWidth="3" strokeLinecap="round" opacity="0.88">
      <path d="M-8 0 Q0 7 8 0" transform="translate(98 194) rotate(95)" />
      <path d="M-8 0 Q0 7 8 0" transform="translate(124 198) rotate(92)" />
      <path d="M-8 0 Q0 7 8 0" transform="translate(149 189) rotate(118)" />
      <path d="M-8 0 Q0 7 8 0" transform="translate(161 169) rotate(155)" />
      <path d="M-8 0 Q0 7 8 0" transform="translate(148 156) rotate(190)" />
      <path d="M-8 0 Q0 7 8 0" transform="translate(126 153) rotate(196)" />
      <path d="M-8 0 Q0 7 8 0" transform="translate(101 149) rotate(215)" />
      <path d="M-8 0 Q0 7 8 0" transform="translate(84 137) rotate(240)" />
      <path d="M-8 0 Q0 7 8 0" transform="translate(81 117) rotate(280)" />
      <path d="M-8 0 Q0 7 8 0" transform="translate(94 101) rotate(318)" />
      <path d="M-8 0 Q0 7 8 0" transform="translate(114 92) rotate(342)" />
    </g>

    {/* dorsal fin frills */}
    <path d="M164 186 C180 176 198 180 206 194 C194 192 184 196 174 204 C172 196 170 190 164 186 Z" fill="url(#coralisk-coral)" stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
    <path d="M176 192 L196 189 M174 196 L192 196" fill="none" stroke="#ffe1d6" strokeWidth="2.2" strokeLinecap="round" opacity="0.8" />
    <path d="M168 158 C182 152 194 156 200 168 C190 166 180 170 172 178 C172 170 170 164 166 162 Z" fill="url(#coralisk-fin)" stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
    <path d="M80 152 C64 148 52 156 48 170 C60 164 70 168 78 178 C78 168 80 160 84 156 Z" fill="url(#coralisk-coral)" stroke={INK} strokeWidth="4.4" strokeLinejoin="round" />
    <path d="M72 160 L56 166 M76 166 L62 172" fill="none" stroke="#ffe1d6" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
    <path d="M74 122 C60 114 48 118 44 132 C56 128 64 130 72 138 C72 130 74 126 78 124 Z" fill="url(#coralisk-fin)" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    <path d="M142 88 C152 74 168 68 182 74 C170 80 164 90 160 102 C154 94 148 90 142 92 Z" fill="url(#coralisk-coral)" stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
    <path d="M152 86 L172 78 M152 92 L166 88" fill="none" stroke="#ffe1d6" strokeWidth="2" strokeLinecap="round" opacity="0.8" />

    {/* head */}
    <ellipse cx="162" cy="38" rx="38" ry="28" fill="#8ff5ef" opacity="0.16" />
    <path d="M140 76 C134 58 144 40 162 36 C178 32 190 40 196 48 C204 50 216 52 220 60 C223 66 220 72 212 73 L192 76 C186 86 172 92 158 90 C148 88 142 84 140 76 Z" fill="url(#coralisk-body)" stroke={INK} strokeWidth="5.4" strokeLinejoin="round" />
    <path d="M150 46 C160 38 176 38 188 46" fill="none" stroke="#c8fcf6" strokeWidth="3.6" strokeLinecap="round" opacity="0.65" />
    <path d="M196 56 C204 54 212 56 218 60 C221 64 219 69 214 70 L198 72 Z" fill="#bfeef2" opacity="0.7" />
    <ellipse cx="173" cy="56" rx="6" ry="5" fill="#ffd98a" stroke={INK} strokeWidth="3" />
    <ellipse cx="174" cy="56" rx="2.3" ry="4.4" fill={INK} />
    <circle cx="171.5" cy="54" r="1.6" fill="#fffbe8" />
    <path d="M162 49 C168 45 178 46 183 51" fill="none" stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
    <path d="M190 73 C200 72 210 70 217 65" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
    <path d="M211 60 C213 61 215 62 215 64" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
    <path d="M188 84 C191 93 199 95 203 89" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
    <circle cx="163" cy="72" r="5.5" fill="#ff98a0" opacity="0.45" />
    <path d="M146 66 L157 70 M146 76 L157 74" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" opacity="0.65" />

    {/* coral crown */}
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M160 40 C154 28 148 22 142 14" stroke={INK} strokeWidth="11" />
      <path d="M165 40 C168 28 173 20 178 12" stroke={INK} strokeWidth="11" />
      <path d="M170 42 C182 28 194 24 204 26" stroke={INK} strokeWidth="11" />
      <path d="M152 27 C146 30 140 30 134 26" stroke={INK} strokeWidth="9" />
      <path d="M160 40 C154 28 148 22 142 14" stroke="url(#coralisk-coral)" strokeWidth="5.6" />
      <path d="M165 40 C168 28 173 20 178 12" stroke="url(#coralisk-coral)" strokeWidth="5.6" />
      <path d="M170 42 C182 28 194 24 204 26" stroke="url(#coralisk-coral)" strokeWidth="5.6" />
      <path d="M152 27 C146 30 140 30 134 26" stroke="url(#coralisk-coral)" strokeWidth="4.6" />
    </g>
    <g fill="#ffe8da" stroke={INK} strokeWidth="2.6">
      <circle cx="142" cy="14" r="4.8" />
      <circle cx="178" cy="12" r="4.8" />
      <circle cx="204" cy="26" r="4.8" />
      <circle cx="134" cy="26" r="4" />
    </g>

    {/* cheek fin */}
    <path d="M144 68 C128 62 114 68 110 82 C122 78 132 82 140 92 C138 82 140 74 146 72 Z" fill="url(#coralisk-fin)" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    <path d="M138 74 L119 75 M139 81 L124 83" fill="none" stroke="#e6ffff" strokeWidth="2" strokeLinecap="round" opacity="0.75" />

    {/* foreground swirls & bubbles */}
    <path d="M38 208 C66 222 96 214 114 224" fill="none" stroke="#8fe8f2" strokeWidth="5" strokeLinecap="round" opacity="0.62" />
    <path d="M130 226 C160 218 194 226 216 204" fill="none" stroke="#5bc3e2" strokeWidth="5" strokeLinecap="round" opacity="0.6" />
    <path d="M42 204 C66 216 90 212 104 218" fill="none" stroke="#e9fbff" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
    <g fill="#a9f4f0" fillOpacity="0.18" stroke="#dbffff" strokeWidth="2.2" strokeOpacity="0.85">
      <circle cx="216" cy="46" r="7" />
      <circle cx="226" cy="60" r="3" />
      <circle cx="30" cy="150" r="4.5" />
      <circle cx="198" cy="120" r="4" />
      <circle cx="72" cy="208" r="4" />
    </g>
    <path d="M211 43 C213 41 215 40 217 40" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.85" />
    <Spark x={112} y={52} s={0.8} fill="#d8fff9" opacity={0.85} />
    <Spark x={224} y={142} s={0.65} fill="#ffe1d6" opacity={0.8} />
  </svg>
);

/* ------------------------------ BLOOMOTH ------------------------------ */
const Bloomoth: FC<MonsterArtProps> = ({ className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id="bloomoth-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0" stopColor="#ffe9a8" stopOpacity="0.4" />
        <stop offset="0.6" stopColor="#d8f0b0" stopOpacity="0.16" />
        <stop offset="1" stopColor="#d8f0b0" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="bloomoth-wing" x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0" stopColor="#6b9c78" />
        <stop offset="0.55" stopColor="#accd8c" />
        <stop offset="1" stopColor="#f4edc6" />
      </linearGradient>
      <linearGradient id="bloomoth-wing2" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#86b285" />
        <stop offset="0.6" stopColor="#c9dfa8" />
        <stop offset="1" stopColor="#f7efd0" />
      </linearGradient>
      <linearGradient id="bloomoth-fur" x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#fff5dc" />
        <stop offset="0.6" stopColor="#f0d8ae" />
        <stop offset="1" stopColor="#d9b98a" />
      </linearGradient>
      <linearGradient id="bloomoth-pink" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ffd3dc" />
        <stop offset="1" stopColor="#ec8ea7" />
      </linearGradient>
    </defs>

    <ellipse cx="120" cy="223" rx="48" ry="6.5" fill="#081c17" opacity="0.18" />
    <ellipse cx="120" cy="110" rx="106" ry="92" fill="url(#bloomoth-glow)" />

    {/* whole-body lean: a hovering, banked pose */}
    <g transform="rotate(-4 120 180)">

    {/* upper wings */}
    <path d="M114 122 C98 98 84 62 58 46 C38 34 22 48 24 72 C26 100 62 126 110 136 Z" fill="url(#bloomoth-wing)" stroke={INK} strokeWidth="5.4" strokeLinejoin="round" />
    <path d="M126 122 C142 98 156 62 182 46 C202 34 218 48 216 72 C214 100 178 126 130 136 Z" fill="url(#bloomoth-wing)" stroke={INK} strokeWidth="5.4" strokeLinejoin="round" />
    <path d="M108 124 C92 104 76 74 58 56 C46 46 36 56 38 72 C42 96 72 116 106 128 Z" fill="#dcebb4" opacity="0.55" />
    <path d="M132 124 C148 104 164 74 182 56 C194 46 204 56 202 72 C198 96 168 116 134 128 Z" fill="#dcebb4" opacity="0.55" />
    <g fill="none" stroke="#4f7f63" strokeWidth="2.2" strokeLinecap="round" opacity="0.55">
      <path d="M108 124 C88 104 66 80 44 62" />
      <path d="M102 116 C86 98 74 80 64 58" />
      <path d="M104 122 C82 114 64 102 46 98" />
      <path d="M132 124 C152 104 174 80 196 62" />
      <path d="M138 116 C154 98 166 80 176 58" />
      <path d="M136 122 C158 114 176 102 194 98" />
    </g>
    <path d="M58 66 C48 72 46 86 56 94 C66 102 80 96 82 84 C72 92 60 88 58 78 Z" fill="#fff7dc" stroke="#4f7f63" strokeWidth="2" strokeLinejoin="round" opacity="0.9" />
    <path d="M182 66 C192 72 194 86 184 94 C174 102 160 96 158 84 C168 92 180 88 182 78 Z" fill="#fff7dc" stroke="#4f7f63" strokeWidth="2" strokeLinejoin="round" opacity="0.9" />
    <g fill="url(#bloomoth-pink)" stroke={INK} strokeWidth="2.4">
      <circle cx="78" cy="104" r="9" />
      <circle cx="89" cy="114" r="6.5" />
      <circle cx="68" cy="114" r="5.5" />
      <circle cx="162" cy="104" r="9" />
      <circle cx="151" cy="114" r="6.5" />
      <circle cx="172" cy="114" r="5.5" />
    </g>
    <g fill="#ffe27a" stroke={INK} strokeWidth="1.8">
      <circle cx="78" cy="104" r="3" />
      <circle cx="89" cy="114" r="2.2" />
      <circle cx="68" cy="114" r="2" />
      <circle cx="162" cy="104" r="3" />
      <circle cx="151" cy="114" r="2.2" />
      <circle cx="172" cy="114" r="2" />
    </g>
    <circle cx="42" cy="88" r="5" fill="url(#bloomoth-pink)" stroke={INK} strokeWidth="2.2" />
    <circle cx="198" cy="88" r="5" fill="url(#bloomoth-pink)" stroke={INK} strokeWidth="2.2" />

    {/* shading pass: upper-wing light sheen, dust specks and extra veins */}
    <path d="M104 120 C88 98 68 70 52 50 C64 70 84 100 100 126 Z" fill="#fff6dc" opacity="0.22" />
    <path d="M136 120 C152 98 172 70 188 50 C176 70 156 100 140 126 Z" fill="#fff6dc" opacity="0.18" />
    <g fill="none" stroke="#4f7f63" strokeWidth="1.8" strokeLinecap="round" opacity="0.4">
      <path d="M78 108 C64 96 52 86 44 76 M84 116 C72 108 62 102 54 96" />
      <path d="M162 108 C176 96 188 86 196 76 M156 116 C168 108 178 102 186 96" />
    </g>
    <g fill="#fff7dc" opacity="0.5">
      <circle cx="54" cy="82" r="2.2" />
      <circle cx="72" cy="94" r="1.8" />
      <circle cx="42" cy="66" r="1.6" />
      <circle cx="186" cy="80" r="2.2" />
      <circle cx="168" cy="94" r="1.8" />
      <circle cx="198" cy="66" r="1.6" />
    </g>

    {/* lower wings */}
    <path d="M112 136 C88 134 58 150 50 176 C46 196 66 206 86 194 C104 184 112 160 114 140 Z" fill="url(#bloomoth-wing2)" stroke={INK} strokeWidth="5.4" strokeLinejoin="round" />
    <path d="M128 136 C152 134 182 150 190 176 C194 196 174 206 154 194 C136 184 128 160 126 140 Z" fill="url(#bloomoth-wing2)" stroke={INK} strokeWidth="5.4" strokeLinejoin="round" />
    <path d="M110 142 C94 148 74 162 64 180 C62 190 72 194 84 186 C98 176 106 158 110 142 Z" fill="#f3ecc9" opacity="0.55" />
    <path d="M130 142 C146 148 166 162 176 180 C178 190 168 194 156 186 C142 176 134 158 130 142 Z" fill="#f3ecc9" opacity="0.55" />
    <g fill="none" stroke="#4f7f63" strokeWidth="2.2" strokeLinecap="round" opacity="0.55">
      <path d="M112 140 C98 154 82 170 64 184" />
      <path d="M108 146 C96 160 86 172 78 184" />
      <path d="M128 140 C142 154 158 170 176 184" />
      <path d="M132 146 C144 160 154 172 162 184" />
    </g>
    <circle cx="78" cy="174" r="12" fill="url(#bloomoth-pink)" stroke={INK} strokeWidth="2.8" opacity="0.92" />
    <circle cx="78" cy="174" r="5.5" fill="#fff3d0" stroke="#d97c95" strokeWidth="2" />
    <circle cx="162" cy="174" r="12" fill="url(#bloomoth-pink)" stroke={INK} strokeWidth="2.8" opacity="0.92" />
    <circle cx="162" cy="174" r="5.5" fill="#fff3d0" stroke="#d97c95" strokeWidth="2" />

    {/* lower-wing sheen and dust specks */}
    <path d="M112 146 C98 160 84 174 68 188 C84 184 102 166 114 144 Z" fill="#fff6dc" opacity="0.2" />
    <path d="M128 146 C142 160 156 174 172 188 C156 184 138 166 126 144 Z" fill="#fff6dc" opacity="0.18" />
    <g fill="#fff7dc" opacity="0.45">
      <circle cx="74" cy="162" r="1.8" />
      <circle cx="92" cy="178" r="1.6" />
      <circle cx="166" cy="162" r="1.8" />
      <circle cx="148" cy="178" r="1.6" />
    </g>

    {/* antennae */}
    <g fill="none" strokeLinecap="round">
      <path d="M108 98 C94 86 84 72 86 54 C88 44 100 42 102 52" stroke={INK} strokeWidth="6" />
      <path d="M132 98 C146 86 156 72 154 54 C152 44 140 42 138 52" stroke={INK} strokeWidth="6" />
      <path d="M108 98 C94 86 84 72 86 54 C88 44 100 42 102 52" stroke="#c9a377" strokeWidth="2.8" />
      <path d="M132 98 C146 86 156 72 154 54 C152 44 140 42 138 52" stroke="#c9a377" strokeWidth="2.8" />
      <path d="M97 80 L88 80 M92 68 L82 64 M97 58 L88 52 M143 80 L152 80 M148 68 L158 64 M143 58 L152 52" stroke={INK} strokeWidth="2.6" />
    </g>
    <circle cx="102" cy="52" r="4.4" fill="#ffe27a" stroke={INK} strokeWidth="2.4" />
    <circle cx="138" cy="52" r="4.4" fill="#ffe27a" stroke={INK} strokeWidth="2.4" />

    {/* fluffy body */}
    <g fill="url(#bloomoth-fur)" stroke={INK} strokeWidth="3.6">
      <circle cx="104" cy="176" r="9" />
      <circle cx="120" cy="182" r="10" />
      <circle cx="136" cy="176" r="9" />
      <circle cx="142" cy="160" r="8" />
      <circle cx="98" cy="160" r="8" />
    </g>
    <ellipse cx="120" cy="146" rx="21" ry="36" fill="url(#bloomoth-fur)" stroke={INK} strokeWidth="5.2" />
    <path d="M104 138 C114 144 126 144 136 138 M103 150 C114 157 126 157 137 150 M106 164 C115 170 125 170 134 164" fill="none" stroke="#c9a377" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
    <path d="M98 143 C86 142 80 148 80 156 C88 154 94 154 100 156 Z" fill="url(#bloomoth-fur)" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
    <path d="M142 143 C154 142 160 148 160 156 C152 154 146 154 140 156 Z" fill="url(#bloomoth-fur)" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
    <circle cx="80" cy="156" r="5" fill="url(#bloomoth-fur)" stroke={INK} strokeWidth="3.2" />
    <circle cx="160" cy="156" r="5" fill="url(#bloomoth-fur)" stroke={INK} strokeWidth="3.2" />

    {/* shading pass: lower-body shadow and extra fur strokes */}
    <path d="M102 168 C110 186 130 190 142 172 C142 188 130 198 120 198 C108 198 100 186 102 168 Z" fill="#6a5636" opacity="0.2" />
    <g fill="none" stroke="#c9a377" strokeWidth="2.2" strokeLinecap="round" opacity="0.8">
      <path d="M112 142 l4 -3 M118 148 l4 -3 M124 142 l4 -3 M113 158 l4 -3 M127 158 l4 -3 M118 170 l4 -3 M124 176 l4 -3 M120 136 l4 -3 M106 168 l3 -2 M134 168 l3 -2" />
    </g>

    {/* head */}
    <path d="M108 96 C104 90 106 86 110 84 M114 94 C113 86 115 82 119 80 M121 94 C122 86 124 83 128 82 M127 96 C130 90 134 88 137 87" fill="none" stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
    <circle cx="120" cy="109" r="22" fill="url(#bloomoth-fur)" stroke={INK} strokeWidth="5.2" />
    <circle cx="100" cy="113" r="8" fill="url(#bloomoth-fur)" stroke={INK} strokeWidth="3.6" />
    <circle cx="140" cy="113" r="8" fill="url(#bloomoth-fur)" stroke={INK} strokeWidth="3.6" />
    <ellipse cx="111" cy="109" rx="5.6" ry="7.4" fill={INK} />
    <ellipse cx="129" cy="109" rx="5.6" ry="7.4" fill={INK} />
    <circle cx="109.2" cy="106" r="2.2" fill="#fffbe8" />
    <circle cx="127.2" cy="106" r="2.2" fill="#fffbe8" />
    <circle cx="113.2" cy="112" r="1.2" fill="#ffe9b8" opacity="0.85" />
    <circle cx="131.2" cy="112" r="1.2" fill="#ffe9b8" opacity="0.85" />
    <ellipse cx="104" cy="118" rx="5" ry="2.8" fill="#f08ea4" opacity="0.55" />
    <ellipse cx="136" cy="118" rx="5" ry="2.8" fill="#f08ea4" opacity="0.55" />
    <path d="M115 118 Q120 123 125 118" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
    <path d="M106 103 L106 108 M134 103 L134 108" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" opacity="0.5" />

    {/* shading pass: head highlight and fur strokes; grass tell: leaf sprout tufts and green eye glints */}
    <path d="M103 105 C104 93 112 86 124 86 C114 91 108 99 107 110 Z" fill="#fff6dc" opacity="0.45" />
    <path d="M112 100 l4 2 M124 98 l4 2" fill="none" stroke="#c9a377" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
    <circle cx="108" cy="112" r="1.3" fill="#c9ef8e" opacity="0.95" />
    <circle cx="127.6" cy="112" r="1.3" fill="#c9ef8e" opacity="0.95" />
    <path d="M106 96 C100 90 94 88 88 90 C92 95 98 98 106 98 Z" fill="#8fc47a" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
    <path d="M134 96 C140 90 146 88 152 90 C148 95 142 98 134 98 Z" fill="#8fc47a" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
    <path d="M96 92 C95 88 97 85 100 84 M146 92 C147 88 145 85 142 84" fill="none" stroke="#4f7f63" strokeWidth="1.8" strokeLinecap="round" opacity="0.8" />

    {/* glowing pollen */}
    <g fill="#ffe27a">
      <circle cx="36" cy="140" r="7" opacity="0.2" />
      <circle cx="36" cy="140" r="2.8" />
      <circle cx="44" cy="154" r="5" opacity="0.2" />
      <circle cx="44" cy="154" r="2" />
      <circle cx="204" cy="134" r="8" opacity="0.2" />
      <circle cx="204" cy="134" r="3.2" />
      <circle cx="198" cy="148" r="5" opacity="0.2" />
      <circle cx="198" cy="148" r="2" />
      <circle cx="70" cy="36" r="6" opacity="0.2" />
      <circle cx="70" cy="36" r="2.4" />
      <circle cx="174" cy="40" r="5" opacity="0.2" />
      <circle cx="174" cy="40" r="2" />
    </g>
    <Spark x={52} y={106} s={0.7} fill="#fff3b0" opacity={0.85} />
    <Spark x={190} y={112} s={0.75} fill="#fff3b0" opacity={0.85} />
    <Spark x={120} y={40} s={0.6} fill="#fff7d6" opacity={0.8} />
    <g fill="url(#bloomoth-pink)" opacity="0.85">
      <ellipse cx="70" cy="148" rx="4.5" ry="2.4" transform="rotate(-24 70 148)" />
      <ellipse cx="182" cy="124" rx="4" ry="2.2" transform="rotate(30 182 124)" />
      <ellipse cx="150" cy="212" rx="3.6" ry="2" transform="rotate(14 150 212)" />
    </g>
    {/* grass tell: drifting blossom sprites */}
    <Petal x={56} y={124} s={0.9} r={-12} />
    <Petal x={186} y={118} s={0.7} r={18} />
    </g>
  </svg>
);

/* --------------------------- EVOLVED PYRELASH ------------------------- */
/** Ascended Pyrelash: molten flame wings, magma horns and an ember crown arc. */
const EvolvedPyrelash: FC<EvolvedArtProps> = ({ uid, className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={`${uid}-wing`} x1="0" y1="1" x2="0.6" y2="0">
        <stop offset="0" stopColor="#d9431f" />
        <stop offset="0.5" stopColor="#ff9a3c" />
        <stop offset="1" stopColor="#ffe57a" />
      </linearGradient>
      <linearGradient id={`${uid}-horn`} x1="0" y1="1" x2="0.4" y2="0">
        <stop offset="0" stopColor="#3a2a3a" />
        <stop offset="0.55" stopColor="#b04a2a" />
        <stop offset="1" stopColor="#ffd166" />
      </linearGradient>
      <radialGradient id={`${uid}-glow`} cx="50%" cy="50%" r="50%">
        <stop offset="0" stopColor="#ffb347" stopOpacity="0.4" />
        <stop offset="1" stopColor="#ff7a2f" stopOpacity="0" />
      </radialGradient>
    </defs>
    <circle cx="130" cy="94" r="82" fill={`url(#${uid}-glow)`} opacity="0.55" />
    {/* molten flame wings */}
    <path
      d="M120 142 C106 118 92 84 90 42 C106 58 118 78 124 96 C130 80 136 66 148 52 C146 86 138 120 132 146 Z"
      fill={`url(#${uid}-wing)`}
      stroke={INK}
      strokeWidth="4.6"
      strokeLinejoin="round"
    />
    <path
      d="M132 140 C142 112 148 82 150 36 C160 56 162 80 160 102 C166 94 170 88 176 84 C172 108 160 130 146 146 Z"
      fill={`url(#${uid}-wing)`}
      stroke={INK}
      strokeWidth="4.6"
      strokeLinejoin="round"
    />
    <g fill="none" strokeLinecap="round" opacity="0.8">
      <path d="M118 134 C108 110 100 84 96 58" stroke="#fff3b0" strokeWidth="2.6" />
      <path d="M126 132 C132 110 140 84 146 66" stroke="#fff3b0" strokeWidth="2.2" />
      <path d="M140 132 C146 108 150 84 152 56" stroke="#fff3b0" strokeWidth="2.6" />
      <path d="M150 136 C158 118 164 104 170 92" stroke="#fff3b0" strokeWidth="2" />
    </g>
    {/* magma horns */}
    <path
      d="M183 122 C174 112 168 98 168 82 C178 90 186 100 191 112 C189 116 186 120 183 122 Z"
      fill={`url(#${uid}-horn)`}
      stroke={INK}
      strokeWidth="4"
      strokeLinejoin="round"
    />
    <path
      d="M193 119 C198 104 206 92 218 82 C214 96 210 108 203 120 C200 121 196 121 193 119 Z"
      fill={`url(#${uid}-horn)`}
      stroke={INK}
      strokeWidth="4"
      strokeLinejoin="round"
    />
    <circle cx="170" cy="86" r="3" fill="#ffe27a" />
    <circle cx="214" cy="86" r="3" fill="#ffe27a" />
    <path d="M176 106 C180 110 186 112 192 111" fill="none" stroke="#ffd166" strokeWidth="2.2" strokeLinecap="round" opacity="0.8" />
    {/* ember crown arc and floating embers */}
    <path d="M164 98 C178 76 206 68 226 82" fill="none" stroke="#ffd76a" strokeWidth="3.2" strokeDasharray="3 8" strokeLinecap="round" opacity="0.9" />
    <circle cx="196" cy="64" r="2.8" fill="#ffe27a" />
    <circle cx="196" cy="64" r="6" fill="#ffb13b" opacity="0.25" />
    <circle cx="213" cy="72" r="2.2" fill="#ffb13b" />
    <circle cx="164" cy="68" r="2.2" fill="#ff9a3c" />
    <circle cx="124" cy="30" r="2" fill="#ffe27a" />
    <circle cx="96" cy="28" r="1.8" fill="#ffb13b" opacity="0.9" />
    <circle cx="184" cy="44" r="1.8" fill="#ffe27a" opacity="0.9" />
    {/* molten collar at the base of the wings */}
    <path d="M112 148 C128 158 148 158 162 148" fill="none" stroke="#ffe27a" strokeWidth="4.6" strokeLinecap="round" opacity="0.75" />
  </svg>
);

/* --------------------------- EVOLVED BLOOMOTH ------------------------- */
/** Ascended Bloomoth: grand moonpetal wings, a crescent-moon halo and drifting blossom sprites. */
const EvolvedBloomoth: FC<EvolvedArtProps> = ({ uid, className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={`${uid}-wing`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#eaf7dc" stopOpacity="0.92" />
        <stop offset="0.55" stopColor="#b9e3d6" stopOpacity="0.88" />
        <stop offset="1" stopColor="#fff3c4" stopOpacity="0.92" />
      </linearGradient>
      <linearGradient id={`${uid}-moon`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fff6d8" />
        <stop offset="1" stopColor="#ffd98a" />
      </linearGradient>
      <radialGradient id={`${uid}-halo`} cx="50%" cy="50%" r="50%">
        <stop offset="0" stopColor="#fff6c8" stopOpacity="0.8" />
        <stop offset="1" stopColor="#ffe27a" stopOpacity="0" />
      </radialGradient>
    </defs>
    {/* grand moonpetal wings */}
    <path
      d="M100 120 C78 106 48 84 8 46 C44 30 74 42 94 64 C90 48 92 30 98 16 C104 36 104 58 100 78 C108 92 110 110 100 120 Z"
      fill={`url(#${uid}-wing)`}
      stroke={INK}
      strokeWidth="4.6"
      strokeLinejoin="round"
    />
    <path
      d="M130 120 C152 106 182 84 222 46 C186 30 156 42 136 64 C140 48 138 30 132 16 C126 36 126 58 130 78 C122 92 120 110 130 120 Z"
      fill={`url(#${uid}-wing)`}
      stroke={INK}
      strokeWidth="4.6"
      strokeLinejoin="round"
    />
    <g fill="none" stroke="#4f7f63" strokeWidth="2.2" strokeLinecap="round" opacity="0.55">
      <path d="M92 108 C70 86 46 66 22 50" />
      <path d="M94 86 C86 68 88 46 94 28" />
      <path d="M86 94 C64 82 48 74 32 70" />
      <path d="M138 108 C160 86 184 66 208 50" />
      <path d="M136 86 C144 68 142 46 136 28" />
      <path d="M144 94 C166 82 182 74 198 70" />
    </g>
    <g fill="#fff7dc" opacity="0.8">
      <circle cx="34" cy="52" r="2.4" />
      <circle cx="56" cy="62" r="1.8" />
      <circle cx="78" cy="44" r="2" />
      <circle cx="196" cy="52" r="2.4" />
      <circle cx="174" cy="62" r="1.8" />
      <circle cx="152" cy="44" r="2" />
    </g>
    {/* crescent-moon halo above the crown */}
    <circle cx="114" cy="40" r="36" fill={`url(#${uid}-halo)`} />
    <path
      d="M96 46 C94 28 110 14 130 16 C116 22 106 34 106 50 C106 54 107 58 109 61 C101 58 97 53 96 46 Z"
      fill={`url(#${uid}-moon)`}
      stroke="#8a6a2a"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    <circle cx="144" cy="30" r="2.6" fill="#fff3c4" />
    <circle cx="86" cy="26" r="2" fill="#fff3c4" opacity="0.9" />
    <circle cx="154" cy="48" r="1.8" fill="#ffe27a" opacity="0.9" />
    {/* floating moonpetals */}
    <g fill="#ffd3dc" stroke={INK} strokeWidth="1.6" opacity="0.95">
      <ellipse cx="66" cy="140" rx="4.6" ry="2.6" transform="rotate(-28 66 140)" />
      <ellipse cx="170" cy="136" rx="4.6" ry="2.6" transform="rotate(24 170 136)" />
      <ellipse cx="114" cy="200" rx="4" ry="2.2" transform="rotate(-8 114 200)" />
    </g>
  </svg>
);

export const MONSTER_ART_B: Record<string, FC<MonsterArtProps>> = {
  pyrelash: Pyrelash,
  bloomoth: Bloomoth,
};

export const EVOLVED_ART_B: Record<string, FC<EvolvedArtProps>> = {
  pyrelash: EvolvedPyrelash,
  bloomoth: EvolvedBloomoth,
};
