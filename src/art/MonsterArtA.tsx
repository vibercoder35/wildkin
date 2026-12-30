import type { FC } from 'react';
import type { EvolvedArtProps, MonsterArtProps } from './types';

const INK = '#13251f';

interface SparkleProps {
  x: number;
  y: number;
  s?: number;
  fill?: string;
  opacity?: number;
}

/** Four-point storybook sparkle. */
const Sparkle = ({ x, y, s = 1, fill = '#FBE7A8', opacity = 1 }: SparkleProps) => (
  <path
    d="M0-8C1.4-3 3-1.4 8 0C3 1.4 1.4 3 0 8C-1.4 3-3 1.4-8 0C-3-1.4-1.4-3 0-8Z"
    transform={`translate(${x} ${y}) scale(${s})`}
    fill={fill}
    opacity={opacity}
  />
);

/* ================================================================== *
 *  EMBERKIT — The Hearthfox
 * ================================================================== */

const Emberkit: FC<MonsterArtProps> = ({ className }) => (
  <svg
    viewBox="0 0 240 240"
    className={className}
    aria-hidden="true"
    focusable="false"
    preserveAspectRatio="xMidYMid meet"
  >
    <defs>
      <linearGradient id="emberkit-coat" x1="0" y1="0" x2="0.55" y2="1">
        <stop offset="0" stopColor="#FFB35E" />
        <stop offset="0.5" stopColor="#F3753C" />
        <stop offset="1" stopColor="#D64C2A" />
      </linearGradient>
      <linearGradient id="emberkit-cream" x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#FFF6DE" />
        <stop offset="1" stopColor="#F1C58C" />
      </linearGradient>
      <linearGradient id="emberkit-flame" x1="0" y1="1" x2="0.7" y2="0">
        <stop offset="0" stopColor="#EF5127" />
        <stop offset="0.5" stopColor="#FFA33C" />
        <stop offset="1" stopColor="#FFE57A" />
      </linearGradient>
      <linearGradient id="emberkit-ear" x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#3A2420" />
        <stop offset="1" stopColor="#8E4A32" />
      </linearGradient>
      <radialGradient id="emberkit-ember" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#FFF1A6" />
        <stop offset="0.6" stopColor="#FFB43F" />
        <stop offset="1" stopColor="#F2642C" />
      </radialGradient>
    </defs>

    {/* ground shadow */}
    <ellipse cx="128" cy="213" rx="82" ry="13" fill="#081713" opacity="0.24" />

    {/* flame tail */}
    <path
      d="M150 176C176 188 208 172 211 144C213 122 198 112 196 92C196 108 180 116 174 102C166 118 178 134 186 146C192 158 184 170 164 168Z"
      fill="url(#emberkit-flame)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path
      d="M170 172C189 172 199 157 196 143C194 131 188 125 187 113C183 126 178 134 182 148C186 160 179 165 170 172Z"
      fill="#FFE98F"
      opacity="0.85"
    />
    <path
      d="M199 112C195 102 193 94 194 84C202 92 210 102 212 114C208 110 203 110 199 112Z"
      fill="#F26A2E"
      stroke={INK}
      strokeWidth="4"
      strokeLinejoin="round"
    />
    <path
      d="M202 110C200 103 199 98 200 92"
      fill="none"
      stroke="#FFE27A"
      strokeWidth="3"
      strokeLinecap="round"
    />

    {/* back haunch */}
    <path
      d="M140 158C168 156 177 182 163 198C153 208 132 202 130 186Z"
      fill="url(#emberkit-coat)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />

    {/* body */}
    <path
      d="M86 148C88 128 108 124 124 128C142 122 162 134 166 156C172 184 154 204 124 204C96 204 78 184 86 148Z"
      fill="url(#emberkit-coat)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path
      d="M107 150C113 140 133 140 140 151C149 167 144 191 124 197C104 192 98 168 107 150Z"
      fill="url(#emberkit-cream)"
      opacity="0.95"
    />

    {/* chest fluff */}
    <path
      d="M103 148L112 141L119 150L126 142L136 150L144 145C141 160 129 166 118 160Z"
      fill="url(#emberkit-cream)"
      stroke={INK}
      strokeWidth="3.5"
      strokeLinejoin="round"
    />

    {/* front legs + cream socks */}
    <path
      d="M98 172C96 187 100 200 110 203C118 204 122 198 121 185L118 170Z"
      fill="url(#emberkit-coat)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path
      d="M126 172C124 187 128 199 138 202C148 203 154 196 148 183L144 170Z"
      fill="url(#emberkit-coat)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <ellipse cx="111" cy="201" rx="11" ry="7" fill="url(#emberkit-cream)" stroke={INK} strokeWidth="4" />
    <ellipse cx="140" cy="200" rx="11" ry="7" fill="url(#emberkit-cream)" stroke={INK} strokeWidth="4" />
    <path d="M105 201L105 206M111 200L111 207M117 201L117 206" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
    <path d="M134 200L134 206M140 199L140 206M146 200L146 205" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />

    {/* ears */}
    <path
      d="M82 80C72 58 70 38 74 24C92 32 106 46 112 62Z"
      fill="url(#emberkit-ear)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path
      d="M84 69C80 55 80 45 82 37C92 43 100 53 104 63Z"
      fill="#F7B58D"
      opacity="0.9"
    />
    <path
      d="M140 60C146 44 160 30 178 24C180 42 176 64 168 82Z"
      fill="url(#emberkit-ear)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path
      d="M148 64C152 52 162 42 170 36C171 48 168 62 164 72Z"
      fill="#F7B58D"
      opacity="0.9"
    />
    {/* ear tufts */}
    <path d="M76 28C80 20 86 18 92 22C86 26 82 30 80 36Z" fill="#FFE7BC" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
    <path d="M174 26C180 24 186 26 188 32C182 34 178 38 174 42Z" fill="#FFE7BC" stroke={INK} strokeWidth="3" strokeLinejoin="round" />

    {/* cheek fluff */}
    <path d="M82 108L62 115L76 124L64 134L92 137Z" fill="url(#emberkit-coat)" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
    <path d="M168 106L188 113L174 123L186 133L158 138Z" fill="url(#emberkit-coat)" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />

    {/* head */}
    <path
      d="M76 98C76 70 98 56 124 58C150 56 170 74 170 100C170 126 152 146 124 148C96 146 76 126 76 98Z"
      fill="url(#emberkit-coat)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    {/* forehead cream blaze */}
    <path d="M124 72L131 88L124 104L117 88Z" fill="url(#emberkit-cream)" opacity="0.95" />

    {/* cream muzzle */}
    <path
      d="M95 123C98 108 113 106 124 114C135 106 150 108 153 123C155 138 141 147 124 147C107 147 93 138 95 123Z"
      fill="url(#emberkit-cream)"
    />

    {/* eyes */}
    <ellipse cx="106" cy="102" rx="10" ry="12" fill={INK} />
    <ellipse cx="106" cy="103" rx="7.5" ry="9.5" fill="#FFC23D" />
    <ellipse cx="107" cy="103" rx="3.2" ry="8" fill={INK} />
    <circle cx="103" cy="98" r="3" fill="#FFF9E8" />
    <circle cx="110" cy="108" r="1.5" fill="#FFF9E8" opacity="0.85" />
    <ellipse cx="142" cy="102" rx="10" ry="12" fill={INK} />
    <ellipse cx="142" cy="103" rx="7.5" ry="9.5" fill="#FFC23D" />
    <ellipse cx="143" cy="103" rx="3.2" ry="8" fill={INK} />
    <circle cx="139" cy="98" r="3" fill="#FFF9E8" />
    <circle cx="146" cy="108" r="1.5" fill="#FFF9E8" opacity="0.85" />
    {/* determined brows */}
    <path d="M94 87L112 93" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
    <path d="M154 87L136 93" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />

    {/* nose + mouth */}
    <path d="M117 119C117 115 131 115 131 119C131 124 126 127 124 127C122 127 117 124 117 119Z" fill={INK} />
    <ellipse cx="122" cy="119" rx="2.4" ry="1.2" fill="#FFF6DE" opacity="0.55" />
    <path d="M124 127C122 134 114 135 111 131" fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
    <path d="M124 127C126 134 134 135 137 131" fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />

    {/* ember freckles */}
    <circle cx="92" cy="123" r="2.4" fill="#FFD25E" stroke="#C8451F" strokeWidth="1.2" />
    <circle cx="87" cy="130" r="2" fill="#FFD25E" stroke="#C8451F" strokeWidth="1.2" />
    <circle cx="96" cy="132" r="1.8" fill="#FFD25E" stroke="#C8451F" strokeWidth="1.2" />
    <circle cx="156" cy="123" r="2.4" fill="#FFD25E" stroke="#C8451F" strokeWidth="1.2" />
    <circle cx="161" cy="130" r="2" fill="#FFD25E" stroke="#C8451F" strokeWidth="1.2" />
    <circle cx="152" cy="132" r="1.8" fill="#FFD25E" stroke="#C8451F" strokeWidth="1.2" />

    {/* floating embers */}
    <Sparkle x={48} y={98} s={0.7} fill="#FFD05A" opacity={0.9} />
    <Sparkle x={198} y={62} s={0.6} fill="#FFB54A" opacity={0.9} />
    <Sparkle x={204} y={196} s={0.5} fill="#FFD87A" opacity={0.85} />
    <circle cx="60" cy="166" r="5" fill="url(#emberkit-ember)" />
    <circle cx="58" cy="164" r="1.5" fill="#FFF4C2" opacity="0.8" />
    <circle cx="182" cy="44" r="4" fill="url(#emberkit-ember)" />
    <circle cx="48" cy="132" r="2.6" fill="url(#emberkit-ember)" />

    {/* shading, texture and fire tell */}
    <path d="M94 190C108 201 142 203 158 188C158 200 144 208 124 208C108 208 98 201 94 190Z" fill="#0b1f19" opacity="0.16" />
    <path d="M84 100C86 74 104 62 124 60C106 68 94 82 92 102Z" fill="#fff6dc" opacity="0.22" />
    <path d="M146 84C152 78 160 76 166 80M152 94C158 90 164 90 168 92" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" opacity="0.28" />
    <path d="M98 166C100 172 100 178 98 182M104 168C106 174 106 180 104 184M142 166C144 172 144 178 142 182M148 170C150 176 150 182 148 186" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" opacity="0.26" />
    <path d="M138 131C146 129 155 128 164 128C166 132 163 137 158 137C151 136 144 134 138 133Z" fill="#ffd05a" opacity="0.25" />
    <circle cx="107" cy="100" r="6" fill="#ffd76a" opacity="0.3" />
    <circle cx="143" cy="100" r="6" fill="#ffd76a" opacity="0.3" />
    <circle cx="109" cy="99" r="1.7" fill="#fff3b0" opacity="0.9" />
    <circle cx="145" cy="99" r="1.7" fill="#fff3b0" opacity="0.9" />
    <path d="M166 132C174 126 184 128 186 136C187 141 182 144 178 141" fill="none" stroke="#ffb347" strokeWidth="3.2" strokeLinecap="round" opacity="0.75" />
    <circle cx="189" cy="130" r="2.4" fill="#ffd76a" opacity="0.85" />
  </svg>
);

/* ================================================================== *
 *  TIDEPAW — The Ripple Otter
 * ================================================================== */

const Tidepaw: FC<MonsterArtProps> = ({ className }) => (
  <svg
    viewBox="0 0 240 240"
    className={className}
    aria-hidden="true"
    focusable="false"
    preserveAspectRatio="xMidYMid meet"
  >
    <defs>
      <linearGradient id="tidepaw-fur" x1="0.15" y1="0" x2="0.8" y2="1">
        <stop offset="0" stopColor="#63BFD5" />
        <stop offset="0.55" stopColor="#318CA9" />
        <stop offset="1" stopColor="#1D607D" />
      </linearGradient>
      <linearGradient id="tidepaw-belly" x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#FFF5DC" />
        <stop offset="1" stopColor="#EFCE98" />
      </linearGradient>
      <linearGradient id="tidepaw-tail" x1="0" y1="1" x2="1" y2="0">
        <stop offset="0" stopColor="#1D607D" />
        <stop offset="1" stopColor="#48ACC8" />
      </linearGradient>
      <linearGradient id="tidepaw-crest" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#B4F2F7" />
        <stop offset="1" stopColor="#54C2D9" />
      </linearGradient>
      <radialGradient id="tidepaw-pearl" cx="0.35" cy="0.3" r="0.75">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset="0.55" stopColor="#FBE4AC" />
        <stop offset="1" stopColor="#D6A458" />
      </radialGradient>
      <linearGradient id="tidepaw-water" x1="0" y1="0" x2="0.6" y2="1">
        <stop offset="0" stopColor="#E1FCFF" />
        <stop offset="0.6" stopColor="#86E1F1" />
        <stop offset="1" stopColor="#46B3D1" />
      </linearGradient>
    </defs>

    <ellipse cx="122" cy="214" rx="82" ry="13" fill="#071713" opacity="0.24" />

    <g transform="rotate(-5 142 190)">
    {/* wavy tail */}
    <path
      d="M142 176C168 188 200 178 206 156C208 146 200 138 208 126C220 136 226 152 219 170C210 192 174 203 140 194Z"
      fill="url(#tidepaw-tail)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path
      d="M198 134C204 120 222 116 230 124C222 131 220 142 222 152C212 149 203 142 198 134Z"
      fill="url(#tidepaw-crest)"
      stroke={INK}
      strokeWidth="4.5"
      strokeLinejoin="round"
    />
    <path d="M203 135C209 129 216 126 222 126" fill="none" stroke="#E8FDFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.85" />
    <path d="M165 185C185 185 199 177 205 163" fill="none" stroke="#BFF2F7" strokeWidth="3" strokeLinecap="round" opacity="0.75" />
    <path d="M180 193C196 190 209 180 213 167" fill="none" stroke="#BFF2F7" strokeWidth="2.5" strokeLinecap="round" opacity="0.55" />
    </g>

    {/* body */}
    <path
      d="M84 154C86 130 104 122 122 126C144 120 160 136 162 158C166 186 148 206 122 206C96 206 80 184 84 154Z"
      fill="url(#tidepaw-fur)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path
      d="M100 152C106 140 140 140 146 154C152 174 142 198 122 200C102 198 94 174 100 152Z"
      fill="url(#tidepaw-belly)"
    />
    <path d="M112 168C118 164 128 164 134 168" fill="none" stroke="#D9B47B" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
    <path d="M113 181C119 178 127 178 132 181" fill="none" stroke="#D9B47B" strokeWidth="3" strokeLinecap="round" opacity="0.55" />

    {/* feet */}
    <path
      d="M82 190C72 196 72 209 86 212C102 215 113 208 110 198C106 190 92 187 82 190Z"
      fill="url(#tidepaw-fur)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path
      d="M134 195C130 204 140 212 154 210C168 208 171 195 160 189C150 184 138 187 134 195Z"
      fill="url(#tidepaw-fur)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path d="M86 207L82 212M94 207L93 213" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
    <path d="M144 203L142 209M153 202L153 209" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />

    {/* arms */}
    <path
      d="M88 150C72 158 68 176 80 184C90 190 102 181 102 169C102 160 96 153 88 150Z"
      fill="url(#tidepaw-fur)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path
      d="M156 150C172 156 178 173 166 183C156 190 144 181 144 169C144 160 150 153 156 150Z"
      fill="url(#tidepaw-fur)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <ellipse cx="88" cy="179" rx="10" ry="8" fill="url(#tidepaw-belly)" stroke={INK} strokeWidth="3.5" />
    <ellipse cx="156" cy="178" rx="10" ry="8" fill="url(#tidepaw-belly)" stroke={INK} strokeWidth="3.5" />
    <path d="M83 179L86 183M90 178L91 183M152 178L153 183M159 177L157 182" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />

    {/* shading and texture */}
    <path d="M96 192C110 203 142 204 160 190C158 201 144 208 122 208C106 208 98 201 96 192Z" fill="#0b1f19" opacity="0.15" />
    <path d="M84 160C88 164 90 170 88 176M154 158C150 162 148 168 150 174M108 190C114 188 120 188 126 190" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" opacity="0.28" />

    {/* ears */}
    <path
      d="M78 74C68 58 76 44 92 48C102 52 104 64 98 74Z"
      fill="url(#tidepaw-fur)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path d="M82 67C78 58 82 52 90 54C94 58 94 64 92 69Z" fill="#F1B48F" />
    <path
      d="M148 62C144 48 156 38 170 44C180 50 180 64 172 76Z"
      fill="url(#tidepaw-fur)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path d="M154 64C152 54 160 46 168 48C174 52 174 60 170 68Z" fill="#F1B48F" />

    <g transform="rotate(-7 122 148)">
    {/* head + droplet tuft */}
    <path
      d="M70 100C68 70 92 54 122 56C154 54 176 74 174 102C174 130 152 146 122 146C92 146 72 128 70 100Z"
      fill="url(#tidepaw-fur)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path
      d="M112 62C106 48 118 34 130 34C132 46 140 52 144 62Z"
      fill="url(#tidepaw-fur)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path d="M120 54C121 46 125 41 129 40" fill="none" stroke="#BFF2F7" strokeWidth="3" strokeLinecap="round" opacity="0.8" />

    {/* cream face mask */}
    <path
      d="M90 112C90 95 108 88 122 98C136 88 154 95 154 112C158 129 143 142 122 144C101 142 86 129 90 112Z"
      fill="url(#tidepaw-belly)"
    />

    {/* eyes */}
    <ellipse cx="106" cy="106" rx="8.5" ry="10.5" fill={INK} />
    <ellipse cx="106" cy="107" rx="5.5" ry="7" fill="#2E6677" />
    <ellipse cx="107" cy="107" rx="3" ry="6" fill={INK} />
    <circle cx="103" cy="102" r="2.8" fill="#FFFDF2" />
    <circle cx="109" cy="111" r="1.3" fill="#FFFDF2" opacity="0.85" />
    <ellipse cx="140" cy="106" rx="8.5" ry="10.5" fill={INK} />
    <ellipse cx="140" cy="107" rx="5.5" ry="7" fill="#2E6677" />
    <ellipse cx="141" cy="107" rx="3" ry="6" fill={INK} />
    <circle cx="137" cy="102" r="2.8" fill="#FFFDF2" />
    <circle cx="143" cy="111" r="1.3" fill="#FFFDF2" opacity="0.85" />
    <path d="M97 92Q106 88 115 93" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
    <path d="M131 93Q140 88 149 92" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />

    {/* nose + mouth */}
    <path d="M114 120C114 115 132 115 132 120C132 128 126 131 123 131C120 131 114 128 114 120Z" fill={INK} />
    <ellipse cx="121" cy="119" rx="3" ry="1.4" fill="#FFF5DC" opacity="0.5" />
    <path d="M123 131C121 138 113 139 109 135" fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
    <path d="M123 131C125 138 133 139 137 135" fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />

    {/* freckles + whiskers */}
    <circle cx="101" cy="93" r="2" fill="#E1B77D" />
    <circle cx="109" cy="89" r="1.6" fill="#E1B77D" />
    <circle cx="137" cy="89" r="1.6" fill="#E1B77D" />
    <circle cx="145" cy="93" r="2" fill="#E1B77D" />
    <path d="M102 128L72 121M101 133L69 133M102 138L74 146" fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
    <path d="M146 128L176 121M147 133L179 133M146 138L174 146" fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
    <path d="M84 92C88 74 104 64 122 62C106 68 96 80 94 98Z" fill="#fff6dc" opacity="0.22" />
    <circle cx="106" cy="107" r="7" fill="#9fe4ff" opacity="0.3" />
    <circle cx="140" cy="107" r="7" fill="#9fe4ff" opacity="0.3" />
    <circle cx="104" cy="102" r="1.8" fill="#e8fbff" opacity="0.95" />
    <circle cx="138" cy="102" r="1.8" fill="#e8fbff" opacity="0.95" />
    <path d="M162 90C168 84 176 86 178 92C172 96 164 94 162 90Z" fill="#9fe4ff" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
    <circle cx="184" cy="82" r="3" fill="#8fe1f5" opacity="0.9" />
    </g>

    {/* shell + pearl charm */}
    <path d="M100 140C112 153 134 153 146 140" fill="none" stroke="#C7893F" strokeWidth="4" strokeLinecap="round" />
    <path d="M111 154C111 141 137 141 137 154C133 162 115 162 111 154Z" fill="#FFD8A2" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    <path d="M118 146L118 159M124 144L124 160M130 146L130 159" fill="none" stroke="#D79C58" strokeWidth="2.2" strokeLinecap="round" />
    <circle cx="124" cy="147" r="5.5" fill="url(#tidepaw-pearl)" stroke={INK} strokeWidth="2.5" />
    <circle cx="122.3" cy="145.3" r="1.6" fill="#FFFFFF" opacity="0.9" />

    {/* bubbles */}
    <g opacity="0.9">
      <circle cx="48" cy="72" r="8" fill="url(#tidepaw-water)" stroke={INK} strokeWidth="3" />
      <path d="M43 69C44 66 47 64 50 64" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" opacity="0.9" />
      <circle cx="62" cy="54" r="4.5" fill="url(#tidepaw-water)" stroke={INK} strokeWidth="2.5" />
      <circle cx="190" cy="92" r="6" fill="url(#tidepaw-water)" stroke={INK} strokeWidth="2.8" />
      <path d="M187 90C188 88 190 87 192 87" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" opacity="0.9" />
      <circle cx="203" cy="110" r="3.2" fill="url(#tidepaw-water)" stroke={INK} strokeWidth="2.2" />
      <circle cx="44" cy="108" r="3" fill="#9DE9F6" opacity="0.8" />
      <circle cx="190" cy="204" r="4" fill="url(#tidepaw-water)" stroke={INK} strokeWidth="2.2" />
    </g>
    <Sparkle x={60} y={92} s={0.55} fill="#D5F8FC" opacity={0.85} />
    <Sparkle x={186} y={60} s={0.5} fill="#D5F8FC" opacity={0.8} />
  </svg>
);

/* ================================================================== *
 *  MOSSLING — The Dewdrop Sprout
 * ================================================================== */

const Mossling: FC<MonsterArtProps> = ({ className }) => (
  <svg
    viewBox="0 0 240 240"
    className={className}
    aria-hidden="true"
    focusable="false"
    preserveAspectRatio="xMidYMid meet"
  >
    <defs>
      <linearGradient id="mossling-body" x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0" stopColor="#96D263" />
        <stop offset="0.5" stopColor="#5C9F4B" />
        <stop offset="1" stopColor="#347047" />
      </linearGradient>
      <linearGradient id="mossling-belly" x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#E1F4AE" />
        <stop offset="1" stopColor="#A8D27A" />
      </linearGradient>
      <linearGradient id="mossling-leaf" x1="0" y1="1" x2="1" y2="0">
        <stop offset="0" stopColor="#3E7D47" />
        <stop offset="0.6" stopColor="#82C55A" />
        <stop offset="1" stopColor="#B5E47B" />
      </linearGradient>
      <linearGradient id="mossling-leaf-dark" x1="0.2" y1="1" x2="0.8" y2="0">
        <stop offset="0" stopColor="#245139" />
        <stop offset="0.6" stopColor="#3F7D49" />
        <stop offset="1" stopColor="#6CAE57" />
      </linearGradient>
      <radialGradient id="mossling-dew" cx="0.35" cy="0.28" r="0.8">
        <stop offset="0" stopColor="#F4FFFF" />
        <stop offset="0.4" stopColor="#9BEAF4" />
        <stop offset="1" stopColor="#2F9FC2" />
      </radialGradient>
    </defs>

    <ellipse cx="122" cy="214" rx="84" ry="13" fill="#071713" opacity="0.24" />

    {/* back leaf mantle */}
    <path
      d="M96 140C62 132 42 104 44 72C74 78 98 102 104 130Z"
      fill="url(#mossling-leaf-dark)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path d="M94 128C78 110 64 94 52 82" fill="none" stroke="#A4D87A" strokeWidth="3" strokeLinecap="round" opacity="0.65" />
    <path d="M138 138C164 124 180 100 182 70C154 78 134 102 128 128Z" fill="url(#mossling-leaf-dark)" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
    <path d="M140 128C154 110 166 94 176 82" fill="none" stroke="#A4D87A" strokeWidth="3" strokeLinecap="round" opacity="0.65" />
    <path
      d="M92 172C62 168 44 150 36 128C64 128 88 142 100 162Z"
      fill="url(#mossling-leaf)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path d="M88 162C72 150 58 140 46 136" fill="none" stroke="#D6EE9E" strokeWidth="2.8" strokeLinecap="round" opacity="0.65" />
    <path
      d="M150 170C176 162 192 144 198 122C172 124 150 140 140 160Z"
      fill="url(#mossling-leaf)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path d="M154 160C168 148 180 138 190 132" fill="none" stroke="#D6EE9E" strokeWidth="2.8" strokeLinecap="round" opacity="0.65" />

    {/* root feet */}
    <path
      d="M86 198C78 200 72 208 78 213C88 216 102 213 106 205C102 198 94 196 86 198Z"
      fill="#8B6C42"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path
      d="M138 203C136 212 148 216 158 213C166 210 164 202 156 198C150 196 142 198 138 203Z"
      fill="#8B6C42"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path d="M82 207L84 213M90 206L91 213M146 204L148 211M154 202L154 210" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />

    {/* plump body */}
    <path
      d="M72 152C72 118 94 100 122 100C150 100 172 120 172 152C174 184 152 206 122 206C92 206 70 186 72 152Z"
      fill="url(#mossling-body)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path
      d="M92 156C96 132 146 132 150 158C154 180 140 196 122 198C104 196 88 180 92 156Z"
      fill="url(#mossling-belly)"
      opacity="0.95"
    />

    {/* little leaf arms */}
    <path
      d="M84 156C70 162 66 174 76 180C84 184 94 176 94 166Z"
      fill="url(#mossling-leaf)"
      stroke={INK}
      strokeWidth="4.5"
      strokeLinejoin="round"
    />
    <path
      d="M160 156C174 162 178 174 168 180C160 184 150 176 150 166Z"
      fill="url(#mossling-leaf)"
      stroke={INK}
      strokeWidth="4.5"
      strokeLinejoin="round"
      transform="rotate(-22 156 160)"
    />

    {/* shading and texture */}
    <path d="M90 196C104 206 142 206 160 192C156 203 142 209 122 209C104 209 96 203 90 196Z" fill="#0b1f19" opacity="0.15" />
    <path d="M86 162C88 168 88 174 86 179M93 164C95 170 95 176 93 182M154 162C152 168 152 174 154 179M147 164C145 170 145 176 147 182" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" opacity="0.28" />

    {/* leaf ears */}
    <path
      d="M78 122C56 118 42 104 38 86C58 88 74 100 82 112Z"
      fill="url(#mossling-leaf)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path d="M74 114C62 108 52 100 46 92" fill="none" stroke="#DDF3AD" strokeWidth="2.8" strokeLinecap="round" opacity="0.7" />
    <path
      d="M164 118C184 112 198 98 202 80C182 84 166 96 158 110Z"
      fill="url(#mossling-leaf)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path d="M168 112C178 106 188 98 194 90" fill="none" stroke="#DDF3AD" strokeWidth="2.8" strokeLinecap="round" opacity="0.7" />

    <g transform="rotate(-6 122 102)">
    {/* head sprout */}
    <path
      d="M116 102C112 84 114 64 120 48C126 62 129 84 128 100Z"
      fill="#5C9F4B"
      stroke={INK}
      strokeWidth="4.5"
      strokeLinejoin="round"
    />
    <path
      d="M120 66C102 66 86 54 82 36C102 34 118 44 124 60Z"
      fill="url(#mossling-leaf)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path d="M118 60C106 54 96 46 90 40" fill="none" stroke="#E1F5B5" strokeWidth="2.8" strokeLinecap="round" opacity="0.75" />
    <path
      d="M124 58C130 40 148 28 168 30C164 48 146 62 126 66Z"
      fill="url(#mossling-leaf)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path d="M130 58C140 50 150 42 160 36" fill="none" stroke="#E1F5B5" strokeWidth="2.8" strokeLinecap="round" opacity="0.75" />

    {/* glowing dewdrop */}
    <circle cx="126" cy="40" r="19" fill="#BDF4FF" opacity="0.22" />
    <path
      d="M126 22C136 35 143 44 138 53C133 62 119 62 114 53C109 44 117 34 126 22Z"
      fill="url(#mossling-dew)"
      stroke={INK}
      strokeWidth="4.5"
      strokeLinejoin="round"
    />
    <ellipse cx="121" cy="44" rx="4" ry="6" fill="#FFFFFF" opacity="0.85" transform="rotate(24 121 44)" />
    <circle cx="133" cy="52" r="2" fill="#E8FFFF" opacity="0.85" />
    <Sparkle x={152} y={36} s={0.55} fill="#FFF3B8" />
    <Sparkle x={98} y={40} s={0.45} fill="#FFF3B8" />
    <g transform="translate(84 33) scale(0.72)">
      <path d="M0 0C-8 -8 -8 -20 0 -26C8 -20 8 -8 0 0Z" fill="#f6a6b8" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M0 0C8 -8 20 -8 26 0C20 8 8 8 0 0Z" fill="#f9c1cf" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M0 0C8 8 8 20 0 26C-8 20 -8 8 0 0Z" fill="#f6a6b8" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M0 0C-8 8 -20 8 -26 0C-20 -8 -8 -8 0 0Z" fill="#f9c1cf" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
      <circle cx="0" cy="0" r="6" fill="#ffd76a" stroke={INK} strokeWidth="3" />
    </g>
    </g>

    {/* face */}
    <ellipse cx="98" cy="146" rx="11.5" ry="14" fill={INK} />
    <ellipse cx="98" cy="153" rx="6" ry="4" fill="#69AE5B" opacity="0.7" />
    <circle cx="94" cy="140" r="4.2" fill="#FFFDF2" />
    <circle cx="103" cy="151" r="1.9" fill="#FFFDF2" opacity="0.88" />
    <ellipse cx="144" cy="146" rx="11.5" ry="14" fill={INK} />
    <ellipse cx="144" cy="153" rx="6" ry="4" fill="#69AE5B" opacity="0.7" />
    <circle cx="140" cy="140" r="4.2" fill="#FFFDF2" />
    <circle cx="149" cy="151" r="1.9" fill="#FFFDF2" opacity="0.88" />
    <path d="M86 126Q96 121 106 125" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
    <path d="M136 125Q146 121 156 126" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
    <circle cx="78" cy="162" r="9" fill="#F6A19C" opacity="0.55" />
    <circle cx="164" cy="162" r="9" fill="#F6A19C" opacity="0.55" />
    <path d="M112 166Q122 174 132 166" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
    <circle cx="85" cy="171" r="1.8" fill="#4F8D45" opacity="0.6" />
    <circle cx="91" cy="174" r="1.4" fill="#4F8D45" opacity="0.6" />
    <circle cx="157" cy="171" r="1.8" fill="#4F8D45" opacity="0.6" />
    <circle cx="151" cy="174" r="1.4" fill="#4F8D45" opacity="0.6" />
    {/* tiny chest sprout marking */}
    <path d="M118 182C121 176 127 176 130 181C126 185 121 185 118 182Z" fill="#4F8D45" opacity="0.55" />

    {/* floating dew + leaves */}
    <path
      d="M56 58C62 66 66 72 63 78C59 84 49 84 46 78C43 72 50 65 56 58Z"
      fill="url(#mossling-dew)"
      stroke={INK}
      strokeWidth="3"
      strokeLinejoin="round"
    />
    <path
      d="M194 146C199 153 202 158 200 163C196 168 188 168 186 163C184 158 189 152 194 146Z"
      fill="url(#mossling-dew)"
      stroke={INK}
      strokeWidth="3"
      strokeLinejoin="round"
    />
    <path d="M60 166C68 160 78 162 82 170C74 176 64 174 60 166Z" fill="url(#mossling-leaf)" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
    <Sparkle x={190} y={104} s={0.55} fill="#F4F8C8" />
    <Sparkle x={50} y={110} s={0.45} fill="#F4F8C8" />
    <circle cx="70" cy="86" r="3" fill="#B8F1F8" opacity="0.85" />

    {/* shading, texture and grass tell */}
    <path d="M80 150C82 122 100 106 122 104C104 112 92 128 90 154Z" fill="#fff6dc" opacity="0.2" />
    <circle cx="98" cy="146" r="8" fill="#c9ef8e" opacity="0.26" />
    <circle cx="144" cy="146" r="8" fill="#c9ef8e" opacity="0.26" />
    <circle cx="94" cy="140" r="2" fill="#e6ffb0" opacity="0.95" />
    <circle cx="140" cy="140" r="2" fill="#e6ffb0" opacity="0.95" />
    <path d="M180 128C186 122 194 124 196 130C190 134 182 132 180 128Z" fill="#b5e47b" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
    <circle cx="200" cy="120" r="2.6" fill="#c9ef8e" opacity="0.9" />
  </svg>
);

/* ================================================================== *
 *  VOLTFIN — The Static Minnow
 * ================================================================== */

const Voltfin: FC<MonsterArtProps> = ({ className }) => (
  <svg
    viewBox="0 0 240 240"
    className={className}
    aria-hidden="true"
    focusable="false"
    preserveAspectRatio="xMidYMid meet"
  >
    <defs>
      <linearGradient id="voltfin-body" x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0" stopColor="#FFE775" />
        <stop offset="0.55" stopColor="#FFC83D" />
        <stop offset="1" stopColor="#EDA126" />
      </linearGradient>
      <linearGradient id="voltfin-back" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#3A53A0" />
        <stop offset="1" stopColor="#1C2858" />
      </linearGradient>
      <linearGradient id="voltfin-belly" x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#FFF6C7" />
        <stop offset="1" stopColor="#FFDF7A" />
      </linearGradient>
      <linearGradient id="voltfin-fin" x1="0" y1="0" x2="0.8" y2="1">
        <stop offset="0" stopColor="#FFEC80" />
        <stop offset="0.6" stopColor="#FFB436" />
        <stop offset="1" stopColor="#EC8623" />
      </linearGradient>
    </defs>

    <ellipse cx="122" cy="212" rx="76" ry="12" fill="#071713" opacity="0.24" />

    {/* tail fan */}
    <path
      d="M142 174C168 162 194 142 214 114C216 142 206 174 180 196C164 205 146 198 142 174Z"
      fill="url(#voltfin-fin)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path d="M152 178L202 128M156 184L204 148M150 190L194 166M148 182L182 184" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" opacity="0.65" />

    {/* dorsal lightning fin */}
    <path
      d="M98 82L70 62L86 62L64 32L100 48L112 22L122 62Z"
      fill="url(#voltfin-fin)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path d="M82 48L94 54L102 42" fill="none" stroke="#FFF8C4" strokeWidth="3" strokeLinecap="round" opacity="0.8" />

    {/* body */}
    <path
      d="M74 138C70 98 94 66 128 66C162 66 184 98 178 140C174 178 150 206 124 206C96 206 78 180 74 138Z"
      fill="url(#voltfin-body)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />

    {/* indigo back sweep */}
    <path
      d="M77 132C75 96 94 68 126 68C112 82 102 104 102 132C102 162 112 186 124 203C96 196 81 168 77 132Z"
      fill="url(#voltfin-back)"
    />
    <path d="M102 86C91 102 88 124 90 148" fill="none" stroke="#6E86CC" strokeWidth="3" strokeLinecap="round" opacity="0.55" />

    {/* indigo stripes */}
    <path d="M103 116C124 110 148 111 172 121C174 126 174 130 172 135C148 125 126 124 104 130Z" fill="#2C407F" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
    <path d="M102 145C126 139 150 141 172 150C173 155 172 159 170 163C148 154 126 153 103 159Z" fill="#2C407F" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />

    {/* cream belly */}
    <path
      d="M124 164C140 158 158 166 157 187C151 198 137 203 124 200C113 192 112 173 124 164Z"
      fill="url(#voltfin-belly)"
      opacity="0.95"
    />

    {/* side fins */}
    <path
      d="M82 150C62 154 52 170 62 184C72 192 86 178 92 164Z"
      fill="url(#voltfin-fin)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path d="M76 160L68 170M83 164L76 176" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" opacity="0.65" />
    <path
      d="M170 148C190 150 202 166 194 180C184 190 170 178 164 162Z"
      fill="url(#voltfin-fin)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path d="M176 158L186 168M171 164L178 176" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" opacity="0.65" />

    {/* head crest */}
    <path
      d="M118 70L116 48L128 62L136 42L142 64L154 50L148 74Z"
      fill="url(#voltfin-fin)"
      stroke={INK}
      strokeWidth="4.5"
      strokeLinejoin="round"
    />

    {/* eyes */}
    <ellipse cx="100" cy="112" rx="8.5" ry="11.5" fill="#FFFDF2" stroke={INK} strokeWidth="4" />
    <circle cx="102" cy="113" r="5.5" fill="#2F86AB" stroke={INK} strokeWidth="2.2" />
    <circle cx="103" cy="114" r="3" fill={INK} />
    <circle cx="100" cy="109" r="2.3" fill="#FFFFFF" />
    <ellipse cx="143" cy="112" rx="17" ry="19" fill="#FFFDF2" stroke={INK} strokeWidth="5" />
    <circle cx="147" cy="113" r="10.5" fill="#2F86AB" stroke={INK} strokeWidth="3" />
    <circle cx="148" cy="114" r="5.8" fill={INK} />
    <circle cx="143" cy="107" r="4.2" fill="#FFFFFF" />
    <circle cx="151" cy="119" r="1.9" fill="#FFFFFF" opacity="0.85" />
    <path d="M122 89Q145 79 166 95" fill="none" stroke={INK} strokeWidth="4.2" strokeLinecap="round" />

    {/* cheek sparks */}
    <circle cx="93" cy="133" r="8" fill="#74D2EE" stroke={INK} strokeWidth="3" />
    <path d="M89 133H97M93 129V137" stroke="#FFF7C2" strokeWidth="2.4" strokeLinecap="round" />
    <circle cx="167" cy="133" r="6.5" fill="#74D2EE" stroke={INK} strokeWidth="3" />
    <path d="M164 133H170" stroke="#FFF7C2" strokeWidth="2.2" strokeLinecap="round" />

    {/* mouth */}
    <path d="M120 144Q134 158 148 144Q136 167 120 144Z" fill="#7B2F37" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    <path d="M128 152Q135 160 142 151Q135 156 128 152Z" fill="#F58C8C" />
    <path d="M112 145Q116 143 120 144" fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" opacity="0.7" />

    {/* body highlight */}
    <ellipse cx="116" cy="78" rx="5" ry="7" fill="#FFF8C4" opacity="0.55" transform="rotate(-28 116 78)" />

    {/* static arcs */}
    <path d="M42 86L53 74L49 64L64 50" fill="none" stroke={INK} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M42 86L53 74L49 64L64 50" fill="none" stroke="#FFE36B" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M196 74L188 66L194 56L184 44" fill="none" stroke={INK} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M196 74L188 66L194 56L184 44" fill="none" stroke="#FFE36B" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M192 202L202 192L196 184L206 170" fill="none" stroke={INK} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M192 202L202 192L196 184L206 170" fill="none" stroke="#FFE36B" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    <Sparkle x={54} y={112} s={0.65} fill="#FFF09A" />
    <Sparkle x={182} y={100} s={0.5} fill="#FFF09A" />
    <Sparkle x={74} y={42} s={0.45} fill="#FFF09A" />
    <circle cx="46" cy="144" r="3" fill="#FFE36B" stroke={INK} strokeWidth="2" />
    <circle cx="204" cy="144" r="2.6" fill="#FFE36B" stroke={INK} strokeWidth="2" />

    {/* shading, texture and electric tell */}
    <path d="M92 188C108 200 144 202 164 184C160 197 144 205 124 205C106 205 96 198 92 188Z" fill="#0b1f19" opacity="0.15" />
    <path d="M84 116C84 90 102 72 126 68C108 76 96 92 94 120Z" fill="#fff6dc" opacity="0.25" />
    <path d="M156 176C160 182 162 188 160 194M148 180C152 186 154 192 152 198M86 168C90 172 94 176 98 178M94 174C98 178 102 182 106 184" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" opacity="0.26" />
    <path d="M150 168C154 172 160 174 166 172M144 176C148 180 154 182 160 180" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" opacity="0.28" />
    <circle cx="147" cy="113" r="12" fill="#fff0a2" opacity="0.28" />
    <circle cx="102" cy="113" r="6" fill="#fff0a2" opacity="0.28" />
    <circle cx="144" cy="106" r="2.4" fill="#fffbe0" opacity="0.95" />
    <circle cx="100" cy="108" r="1.9" fill="#fffbe0" opacity="0.95" />
    <path d="M174 118L182 110L178 104L188 96" fill="none" stroke="#ffe36b" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M66 122L60 114L64 108L56 100" fill="none" stroke="#ffe36b" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/* ================================================================== *
 *  CINDERCUB — The Ember Cub
 * ================================================================== */

const Cindercub: FC<MonsterArtProps> = ({ className }) => (
  <svg
    viewBox="0 0 240 240"
    className={className}
    aria-hidden="true"
    focusable="false"
    preserveAspectRatio="xMidYMid meet"
  >
    <defs>
      <linearGradient id="cindercub-fur" x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0" stopColor="#75514A" />
        <stop offset="0.55" stopColor="#50352F" />
        <stop offset="1" stopColor="#35231F" />
      </linearGradient>
      <linearGradient id="cindercub-belly" x1="0" y1="0" x2="0.5" y2="1">
        <stop offset="0" stopColor="#936959" />
        <stop offset="1" stopColor="#5E3D33" />
      </linearGradient>
      <linearGradient id="cindercub-ember" x1="0" y1="0" x2="0.6" y2="1">
        <stop offset="0" stopColor="#FFBF6E" />
        <stop offset="0.55" stopColor="#F17C3D" />
        <stop offset="1" stopColor="#CD4C27" />
      </linearGradient>
      <linearGradient id="cindercub-muzzle" x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#FFC782" />
        <stop offset="1" stopColor="#EF8D4E" />
      </linearGradient>
      <linearGradient id="cindercub-flame" x1="0" y1="1" x2="0.7" y2="0">
        <stop offset="0" stopColor="#ED5A2A" />
        <stop offset="0.5" stopColor="#FFA43C" />
        <stop offset="1" stopColor="#FFE67C" />
      </linearGradient>
    </defs>

    <ellipse cx="122" cy="214" rx="84" ry="13" fill="#071713" opacity="0.25" />

    {/* stubby tail */}
    <path
      d="M166 178C188 172 198 160 194 144C186 154 174 158 162 160Z"
      fill="url(#cindercub-fur)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path d="M188 152C192 156 193 162 190 168C184 164 182 158 184 152Z" fill="url(#cindercub-ember)" stroke={INK} strokeWidth="3" strokeLinejoin="round" />

    {/* body */}
    <path
      d="M78 154C76 128 94 116 122 120C150 116 170 134 168 160C170 190 152 206 122 206C92 206 76 188 78 154Z"
      fill="url(#cindercub-fur)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path
      d="M98 156C104 140 142 140 148 158C152 180 140 198 122 200C102 198 92 178 98 156Z"
      fill="url(#cindercub-belly)"
    />
    {/* soot smudges on belly */}
    <path d="M108 166C113 161 120 162 123 167" fill="none" stroke="#2B1C19" strokeWidth="3.5" strokeLinecap="round" opacity="0.55" />
    <path d="M127 182C132 179 137 180 140 184" fill="none" stroke="#2B1C19" strokeWidth="3" strokeLinecap="round" opacity="0.45" />
    <circle cx="135" cy="168" r="2.6" fill="#2B1C19" opacity="0.45" />

    {/* feet with ember paws */}
    <path
      d="M70 186C60 194 62 208 78 213C96 216 112 210 112 196C108 186 86 182 70 186Z"
      fill="url(#cindercub-ember)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path
      d="M132 192C130 204 144 214 162 212C180 210 184 194 172 186C160 180 140 184 132 192Z"
      fill="url(#cindercub-ember)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path d="M78 202L74 210M88 202L87 212M140 202L138 210M151 201L152 210" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />

    {/* arms */}
    <path
      d="M80 146C58 154 56 176 70 186C82 192 96 182 96 166C96 154 90 148 80 146Z"
      fill="url(#cindercub-fur)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path d="M64 174C62 182 70 190 79 186C86 182 84 173 78 171Z" fill="url(#cindercub-ember)" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
    <path
      d="M160 144C182 150 188 172 176 184C164 192 150 182 148 166C148 154 152 146 160 144Z"
      fill="url(#cindercub-fur)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path d="M173 168C181 172 181 183 172 186C163 185 160 176 164 170Z" fill="url(#cindercub-ember)" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
    <path d="M71 181L74 185M78 179L79 185M168 175L169 181M175 173L175 180" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />

    {/* shading and texture */}
    <path d="M94 190C108 201 144 203 160 186C158 199 144 208 122 208C106 208 96 200 94 190Z" fill="#0b1f19" opacity="0.18" />
    <path d="M96 134C100 140 102 146 100 152M104 136C108 142 110 148 108 154M142 132C138 138 136 144 138 150M150 134C146 140 144 146 146 152" fill="none" stroke="#1d1311" strokeWidth="2.4" strokeLinecap="round" opacity="0.3" />
    <path d="M154 178C158 174 164 172 168 174M148 186C152 182 158 180 163 182" fill="none" stroke="#1d1311" strokeWidth="2.4" strokeLinecap="round" opacity="0.3" />

    <g transform="rotate(6 122 152)">
    {/* ears */}
    <path
      d="M62 74C50 54 68 34 90 42C104 48 108 64 100 78Z"
      fill="url(#cindercub-fur)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path d="M72 68C64 56 74 46 86 50C94 54 96 64 92 72Z" fill="url(#cindercub-ember)" opacity="0.95" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
    <path
      d="M134 64C132 46 152 34 172 42C190 48 194 68 182 82Z"
      fill="url(#cindercub-fur)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path d="M146 64C146 52 158 44 170 50C178 56 178 66 174 72Z" fill="url(#cindercub-ember)" opacity="0.95" stroke={INK} strokeWidth="3" strokeLinejoin="round" />

    {/* head */}
    <path
      d="M64 104C64 74 90 58 122 60C154 58 180 78 178 106C178 134 154 152 122 152C90 152 64 134 64 104Z"
      fill="url(#cindercub-fur)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    {/* head fur tuft */}
    <path d="M108 64L110 50L120 60L128 46L134 60L144 52L140 66Z" fill="url(#cindercub-fur)" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
    {/* ember forehead diamond */}
    <path d="M122 78C128 86 128 92 122 98C116 92 116 86 122 78Z" fill="url(#cindercub-ember)" opacity="0.9" stroke={INK} strokeWidth="3" strokeLinejoin="round" />

    {/* muzzle */}
    <path
      d="M95 123C96 109 110 106 122 112C134 106 148 109 149 123C152 139 138 149 122 149C106 149 92 139 95 123Z"
      fill="url(#cindercub-muzzle)"
      stroke={INK}
      strokeWidth="4"
      strokeLinejoin="round"
    />

    {/* sleepy eyes */}
    <ellipse cx="101" cy="106" rx="10" ry="8.5" fill="#FFEFD2" stroke={INK} strokeWidth="4" />
    <ellipse cx="103" cy="108" rx="5.5" ry="5.5" fill="#E88A2E" stroke={INK} strokeWidth="2.4" />
    <circle cx="104" cy="108.5" r="2.6" fill={INK} />
    <circle cx="101" cy="106" r="2" fill="#FFFFFF" />
    <path d="M89 101C95 96 106 96 113 101L113 107C104 102 96 102 89 107Z" fill="#5C3D35" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
    <ellipse cx="143" cy="106" rx="10" ry="8.5" fill="#FFEFD2" stroke={INK} strokeWidth="4" />
    <ellipse cx="141" cy="108" rx="5.5" ry="5.5" fill="#E88A2E" stroke={INK} strokeWidth="2.4" />
    <circle cx="140" cy="108.5" r="2.6" fill={INK} />
    <circle cx="143" cy="106" r="2" fill="#FFFFFF" />
    <path d="M131 101C138 96 148 96 155 101L155 107C148 102 140 102 131 107Z" fill="#5C3D35" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />

    {/* grumpy brows */}
    <path d="M86 91L111 98" stroke={INK} strokeWidth="5" strokeLinecap="round" />
    <path d="M158 91L133 98" stroke={INK} strokeWidth="5" strokeLinecap="round" />

    {/* nose + mouth */}
    <path d="M113 119C113 114 131 114 131 119C131 126 125 129 122 129C119 129 113 126 113 119Z" fill={INK} />
    <ellipse cx="120" cy="119" rx="3" ry="1.3" fill="#FFE3BF" opacity="0.5" />
    <path d="M113 137Q122 132 131 137" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
    <path d="M117 137L119 143L123 137Z" fill="#FFF4DA" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />

    {/* soot on face */}
    <path d="M148 84C154 80 161 82 163 88" fill="none" stroke="#2B1C19" strokeWidth="4" strokeLinecap="round" opacity="0.55" />
    <circle cx="156" cy="92" r="2.5" fill="#2B1C19" opacity="0.5" />
    <path d="M82 132C86 135 92 135 96 132" fill="none" stroke="#2B1C19" strokeWidth="3" strokeLinecap="round" opacity="0.35" />

    {/* head flame curl */}
    <path
      d="M122 58C108 52 105 38 113 28C115 36 120 38 123 30C129 19 145 16 151 26C143 28 141 36 145 42C136 38 129 46 137 58C129 56 125 54 122 58Z"
      fill="url(#cindercub-flame)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path d="M130 48C124 42 127 34 134 30C136 38 143 40 138 48Z" fill="#FFE88C" opacity="0.9" />
    <path d="M76 102C80 82 96 68 116 64C100 72 88 86 86 106Z" fill="#fff6dc" opacity="0.2" />
    <circle cx="103" cy="108" r="6.5" fill="#ffb347" opacity="0.3" />
    <circle cx="141" cy="108" r="6.5" fill="#ffb347" opacity="0.3" />
    <circle cx="101" cy="105" r="1.7" fill="#fff3b0" opacity="0.95" />
    <circle cx="139" cy="105" r="1.7" fill="#fff3b0" opacity="0.95" />
    <path d="M140 140C148 136 156 138 158 146" fill="none" stroke="#ffb347" strokeWidth="3.2" strokeLinecap="round" opacity="0.7" />
    <circle cx="162" cy="142" r="2.6" fill="#ffd76a" opacity="0.85" />
    </g>

    {/* floating embers */}
    <Sparkle x={52} y={118} s={0.6} fill="#FFD05A" opacity={0.9} />
    <Sparkle x={192} y={104} s={0.55} fill="#FFB54A" opacity={0.9} />
    <circle cx="198" cy="208" r="3.4" fill="#FFB43F" opacity="0.9" />
    <circle cx="56" cy="198" r="2.4" fill="#FFD25E" opacity="0.8" />
    <circle cx="186" cy="66" r="2.8" fill="#FF9B3D" opacity="0.85" />
  </svg>
);

/* ================================================================== *
 *  BUBBLEFIN — The Puddle Puffer
 * ================================================================== */

const Bubblefin: FC<MonsterArtProps> = ({ className }) => {
  const spikeAngles = Array.from({ length: 11 }, (_, i) => i * (360 / 11) + 8);

  return (
    <svg
      viewBox="0 0 240 240"
      className={className}
      aria-hidden="true"
      focusable="false"
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <linearGradient id="bubblefin-body" x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor="#AEF4E2" />
          <stop offset="0.5" stopColor="#5BC9C8" />
          <stop offset="1" stopColor="#2C95A8" />
        </linearGradient>
        <linearGradient id="bubblefin-belly" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#FFF8E4" />
          <stop offset="1" stopColor="#C7F0DF" />
        </linearGradient>
        <linearGradient id="bubblefin-spike" x1="0" y1="1" x2="0.5" y2="0">
          <stop offset="0" stopColor="#BFECDD" />
          <stop offset="1" stopColor="#FFF9EA" />
        </linearGradient>
        <linearGradient id="bubblefin-fin" x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor="#8FE9DD" />
          <stop offset="0.55" stopColor="#39AFC0" />
          <stop offset="1" stopColor="#1C7996" />
        </linearGradient>
        <linearGradient id="bubblefin-lip" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#FFC2B4" />
          <stop offset="1" stopColor="#E77475" />
        </linearGradient>
        <radialGradient id="bubblefin-bubble" cx="0.35" cy="0.3" r="0.75">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="0.5" stopColor="#C9F6FB" />
          <stop offset="1" stopColor="#7CDDEB" />
        </radialGradient>
      </defs>

      <ellipse cx="122" cy="212" rx="84" ry="13" fill="#071713" opacity="0.24" />

      {/* tail fan */}
      <path
        d="M162 160C186 152 204 134 212 112C218 140 208 172 182 190C172 196 162 186 162 160Z"
        fill="url(#bubblefin-fin)"
        stroke={INK}
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path d="M168 164L200 130M172 170L206 146M170 178L198 162M166 176L184 182" fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" opacity="0.6" />

      {/* pearl-like spikes */}
      {spikeAngles.map((angle) => (
        <g key={angle} transform={`translate(122 132) rotate(${angle}) translate(0 -84)`}>
          <path
            d="M-12 15C-12 2 -4 -14 0 -22C4 -14 12 2 12 15Z"
            fill="url(#bubblefin-spike)"
            stroke={INK}
            strokeWidth="4.5"
            strokeLinejoin="round"
          />
          <path d="M-3 -10C-1 -14 0 -17 0 -19" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" opacity="0.85" />
        </g>
      ))}

      {/* round body */}
      <path
        d="M62 132C58 92 86 60 124 60C162 60 190 92 184 134C180 178 154 206 122 206C88 206 64 178 62 132Z"
        fill="url(#bubblefin-body)"
        stroke={INK}
        strokeWidth="5"
        strokeLinejoin="round"
      />
      {/* translucent spots */}
      <circle cx="94" cy="106" r="7" fill="#B8F6E9" opacity="0.5" />
      <circle cx="164" cy="112" r="5" fill="#B8F6E9" opacity="0.45" />
      <circle cx="82" cy="152" r="4" fill="#B8F6E9" opacity="0.45" />
      <circle cx="168" cy="152" r="6" fill="#B8F6E9" opacity="0.4" />
      <ellipse cx="102" cy="82" rx="14" ry="7" fill="#E5FFF8" opacity="0.4" transform="rotate(-28 102 82)" />

      {/* pale belly */}
      <path
        d="M90 148C95 124 147 122 156 148C162 173 145 196 122 198C100 196 85 173 90 148Z"
        fill="url(#bubblefin-belly)"
        opacity="0.96"
      />
      <circle cx="106" cy="167" r="3.2" fill="#8FDDD1" opacity="0.75" />
      <circle cx="121" cy="178" r="2.6" fill="#8FDDD1" opacity="0.7" />
      <circle cx="139" cy="168" r="3" fill="#8FDDD1" opacity="0.75" />
      <circle cx="130" cy="158" r="2" fill="#8FDDD1" opacity="0.65" />
      <circle cx="147" cy="184" r="2.4" fill="#8FDDD1" opacity="0.6" />

      {/* side fins */}
      <path
        d="M64 158C44 158 32 172 38 186C48 195 66 187 78 173Z"
        fill="url(#bubblefin-fin)"
        stroke={INK}
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path d="M48 174L64 178M44 180L60 184" fill="none" stroke={INK} strokeWidth="2.3" strokeLinecap="round" opacity="0.6" />
      <path
        d="M178 156C198 154 210 166 206 180C196 192 178 186 168 172Z"
        fill="url(#bubblefin-fin)"
        stroke={INK}
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path d="M194 170L180 176M198 176L184 182" fill="none" stroke={INK} strokeWidth="2.3" strokeLinecap="round" opacity="0.6" />

      {/* eyes */}
      <circle cx="98" cy="112" r="17" fill="#FFFDF3" stroke={INK} strokeWidth="5" />
      <circle cx="100" cy="113" r="10" fill="#1E748C" stroke={INK} strokeWidth="3" />
      <circle cx="101" cy="114" r="5.5" fill={INK} />
      <circle cx="96" cy="107" r="4" fill="#FFFFFF" />
      <circle cx="104" cy="118" r="1.8" fill="#FFFFFF" opacity="0.8" />
      <circle cx="148" cy="108" r="17" fill="#FFFDF3" stroke={INK} strokeWidth="5" />
      <circle cx="147" cy="109" r="10" fill="#1E748C" stroke={INK} strokeWidth="3" />
      <circle cx="146" cy="110" r="5.5" fill={INK} />
      <circle cx="143" cy="103" r="4" fill="#FFFFFF" />
      <circle cx="150" cy="114" r="1.8" fill="#FFFFFF" opacity="0.8" />
      <path d="M84 90Q96 84 108 90" fill="none" stroke={INK} strokeWidth="3.8" strokeLinecap="round" />
      <path d="M138 86Q150 80 162 88" fill="none" stroke={INK} strokeWidth="3.8" strokeLinecap="round" />

      {/* blush */}
      <ellipse cx="78" cy="136" rx="10" ry="6" fill="#F5A29B" opacity="0.55" />
      <ellipse cx="168" cy="132" rx="10" ry="6" fill="#F5A29B" opacity="0.55" />

      {/* puckered lips */}
      <path
        d="M104 144C108 132 119 131 124 138C129 131 140 132 144 144C138 150 130 150 124 144C118 150 110 150 104 144Z"
        fill="url(#bubblefin-lip)"
        stroke={INK}
        strokeWidth="4.2"
        strokeLinejoin="round"
      />
      <path
        d="M108 148C114 159 134 159 140 148C134 152 129 152 124 147C119 152 114 152 108 148Z"
        fill="#FFC9BB"
        stroke={INK}
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <ellipse cx="124" cy="147" rx="5.5" ry="4" fill="#7C2F3A" />
      <path d="M96 142L85 138M98 150L87 154M152 142L163 138M150 150L161 154" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />

      {/* bubbles */}
      <circle cx="48" cy="86" r="9" fill="url(#bubblefin-bubble)" stroke={INK} strokeWidth="3" />
      <path d="M42 82C44 79 47 77 50 77" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="63" cy="63" r="5" fill="url(#bubblefin-bubble)" stroke={INK} strokeWidth="2.5" />
      <circle cx="196" cy="86" r="6.5" fill="url(#bubblefin-bubble)" stroke={INK} strokeWidth="2.8" />
      <path d="M192 83C194 81 196 80 198 80" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
      <circle cx="203" cy="110" r="3.6" fill="url(#bubblefin-bubble)" stroke={INK} strokeWidth="2.2" />
      <circle cx="44" cy="118" r="3.8" fill="url(#bubblefin-bubble)" stroke={INK} strokeWidth="2.2" />
      <circle cx="190" cy="200" r="5" fill="url(#bubblefin-bubble)" stroke={INK} strokeWidth="2.5" />
      <Sparkle x={188} y={54} s={0.55} fill="#E2FBFD" opacity={0.9} />
      <Sparkle x={42} y={64} s={0.4} fill="#E2FBFD" opacity={0.8} />

      {/* shading, texture and water tell */}
      <path d="M86 190C100 203 144 204 164 188C160 200 144 207 122 207C102 207 92 199 86 190Z" fill="#0b1f19" opacity="0.15" />
      <path d="M74 118C76 94 92 74 114 66C98 76 86 94 84 120Z" fill="#fff6dc" opacity="0.22" />
      <path d="M150 92C154 96 156 102 154 108M142 90C146 94 148 100 146 106M96 178C100 182 104 186 108 188M104 184C108 188 112 192 116 194" fill="none" stroke="#1b6f7f" strokeWidth="2.4" strokeLinecap="round" opacity="0.3" />
      <circle cx="100" cy="113" r="11" fill="#9fe4ff" opacity="0.28" />
      <circle cx="147" cy="109" r="11" fill="#9fe4ff" opacity="0.28" />
      <circle cx="96" cy="107" r="2.2" fill="#eafcff" opacity="0.95" />
      <circle cx="143" cy="103" r="2.2" fill="#eafcff" opacity="0.95" />
      <circle cx="172" cy="76" r="5.5" fill="#c9f6fb" stroke={INK} strokeWidth="2.6" />
      <path d="M169 74C170 72 172 71 174 71" fill="none" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" opacity="0.9" />
      <circle cx="160" cy="62" r="3" fill="#c9f6fb" stroke={INK} strokeWidth="2.2" />
    </svg>
  );
};

/* ================================================================== *
 *  THISTLEBACK — The Briar Hedgehog
 * ================================================================== */

const Thistleback: FC<MonsterArtProps> = ({ className }) => {
  const quills = [
    { a: -68, s: 0.78 },
    { a: -48, s: 0.9 },
    { a: -28, s: 0.99 },
    { a: -8, s: 1.05 },
    { a: 12, s: 1.03 },
    { a: 32, s: 0.96 },
    { a: 52, s: 0.85 },
    { a: 68, s: 0.75 },
  ];

  return (
    <svg
      viewBox="0 0 240 240"
      className={className}
      aria-hidden="true"
      focusable="false"
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <linearGradient id="thistleback-quill" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#376B3F" />
          <stop offset="0.55" stopColor="#6CA653" />
          <stop offset="1" stopColor="#B4D96F" />
        </linearGradient>
        <linearGradient id="thistleback-quill-deep" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#285338" />
          <stop offset="0.6" stopColor="#518B48" />
          <stop offset="1" stopColor="#82B55B" />
        </linearGradient>
        <linearGradient id="thistleback-body" x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor="#769E56" />
          <stop offset="1" stopColor="#3F6941" />
        </linearGradient>
        <linearGradient id="thistleback-face" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#FFF3D9" />
          <stop offset="1" stopColor="#E9CC97" />
        </linearGradient>
        <linearGradient id="thistleback-flower" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E3A7EA" />
          <stop offset="0.55" stopColor="#B364C8" />
          <stop offset="1" stopColor="#7E3F9E" />
        </linearGradient>
      </defs>

      <ellipse cx="128" cy="213" rx="88" ry="13" fill="#071713" opacity="0.24" />

      {/* back mound */}
      <path
        d="M74 196C56 168 62 122 92 98C116 78 156 80 182 102C210 128 212 172 194 198Z"
        fill="url(#thistleback-body)"
        stroke={INK}
        strokeWidth="5"
        strokeLinejoin="round"
      />

      {/* fan of leafy thistle quills */}
      {quills.map(({ a, s }, i) => (
        <g key={a} transform={`translate(140 184) rotate(${a}) scale(${s})`}>
          <path
            d="M0 4C-20 -18 -25 -64 0 -104C25 -64 20 -18 0 4Z"
            fill={i % 2 === 0 ? 'url(#thistleback-quill)' : 'url(#thistleback-quill-deep)'}
            stroke={INK}
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <path d="M0 -6C2 -34 2 -68 0 -94" fill="none" stroke="#D6EC9A" strokeWidth="3" strokeLinecap="round" opacity="0.72" />
          <path d="M0 -34L-11 -46M0 -50L11 -64M0 -66L-8 -78" fill="none" stroke="#224C35" strokeWidth="2.5" strokeLinecap="round" opacity="0.65" />
        </g>
      ))}

      {/* thistle bloom, left */}
      <g transform="translate(86 94) rotate(-18)">
        <path d="M0 4C-16 -6 -19 -24 -6 -34C2 -24 4 -8 0 4Z" fill="url(#thistleback-flower)" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <path d="M0 4C4 -8 16 -20 28 -18C26 -4 14 6 0 4Z" fill="url(#thistleback-flower)" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <path d="M0 4C-14 6 -26 16 -24 28C-10 26 2 16 0 4Z" fill="url(#thistleback-flower)" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <path d="M0 4C6 16 18 24 30 20C26 8 14 2 0 4Z" fill="url(#thistleback-flower)" stroke={INK} strokeWidth="3" strokeLinejoin="round" transform="rotate(24 0 4)" />
        <circle cx="2" cy="2" r="7.5" fill="#FFE7A8" stroke={INK} strokeWidth="3" />
        <path d="M-9 11C-7 22 8 23 10 11C3 15 -2 15 -9 11Z" fill="#6CA653" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      </g>

      {/* thistle bloom, right */}
      <g transform="translate(176 88) rotate(17) scale(0.82)">
        <path d="M0 4C-16 -6 -19 -24 -6 -34C2 -24 4 -8 0 4Z" fill="url(#thistleback-flower)" stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
        <path d="M0 4C6 -8 18 -18 30 -14C26 0 14 8 0 4Z" fill="url(#thistleback-flower)" stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
        <path d="M0 4C-12 8 -20 18 -18 28C-6 24 4 14 0 4Z" fill="url(#thistleback-flower)" stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
        <path d="M0 4C8 16 18 22 28 18C24 8 14 2 0 4Z" fill="url(#thistleback-flower)" stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
        <circle cx="2" cy="2" r="8" fill="#FFE7A8" stroke={INK} strokeWidth="3.2" />
        <path d="M-8 11C-6 21 8 22 10 11C3 15 -2 15 -8 11Z" fill="#6CA653" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
      </g>

      {/* ear */}
      <path
        d="M82 126C72 110 84 94 100 98C110 102 113 115 106 127Z"
        fill="url(#thistleback-body)"
        stroke={INK}
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path d="M86 118C82 108 88 102 96 106C102 110 102 116 98 122Z" fill="#E6B58D" />

      {/* cream face + chest */}
      <path
        d="M74 172C70 144 92 124 120 128C142 130 158 148 158 170C158 194 138 208 112 208C90 208 76 194 74 172Z"
        fill="url(#thistleback-face)"
        stroke={INK}
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path d="M106 192C112 188 122 188 128 192" fill="none" stroke="#D9B77F" strokeWidth="3" strokeLinecap="round" opacity="0.6" />

      {/* eyes */}
      <ellipse cx="105" cy="162" rx="8.5" ry="10.5" fill={INK} />
      <circle cx="102" cy="157" r="2.8" fill="#FFFDF2" />
      <circle cx="108" cy="166" r="1.4" fill="#FFFDF2" opacity="0.85" />
      <path d="M95 147Q105 143 115 148" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
      <ellipse cx="142" cy="160" rx="7.5" ry="9.5" fill={INK} />
      <circle cx="139" cy="155" r="2.6" fill="#FFFDF2" />
      <circle cx="144" cy="164" r="1.3" fill="#FFFDF2" opacity="0.85" />
      <path d="M134 146Q142 142 150 147" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />

      {/* cheeks + nose + tiny smile */}
      <ellipse cx="89" cy="176" rx="9" ry="5.5" fill="#F3A2A0" opacity="0.55" />
      <ellipse cx="154" cy="174" rx="8" ry="5" fill="#F3A2A0" opacity="0.55" />
      <path d="M116 172C116 167 128 167 128 172C128 178 123 180 122 180C121 180 116 178 116 172Z" fill={INK} />
      <ellipse cx="120" cy="171.5" rx="2.4" ry="1.2" fill="#FFE9C6" opacity="0.5" />
      <path d="M122 180C120 185 115 185 113 182" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <path d="M122 180C124 185 129 185 131 182" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />

      {/* tiny paws */}
      <path
        d="M92 192C82 194 80 204 90 208C100 210 106 204 104 198Z"
        fill="#FFF3D9"
        stroke={INK}
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      <path
        d="M140 191C138 198 144 206 154 206C162 202 160 192 152 188Z"
        fill="#FFF3D9"
        stroke={INK}
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      <path d="M88 202L88 207M94 202L94 207" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M148 198L147 204M154 197L154 203" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />

      {/* floating leaves + specks */}
      <path d="M50 148C58 142 68 144 72 152C64 158 54 156 50 148Z" fill="url(#thistleback-quill)" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M198 152C190 150 184 154 182 160C188 164 196 160 198 152Z" fill="url(#thistleback-quill)" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
      <Sparkle x={64} y={82} s={0.5} fill="#F4F1C4" opacity={0.85} />
      <Sparkle x={202} y={68} s={0.45} fill="#F4F1C4" opacity={0.8} />
      <circle cx="52" cy="180" r="2.8" fill="#D995E0" opacity="0.85" />
      <circle cx="206" cy="190" r="2.4" fill="#D995E0" opacity="0.8" />

      {/* shading, texture and grass tell */}
      <path d="M84 192C98 205 138 207 158 190C154 202 138 210 112 210C96 210 88 203 84 192Z" fill="#0b1f19" opacity="0.15" />
      <path d="M76 118C80 102 92 92 110 88C98 96 88 108 86 124Z" fill="#fff6dc" opacity="0.2" />
      <path d="M104 112C110 104 118 98 126 96M114 118C120 110 128 104 136 102" fill="none" stroke="#234d37" strokeWidth="2.4" strokeLinecap="round" opacity="0.32" />
      <path d="M86 180C86 170 90 160 96 152M150 184C152 174 150 162 146 152M96 194C102 192 108 192 114 194" fill="none" stroke="#b68f5a" strokeWidth="2.4" strokeLinecap="round" opacity="0.35" />
      <circle cx="105" cy="162" r="7" fill="#c9ef8e" opacity="0.26" />
      <circle cx="142" cy="160" r="6.5" fill="#c9ef8e" opacity="0.26" />
      <circle cx="102" cy="157" r="1.8" fill="#e6ffb0" opacity="0.95" />
      <circle cx="139" cy="155" r="1.8" fill="#e6ffb0" opacity="0.95" />
      <path d="M198 134C204 128 212 128 216 132C210 138 202 138 198 134Z" fill="#e3a7ea" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <circle cx="220" cy="126" r="2.4" fill="#d995e0" opacity="0.9" />
    </svg>
  );
};

/* ================================================================== *
 *  SPARKIT — The Live-Wire Hare
 * ================================================================== */

const Sparkit: FC<MonsterArtProps> = ({ className }) => (
  <svg
    viewBox="0 0 240 240"
    className={className}
    aria-hidden="true"
    focusable="false"
    preserveAspectRatio="xMidYMid meet"
  >
    <defs>
      <linearGradient id="sparkit-coat" x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0" stopColor="#FFE474" />
        <stop offset="0.55" stopColor="#F8BC3C" />
        <stop offset="1" stopColor="#E89826" />
      </linearGradient>
      <linearGradient id="sparkit-cream" x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#FFF7DD" />
        <stop offset="1" stopColor="#F2D298" />
      </linearGradient>
      <linearGradient id="sparkit-cheek" x1="0" y1="0" x2="0.6" y2="1">
        <stop offset="0" stopColor="#B1F1F7" />
        <stop offset="1" stopColor="#56C2E0" />
      </linearGradient>
      <linearGradient id="sparkit-bolt" x1="0" y1="1" x2="0.8" y2="0">
        <stop offset="0" stopColor="#F39A24" />
        <stop offset="0.5" stopColor="#FFC637" />
        <stop offset="1" stopColor="#FFF06E" />
      </linearGradient>
      <linearGradient id="sparkit-ear" x1="0" y1="1" x2="0.5" y2="0">
        <stop offset="0" stopColor="#F7A892" />
        <stop offset="1" stopColor="#E47B72" />
      </linearGradient>
      <linearGradient id="sparkit-earleft" gradientUnits="userSpaceOnUse" x1="112" y1="16" x2="134" y2="82">
        <stop offset="0" stopColor="#24344F" />
        <stop offset="0.34" stopColor="#2B3C59" />
        <stop offset="0.46" stopColor="#E9A934" />
        <stop offset="1" stopColor="#FFD75A" />
      </linearGradient>
      <linearGradient id="sparkit-earright" gradientUnits="userSpaceOnUse" x1="178" y1="12" x2="156" y2="84">
        <stop offset="0" stopColor="#24344F" />
        <stop offset="0.34" stopColor="#2B3C59" />
        <stop offset="0.46" stopColor="#E9A934" />
        <stop offset="1" stopColor="#FFD75A" />
      </linearGradient>
    </defs>

    <ellipse cx="118" cy="212" rx="88" ry="13" fill="#071713" opacity="0.24" />

    {/* jagged lightning tail */}
    <path
      d="M150 176L176 164L168 148L194 140L184 120L206 96L182 104L188 84L162 100L172 114L148 124L158 142L138 156Z"
      fill="url(#sparkit-bolt)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path d="M163 150L179 136L172 124L192 108" fill="none" stroke="#FFF8BA" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" opacity="0.8" />

    {/* haunch */}
    <path
      d="M78 168C96 144 144 146 160 172C170 192 160 210 140 212L84 212C68 204 68 184 78 168Z"
      fill="url(#sparkit-coat)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />

    {/* crouched body */}
    <path
      d="M74 162C74 136 98 122 124 128C148 124 170 142 172 168C174 190 158 204 134 204L92 204C76 198 70 182 74 162Z"
      fill="url(#sparkit-coat)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    {/* back stripes */}
    <path d="M83 158C91 154 100 156 105 162" fill="none" stroke="#C37B1F" strokeWidth="5" strokeLinecap="round" opacity="0.55" />
    <path d="M86 172C94 169 100 170 105 174" fill="none" stroke="#C37B1F" strokeWidth="4.5" strokeLinecap="round" opacity="0.45" />

    {/* cream belly */}
    <path
      d="M116 158C130 144 158 150 162 170C164 186 152 198 134 198C118 198 106 180 116 158Z"
      fill="url(#sparkit-cream)"
    />

    {/* hind foot */}
    <path
      d="M56 189C68 183 98 187 108 197C115 207 101 214 80 214C62 214 48 204 56 189Z"
      fill="url(#sparkit-coat)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path d="M58 200C68 194 84 193 95 198C88 206 68 208 58 202Z" fill="url(#sparkit-cream)" />
    <path d="M60 194L56 202M69 191L67 199M80 189L81 196" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />

    {/* chest fluff */}
    <path
      d="M112 148L120 140L126 150L134 140L142 150L150 146C146 160 132 166 120 160Z"
      fill="url(#sparkit-cream)"
      stroke={INK}
      strokeWidth="3.5"
      strokeLinejoin="round"
    />

    {/* front paws */}
    <path
      d="M112 168C110 184 112 198 122 202C130 204 136 198 134 186L130 168Z"
      fill="url(#sparkit-coat)"
      stroke={INK}
      strokeWidth="4.5"
      strokeLinejoin="round"
    />
    <path
      d="M136 173C134 187 136 199 146 203C156 205 164 198 160 188L154 172Z"
      fill="url(#sparkit-coat)"
      stroke={INK}
      strokeWidth="4.5"
      strokeLinejoin="round"
    />
    <ellipse cx="124" cy="200" rx="11" ry="7" fill="url(#sparkit-cream)" stroke={INK} strokeWidth="4" />
    <ellipse cx="149" cy="200" rx="11" ry="7" fill="url(#sparkit-cream)" stroke={INK} strokeWidth="4" />
    <path d="M119 200L119 206M125 199L125 206M144 200L144 206M150 199L150 205" stroke={INK} strokeWidth="2.3" strokeLinecap="round" />

    {/* shading and texture */}
    <path d="M84 194C100 206 142 208 162 190C160 202 144 210 120 210C102 210 90 203 84 194Z" fill="#0b1f19" opacity="0.15" />
    <path d="M82 152C86 138 100 128 116 126C102 134 92 146 90 160Z" fill="#fff6dc" opacity="0.22" />
    <path d="M148 182C152 178 158 176 164 176M136 186C140 182 146 180 152 180M92 176C96 180 98 186 96 192" fill="none" stroke="#8f5b16" strokeWidth="2.4" strokeLinecap="round" opacity="0.3" />
    <path d="M98 164C102 168 104 174 102 180" fill="none" stroke="#8f5b16" strokeWidth="2.4" strokeLinecap="round" opacity="0.28" />

    <g transform="rotate(-5 150 148)">
    {/* long ears */}
    <path
      d="M126 82C110 64 100 42 104 16C124 26 142 48 148 72Z"
      fill="url(#sparkit-earleft)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path d="M126 74C117 60 112 44 111 30C125 40 135 54 140 70Z" fill="url(#sparkit-ear)" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
    <path
      d="M150 74C148 46 158 24 178 12C190 34 184 62 168 84Z"
      fill="url(#sparkit-earright)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path d="M156 72C156 52 164 36 175 26C181 42 176 60 166 76Z" fill="url(#sparkit-ear)" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
    <path d="M116 44C122 46 128 52 132 58" fill="none" stroke="#FFF3B8" strokeWidth="2.4" strokeLinecap="round" opacity="0.7" />
    <path d="M164 42C170 36 176 30 180 26" fill="none" stroke="#FFF3B8" strokeWidth="2.4" strokeLinecap="round" opacity="0.7" />

    {/* cheek fluff */}
    <path d="M186 114L204 118L192 126L202 134L178 138Z" fill="url(#sparkit-coat)" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
    <path d="M116 118L100 122L110 128L102 136L122 138Z" fill="url(#sparkit-coat)" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />

    {/* head */}
    <path
      d="M112 110C112 82 130 66 152 68C176 68 192 88 190 112C190 134 172 148 150 148C128 148 112 134 112 110Z"
      fill="url(#sparkit-coat)"
      stroke={INK}
      strokeWidth="5"
      strokeLinejoin="round"
    />
    {/* forehead marking */}
    <path d="M146 78L152 89L146 98L140 89Z" fill="#E39A25" opacity="0.75" />

    {/* cream muzzle */}
    <path
      d="M130 128C132 116 146 114 152 122C158 114 172 116 174 128C178 141 166 149 152 149C138 149 126 141 130 128Z"
      fill="url(#sparkit-cream)"
    />

    {/* eyes */}
    <ellipse cx="134" cy="106" rx="10" ry="12" fill="#FFFDF2" stroke={INK} strokeWidth="4.5" />
    <circle cx="137" cy="107" r="7" fill="#2588AD" stroke={INK} strokeWidth="2.5" />
    <circle cx="137.5" cy="107.5" r="3.6" fill={INK} />
    <circle cx="133.5" cy="102.5" r="2.9" fill="#FFFFFF" />
    <ellipse cx="164" cy="106" rx="11" ry="13" fill="#FFFDF2" stroke={INK} strokeWidth="4.5" />
    <circle cx="167" cy="107" r="7.5" fill="#2588AD" stroke={INK} strokeWidth="2.5" />
    <circle cx="167.5" cy="107.5" r="3.9" fill={INK} />
    <circle cx="163.5" cy="102" r="3.1" fill="#FFFFFF" />
    <circle cx="170" cy="112" r="1.5" fill="#FFFFFF" opacity="0.8" />
    <path d="M124 90Q134 86 142 90" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
    <path d="M156 88Q166 84 176 90" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />

    {/* sky-blue cheek pouches */}
    <ellipse cx="119" cy="126" rx="11" ry="8" fill="url(#sparkit-cheek)" stroke={INK} strokeWidth="3.5" />
    <ellipse cx="115" cy="123" rx="3.6" ry="2" fill="#E2FBFF" opacity="0.8" />
    <ellipse cx="184" cy="124" rx="10" ry="8" fill="url(#sparkit-cheek)" stroke={INK} strokeWidth="3.5" />
    <path d="M180 123H188M184 119V127" stroke="#FFF7C2" strokeWidth="2.3" strokeLinecap="round" />

    {/* nose + mouth + tooth */}
    <path d="M146 122C146 118 158 118 158 122C158 127 153 130 152 130C151 130 146 127 146 122Z" fill="#3A2B2C" />
    <ellipse cx="151" cy="120.5" rx="2.4" ry="1.1" fill="#FFE9C8" opacity="0.55" />
    <path d="M152 130C150 136 144 137 141 133" fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
    <path d="M152 130C154 136 160 137 163 133" fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
    <path d="M147 134L147 140L152 135Z" fill="#FFFDF2" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />

    {/* whiskers with sparks */}
    <path d="M108 125L94 121L88 115L79 117" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M110 132L96 136L90 142" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M194 121L208 115L214 107" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M192 130L207 134L212 141" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    <Sparkle x={76} y={116} s={0.5} fill="#FFE15A" />
    <Sparkle x={216} y={104} s={0.5} fill="#FFE15A" />
    <Sparkle x={214} y={144} s={0.4} fill="#FFE15A" />
    <circle cx="137" cy="107" r="9" fill="#fff0a2" opacity="0.3" />
    <circle cx="167" cy="107" r="9.5" fill="#fff0a2" opacity="0.3" />
    <circle cx="134.5" cy="103" r="2" fill="#fffbe0" opacity="0.95" />
    <circle cx="164.5" cy="102.5" r="2.1" fill="#fffbe0" opacity="0.95" />
    <path d="M98 110L104 102L100 96L108 88" fill="none" stroke="#ffe36b" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M198 104L204 96L200 90L208 82" fill="none" stroke="#ffe36b" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </g>

    {/* ambient bolts + sparkles */}
    <path d="M0 0L-9 15L-2 15L-7 28L8 9L1 9L6 0Z" transform="translate(44 92) scale(0.82)" fill="#FFE05A" stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
    <path d="M0 0L-9 15L-2 15L-7 28L8 9L1 9L6 0Z" transform="translate(210 164) scale(0.72) rotate(14)" fill="#FFE05A" stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
    <Sparkle x={54} y={152} s={0.55} fill="#FFE37A" opacity={0.9} />
    <Sparkle x={64} y={68} s={0.45} fill="#FFE37A" opacity={0.85} />
    <Sparkle x={214} y={70} s={0.5} fill="#FFE37A" opacity={0.85} />
    <circle cx="202" cy="52" r="3" fill="#FFDD5C" opacity="0.85" />
  </svg>
);

/* ================================================================== *
 *  EVOLVED FORMS — unique layers stacked over the base art
 * ================================================================== */

const EvolvedEmberkit: FC<EvolvedArtProps> = ({ uid, className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={`${uid}-mane`} x1="0" y1="1" x2="0.7" y2="0">
        <stop offset="0" stopColor="#EF5127" />
        <stop offset="0.5" stopColor="#FFA33C" />
        <stop offset="1" stopColor="#FFE57A" />
      </linearGradient>
    </defs>
    {/* flaming ear tufts */}
    <path d="M74 30C64 18 68 6 82 2C80 10 84 16 94 12C90 22 86 30 82 38Z" fill={`url(#${uid}-mane)`} stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
    <path d="M172 26C174 12 186 4 198 8C190 14 190 22 196 30C186 32 178 36 172 42Z" fill={`url(#${uid}-mane)`} stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
    {/* flame collar */}
    <path d="M94 144C102 154 112 156 120 148C126 160 138 160 146 148C152 156 158 154 164 144C162 164 144 174 124 170C108 170 98 160 94 144Z" fill={`url(#${uid}-mane)`} stroke={INK} strokeWidth="4.4" strokeLinejoin="round" />
    {/* grand tail plumes */}
    <path d="M198 120C218 108 234 88 230 64C220 78 208 80 200 72C196 90 198 106 198 120Z" fill={`url(#${uid}-mane)`} stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
    <path d="M214 102C220 92 224 82 224 72" fill="none" stroke="#FFF0B0" strokeWidth="2.6" strokeLinecap="round" opacity="0.8" />
    <path d="M156 192C186 204 222 186 226 156C228 140 220 130 222 116C210 128 212 146 204 158C194 174 178 180 158 178Z" fill={`url(#${uid}-mane)`} stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
    <circle cx="196" cy="16" r="3" fill="#FFE57A" opacity="0.9" />
    <circle cx="232" cy="136" r="2.6" fill="#FFE57A" opacity="0.85" />
  </svg>
);

const EvolvedTidepaw: FC<EvolvedArtProps> = ({ uid, className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={`${uid}-wave`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#E1FCFF" />
        <stop offset="0.55" stopColor="#86E1F1" />
        <stop offset="1" stopColor="#3FA9CF" />
      </linearGradient>
    </defs>
    {/* shell halo */}
    <path d="M24 82C42 46 78 22 122 20C166 20 200 44 216 82" fill="none" stroke="#FFD98A" strokeWidth="6" strokeLinecap="round" />
    <path d="M24 82C42 46 78 22 122 20C166 20 200 44 216 82" fill="none" stroke="#FFF4CF" strokeWidth="2.2" strokeLinecap="round" strokeDasharray="2 11" />
    <circle cx="44" cy="50" r="5.4" fill="#FFE8B0" stroke={INK} strokeWidth="2.6" />
    <circle cx="122" cy="8" r="6" fill="#FFE8B0" stroke={INK} strokeWidth="2.6" />
    <circle cx="200" cy="50" r="5.4" fill="#FFE8B0" stroke={INK} strokeWidth="2.6" />
    {/* wave ribbons */}
    <path d="M28 138C10 116 20 86 48 74C36 92 36 110 50 122C40 124 32 130 28 138Z" fill={`url(#${uid}-wave)`} stroke={INK} strokeWidth="4.4" strokeLinejoin="round" />
    <path d="M212 92C232 74 236 50 222 32C218 50 206 58 192 60C202 68 210 78 212 92Z" fill={`url(#${uid}-wave)`} stroke={INK} strokeWidth="4.4" strokeLinejoin="round" />
    <path d="M40 26C70 10 104 4 140 8" fill="none" stroke="#BFF2F7" strokeWidth="3.4" strokeLinecap="round" opacity="0.85" />
    <path d="M20 164C36 176 56 180 74 176" fill="none" stroke="#86E1F1" strokeWidth="3.4" strokeLinecap="round" opacity="0.8" />
    <circle cx="30" cy="150" r="3.4" fill="#9FE4FF" stroke={INK} strokeWidth="2.2" />
  </svg>
);

const EvolvedMossling: FC<EvolvedArtProps> = ({ uid, className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={`${uid}-petal`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#FFE1EA" />
        <stop offset="0.55" stopColor="#F6A6B8" />
        <stop offset="1" stopColor="#D9708F" />
      </linearGradient>
      <linearGradient id={`${uid}-leaf`} x1="0" y1="1" x2="1" y2="0">
        <stop offset="0" stopColor="#3E7D47" />
        <stop offset="0.6" stopColor="#82C55A" />
        <stop offset="1" stopColor="#B5E47B" />
      </linearGradient>
    </defs>
    {/* flowering branch crown */}
    <path d="M104 52C86 44 70 34 58 20" fill="none" stroke={INK} strokeWidth="10" strokeLinecap="round" />
    <path d="M104 52C86 44 70 34 58 20" fill="none" stroke="#8F6C42" strokeWidth="4.6" strokeLinecap="round" />
    <path d="M148 50C164 42 182 32 198 20" fill="none" stroke={INK} strokeWidth="10" strokeLinecap="round" />
    <path d="M148 50C164 42 182 32 198 20" fill="none" stroke="#8F6C42" strokeWidth="4.6" strokeLinecap="round" />
    <path d="M60 24C44 18 28 24 18 38C36 42 52 36 60 24Z" fill={`url(#${uid}-leaf)`} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    <path d="M196 24C212 18 228 24 238 38C220 42 204 36 196 24Z" fill={`url(#${uid}-leaf)`} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    <path d="M74 44C58 46 46 56 42 70C58 68 70 58 74 44Z" fill={`url(#${uid}-leaf)`} stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
    <path d="M182 44C198 46 210 56 214 70C198 68 186 58 182 44Z" fill={`url(#${uid}-leaf)`} stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
    <g transform="translate(52 26)">
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="0" cy="-9" rx="6.6" ry="9.2" fill={`url(#${uid}-petal)`} stroke={INK} strokeWidth="3" transform={`rotate(${a})`} />
      ))}
      <circle r="5.4" fill="#FFD76A" stroke={INK} strokeWidth="2.8" />
    </g>
    <g transform="translate(200 26)">
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="0" cy="-9" rx="6.6" ry="9.2" fill={`url(#${uid}-petal)`} stroke={INK} strokeWidth="3" transform={`rotate(${a})`} />
      ))}
      <circle r="5.4" fill="#FFD76A" stroke={INK} strokeWidth="2.8" />
    </g>
    <circle cx="72" cy="8" r="3.4" fill="#FFD76A" opacity="0.9" />
    <circle cx="184" cy="6" r="3" fill="#FFE1EA" opacity="0.9" />
  </svg>
);

const EvolvedVoltfin: FC<EvolvedArtProps> = ({ uid, className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={`${uid}-bolt`} x1="0" y1="1" x2="0.8" y2="0">
        <stop offset="0" stopColor="#F39A24" />
        <stop offset="0.5" stopColor="#FFD24A" />
        <stop offset="1" stopColor="#FFF6A8" />
      </linearGradient>
    </defs>
    {/* forked lightning wings */}
    <path d="M58 150L20 138L36 126L8 100L44 106L40 84L74 112Z" fill={`url(#${uid}-bolt)`} stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
    <path d="M192 110L226 96L212 86L238 58L204 68L206 44L178 80Z" fill={`url(#${uid}-bolt)`} stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
    <path d="M66 40L52 22L66 22L58 2L82 18L92 4L94 34Z" fill={`url(#${uid}-bolt)`} stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
    {/* arc halo */}
    <path d="M108 14C140 0 178 6 202 26" fill="none" stroke="#FFE36B" strokeWidth="4" strokeLinecap="round" opacity="0.85" strokeDasharray="10 8" />
    <path d="M38 62C60 38 84 26 110 24" fill="none" stroke="#FFE36B" strokeWidth="4" strokeLinecap="round" opacity="0.85" strokeDasharray="2 10" />
    <circle cx="106" cy="16" r="4.6" fill="#FFF6A8" stroke={INK} strokeWidth="2.4" />
    <circle cx="206" cy="30" r="4.6" fill="#FFF6A8" stroke={INK} strokeWidth="2.4" />
    <path d="M36 110L26 100L34 92L24 80" fill="none" stroke="#FFE36B" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M216 132L226 122L218 114L228 102" fill="none" stroke="#FFE36B" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const EvolvedCindercub: FC<EvolvedArtProps> = ({ uid, className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={`${uid}-flame`} x1="0" y1="1" x2="0.7" y2="0">
        <stop offset="0" stopColor="#ED5A2A" />
        <stop offset="0.5" stopColor="#FFA43C" />
        <stop offset="1" stopColor="#FFE67C" />
      </linearGradient>
    </defs>
    {/* ember mane */}
    <path d="M104 56C92 38 96 16 114 4C112 16 122 22 132 12C134 28 142 38 150 46C134 42 118 46 104 56Z" fill={`url(#${uid}-flame)`} stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
    <path d="M74 132C52 126 38 108 42 86C54 100 66 100 72 88C76 104 82 118 92 128Z" fill={`url(#${uid}-flame)`} stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
    <path d="M170 132C194 124 208 106 204 84C192 100 180 100 174 88C170 104 164 118 154 128Z" fill={`url(#${uid}-flame)`} stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
    <path d="M96 146C104 156 114 156 120 148C126 160 136 160 142 148C148 156 156 156 162 146C162 164 146 176 124 174C106 174 98 162 96 146Z" fill={`url(#${uid}-flame)`} stroke={INK} strokeWidth="4.4" strokeLinejoin="round" />
    <circle cx="62" cy="132" r="5" fill="#FFD05A" opacity="0.9" />
    <circle cx="180" cy="130" r="4.4" fill="#FFD05A" opacity="0.9" />
    <path d="M118 34C112 28 114 20 122 16C124 24 130 26 126 34Z" fill="#FFF0A8" opacity="0.85" />
    <circle cx="132" cy="34" r="2.6" fill="#FFE88C" opacity="0.9" />
  </svg>
);

const EvolvedBubblefin: FC<EvolvedArtProps> = ({ uid, className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={`${uid}-fin`} x1="0" y1="0" x2="0.8" y2="1">
        <stop offset="0" stopColor="#8FE9DD" />
        <stop offset="0.55" stopColor="#39AFC0" />
        <stop offset="1" stopColor="#1C7996" />
      </linearGradient>
      <radialGradient id={`${uid}-bubble`} cx="0.35" cy="0.3" r="0.75">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset="0.5" stopColor="#C9F6FB" />
        <stop offset="1" stopColor="#7CDDEB" />
      </radialGradient>
    </defs>
    {/* grand fins */}
    <path d="M64 166C36 164 12 182 16 206C38 208 62 196 76 176Z" fill={`url(#${uid}-fin)`} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
    <path d="M28 190L52 186M32 198L58 192" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" opacity="0.6" />
    <path d="M178 166C206 162 230 178 228 202C208 206 184 196 170 178Z" fill={`url(#${uid}-fin)`} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
    <path d="M212 188L190 186M210 196L186 192" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" opacity="0.6" />
    {/* bubble crown */}
    <circle cx="122" cy="22" r="10" fill={`url(#${uid}-bubble)`} stroke={INK} strokeWidth="3.2" />
    <circle cx="99" cy="32" r="8" fill={`url(#${uid}-bubble)`} stroke={INK} strokeWidth="3" />
    <circle cx="145" cy="30" r="8.5" fill={`url(#${uid}-bubble)`} stroke={INK} strokeWidth="3" />
    <circle cx="81" cy="46" r="5.4" fill={`url(#${uid}-bubble)`} stroke={INK} strokeWidth="2.6" />
    <circle cx="164" cy="44" r="5.8" fill={`url(#${uid}-bubble)`} stroke={INK} strokeWidth="2.6" />
    <path d="M116 18C118 15 121 13 124 13M94 28C96 26 98 25 100 25M140 26C142 24 144 23 146 23" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" opacity="0.9" />
    {/* pearl streamers */}
    <circle cx="52" cy="128" r="6" fill="#FFE8B0" stroke={INK} strokeWidth="2.8" />
    <circle cx="38" cy="146" r="4.4" fill="#FFE8B0" stroke={INK} strokeWidth="2.6" />
    <circle cx="196" cy="124" r="6" fill="#FFE8B0" stroke={INK} strokeWidth="2.8" />
    <circle cx="210" cy="142" r="4.4" fill="#FFE8B0" stroke={INK} strokeWidth="2.6" />
    <circle cx="50" cy="126" r="1.8" fill="#FFFFFF" opacity="0.9" />
    <circle cx="194" cy="122" r="1.8" fill="#FFFFFF" opacity="0.9" />
  </svg>
);

const EvolvedThistleback: FC<EvolvedArtProps> = ({ uid, className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={`${uid}-quill`} x1="0" y1="1" x2="1" y2="0">
        <stop offset="0" stopColor="#376B3F" />
        <stop offset="0.55" stopColor="#6CA653" />
        <stop offset="1" stopColor="#D6EC9A" />
      </linearGradient>
      <linearGradient id={`${uid}-flower`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#F3CCF7" />
        <stop offset="0.55" stopColor="#B364C8" />
        <stop offset="1" stopColor="#7E3F9E" />
      </linearGradient>
    </defs>
    {/* long crown quills */}
    <path d="M92 86C68 66 48 42 32 10C62 26 84 48 106 72Z" fill={`url(#${uid}-quill)`} stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
    <path d="M124 84C122 54 118 26 110 4C132 26 142 54 144 84Z" fill={`url(#${uid}-quill)`} stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
    <path d="M188 84C204 60 218 38 232 16C224 48 210 72 196 90Z" fill={`url(#${uid}-quill)`} stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
    {/* crown bloom */}
    <g transform="translate(132 44) scale(0.85)">
      <path d="M0 4C-18 -8 -21 -28 -6 -40C4 -28 6 -10 0 4Z" fill={`url(#${uid}-flower)`} stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
      <path d="M0 4C8 -10 22 -22 36 -18C32 -2 18 8 0 4Z" fill={`url(#${uid}-flower)`} stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
      <path d="M0 4C-16 6 -30 18 -28 32C-12 30 2 18 0 4Z" fill={`url(#${uid}-flower)`} stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
      <path d="M0 4C8 18 22 26 36 22C30 8 16 2 0 4Z" fill={`url(#${uid}-flower)`} stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
      <circle cx="2" cy="2" r="9" fill="#FFE7A8" stroke={INK} strokeWidth="3.2" />
      <circle cx="-1" cy="-1" r="3" fill="#FFF6D8" opacity="0.9" />
    </g>
    <circle cx="104" cy="30" r="4.4" fill={`url(#${uid}-flower)`} stroke={INK} strokeWidth="2.6" />
    <circle cx="166" cy="34" r="4" fill={`url(#${uid}-flower)`} stroke={INK} strokeWidth="2.6" />
    {/* golden tips */}
    <circle cx="34" cy="12" r="3.4" fill="#FFE8A8" stroke={INK} strokeWidth="2.2" />
    <circle cx="111" cy="6" r="3.4" fill="#FFE8A8" stroke={INK} strokeWidth="2.2" />
    <circle cx="230" cy="18" r="3.4" fill="#FFE8A8" stroke={INK} strokeWidth="2.2" />
  </svg>
);

const EvolvedSparkit: FC<EvolvedArtProps> = ({ uid, className }) => (
  <svg viewBox="0 0 240 240" className={className} aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={`${uid}-bolt`} x1="0" y1="1" x2="0.8" y2="0">
        <stop offset="0" stopColor="#F39A24" />
        <stop offset="0.5" stopColor="#FFC637" />
        <stop offset="1" stopColor="#FFF06E" />
      </linearGradient>
    </defs>
    {/* second lightning tail */}
    <path d="M78 170L48 164L58 150L32 138L56 130L50 112L74 120L76 100L96 126L86 140L102 150Z" fill={`url(#${uid}-bolt)`} stroke={INK} strokeWidth="4.6" strokeLinejoin="round" />
    <path d="M56 148L68 140L62 130L76 116" fill="none" stroke="#FFF8BA" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" opacity="0.8" />
    {/* storm ear tips */}
    <path d="M106 24L88 18L98 10L92 2L112 8L120 16Z" fill={`url(#${uid}-bolt)`} stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
    <path d="M170 20L188 10L184 2L204 8L198 16L212 24Z" fill={`url(#${uid}-bolt)`} stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
    {/* storm halo */}
    <path d="M34 124C38 66 80 26 132 18C184 12 222 48 228 102" fill="none" stroke="#FFE36B" strokeWidth="4" strokeLinecap="round" opacity="0.8" strokeDasharray="12 9" />
    <circle cx="32" cy="130" r="4.4" fill="#FFF06E" stroke={INK} strokeWidth="2.4" />
    <circle cx="228" cy="108" r="4.4" fill="#FFF06E" stroke={INK} strokeWidth="2.4" />
    <path d="M214 148L224 138L216 130L226 118" fill="none" stroke="#FFE36B" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M22 92L30 84L26 76L36 66" fill="none" stroke="#FFE36B" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const MONSTER_ART_A: Record<string, FC<MonsterArtProps>> = {
  emberkit: Emberkit,
  tidepaw: Tidepaw,
  mossling: Mossling,
  voltfin: Voltfin,
  cindercub: Cindercub,
  bubblefin: Bubblefin,
  thistleback: Thistleback,
  sparkit: Sparkit,
};

export const EVOLVED_ART_A: Record<string, FC<EvolvedArtProps>> = {
  emberkit: EvolvedEmberkit,
  tidepaw: EvolvedTidepaw,
  mossling: EvolvedMossling,
  voltfin: EvolvedVoltfin,
  cindercub: EvolvedCindercub,
  bubblefin: EvolvedBubblefin,
  thistleback: EvolvedThistleback,
  sparkit: EvolvedSparkit,
};
