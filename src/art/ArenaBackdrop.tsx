import type { CSSProperties, ReactNode } from 'react';
import type { Element } from '../game/types';

const SCENES: Record<Element, ReactNode> = {
  fire: (
    <>
      <path d="M0 170 C60 140 90 150 130 166 C180 186 220 150 280 160 C330 168 370 150 400 158 L400 200 L0 200 Z" fill="#33120c" />
      <path d="M44 200 L84 118 L104 142 L128 96 L160 200 Z" fill="#4b1b12" stroke="#1b0d0a" strokeWidth="3" strokeLinejoin="round" />
      <path d="M250 200 L286 128 L306 150 L332 112 L372 200 Z" fill="#43170f" stroke="#1b0d0a" strokeWidth="3" strokeLinejoin="round" />
      <path d="M128 96 L120 132 L134 150 L124 176 M332 112 L324 146 L340 162 L330 184" fill="none" stroke="#ff7a3d" strokeWidth="4" strokeLinecap="round" />
      <path d="M128 96 L132 120 L122 140 L134 162" fill="none" stroke="#ffd166" strokeWidth="2" strokeLinecap="round" opacity="0.85" />
      <path d="M84 118 C92 102 104 96 116 94 C112 106 104 112 104 142 Z" fill="#ff9a3c" opacity="0.55" />
      <path d="M286 128 C292 114 302 108 312 106 C308 116 302 122 302 150 Z" fill="#ff9a3c" opacity="0.4" />
    </>
  ),
  water: (
    <>
      <path d="M0 158 C50 142 86 168 130 156 C176 144 210 166 252 154 C300 140 342 162 400 148 L400 200 L0 200 Z" fill="#123a58" opacity="0.9" />
      <path d="M0 172 C56 158 96 180 146 170 C196 160 236 182 286 170 C338 158 370 176 400 168 L400 200 L0 200 Z" fill="#1c5e8c" />
      <path d="M0 186 C60 176 110 194 170 186 C230 178 280 194 340 186 C365 182 385 186 400 184 L400 200 L0 200 Z" fill="#56b8f0" opacity="0.55" />
      <g fill="none" stroke="#9fe4ff" strokeLinecap="round" opacity="0.7">
        <path d="M26 168 q10 -8 20 0 t20 0" strokeWidth="2.4" />
        <path d="M300 164 q10 -8 20 0 t20 0" strokeWidth="2.4" />
      </g>
      <g fill="none" stroke="#0c2c42" strokeWidth="3.4" strokeLinecap="round">
        <path d="M338 196 C340 176 342 160 348 146 M352 196 C354 172 358 158 364 150 M326 196 C326 180 324 168 320 158" />
      </g>
      <ellipse cx="348" cy="142" rx="4" ry="9" fill="#8a6a3f" />
    </>
  ),
  grass: (
    <>
      <path d="M0 160 C70 132 140 152 210 140 C280 128 340 146 400 138 L400 200 L0 200 Z" fill="#173a24" opacity="0.9" />
      <g stroke="#0e2a18" strokeWidth="4" strokeLinecap="round" fill="none">
        <path d="M46 170 L50 118 M50 128 L34 112 M50 120 L66 104" />
        <path d="M352 172 L348 112 M348 124 L366 108 M348 116 L332 100" />
      </g>
      <g fill="#2c5a33">
        <circle cx="48" cy="104" r="22" />
        <circle cx="350" cy="100" r="24" />
      </g>
      <g fill="#4f8a48" opacity="0.9">
        <circle cx="40" cy="98" r="13" />
        <circle cx="342" cy="94" r="14" />
      </g>
      <path d="M0 178 C60 168 120 184 190 176 C260 168 330 182 400 172 L400 200 L0 200 Z" fill="#356b38" opacity="0.75" />
      <g fill="#c9ef8e" opacity="0.7">
        <ellipse cx="120" cy="150" rx="5" ry="2.4" transform="rotate(-24 120 150)" />
        <ellipse cx="276" cy="156" rx="5" ry="2.4" transform="rotate(20 276 156)" />
      </g>
    </>
  ),
  electric: (
    <>
      <path d="M0 152 C52 138 96 160 150 148 C206 136 250 162 300 150 C344 140 372 152 400 144 L400 200 L0 200 Z" fill="#2b2a1c" />
      <path d="M20 200 L72 96 L100 132 L124 104 L156 200 Z" fill="#3e3a24" stroke="#16160e" strokeWidth="3" strokeLinejoin="round" />
      <path d="M254 200 L292 84 L318 126 L344 94 L386 200 Z" fill="#35321f" stroke="#16160e" strokeWidth="3" strokeLinejoin="round" />
      <path d="M292 84 L300 116 L288 132 L302 154 L296 176" fill="none" stroke="#ffe27a" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M72 96 L80 122 L70 140 L80 160" fill="none" stroke="#ffe27a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" opacity="0.8" />
      <path d="M196 110 L214 132 L200 138 L224 162" fill="none" stroke="#fff0a2" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" opacity="0.85" />
      <path d="M0 132 C40 120 80 134 120 128 C160 122 200 138 240 130 C290 120 340 138 400 126 L400 148 L0 152 Z" fill="#5a5636" opacity="0.65" />
    </>
  ),
  earth: (
    <>
      <path d="M0 158 C60 146 120 160 190 152 C260 144 330 158 400 148 L400 200 L0 200 Z" fill="#3a2412" />
      <g fill="#6a3f1c" stroke="#2a1a0c" strokeWidth="3" strokeLinejoin="round">
        <path d="M18 200 L44 140 L110 140 L132 200 Z" />
        <path d="M260 200 L282 150 L346 150 L372 200 Z" />
      </g>
      <g fill="#c48a4e" opacity="0.85">
        <path d="M44 140 L110 140 L104 152 L50 152 Z" />
        <path d="M282 150 L346 150 L342 160 L286 160 Z" />
      </g>
      <path d="M0 178 C64 168 130 184 200 176 C270 168 330 182 400 172 L400 200 L0 200 Z" fill="#7a4a22" opacity="0.6" />
      <g fill="#a67848" stroke="#2a1a0c" strokeWidth="2.4">
        <path d="M164 190 L176 176 L190 188 L184 200 L162 200 Z" />
        <path d="M226 196 L236 184 L248 194 L244 200 L226 200 Z" />
      </g>
    </>
  ),
  frost: (
    <>
      <path d="M0 164 C60 148 120 166 190 156 C260 146 330 164 400 152 L400 200 L0 200 Z" fill="#1d3f52" />
      <g fill="#a6dcef" stroke="#244b60" strokeWidth="3" strokeLinejoin="round">
        <path d="M24 200 L58 106 L82 142 L102 118 L130 200 Z" />
        <path d="M270 200 L300 96 L326 140 L346 112 L382 200 Z" />
      </g>
      <g fill="#e3f6fb">
        <path d="M58 106 L46 132 L60 146 L50 168 L54 200 L40 200 Z" opacity="0.55" />
        <path d="M300 96 L290 126 L304 144 L294 168 L298 200 L284 200 Z" opacity="0.55" />
      </g>
      <path d="M0 184 C70 172 140 188 210 180 C280 172 340 186 400 178 L400 200 L0 200 Z" fill="#d3f1ff" opacity="0.35" />
    </>
  ),
};

