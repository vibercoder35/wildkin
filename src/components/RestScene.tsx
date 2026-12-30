import type { CSSProperties } from 'react';
import { MonsterArt } from '../art/MonsterArt';
import { getMonsterDef } from '../game/rules';
import type { MonsterInstance } from '../game/types';

const SPARKS = [
  { left: 46, bottom: 30, delay: 0, dur: 2.8 },
  { left: 52, bottom: 34, delay: 0.5, dur: 3.3 },
  { left: 57, bottom: 26, delay: 1.1, dur: 2.6 },
  { left: 49, bottom: 22, delay: 1.7, dur: 3.1 },
  { left: 61, bottom: 36, delay: 2.2, dur: 3.6 },
  { left: 43, bottom: 38, delay: 2.7, dur: 3.0 },
];

const STARS = [
  { x: 34, y: 30, r: 1.6 },
  { x: 76, y: 18, r: 1.2 },
  { x: 118, y: 40, r: 1.4 },
  { x: 228, y: 26, r: 1.5 },
  { x: 276, y: 44, r: 1.2 },
  { x: 312, y: 20, r: 1.7 },
  { x: 154, y: 14, r: 1.1 },
  { x: 196, y: 34, r: 1.3 },
];

/** Rest-site scene: the party rests around a flickering campfire. */
export function RestScene({ party }: { party: MonsterInstance[] }) {
  const members = party.slice(0, 3);
  const names = members.map((member) => getMonsterDef(member.speciesId).name).join(', ');
  return (
    <div className="rest-scene" role="img" aria-label={names ? `Campfire with ${names}` : 'Campfire'}>
      <svg className="rest-scene__sky" viewBox="0 0 340 180" aria-hidden="true" focusable="false">
        <defs>
          <radialGradient id="rest-scene-warm" cx="50%" cy="80%" r="64%">
            <stop offset="0" stopColor="#ffcf7a" stopOpacity="0.55" />
            <stop offset="0.55" stopColor="#ff9d3d" stopOpacity="0.18" />
            <stop offset="1" stopColor="#ff9d3d" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="170" cy="128" r="150" fill="url(#rest-scene-warm)" />
        <g fill="#ffe38c">
          {STARS.map((star, index) => (
            <circle key={index} cx={star.x} cy={star.y} r={star.r} opacity={0.55 + (index % 3) * 0.15} />
          ))}
        </g>
        <ellipse cx="170" cy="166" rx="152" ry="17" fill="#0a1d17" opacity="0.6" />
        <path d="M0 170 C50 158 96 174 150 166 C210 156 260 174 340 162 L340 180 L0 180 Z" fill="#07130f" />
        <g stroke="#1a120c" strokeWidth="4" strokeLinejoin="round">
          <path d="M136 166 L198 156 L206 164 L142 174 Z" fill="#6b4426" />
          <path d="M204 166 L142 156 L134 164 L198 174 Z" fill="#57361e" />
        </g>
      </svg>
      {members.map((member, index) => {
        const def = getMonsterDef(member.speciesId);
        return (
          <span key={member.uid} className={`rest-scene__mon rest-scene__mon--${index} rest-scene__mon--n${members.length}`}>
            <MonsterArt monsterId={def.id} className={`rest-scene__art anim-idle anim-idle--${def.element}`} />
          </span>
        );
      })}
      <svg className="rest-scene__fire" viewBox="0 0 340 180" aria-hidden="true" focusable="false">
        <g className="rest-scene__flame rest-scene__flame--outer">
          <path
            d="M170 94 C190 116 198 140 188 158 C184 166 176 170 170 170 C164 170 156 166 152 158 C142 140 150 116 170 94 Z"
            fill="#ff7a2f"
            stroke="#13251f"
            strokeWidth="4"
            strokeLinejoin="round"
          />
        </g>
        <g className="rest-scene__flame rest-scene__flame--mid">
          <path d="M170 112 C182 126 186 142 180 154 C177 160 173 164 170 164 C167 164 163 160 160 154 C154 142 158 126 170 112 Z" fill="#ffb347" />
        </g>
        <g className="rest-scene__flame rest-scene__flame--inner">
          <path d="M170 128 C177 137 179 146 176 153 C174 157 172 159 170 159 C168 159 166 157 164 153 C161 146 163 137 170 128 Z" fill="#ffe27a" />
        </g>
      </svg>
      {SPARKS.map((spark, index) => (
        <span
          key={index}
          className="rest-spark"
          style={
            {
              left: `${spark.left}%`,
              bottom: `${spark.bottom}%`,
              animationDelay: `${spark.delay}s`,
              animationDuration: `${spark.dur}s`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
