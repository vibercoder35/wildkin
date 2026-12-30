import type { FC } from 'react';
import type { EvolvedArtProps, MonsterArtProps } from './types';

const INK = '#13251f';

const Flake: FC<{ x: number; y: number; s?: number; color?: string; opacity?: number }> = ({
  x,
  y,
  s = 1,
  color = '#eafaff',
  opacity = 0.85,
}) => (
  <g
    transform={`translate(${x} ${y}) scale(${s})`}
    fill="none"
    stroke={color}
    strokeWidth="2.4"
    strokeLinecap="round"
    opacity={opacity}
  >
    <path d="M0 -8V8M-7 -4L7 4M7 -4L-7 4" />
  </g>
);

const Pebblit: FC<MonsterArtProps> = ({ className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id="peb-body" cx="42%" cy="30%" r="75%">
        <stop offset="0%" stopColor="#e2b57a" />
        <stop offset="70%" stopColor="#a8703e" />
        <stop offset="100%" stopColor="#7b4d28" />
      </radialGradient>
      <linearGradient id="peb-rock" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#c99660" />
        <stop offset="100%" stopColor="#85603c" />
      </linearGradient>
    </defs>
    <ellipse cx="120" cy="208" rx="70" ry="15" fill="#0d1f19" opacity="0.25" />
    {/* hop: body lifted off the ground, pebbles and dust kicked up below */}
    <ellipse cx="120" cy="211" rx="50" ry="6.5" fill="#0d1f19" opacity="0.15" />
    <g transform="translate(0 -9)">
    <path d="M58 170 C34 160 30 136 44 128" fill="none" stroke="#13251f" strokeWidth="22" strokeLinecap="round" />
    <path d="M58 170 C34 160 30 136 44 128" fill="none" stroke="#c99660" strokeWidth="10" strokeLinecap="round" />
    <ellipse cx="122" cy="150" rx="68" ry="58" fill="url(#peb-body)" stroke={INK} strokeWidth="6" />
    <path d="M63 166 C74 190 96 203 122 206 C148 204 172 190 183 164 C168 182 148 192 122 194 C98 192 78 180 63 166 Z" fill="#0b1f19" opacity="0.16" />
    <ellipse cx="122" cy="166" rx="40" ry="32" fill="#f1d5a8" opacity="0.85" />
    <path
      d="M76 120 L92 88 L124 80 L150 96 L142 126 L104 134 Z"
      fill="url(#peb-rock)"
      stroke={INK}
      strokeWidth="5.5"
      strokeLinejoin="round"
    />
    <path d="M98 96 L116 92 M106 114 L132 108" fill="none" stroke="#5f4329" strokeWidth="3.2" strokeLinecap="round" opacity="0.7" />
    <ellipse cx="124" cy="134" rx="48" ry="40" fill="url(#peb-body)" stroke={INK} strokeWidth="6" />
    <path d="M92 110 C104 100 122 97 138 101 C122 103 108 109 100 119 Z" fill="#fff6dc" opacity="0.28" />
    <g fill="none" stroke="#5f4329" strokeWidth="2.2" strokeLinecap="round" opacity="0.32">
      <path d="M80 150 l10 4 M74 162 l9 3 M158 136 l8 -4 M166 150 l8 -3" />
    </g>
    <circle cx="72" cy="86" r="3.4" fill="#b98a5c" opacity="0.9" />
    <circle cx="178" cy="88" r="2.6" fill="#c99660" opacity="0.85" />
    <path d="M62 100 C56 94 56 88 60 82 M188 102 C194 96 194 90 190 84" fill="none" stroke="#c99660" strokeWidth="2.4" strokeLinecap="round" opacity="0.65" />
    <circle cx="106" cy="127.5" r="1.6" fill="#ffb347" />
    <circle cx="146" cy="127.5" r="1.6" fill="#ffb347" />
    <circle cx="88" cy="104" r="13" fill="#a8703e" stroke={INK} strokeWidth="5.5" />
    <circle cx="160" cy="104" r="13" fill="#a8703e" stroke={INK} strokeWidth="5.5" />
    <circle cx="88" cy="104" r="5.5" fill="#f1c1a6" />
    <circle cx="160" cy="104" r="5.5" fill="#f1c1a6" />
    <ellipse cx="124" cy="148" rx="25" ry="18" fill="#f1d5a8" />
    <ellipse cx="124" cy="138" rx="10" ry="8" fill="#e58e86" stroke={INK} strokeWidth="4.5" />
    <circle cx="104" cy="126" r="6.5" fill={INK} />
    <circle cx="144" cy="126" r="6.5" fill={INK} />
    <circle cx="102" cy="123.5" r="2.2" fill="#fff8e8" />
    <circle cx="142" cy="123.5" r="2.2" fill="#fff8e8" />
    <path
      d="M96 150 L74 146 M96 156 L76 160 M152 150 L174 146 M152 156 L172 160"
      fill="none"
      stroke={INK}
      strokeWidth="3"
      strokeLinecap="round"
      opacity="0.65"
    />
    <g fill="#f4e3c4" stroke={INK} strokeWidth="4.5" strokeLinejoin="round">
      <path d="M72 184 L58 196 L74 194 L72 204 L88 190 Z" />
      <path d="M152 184 L166 196 L150 194 L152 204 L136 190 Z" />
      <path d="M98 192 L92 206 L102 200 L106 208 L110 192 Z" />
      <path d="M130 192 L136 206 L126 200 L122 208 L118 192 Z" />
    </g>
    </g>
    <path d="M76 214 l7 -5 8 4 -2 7 -11 0 z" fill="#b98a5c" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
    <path d="M148 216 l6 -4 7 3 -2 6 -9 0 z" fill="#9f7550" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
    <circle cx="62" cy="202" r="3.2" fill="#d8b06a" opacity="0.7" />
    <circle cx="184" cy="200" r="2.6" fill="#d8b06a" opacity="0.65" />
    <path d="M112 214 l8 0 M124 217 l8 0" stroke="#c99660" strokeWidth="2.4" strokeLinecap="round" opacity="0.65" />
    <path d="M34 206 L44 198 L54 204 L48 214 L36 214 Z" fill="#b98a5c" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    <path d="M186 208 L196 201 L206 207 L200 214 L188 214 Z" fill="#9f7550" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
  </svg>
);

const Flurrin: FC<MonsterArtProps> = ({ className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="flu-fur" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#f8fdff" />
        <stop offset="60%" stopColor="#c9e9f5" />
        <stop offset="100%" stopColor="#93c9e0" />
      </linearGradient>
    </defs>
    <ellipse cx="120" cy="208" rx="66" ry="14" fill="#0d1f19" opacity="0.25" />
    <circle cx="62" cy="174" r="17" fill="#f4fcff" stroke={INK} strokeWidth="6" />
    <ellipse cx="116" cy="166" rx="54" ry="44" fill="url(#flu-fur)" stroke={INK} strokeWidth="6" />
    <path d="M66 152 C76 184 98 205 118 206 C138 205 158 188 168 160 C154 180 136 190 118 190 C98 190 80 174 66 152 Z" fill="#0b1f19" opacity="0.14" />
    <path d="M72 150 C78 136 92 126 110 122 C94 130 82 142 78 156 Z" fill="#ffffff" opacity="0.5" />
    <ellipse cx="116" cy="178" rx="30" ry="22" fill="#ffffff" opacity="0.7" />
    <ellipse cx="84" cy="200" rx="26" ry="12" fill="#e7f6fc" stroke={INK} strokeWidth="6" />
    <ellipse cx="148" cy="200" rx="24" ry="12" fill="#e7f6fc" stroke={INK} strokeWidth="6" />
    <g fill="none" stroke="#7fb4cc" strokeWidth="2.2" strokeLinecap="round" opacity="0.38">
      <path d="M86 160 l8 4 M80 172 l8 3 M148 158 l8 -4 M156 172 l7 -3" />
    </g>
    <path
      d="M112 92 C100 62 98 34 110 22 C126 34 134 62 130 94 Z"
      fill="url(#flu-fur)"
      stroke={INK}
      strokeWidth="6"
      strokeLinejoin="round"
    />
    <path d="M116 86 C108 64 108 44 112 34 C120 46 124 64 122 88 Z" fill="#f3c7d3" />
    <path
      d="M148 96 C150 66 162 40 176 32 C186 50 184 78 168 102 Z"
      fill="url(#flu-fur)"
      stroke={INK}
      strokeWidth="6"
      strokeLinejoin="round"
    />
    <path d="M156 92 C160 70 168 52 174 44 C180 56 176 76 166 94 Z" fill="#f3c7d3" />
    {/* head tilted with curiosity */}
    <g transform="rotate(-5 138 128)">
    <ellipse cx="138" cy="128" rx="44" ry="38" fill="url(#flu-fur)" stroke={INK} strokeWidth="6" />
    <path d="M106 110 C116 98 132 94 146 96 C130 100 118 106 110 118 Z" fill="#ffffff" opacity="0.55" />
    <path d="M164 138 l7 3 M168 148 l6 2" fill="none" stroke="#7fb4cc" strokeWidth="2.2" strokeLinecap="round" opacity="0.4" />
    <path d="M98 136 C92 144 92 152 100 156 M178 136 C184 144 184 152 176 156" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
    <circle cx="122" cy="122" r="7" fill={INK} />
    <circle cx="154" cy="122" r="7" fill={INK} />
    <circle cx="119.5" cy="119.5" r="2.4" fill="#ffffff" />
    <circle cx="151.5" cy="119.5" r="2.4" fill="#ffffff" />
    <path d="M138 132 l6 5 -6 5 -6 -5 z" fill="#e98a99" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
    <path
      d="M138 142 v5 M138 147 c-5 5 -11 4 -13 0 M138 147 c5 5 11 4 13 0"
      fill="none"
      stroke={INK}
      strokeWidth="3.8"
      strokeLinecap="round"
    />
    <path
      d="M130 94 l-6 -12 10 4 4 -12 6 12 8 -4 -6 13"
      fill="#eafaff"
      stroke={INK}
      strokeWidth="3.8"
      strokeLinejoin="round"
    />
    </g>
    <path d="M174 100 l4.5 -8 4.5 8 -4.5 8 z" fill="#d3f1ff" stroke="#58a8cb" strokeWidth="1.8" strokeLinejoin="round" />
    <circle cx="190" cy="130" r="6" fill="#eafaff" opacity="0.7" />
    <circle cx="198" cy="142" r="4" fill="#eafaff" opacity="0.6" />
    <circle cx="123" cy="121" r="1.7" fill="#9fe4ff" />
    <circle cx="155" cy="121" r="1.7" fill="#9fe4ff" />
    <Flake x={48} y={70} s={0.8} />
    <Flake x={208} y={96} s={0.7} opacity={0.75} color="#bfe6f5" />
    <Flake x={196} y={164} s={0.55} opacity={0.65} color="#bfe6f5" />
  </svg>
);

const Cragshell: FC<MonsterArtProps> = ({ className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id="cra-shell" cx="45%" cy="26%" r="80%">
        <stop offset="0%" stopColor="#c79763" />
        <stop offset="65%" stopColor="#8a5f3a" />
        <stop offset="100%" stopColor="#5d3f27" />
      </radialGradient>
      <linearGradient id="cra-skin" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#cfa16b" />
        <stop offset="100%" stopColor="#8f653c" />
      </linearGradient>
    </defs>
    <ellipse cx="120" cy="210" rx="86" ry="14" fill="#0d1f19" opacity="0.25" />
    <rect x="48" y="172" width="32" height="40" rx="15" fill="url(#cra-skin)" stroke={INK} strokeWidth="6" />
    <rect x="160" y="172" width="32" height="40" rx="15" fill="url(#cra-skin)" stroke={INK} strokeWidth="6" />
    <rect x="86" y="182" width="28" height="30" rx="13" fill="url(#cra-skin)" stroke={INK} strokeWidth="6" />
    <rect x="128" y="182" width="28" height="30" rx="13" fill="url(#cra-skin)" stroke={INK} strokeWidth="6" />
    <path d="M58 198 l0 10 M74 198 l0 10 M170 198 l0 10 M186 198 l0 10" stroke={INK} strokeWidth="4" strokeLinecap="round" opacity="0.6" />
    <path d="M36 170 C20 170 14 160 12 150 C24 154 34 152 42 146 Z" fill="url(#cra-skin)" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
    <path
      d="M34 178 C30 112 70 62 118 62 C168 62 206 112 204 178 Z"
      fill="url(#cra-shell)"
      stroke={INK}
      strokeWidth="6.5"
      strokeLinejoin="round"
    />
    <path d="M58 162 C78 178 102 184 120 184 C146 184 170 176 184 160 C168 172 144 176 120 176 C98 176 76 172 58 162 Z" fill="#0b1f19" opacity="0.2" />
    <path d="M74 108 C88 86 106 74 126 70 C108 80 94 94 84 114 Z" fill="#fff6dc" opacity="0.24" />
    <path
      d="M62 152 C70 114 92 90 120 84 C148 90 170 114 178 152 C150 166 90 166 62 152 Z"
      fill="#bd8d5d"
      stroke={INK}
      strokeWidth="4.5"
      strokeLinejoin="round"
    />
    <path
      d="M84 126 C92 108 104 98 120 94 C136 98 148 108 156 126 C138 136 102 136 84 126 Z"
      fill="#d3a878"
      stroke={INK}
      strokeWidth="4"
      strokeLinejoin="round"
    />
    <path d="M44 168 C86 182 154 182 196 168" fill="none" stroke={INK} strokeWidth="4" opacity="0.55" />
    <g fill="none" stroke="#5d3f27" strokeWidth="2.2" strokeLinecap="round" opacity="0.35">
      <path d="M84 146 l10 6 M110 152 l10 4 M150 150 l9 -5 M170 138 l7 -6" />
    </g>
    <g fill="none" stroke="#5d3f27" strokeWidth="2.2" strokeLinecap="round" opacity="0.3">
      <path d="M58 182 l10 6 M102 192 l10 4 M172 182 l10 -5 M140 192 l9 4" />
    </g>
    <g fill="#8fc77a" stroke={INK} strokeWidth="3.4" strokeLinejoin="round">
      <path d="M94 74 C90 60 98 50 106 46 C108 56 106 64 102 74 Z" />
      <path d="M110 64 C110 48 120 40 130 38 C130 50 124 60 118 68 Z" />
      <path d="M126 74 C134 62 146 58 154 60 C148 70 140 76 132 78 Z" />
    </g>
    <circle cx="106" cy="58" r="4.5" fill="#ffd76a" stroke={INK} strokeWidth="3" />
    <circle cx="144" cy="66" r="3.8" fill="#ffd76a" stroke={INK} strokeWidth="3" />
    {/* neck stretched out: tortoise peeks further from its shell */}
    <path d="M176 146 C188 132 210 126 226 140 L232 166 C224 180 204 186 186 182 Z" fill="url(#cra-skin)" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
    <path d="M184 144 C196 136 210 134 220 142" fill="none" stroke="#e0bd90" strokeWidth="3" strokeLinecap="round" opacity="0.55" />
    <g transform="translate(10 -14)">
    <path
      d="M186 152 C216 146 226 164 222 180 C218 194 196 198 178 188 Z"
      fill="url(#cra-skin)"
      stroke={INK}
      strokeWidth="6"
      strokeLinejoin="round"
    />
    <path d="M196 156 C206 150 218 152 222 160" fill="none" stroke="#e0bd90" strokeWidth="3" strokeLinecap="round" opacity="0.55" />
    <circle cx="204" cy="162" r="6" fill={INK} />
    <circle cx="202.5" cy="160" r="2" fill="#fff8e8" />
    <circle cx="206" cy="163" r="1.7" fill="#ffb347" />
    <path d="M214 180 C218 180 221 178 223 175" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
    <path d="M192 184 l6 4 M202 188 l5 3" stroke={INK} strokeWidth="3.4" strokeLinecap="round" opacity="0.6" />
    </g>
    <circle cx="176" cy="136" r="3.4" fill="#b98a5c" opacity="0.9" />
    <circle cx="234" cy="128" r="2.6" fill="#c99660" opacity="0.85" />
    <path d="M54 96 C48 90 48 84 52 78" fill="none" stroke="#c99660" strokeWidth="2.4" strokeLinecap="round" opacity="0.65" />
    <circle cx="62" cy="98" r="2.6" fill="#d8b06a" opacity="0.65" />
    <path d="M22 208 l10 -8 12 6 -3 10 -17 0 z" fill="#a67d54" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
  </svg>
);

const Frostlynx: FC<MonsterArtProps> = ({ className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="frl-coat" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#f2fbff" />
        <stop offset="55%" stopColor="#bfe3f1" />
        <stop offset="100%" stopColor="#82bcd6" />
      </linearGradient>
      <linearGradient id="frl-belly" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="100%" stopColor="#d6eef8" />
      </linearGradient>
    </defs>
    <ellipse cx="120" cy="208" rx="78" ry="15" fill="#0d1f19" opacity="0.25" />
    <path d="M188 156 C216 150 226 126 212 108" fill="none" stroke={INK} strokeWidth="22" strokeLinecap="round" />
    <path d="M188 156 C216 150 226 126 212 108" fill="none" stroke="#bfe3f1" strokeWidth="12" strokeLinecap="round" />
    <path
      d="M212 108 C224 112 228 126 220 142 C214 132 204 134 200 142 C196 126 202 114 212 108 Z"
      fill="#eafaff"
      stroke={INK}
      strokeWidth="5.5"
      strokeLinejoin="round"
    />
    <path
      d="M56 196 C48 150 76 118 124 118 C172 118 200 148 194 196 Z"
      fill="url(#frl-coat)"
      stroke={INK}
      strokeWidth="6"
      strokeLinejoin="round"
    />
    <path d="M64 176 C72 194 94 204 124 206 C154 204 178 190 190 172 C176 186 152 196 124 197 C98 196 78 188 64 176 Z" fill="#0b1f19" opacity="0.15" />
    <path d="M74 142 C82 128 98 120 116 120 C100 126 88 136 82 150 Z" fill="#ffffff" opacity="0.45" />
    <g fill="none" stroke="#5f8fa8" strokeWidth="2.2" strokeLinecap="round" opacity="0.35">
      <path d="M96 148 l8 6 M110 160 l8 4 M150 146 l8 -4 M166 160 l7 -3" />
    </g>
    <path d="M92 196 C96 168 116 156 140 160 C164 164 172 180 170 196 Z" fill="url(#frl-belly)" opacity="0.85" />
    <ellipse cx="82" cy="200" rx="26" ry="12" fill="#e4f5fc" stroke={INK} strokeWidth="6" />
    <ellipse cx="160" cy="200" rx="26" ry="12" fill="#e4f5fc" stroke={INK} strokeWidth="6" />
    <path
      d="M74 202v6M86 202v6M98 202v6M152 202v6M164 202v6M176 202v6"
      stroke={INK}
      strokeWidth="3"
      strokeLinecap="round"
      opacity="0.65"
    />
    <path
      d="M96 150 l-10 10 12 2 -6 12 14 -6 2 10 10 -12 10 12 2 -10 14 6 -6 -12 12 -2 -10 -10"
      fill="#ffffff"
      stroke={INK}
      strokeWidth="4.5"
      strokeLinejoin="round"
    />
    {/* head tilted with curiosity */}
    <g transform="rotate(-4 110 116)">
    <circle cx="108" cy="112" r="44" fill="url(#frl-coat)" stroke={INK} strokeWidth="6" />
    <path d="M74 94 C84 80 100 72 118 72 C102 78 88 88 80 104 Z" fill="#ffffff" opacity="0.55" />
    <path d="M134 122 l7 3 M136 132 l6 2" fill="none" stroke="#5f8fa8" strokeWidth="2.2" strokeLinecap="round" opacity="0.4" />
    <path d="M72 86 L64 44 L98 66 Z" fill="url(#frl-coat)" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
    <path d="M74 78 L70 56 L88 66 Z" fill="#8fd0e6" />
    <path d="M142 84 L154 44 L164 82 Z" fill="url(#frl-coat)" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
    <path d="M148 76 L154 58 L158 78 Z" fill="#8fd0e6" />
    <path
      d="M64 44 L60 28 L68 36 L70 26 L72 44 M154 44 L152 28 L160 34 L164 24 L164 46"
      fill={INK}
      stroke={INK}
      strokeWidth="3"
      strokeLinejoin="round"
    />
    <path
      d="M66 116 l-14 6 12 8 -8 10 16 -2 M150 116 l14 6 -12 8 8 10 -16 -2"
      fill="#ffffff"
      stroke={INK}
      strokeWidth="4.5"
      strokeLinejoin="round"
    />
    <ellipse cx="108" cy="126" rx="22" ry="16" fill="#ffffff" />
    <path d="M108 122 l7 5 -7 6 -7 -6 z" fill="#5f8fa8" stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
    <path
      d="M108 133 v4 M108 137 c-4 4 -9 4 -11 0 M108 137 c4 4 9 4 11 0"
      fill="none"
      stroke={INK}
      strokeWidth="3.6"
      strokeLinecap="round"
    />
    <circle cx="90" cy="108" r="6.5" fill={INK} />
    <circle cx="126" cy="108" r="6.5" fill={INK} />
    <circle cx="87.5" cy="105.5" r="2.2" fill="#ffffff" />
    <circle cx="123.5" cy="105.5" r="2.2" fill="#ffffff" />
    <path d="M96 100 l-6 -4 M120 100 l6 -4" stroke="#5f8fa8" strokeWidth="3.4" strokeLinecap="round" opacity="0.7" />
    </g>
    <path d="M52 78 l4 -7 4 7 -4 7 z" fill="#d3f1ff" stroke="#58a8cb" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M170 70 l3.5 -6 3.5 6 -3.5 6 z" fill="#d3f1ff" stroke="#58a8cb" strokeWidth="1.6" strokeLinejoin="round" />
    <circle cx="40" cy="110" r="5" fill="#eafaff" opacity="0.65" />
    <circle cx="46" cy="122" r="3" fill="#eafaff" opacity="0.6" />
    <circle cx="92" cy="111" r="1.8" fill="#9fe4ff" />
    <circle cx="128" cy="111" r="1.8" fill="#9fe4ff" />
    <path d="M150 142 l8 4 -6 6 -6 -6 z M168 164 l6 4 -5 5 -5 -5 z" fill="#8fd0e6" opacity="0.75" />
    <Flake x={36} y={80} s={0.8} />
    <Flake x={206} y={62} s={0.7} opacity={0.7} />
    <Flake x={190} y={190} s={0.55} opacity={0.6} />
  </svg>
);

const Cairnox: FC<MonsterArtProps> = ({ className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="cai-stone" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#b98c5d" />
        <stop offset="55%" stopColor="#8a633f" />
        <stop offset="100%" stopColor="#5e4129" />
      </linearGradient>
      <linearGradient id="cai-dark" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#8a633f" />
        <stop offset="100%" stopColor="#4c3420" />
      </linearGradient>
      <radialGradient id="cai-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#ffe08a" stopOpacity="0.85" />
        <stop offset="100%" stopColor="#ffb347" stopOpacity="0" />
      </radialGradient>
    </defs>
    <ellipse cx="120" cy="212" rx="82" ry="15" fill="#0d1f19" opacity="0.28" />
    <circle cx="120" cy="112" r="64" fill="url(#cai-glow)" opacity="0.35" />
    <path d="M78 170 L104 170 L100 206 L72 206 Z" fill="url(#cai-dark)" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
    <path d="M136 170 L162 170 L168 206 L140 206 Z" fill="url(#cai-dark)" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
    <path d="M70 200 h34 M138 200 h34" stroke={INK} strokeWidth="4" opacity="0.5" />
    <path
      d="M64 96 L176 96 L188 162 L158 178 L82 178 L52 162 Z"
      fill="url(#cai-stone)"
      stroke={INK}
      strokeWidth="6.5"
      strokeLinejoin="round"
    />
    <path d="M58 150 C76 170 100 176 122 176 C146 176 170 168 184 148 C168 160 146 164 122 164 C98 164 78 160 58 150 Z" fill="#0b1f19" opacity="0.18" />
    <path d="M64 118 L176 118 M60 142 L182 142" stroke={INK} strokeWidth="4" opacity="0.45" />
    <g fill="none" stroke="#4c3420" strokeWidth="2.4" strokeLinecap="round" opacity="0.4">
      <path d="M36 100 l10 6 M50 90 l8 5 M196 96 l10 6 M180 86 l8 5 M86 128 l8 5 M146 128 l8 -5" />
    </g>
    <path
      d="M118 96 L124 118 L114 126 L126 142 L120 164 L128 178"
      fill="none"
      stroke="#ffd76a"
      strokeWidth="5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M118 96 L124 118 L114 126 L126 142 L120 164 L128 178"
      fill="none"
      stroke="#fff3c4"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M26 92 L62 74 L84 96 L74 132 L34 138 L16 118 Z"
      fill="url(#cai-stone)"
      stroke={INK}
      strokeWidth="6.5"
      strokeLinejoin="round"
    />
    <path
      d="M214 92 L178 74 L156 96 L166 132 L206 138 L224 118 Z"
      fill="url(#cai-stone)"
      stroke={INK}
      strokeWidth="6.5"
      strokeLinejoin="round"
    />
    <path d="M40 100 l16 -8 M200 100 l-16 -8" stroke="#ffd76a" strokeWidth="4" strokeLinecap="round" />
    <path
      d="M24 120 L44 144 L38 186 L66 194 L78 160 L62 128 Z"
      fill="url(#cai-dark)"
      stroke={INK}
      strokeWidth="6.5"
      strokeLinejoin="round"
    />
    {/* right arm raised: fist lifted beside the shoulder */}
    <path
      d="M161 132 L190 119 L202 78 L231 83 L227 118 L199 141 Z"
      fill="url(#cai-dark)"
      stroke={INK}
      strokeWidth="6.5"
      strokeLinejoin="round"
    />
    <path d="M208 94 l14 -4 M202 106 l11 -4" stroke="#ffd76a" strokeWidth="3.4" strokeLinecap="round" opacity="0.75" />
    <path d="M36 182 l28 8" stroke={INK} strokeWidth="4" opacity="0.55" />
    <path d="M50 152 l10 4 -8 8 M204 118 L214 98 L216 84" stroke="#ffd76a" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    <path
      d="M88 44 L152 44 L166 68 L148 92 L92 92 L74 68 Z"
      fill="url(#cai-stone)"
      stroke={INK}
      strokeWidth="6.5"
      strokeLinejoin="round"
    />
    <path d="M94 50 C104 46 120 46 134 50 C118 54 104 56 92 62 Z" fill="#fff6dc" opacity="0.28" />
    <circle cx="58" cy="60" r="3.5" fill="#b98a5c" opacity="0.9" />
    <circle cx="196" cy="62" r="3" fill="#c99660" opacity="0.85" />
    <path d="M70 52 C64 46 64 40 68 34 M176 50 C182 44 184 38 180 32" fill="none" stroke="#c99660" strokeWidth="2.4" strokeLinecap="round" opacity="0.65" />
    <path d="M92 60 L102 60 L102 72 L92 72 Z M138 60 L148 60 L148 72 L138 72 Z" fill="#ffd76a" stroke={INK} strokeWidth="4" />
    <circle cx="96" cy="64" r="2" fill="#fff7d6" />
    <circle cx="142" cy="64" r="2" fill="#fff7d6" />
    <path d="M110 78 L130 78" stroke={INK} strokeWidth="4.5" strokeLinecap="round" opacity="0.7" />
    <path d="M104 44 L110 32 L118 42 L126 30 L134 40 L142 32 L148 44" fill="#c99660" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
    <path d="M78 100 C104 110 136 110 162 100" fill="none" stroke="#d8b06a" strokeWidth="7" strokeLinecap="round" />
    <path
      d="M78 100 C104 110 136 110 162 100"
      fill="none"
      stroke="#8a633f"
      strokeWidth="2.4"
      strokeDasharray="4 6"
      strokeLinecap="round"
    />
    <path d="M200 204 l12 -8 12 8 -4 10 -16 0 z" fill="#a67d54" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
    <path d="M22 208 l10 -6 10 6 -3 8 -14 0 z" fill="#8a633f" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
    <path d="M50 54 l8 -4 6 6 -6 6 z M188 50 l8 -4 6 6 -6 6 z" fill="#d1a678" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
  </svg>
);

const Winterwing: FC<MonsterArtProps> = ({ className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="win-wing" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#e9f8ff" />
        <stop offset="60%" stopColor="#a8d5e8" />
        <stop offset="100%" stopColor="#6fa9c4" />
      </linearGradient>
      <linearGradient id="win-body" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#cfeefa" />
        <stop offset="100%" stopColor="#7fb6d0" />
      </linearGradient>
    </defs>
    <ellipse cx="120" cy="210" rx="64" ry="14" fill="#0d1f19" opacity="0.25" />
    <path d="M96 190 L108 218 L120 202 L132 218 L144 190 Z" fill="#8fc3da" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
    <path
      d="M78 112 C48 96 22 70 14 40 C46 46 72 62 94 86 Z"
      fill="url(#win-wing)"
      stroke={INK}
      strokeWidth="6"
      strokeLinejoin="round"
    />
    {/* right wing raised higher than the left */}
    <path
      d="M164 107 C186 81 200 47 197 16 C169 34 151 58 140 89 Z"
      fill="url(#win-wing)"
      stroke={INK}
      strokeWidth="6"
      strokeLinejoin="round"
    />
    <path d="M40 62 C56 72 72 86 84 102 M181 46 C170 62 160 81 155 100" fill="none" stroke={INK} strokeWidth="3.4" strokeLinecap="round" opacity="0.5" />
    <path d="M30 50 l16 12 M185 31 l-10 18 M48 80 l16 12 M180 66 l-10 17" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" opacity="0.8" />
    <ellipse cx="120" cy="146" rx="50" ry="56" fill="url(#win-body)" stroke={INK} strokeWidth="6.5" />
    <path d="M76 172 C84 190 100 200 120 202 C142 200 158 188 166 168 C154 182 138 190 120 190 C102 190 88 184 76 172 Z" fill="#0b1f19" opacity="0.16" />
    <g fill="none" stroke="#5f97b3" strokeWidth="2.4" strokeLinecap="round" opacity="0.35">
      <path d="M96 172 l6 5 M112 182 l6 4 M146 174 l6 -4 M134 186 l6 -3" />
    </g>
    <path
      d="M100 140 q10 10 20 0 M120 140 q10 10 20 0 M90 158 q10 10 20 0 M110 158 q10 10 20 0 M130 158 q10 10 20 0 M102 174 q10 10 20 0 M122 174 q10 10 20 0"
      fill="none"
      stroke="#ffffff"
      strokeWidth="4"
      strokeLinecap="round"
      opacity="0.9"
    />
    <path
      d="M102 198 l-6 12 M102 198 l2 13 M102 198 l9 10 M138 198 l6 12 M138 198 l-2 13 M138 198 l-9 10"
      fill="none"
      stroke="#e8b54e"
      strokeWidth="5"
      strokeLinecap="round"
    />
    <circle cx="120" cy="92" r="44" fill="url(#win-body)" stroke={INK} strokeWidth="6.5" />
    <path d="M86 76 C94 62 108 54 124 54 C110 60 98 70 92 84 Z" fill="#ffffff" opacity="0.5" />
    <path d="M138 78 l6 3 M142 86 l6 3" fill="none" stroke="#5f97b3" strokeWidth="2.2" strokeLinecap="round" opacity="0.4" />
    <path d="M84 64 L74 34 L102 52 Z" fill="#a8d5e8" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
    <path d="M156 64 L166 34 L138 52 Z" fill="#a8d5e8" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
    <path d="M98 56 L120 36 L142 56 L132 64 L120 54 L108 64 Z" fill="#eafaff" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
    <circle cx="102" cy="96" r="20" fill="#f2fbff" stroke={INK} strokeWidth="4" />
    <circle cx="138" cy="96" r="20" fill="#f2fbff" stroke={INK} strokeWidth="4" />
    <circle cx="102" cy="96" r="9" fill="#43562f" stroke={INK} strokeWidth="3.4" />
    <circle cx="138" cy="96" r="9" fill="#43562f" stroke={INK} strokeWidth="3.4" />
    <circle cx="100" cy="93" r="3.4" fill={INK} />
    <circle cx="136" cy="93" r="3.4" fill={INK} />
    <circle cx="104" cy="99" r="1.6" fill="#ffffff" />
    <circle cx="140" cy="99" r="1.6" fill="#ffffff" />
    <path d="M120 96 L130 110 L120 124 L110 110 Z" fill="#f0c05a" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
    <path d="M72 30 l3.5 -6 3.5 6 -3.5 6 z" fill="#d3f1ff" stroke="#58a8cb" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M180 122 l3 -5 3 5 -3 5 z" fill="#d3f1ff" stroke="#58a8cb" strokeWidth="1.5" strokeLinejoin="round" />
    <circle cx="176" cy="140" r="4.5" fill="#eafaff" opacity="0.65" />
    <circle cx="62" cy="132" r="4" fill="#eafaff" opacity="0.6" />
    <circle cx="100" cy="99" r="1.8" fill="#9fe4ff" />
    <circle cx="136" cy="99" r="1.8" fill="#9fe4ff" />
    <Flake x={30} y={116} s={0.75} />
    <Flake x={212} y={124} s={0.7} opacity={0.75} />
    <Flake x={186} y={22} s={0.6} opacity={0.6} />
  </svg>
);

const Terravore: FC<MonsterArtProps> = ({ className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id="ter-body" cx="45%" cy="32%" r="78%">
        <stop offset="0%" stopColor="#b07f4f" />
        <stop offset="65%" stopColor="#7c5534" />
        <stop offset="100%" stopColor="#4e3420" />
      </radialGradient>
      <linearGradient id="ter-armor" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#9b7249" />
        <stop offset="100%" stopColor="#5c3f27" />
      </linearGradient>
      <linearGradient id="ter-crystal" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#ffe9a6" />
        <stop offset="55%" stopColor="#ffb84d" />
        <stop offset="100%" stopColor="#c9752b" />
      </linearGradient>
      <radialGradient id="ter-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#ffc65c" stopOpacity="0.55" />
        <stop offset="100%" stopColor="#ffc65c" stopOpacity="0" />
      </radialGradient>
    </defs>
    <ellipse cx="120" cy="214" rx="92" ry="16" fill="#0d1f19" opacity="0.3" />
    <circle cx="126" cy="106" r="80" fill="url(#ter-glow)" opacity="0.5" />
    <g fill="url(#ter-crystal)" stroke={INK} strokeWidth="6" strokeLinejoin="round">
      <path d="M68 112 L48 52 L86 84 Z" />
      <path d="M94 96 L88 34 L116 84 Z" />
      <path d="M166 96 L186 40 L190 92 Z" />
      <path d="M142 92 L158 52 L166 98 Z" />
    </g>
    <path d="M82 88 L62 66 M104 72 L98 52 M174 88 L184 66" stroke="#fff0bf" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
    <path
      d="M44 166 C20 158 14 132 24 118 C36 134 46 138 60 142"
      fill="#5c3f27"
      stroke={INK}
      strokeWidth="6.5"
      strokeLinejoin="round"
    />
    <ellipse cx="122" cy="150" rx="86" ry="64" fill="url(#ter-body)" stroke={INK} strokeWidth="7" />
    <path d="M44 172 C60 196 90 210 122 212 C156 212 186 196 202 168 C184 188 156 198 124 198 C96 198 68 190 44 172 Z" fill="#0b1f19" opacity="0.18" />
    <path d="M40 142 C70 126 168 126 202 142 C168 146 74 146 40 142 Z" fill="url(#ter-armor)" opacity="0.85" />
    <path d="M50 168 C84 156 160 156 194 168 C160 174 84 174 50 168 Z" fill="url(#ter-armor)" opacity="0.7" />
    <ellipse cx="126" cy="184" rx="46" ry="26" fill="#e3c39a" opacity="0.8" />
    <ellipse cx="136" cy="128" rx="60" ry="48" fill="url(#ter-body)" stroke={INK} strokeWidth="7" />
    <path d="M96 104 C112 92 132 86 152 86 C132 94 114 102 102 116 Z" fill="#fff6dc" opacity="0.25" />
    <g fill="none" stroke="#3b2717" strokeWidth="2.4" strokeLinecap="round" opacity="0.45">
      <path d="M80 160 l10 5 M92 174 l10 4 M162 156 l9 -5 M174 168 l9 -5" />
    </g>
    <path
      d="M84 102 L104 82 L138 78 L166 94 L154 108 L128 100 L104 112 Z"
      fill="url(#ter-armor)"
      stroke={INK}
      strokeWidth="5.5"
      strokeLinejoin="round"
    />
    <path d="M82 94 L66 72 L96 82 Z M190 94 L206 72 L178 84 Z" fill="#7c5534" stroke={INK} strokeWidth="5.5" strokeLinejoin="round" />
    <ellipse cx="140" cy="148" rx="34" ry="24" fill="#e3c39a" />
    <ellipse cx="140" cy="134" rx="13" ry="10" fill="#d97a5c" stroke={INK} strokeWidth="5" />
    <circle cx="136" cy="131" r="2.6" fill="#ffd0bd" />
    <circle cx="112" cy="120" r="8.5" fill={INK} />
    <circle cx="166" cy="120" r="8.5" fill={INK} />
    <circle cx="109" cy="117" r="3" fill="#fff3c4" />
    <circle cx="163" cy="117" r="3" fill="#fff3c4" />
    <path d="M98 108 L122 112 M180 108 L156 112" stroke={INK} strokeWidth="5" strokeLinecap="round" />
    <circle cx="74" cy="70" r="3.6" fill="#b98a5c" opacity="0.9" />
    <circle cx="200" cy="74" r="3" fill="#c99660" opacity="0.85" />
    <path d="M56 94 C50 88 50 82 54 76 M220 98 C226 92 226 86 222 80" fill="none" stroke="#c99660" strokeWidth="2.4" strokeLinecap="round" opacity="0.65" />
    <g fill="none" stroke="#5f97b3" strokeWidth="2.4" strokeLinecap="round" opacity="0.4">
      <path d="M178 140 l8 2 M180 150 l8 2" />
    </g>
    <circle cx="110" cy="119" r="1.9" fill="#ffb347" />
    <circle cx="164" cy="119" r="1.9" fill="#ffb347" />
    <path d="M118 158 L124 174 L130 160 Z M150 160 L156 174 L162 158 Z" fill="#fff6dc" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    <path
      d="M104 150 C86 156 74 166 68 178 M176 150 C194 156 204 166 210 178"
      fill="none"
      stroke={INK}
      strokeWidth="4"
      strokeLinecap="round"
      opacity="0.55"
    />
    <g fill="#f4e3c4" stroke={INK} strokeWidth="6" strokeLinejoin="round">
      <path d="M52 190 C30 194 18 206 14 216 L34 212 L30 224 L52 212 L58 220 L68 198 Z" />
      <path d="M190 190 C212 194 224 206 228 216 L208 212 L212 224 L190 212 L184 220 L174 198 Z" />
    </g>
    <path d="M84 216 l14 -10 16 8 -4 12 -22 0 z" fill="#8f6a45" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
    <path d="M150 220 l10 -8 12 6 -3 10 -17 0 z" fill="#6f5135" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
  </svg>
);

const Rimefang: FC<MonsterArtProps> = ({ className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="rmf-coat" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#f4fcff" />
        <stop offset="55%" stopColor="#c3e4f2" />
        <stop offset="100%" stopColor="#86bdd6" />
      </linearGradient>
      <linearGradient id="rmf-ice" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="50%" stopColor="#a9e6fb" />
        <stop offset="100%" stopColor="#58a8cb" />
      </linearGradient>
      <radialGradient id="rmf-aura" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#9fe6ff" stopOpacity="0.4" />
        <stop offset="100%" stopColor="#9fe6ff" stopOpacity="0" />
      </radialGradient>
    </defs>
    <ellipse cx="120" cy="214" rx="94" ry="16" fill="#0d1f19" opacity="0.3" />
    <circle cx="122" cy="108" r="94" fill="url(#rmf-aura)" />
    <path
      d="M196 170 C226 172 236 146 224 128 C214 144 204 146 188 146"
      fill="url(#rmf-coat)"
      stroke={INK}
      strokeWidth="7"
      strokeLinejoin="round"
    />
    <path d="M224 128 l8 -12 4 14 -6 10 Z" fill="url(#rmf-ice)" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
    <path
      d="M44 198 C36 142 76 104 128 104 C178 104 208 142 200 198 Z"
      fill="url(#rmf-coat)"
      stroke={INK}
      strokeWidth="7"
      strokeLinejoin="round"
    />
    <path d="M52 176 C58 192 80 204 124 208 C164 206 188 190 196 170 C182 186 158 194 126 195 C96 194 68 188 52 176 Z" fill="#0b1f19" opacity="0.16" />
    <path d="M88 138 C98 126 116 120 136 120 C116 126 100 136 94 150 Z" fill="#ffffff" opacity="0.4" />
    <path d="M86 198 C88 164 110 146 136 148 C164 150 178 168 176 198 Z" fill="#f8fdff" opacity="0.9" />
    <path
      d="M56 190 C68 176 104 176 112 194 L106 210 L52 210 Z"
      fill="#eaf8ff"
      stroke={INK}
      strokeWidth="6.5"
      strokeLinejoin="round"
    />
    <path
      d="M174 190 C162 176 128 176 120 194 L126 210 L180 210 Z"
      fill="#eaf8ff"
      stroke={INK}
      strokeWidth="6.5"
      strokeLinejoin="round"
    />
    <path
      d="M68 204 v6 M82 204 v6 M96 204 v6 M146 204 v6 M160 204 v6 M174 204 v6"
      stroke={INK}
      strokeWidth="3.2"
      strokeLinecap="round"
      opacity="0.65"
    />
    <g fill="none" stroke="#7fd4f2" strokeWidth="6" strokeLinecap="round" opacity="0.75">
      <path d="M62 132 C72 122 86 118 100 118" />
      <path d="M176 132 C168 122 156 118 144 118" />
      <path d="M50 156 C58 148 68 144 78 144" />
      <path d="M190 156 C182 148 172 144 162 144" />
    </g>
    <g fill="#5aa9cd" opacity="0.75">
      <circle cx="86" cy="128" r="4.5" />
      <circle cx="96" cy="142" r="3.6" />
      <circle cx="74" cy="146" r="3" />
      <circle cx="156" cy="128" r="4.5" />
      <circle cx="146" cy="142" r="3.6" />
      <circle cx="168" cy="146" r="3" />
    </g>
    <g fill="none" stroke="#5f97b3" strokeWidth="2.4" strokeLinecap="round" opacity="0.4">
      <path d="M84 152 l8 6 M98 164 l8 5 M164 152 l8 -5 M150 166 l8 -5" />
    </g>
    <ellipse cx="124" cy="108" rx="56" ry="46" fill="url(#rmf-coat)" stroke={INK} strokeWidth="7" />
    <path d="M84 84 C96 72 114 66 134 66 C116 74 100 84 92 98 Z" fill="#ffffff" opacity="0.45" />
    <path d="M80 80 L68 40 L102 64 Z" fill="url(#rmf-coat)" stroke={INK} strokeWidth="6.5" strokeLinejoin="round" />
    <path d="M82 72 L76 52 L94 62 Z" fill="#6fb5d3" />
    <path d="M168 80 L180 40 L146 64 Z" fill="url(#rmf-coat)" stroke={INK} strokeWidth="6.5" strokeLinejoin="round" />
    <path d="M166 72 L172 52 L154 62 Z" fill="#6fb5d3" />
    <path
      d="M100 64 L110 44 L118 60 L126 38 L136 60 L146 46 L150 66 Z"
      fill="url(#rmf-ice)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path
      d="M68 116 l-16 6 14 10 -10 10 20 -2 M180 116 l16 6 -14 10 10 10 -20 -2"
      fill="#f8fdff"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <ellipse cx="124" cy="126" rx="28" ry="20" fill="#ffffff" />
    <path d="M124 118 l8 6 -8 8 -8 -8 z" fill="#4b7d95" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    <path
      d="M124 132 v4 M124 136 c-6 5 -12 4 -15 0 M124 136 c6 5 12 4 15 0"
      fill="none"
      stroke={INK}
      strokeWidth="4"
      strokeLinecap="round"
    />
    <circle cx="102" cy="102" r="8" fill={INK} />
    <circle cx="150" cy="102" r="8" fill={INK} />
    <circle cx="99" cy="99" r="3" fill="#c9f4ff" />
    <circle cx="147" cy="99" r="3" fill="#c9f4ff" />
    <path d="M88 92 L114 98 M160 92 L134 98" stroke={INK} strokeWidth="5" strokeLinecap="round" />
    <g fill="none" stroke="#5f97b3" strokeWidth="2.4" strokeLinecap="round" opacity="0.4">
      <path d="M154 128 l7 2 M158 138 l7 2" />
    </g>
    <path d="M104 134 L110 160 L116 138 Z" fill="url(#rmf-ice)" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
    <path d="M144 134 L138 160 L132 138 Z" fill="url(#rmf-ice)" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
    <path d="M56 78 l4.5 -8 4.5 8 -4.5 8 z" fill="#d3f1ff" stroke="#58a8cb" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M192 86 l4 -7 4 7 -4 7 z" fill="#d3f1ff" stroke="#58a8cb" strokeWidth="1.8" strokeLinejoin="round" />
    <circle cx="48" cy="110" r="5" fill="#eafaff" opacity="0.65" />
    <circle cx="54" cy="122" r="3" fill="#eafaff" opacity="0.6" />
    <circle cx="198" cy="112" r="4.5" fill="#eafaff" opacity="0.65" />
    <circle cx="101" cy="105" r="1.9" fill="#9fe4ff" />
    <circle cx="149" cy="105" r="1.9" fill="#9fe4ff" />
    <Flake x={30} y={96} s={0.8} />
    <Flake x={212} y={88} s={0.75} opacity={0.8} />
    <Flake x={196} y={34} s={0.6} opacity={0.65} />
    <Flake x={40} y={42} s={0.6} opacity={0.6} />
  </svg>
);

/* ================================================================== *
 *  EVOLVED LAYERS (ascended look, stacked over the base art)
 *  Every gradient/filter id uses the per-instance `${uid}-...` prefix.
 * ================================================================== */

const EvolvedPebblit: FC<EvolvedArtProps> = ({ uid, className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={`${uid}-crystal`} x1="0" y1="1" x2="0.8" y2="0">
        <stop offset="0" stopColor="#ffb347" />
        <stop offset="0.55" stopColor="#ffe08a" />
        <stop offset="1" stopColor="#fff7d6" />
      </linearGradient>
      <radialGradient id={`${uid}-glow`} cx="50%" cy="50%" r="50%">
        <stop offset="0" stopColor="#ffe08a" stopOpacity="0.5" />
        <stop offset="1" stopColor="#ffe08a" stopOpacity="0" />
      </radialGradient>
    </defs>
    <circle cx="122" cy="52" r="44" fill={`url(#${uid}-glow)`} />
    {/* crystal crown on the crown rock */}
    <path d="M92 78 L84 44 L106 72 Z" fill={`url(#${uid}-crystal)`} stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
    <path d="M110 72 L122 30 L134 72 L126 80 L116 80 Z" fill={`url(#${uid}-crystal)`} stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
    <path d="M140 76 L160 46 L152 82 Z" fill={`url(#${uid}-crystal)`} stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
    <path d="M122 40 L124 62" stroke="#fff7d6" strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />
    {/* shoulder crystal spikes */}
    <path d="M58 140 L36 102 L78 126 Z" fill={`url(#${uid}-crystal)`} stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
    <path d="M184 140 L204 102 L164 126 Z" fill={`url(#${uid}-crystal)`} stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
    <path d="M48 118 L58 130 M194 118 L184 130" stroke="#fff7d6" strokeWidth="2.2" strokeLinecap="round" opacity="0.75" />
    <path d="M78 48 l2.6 5.4 5.4 2.6 -5.4 2.6 -2.6 5.4 -2.6 -5.4 -5.4 -2.6 5.4 -2.6 z" fill="#fff7d6" opacity="0.9" />
    <path d="M164 52 l2.2 4.6 4.6 2.2 -4.6 2.2 -2.2 4.6 -2.2 -4.6 -4.6 -2.2 4.6 -2.2 z" fill="#fff7d6" opacity="0.85" />
    <circle cx="44" cy="86" r="2.4" fill="#ffe08a" opacity="0.85" />
    <circle cx="204" cy="86" r="2.2" fill="#ffe08a" opacity="0.8" />
  </svg>
);

const EvolvedFlurrin: FC<EvolvedArtProps> = ({ uid, className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={`${uid}-ice`} x1="0" y1="1" x2="0.6" y2="0">
        <stop offset="0" stopColor="#58a8cb" />
        <stop offset="0.55" stopColor="#a9e6fb" />
        <stop offset="1" stopColor="#ffffff" />
      </linearGradient>
    </defs>
    {/* ice antlers */}
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M126 92 C116 74 100 58 86 38 M104 60 L82 54 M112 70 L96 44" stroke={INK} strokeWidth="10" />
      <path d="M150 92 C162 74 178 58 194 38 M172 60 L196 54 M164 70 L180 44" stroke={INK} strokeWidth="10" />
      <path d="M126 92 C116 74 100 58 86 38 M104 60 L82 54 M112 70 L96 44" stroke={`url(#${uid}-ice)`} strokeWidth="5.2" />
      <path d="M150 92 C162 74 178 58 194 38 M172 60 L196 54 M164 70 L180 44" stroke={`url(#${uid}-ice)`} strokeWidth="5.2" />
    </g>
    <path d="M86 30 l7 11 -7 9 -7 -9 z" fill="#ffffff" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
    <path d="M194 30 l7 11 -7 9 -7 -9 z" fill="#ffffff" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
    {/* snow aura swirls */}
    <g fill="none" stroke="#d3f1ff" strokeWidth="3.2" strokeLinecap="round" opacity="0.85">
      <path d="M50 112 C40 102 42 88 54 82" />
      <path d="M210 124 C220 114 218 100 206 94" />
      <path d="M64 70 C58 62 58 52 64 44" />
    </g>
    <circle cx="42" cy="78" r="2.6" fill="#eafaff" opacity="0.9" />
    <circle cx="216" cy="88" r="2.4" fill="#eafaff" opacity="0.85" />
    <circle cx="184" cy="110" r="2.2" fill="#eafaff" opacity="0.8" />
    <path d="M70 34 l2.6 5.4 5.4 2.6 -5.4 2.6 -2.6 5.4 -2.6 -5.4 -5.4 -2.6 5.4 -2.6 z" fill="#ffffff" opacity="0.9" />
  </svg>
);

const EvolvedCragshell: FC<EvolvedArtProps> = ({ uid, className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={`${uid}-spire`} x1="0" y1="1" x2="0.7" y2="0">
        <stop offset="0" stopColor="#8a5f3a" />
        <stop offset="0.55" stopColor="#b98c5d" />
        <stop offset="1" stopColor="#e2b57a" />
      </linearGradient>
      <linearGradient id={`${uid}-moss`} x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor="#4d8a45" />
        <stop offset="1" stopColor="#a7d98b" />
      </linearGradient>
    </defs>
    {/* stone spire growing from the shell */}
    <path d="M102 70 L98 36 L118 10 L140 32 L138 72 Z" fill={`url(#${uid}-spire)`} stroke={INK} strokeWidth="5.2" strokeLinejoin="round" />
    <path d="M118 16 L120 48 M106 40 L112 56" fill="none" stroke="#fff0cf" strokeWidth="2.6" strokeLinecap="round" opacity="0.6" />
    {/* moss drape */}
    <path d="M94 58 C86 46 94 36 106 38 C110 48 108 56 104 64 Z" fill={`url(#${uid}-moss)`} stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
    <path d="M136 60 C140 46 154 42 162 50 C156 58 148 64 142 68 Z" fill={`url(#${uid}-moss)`} stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
    <path d="M104 72 C112 64 124 66 130 72 C122 78 110 78 104 72 Z" fill={`url(#${uid}-moss)`} stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
    {/* blossoms */}
    <g transform="translate(84 34) scale(1.05)">
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="0" cy="-4.6" rx="3.2" ry="4.4" fill="#f6a6b8" stroke={INK} strokeWidth="1.8" transform={`rotate(${a})`} />
      ))}
      <circle cx="0" cy="0" r="2.6" fill="#ffd76a" stroke={INK} strokeWidth="1.8" />
    </g>
    <g transform="translate(162 40) scale(0.95)">
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="0" cy="-4.6" rx="3.2" ry="4.4" fill="#ffd0c2" stroke={INK} strokeWidth="1.8" transform={`rotate(${a})`} />
      ))}
      <circle cx="0" cy="0" r="2.6" fill="#ffd76a" stroke={INK} strokeWidth="1.8" />
    </g>
    <path d="M70 76 l2.4 5 5 2.4 -5 2.4 -2.4 5 -2.4 -5 -5 -2.4 5 -2.4 z" fill="#fff3d0" opacity="0.9" />
    <path d="M176 82 l2 4.2 4.2 2 -4.2 2 -2 4.2 -2 -4.2 -4.2 -2 4.2 -2 z" fill="#fff3d0" opacity="0.85" />
    <circle cx="52" cy="88" r="2.4" fill="#c9ef8e" opacity="0.85" />
    <circle cx="192" cy="96" r="2" fill="#c9ef8e" opacity="0.8" />
  </svg>
);

const EvolvedFrostlynx: FC<EvolvedArtProps> = ({ uid, className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={`${uid}-ice`} x1="0" y1="1" x2="0.7" y2="0">
        <stop offset="0" stopColor="#58a8cb" />
        <stop offset="0.55" stopColor="#a9e6fb" />
        <stop offset="1" stopColor="#ffffff" />
      </linearGradient>
      <linearGradient id={`${uid}-ruff`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="1" stopColor="#a9e6fb" />
      </linearGradient>
      <radialGradient id={`${uid}-glow`} cx="50%" cy="50%" r="50%">
        <stop offset="0" stopColor="#d3f1ff" stopOpacity="0.5" />
        <stop offset="1" stopColor="#d3f1ff" stopOpacity="0" />
      </radialGradient>
    </defs>
    <circle cx="108" cy="56" r="52" fill={`url(#${uid}-glow)`} />
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M92 72 C82 56 68 42 52 22 M76 46 L50 42 M82 56 L66 30" stroke={INK} strokeWidth="9.5" />
      <path d="M124 72 C136 54 150 40 166 22 M146 44 L170 40 M140 54 L154 30" stroke={INK} strokeWidth="9.5" />
      <path d="M92 72 C82 56 68 42 52 22 M76 46 L50 42 M82 56 L66 30" stroke={`url(#${uid}-ice)`} strokeWidth="4.8" />
      <path d="M124 72 C136 54 150 40 166 22 M146 44 L170 40 M140 54 L154 30" stroke={`url(#${uid}-ice)`} strokeWidth="4.8" />
    </g>
    <path d="M50 14 l7 11 -7 9 -7 -9 z" fill="#ffffff" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
    <path d="M168 14 l7 11 -7 9 -7 -9 z" fill="#ffffff" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
    {/* frost ruff */}
    <path d="M70 156 C78 174 96 186 114 186 C134 186 150 174 158 154 C148 166 132 172 114 172 C98 172 82 168 70 156 Z" fill={`url(#${uid}-ruff)`} stroke={INK} strokeWidth="4.4" strokeLinejoin="round" />
    <path d="M86 176 l3.5 -9 3.5 8 z M110 184 l4 -10 4 10 z M134 178 l3.5 -9 3.5 8 z" fill="#7fd4f2" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
    {/* floating ice shards */}
    <path d="M34 96 l5 -9 5 9 -5 9 z" fill={`url(#${uid}-ice)`} stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
    <path d="M188 78 l4.5 -8 4.5 8 -4.5 8 z" fill={`url(#${uid}-ice)`} stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
    <path d="M200 46 l3.5 -6 3.5 6 -3.5 6 z" fill="#d3f1ff" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
    <circle cx="44" cy="70" r="2.4" fill="#eafaff" opacity="0.9" />
    <circle cx="176" cy="110" r="2.2" fill="#eafaff" opacity="0.85" />
  </svg>
);

const EvolvedCairnox: FC<EvolvedArtProps> = ({ uid, className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id={`${uid}-glow`} cx="50%" cy="50%" r="50%">
        <stop offset="0" stopColor="#ffe08a" stopOpacity="0.7" />
        <stop offset="0.6" stopColor="#ffb347" stopOpacity="0.25" />
        <stop offset="1" stopColor="#ffb347" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${uid}-rune`} x1="0" y1="1" x2="0.7" y2="0">
        <stop offset="0" stopColor="#ff9b3d" />
        <stop offset="0.55" stopColor="#ffd76a" />
        <stop offset="1" stopColor="#fff7d6" />
      </linearGradient>
    </defs>
    <circle cx="124" cy="132" r="42" fill={`url(#${uid}-glow)`} />
    {/* crown crystals */}
    <path d="M100 46 L94 26 L110 40 Z M120 44 L120 20 L132 42 Z M140 44 L148 26 L146 48 Z" fill={`url(#${uid}-rune)`} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    {/* rune heart hovering over the chest */}
    <path d="M124 108 L140 132 L124 156 L108 132 Z" fill={`url(#${uid}-rune)`} stroke={INK} strokeWidth="4.4" strokeLinejoin="round" />
    <path d="M124 116 L132 132 L124 148 L116 132 Z" fill="#fff7d6" opacity="0.8" />
    <path d="M124 104 v-8 M124 160 v8 M100 132 h-8 M148 132 h8" stroke="#ffe08a" strokeWidth="3.4" strokeLinecap="round" />
    {/* floating stones */}
    <path d="M26 60 l10 -8 12 6 -3 10 -16 0 z" fill="#a67d54" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    <path d="M194 56 l10 -8 12 6 -3 10 -16 0 z" fill="#a67d54" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    <path d="M102 184 l8 -6 10 4 -2 8 -14 0 z" fill="#8a633f" stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
    <path d="M128 186 l8 -6 10 4 -2 8 -14 0 z" fill="#8a633f" stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
    <path d="M36 72 l10 4 M194 68 l10 4 M104 194 l8 3 M132 196 l8 3" stroke="#ffe08a" strokeWidth="2.6" strokeLinecap="round" opacity="0.8" />
    <path d="M74 54 l2.6 5.4 5.4 2.6 -5.4 2.6 -2.6 5.4 -2.6 -5.4 -5.4 -2.6 5.4 -2.6 z" fill="#fff7d6" opacity="0.9" />
    <path d="M170 50 l2.2 4.6 4.6 2.2 -4.6 2.2 -2.2 4.6 -2.2 -4.6 -4.6 -2.2 4.6 -2.2 z" fill="#fff7d6" opacity="0.85" />
  </svg>
);

const EvolvedWinterwing: FC<EvolvedArtProps> = ({ uid, className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={`${uid}-crown`} x1="0" y1="1" x2="0.6" y2="0">
        <stop offset="0" stopColor="#6fa9c4" />
        <stop offset="0.55" stopColor="#a8d5e8" />
        <stop offset="1" stopColor="#ffffff" />
      </linearGradient>
      <linearGradient id={`${uid}-star`} x1="0" y1="1" x2="1" y2="0">
        <stop offset="0" stopColor="#4b8fb0" />
        <stop offset="0.55" stopColor="#a8d5e8" />
        <stop offset="1" stopColor="#f4fcff" />
      </linearGradient>
    </defs>
    {/* starry outer wings */}
    <path d="M74 110 C40 98 12 68 2 30 C36 34 64 50 92 82 Z" fill={`url(#${uid}-star)`} opacity="0.86" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
    <path d="M164 106 C194 82 222 48 214 6 C186 22 158 48 138 82 Z" fill={`url(#${uid}-star)`} opacity="0.86" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
    <g fill="#ffffff">
      <circle cx="34" cy="58" r="2.2" opacity="0.95" />
      <circle cx="52" cy="78" r="1.8" opacity="0.9" />
      <circle cx="24" cy="46" r="1.4" opacity="0.85" />
      <circle cx="66" cy="94" r="1.6" opacity="0.85" />
      <circle cx="192" cy="50" r="2.2" opacity="0.95" />
      <circle cx="180" cy="74" r="1.8" opacity="0.9" />
      <circle cx="204" cy="30" r="1.4" opacity="0.85" />
      <circle cx="162" cy="92" r="1.6" opacity="0.85" />
    </g>
    <path d="M44 60 l2.2 4.6 4.6 2.2 -4.6 2.2 -2.2 4.6 -2.2 -4.6 -4.6 -2.2 4.6 -2.2 z" fill="#ffffff" opacity="0.95" />
    <path d="M186 56 l2 4.2 4.2 2 -4.2 2 -2 4.2 -2 -4.2 -4.2 -2 4.2 -2 z" fill="#ffffff" opacity="0.95" />
    {/* ice tiara */}
    <path d="M102 56 L94 36 L110 48 Z" fill={`url(#${uid}-crown)`} stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
    <path d="M112 54 L120 28 L128 54 L120 62 Z" fill={`url(#${uid}-crown)`} stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
    <path d="M130 48 L146 36 L138 56 Z" fill={`url(#${uid}-crown)`} stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
    <path d="M120 34 L120 52" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" opacity="0.8" />
    <circle cx="84" cy="24" r="2.4" fill="#eafaff" opacity="0.9" />
    <circle cx="158" cy="22" r="2.2" fill="#eafaff" opacity="0.85" />
  </svg>
);

const EvolvedTerravore: FC<EvolvedArtProps> = ({ uid, className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={`${uid}-crystal`} x1="0" y1="1" x2="0.8" y2="0">
        <stop offset="0" stopColor="#c9752b" />
        <stop offset="0.55" stopColor="#ffb84d" />
        <stop offset="1" stopColor="#fff0bf" />
      </linearGradient>
      <linearGradient id={`${uid}-moss`} x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor="#356b38" />
        <stop offset="1" stopColor="#c9ef8e" />
      </linearGradient>
    </defs>
    {/* towering outer crystal spires */}
    <path d="M58 118 L18 44 L84 88 Z" fill={`url(#${uid}-crystal)`} stroke={INK} strokeWidth="6" strokeLinejoin="round" />
    <path d="M124 96 L126 6 L150 80 Z" fill={`url(#${uid}-crystal)`} stroke={INK} strokeWidth="6" strokeLinejoin="round" />
    <path d="M182 116 L222 42 L204 92 Z" fill={`url(#${uid}-crystal)`} stroke={INK} strokeWidth="6" strokeLinejoin="round" />
    <path d="M118 30 L116 56 M44 62 L58 82 M196 60 L184 80" fill="none" stroke="#fff0bf" strokeWidth="3" strokeLinecap="round" opacity="0.65" />
    {/* moss growing on the crystals */}
    <path d="M18 44 C26 38 34 40 38 48 C34 54 26 54 22 50 Z" fill={`url(#${uid}-moss)`} stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
    <path d="M42 74 C50 66 62 68 68 76 C60 82 48 82 42 74 Z" fill={`url(#${uid}-moss)`} stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
    <path d="M204 42 C212 38 220 44 220 52 C214 56 208 52 204 48 Z" fill={`url(#${uid}-moss)`} stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
    <path d="M196 100 C200 88 212 84 220 90 C214 98 206 104 200 108 Z" fill={`url(#${uid}-moss)`} stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
    {/* mossy shoulder patch + blossoms */}
    <path d="M44 162 C46 148 60 140 74 146 C68 154 64 162 62 172 C54 172 48 168 44 162 Z" fill={`url(#${uid}-moss)`} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    <g transform="translate(58 136) scale(0.95)">
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="0" cy="-4.6" rx="3.2" ry="4.4" fill="#f6a6b8" stroke={INK} strokeWidth="1.8" transform={`rotate(${a})`} />
      ))}
      <circle cx="0" cy="0" r="2.6" fill="#ffd76a" stroke={INK} strokeWidth="1.8" />
    </g>
    <g transform="translate(208 80) scale(0.85)">
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="0" cy="-4.6" rx="3.2" ry="4.4" fill="#ffd0c2" stroke={INK} strokeWidth="1.8" transform={`rotate(${a})`} />
      ))}
      <circle cx="0" cy="0" r="2.6" fill="#ffd76a" stroke={INK} strokeWidth="1.8" />
    </g>
    <path d="M104 24 l3 6.2 6.2 3 -6.2 3 -3 6.2 -3 -6.2 -6.2 -3 6.2 -3 z" fill="#fff3c4" opacity="0.9" />
    <circle cx="30" cy="64" r="2.4" fill="#ffd76a" opacity="0.85" />
    <circle cx="212" cy="30" r="2.2" fill="#ffe08a" opacity="0.8" />
  </svg>
);

const EvolvedRimefang: FC<EvolvedArtProps> = ({ uid, className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={`${uid}-ice`} x1="0" y1="1" x2="0.7" y2="0">
        <stop offset="0" stopColor="#4b9fc4" />
        <stop offset="0.55" stopColor="#a9e6fb" />
        <stop offset="1" stopColor="#ffffff" />
      </linearGradient>
      <linearGradient id={`${uid}-gem`} x1="0" y1="1" x2="0.6" y2="0">
        <stop offset="0" stopColor="#4b9fc4" />
        <stop offset="0.55" stopColor="#9fe6ff" />
        <stop offset="1" stopColor="#fff7d6" />
      </linearGradient>
      <linearGradient id={`${uid}-fin`} x1="0" y1="1" x2="0.8" y2="0">
        <stop offset="0" stopColor="#58a8cb" />
        <stop offset="0.6" stopColor="#a9e6fb" />
        <stop offset="1" stopColor="#f4fcff" />
      </linearGradient>
    </defs>
    {/* crown antlers */}
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M90 78 C78 60 62 44 42 18 M72 44 L44 40 M78 54 L58 22" stroke={INK} strokeWidth="11" />
      <path d="M158 78 C170 60 186 44 206 18 M176 44 L204 40 M170 54 L188 22" stroke={INK} strokeWidth="11" />
      <path d="M90 78 C78 60 62 44 42 18 M72 44 L44 40 M78 54 L58 22" stroke={`url(#${uid}-ice)`} strokeWidth="5.4" />
      <path d="M158 78 C170 60 186 44 206 18 M176 44 L204 40 M170 54 L188 22" stroke={`url(#${uid}-ice)`} strokeWidth="5.4" />
    </g>
    <path d="M40 8 l9 12 -9 11 -9 -11 z" fill="#ffffff" stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
    <path d="M208 8 l9 12 -9 11 -9 -11 z" fill="#ffffff" stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
    {/* forehead gem */}
    <path d="M124 48 L132 61 L124 76 L116 61 Z" fill={`url(#${uid}-gem)`} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    <path d="M122 55 l4 7" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" opacity="0.85" />
    {/* frost shoulder fins */}
    <path d="M62 124 C44 112 32 96 28 78 C44 82 58 92 70 108 Z" fill={`url(#${uid}-fin)`} stroke={INK} strokeWidth="4.8" strokeLinejoin="round" />
    <path d="M186 124 C204 112 216 96 220 78 C204 82 190 92 178 108 Z" fill={`url(#${uid}-fin)`} stroke={INK} strokeWidth="4.8" strokeLinejoin="round" />
    <path d="M40 90 L60 110 M204 90 L184 110" fill="none" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" opacity="0.8" />
    <circle cx="34" cy="136" r="2.6" fill="#eafaff" opacity="0.9" />
    <circle cx="212" cy="134" r="2.4" fill="#eafaff" opacity="0.85" />
    <path d="M28 58 l2.6 5.4 5.4 2.6 -5.4 2.6 -2.6 5.4 -2.6 -5.4 -5.4 -2.6 5.4 -2.6 z" fill="#ffffff" opacity="0.9" />
    <path d="M214 56 l2.4 5 5 2.4 -5 2.4 -2.4 5 -2.4 -5 -5 -2.4 5 -2.4 z" fill="#ffffff" opacity="0.88" />
  </svg>
);

export const MONSTER_ART_E: Record<string, FC<MonsterArtProps>> = {
  pebblit: Pebblit,
  flurrin: Flurrin,
  cragshell: Cragshell,
  frostlynx: Frostlynx,
  cairnox: Cairnox,
  winterwing: Winterwing,
  terravore: Terravore,
  rimefang: Rimefang,
};

export const EVOLVED_ART_E: Record<string, FC<EvolvedArtProps>> = {
  pebblit: EvolvedPebblit,
  flurrin: EvolvedFlurrin,
  cragshell: EvolvedCragshell,
  frostlynx: EvolvedFrostlynx,
  cairnox: EvolvedCairnox,
  winterwing: EvolvedWinterwing,
  terravore: EvolvedTerravore,
  rimefang: EvolvedRimefang,
};