/* Deterministic particle seeds: stable between renders, varied enough to feel alive. */
const PARTICLE_SEEDS = [
  { left: 8, bottom: 16, delay: 0, dur: 4.4, scale: 0.85 },
  { left: 17, bottom: 34, delay: 0.7, dur: 5.2, scale: 1 },
  { left: 28, bottom: 22, delay: 1.5, dur: 3.9, scale: 0.7 },
  { left: 38, bottom: 44, delay: 2.2, dur: 5.8, scale: 1.1 },
  { left: 49, bottom: 28, delay: 0.3, dur: 4.8, scale: 0.8 },
  { left: 60, bottom: 48, delay: 1.1, dur: 5.5, scale: 1.05 },
  { left: 71, bottom: 24, delay: 2.8, dur: 4.1, scale: 0.75 },
  { left: 82, bottom: 38, delay: 0.9, dur: 5.1, scale: 0.95 },
  { left: 92, bottom: 18, delay: 1.9, dur: 4.6, scale: 0.8 },
];

/** Element-themed landscape and drifting particles shown behind the enemy in battle. */
export function ArenaBackdrop({ element }: { element: Element }) {
  return (
    <div className={`arena-scene arena-scene--${element}`} aria-hidden="true">
      <svg className="arena-scene__land" viewBox="0 0 400 200" preserveAspectRatio="xMidYMax slice" focusable="false">
        {SCENES[element]}
      </svg>
      <div className="arena-particles">
        {PARTICLE_SEEDS.map((seed, index) => (
          <span
            key={index}
            className="arena-particle"
            style={
              {
                left: `${seed.left}%`,
                bottom: `${seed.bottom}%`,
                animationDelay: `${seed.delay}s`,
                animationDuration: `${seed.dur}s`,
                '--p-scale': seed.scale,
              } as CSSProperties
            }
          />
        ))}
      </div>
    </div>
  );
}
