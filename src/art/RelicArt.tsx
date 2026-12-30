import { useId, type ReactNode } from 'react';

const INK = '#13251f';

function uidOf(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9]/g, '');
}

function Shadow() {
  return <ellipse cx="40" cy="72" rx="23" ry="4.6" fill="#0b1c17" opacity="0.18" />;
}

function Sparkle({ x, y, s = 1, fill = '#ffe9a6' }: { x: number; y: number; s?: number; fill?: string }) {
  return (
    <path
      d="M0 -6 L1.7 -1.7 L6 0 L1.7 1.7 L0 6 L-1.7 1.7 L-6 0 L-1.7 -1.7 Z"
      transform={`translate(${x} ${y}) scale(${s})`}
      fill={fill}
      stroke={INK}
      strokeWidth="1.3"
      strokeLinejoin="round"
    />
  );
}

function Drop({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 -8 C5 -2 7 2 7 5 A7 7 0 1 1 -7 5 C-7 2 -5 -2 0 -8 Z" fill="#8fe1f2" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
      <ellipse cx="-2.4" cy="3.4" rx="2" ry="3" fill="#f3fdff" opacity="0.9" />
      <circle cx="2.6" cy="6.4" r="1.3" fill="#3fa9cc" opacity="0.8" />
    </g>
  );
}

function LeafShape({ x, y, r = 0, s = 1, a = '#8fce72', b = '#4c9b58' }: { x: number; y: number; r?: number; s?: number; a?: string; b?: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
      <path d="M0 -12 C10 -6 11 5 0 13 C-11 5 -10 -6 0 -12 Z" fill={a} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M0 -9 C6 -4 6 4 0 10 C-3 4 -3 -3 0 -9 Z" fill={b} opacity="0.65" />
      <path d="M0 -7 L0 10 M0 0 L4 -3 M0 3 L-4 0" fill="none" stroke={INK} strokeWidth="1.6" strokeLinecap="round" opacity="0.75" />
    </g>
  );
}

function RelicSvg({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

/* ----------------------------- Relic cases ----------------------------- */

function EmberCharm({ id }: { id: string }) {
  return (
    <>
      <defs>
        <radialGradient id={`${id}-body`} cx="38%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#ffe07f" />
          <stop offset="45%" stopColor="#ff8a3d" />
          <stop offset="100%" stopColor="#cf3b24" />
        </radialGradient>
        <linearGradient id={`${id}-cord`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#cb9a5a" />
          <stop offset="100%" stopColor="#7b4d2c" />
        </linearGradient>
      </defs>
      <Shadow />
      <path d="M13 9 C18 25 31 24 38 21 M67 9 C62 25 49 24 42 21" fill="none" stroke={INK} strokeWidth="5.2" strokeLinecap="round" />
      <path d="M13 9 C18 25 31 24 38 21 M67 9 C62 25 49 24 42 21" fill="none" stroke={`url(#${id}-cord)`} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M24 31 C21 44 24 60 40 66 C56 60 59 44 56 31 C51 23 45 24 40 27 C35 24 29 23 24 31 Z" fill={`url(#${id}-body)`} stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M40 29 C34 36 30 42 31 49 C32 56 37 60 40 62 C43 60 48 56 49 49 C50 42 46 36 40 29 Z" fill="#ffe9a6" opacity="0.92" />
      <path d="M40 40 C36 45 36 51 40 56 C44 51 44 45 40 40 Z" fill="#ff9a3e" />
      <path d="M29 36 C27 42 27 46 29 50" fill="none" stroke="#fff3cf" strokeWidth="2.6" strokeLinecap="round" opacity="0.7" />
      <ellipse cx="40" cy="21" rx="6.5" ry="5" fill="#f6c65b" stroke={INK} strokeWidth="2.8" />
      <circle cx="40" cy="21" r="2.2" fill="#8a5a2b" />
      <circle cx="40" cy="15" r="3" fill="#c84628" stroke={INK} strokeWidth="2.2" />
      <Sparkle x={63} y={44} s={0.62} fill="#ffd071" />
      <Sparkle x={16} y={52} s={0.45} fill="#ffd071" />
    </>
  );
}

function TideLocket({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-shell`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#bff1ee" />
          <stop offset="50%" stopColor="#5cbfd2" />
          <stop offset="100%" stopColor="#27749d" />
        </linearGradient>
        <radialGradient id={`${id}-pearl`} cx="34%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#fff2dc" />
          <stop offset="100%" stopColor="#e2b6b0" />
        </radialGradient>
        <linearGradient id={`${id}-half`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8bdbdf" />
          <stop offset="100%" stopColor="#2f86ad" />
        </linearGradient>
      </defs>
      <Shadow />
      <path d="M40 8 C30 9 27 18 35 22 M40 8 C50 9 53 18 45 22" fill="none" stroke={INK} strokeWidth="4.6" strokeLinecap="round" />
      <path d="M40 8 C30 9 27 18 35 22 M40 8 C50 9 53 18 45 22" fill="none" stroke="#e7c073" strokeWidth="2.2" strokeLinecap="round" />
      {/* fan shell behind pearl */}
      <path d="M22 49 C14 38 22 20 40 17 C58 20 66 38 58 49 C51 56 29 56 22 49 Z" fill={`url(#${id}-shell)`} stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M40 20 L40 36 M31 23 L35 36 M49 23 L45 36 M23 31 L33 39 M57 31 L47 39 M20 41 L31 44 M60 41 L49 44" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
      <path d="M22 49 C15 46 14 56 22 60 C30 66 50 66 58 60 C66 56 65 46 58 49 C51 57 29 57 22 49 Z" fill={`url(#${id}-half)`} stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M25 56 C32 61 48 61 55 56" fill="none" stroke="#c9f4ee" strokeWidth="2" strokeLinecap="round" opacity="0.65" />
      <circle cx="40" cy="45" r="11.5" fill={`url(#${id}-pearl)`} stroke={INK} strokeWidth="3" />
      <ellipse cx="36" cy="40.5" rx="3.2" ry="2.2" fill="#ffffff" opacity="0.95" transform="rotate(-28 36 40.5)" />
      <path d="M48 48 C50 50 50 52 49 54" fill="none" stroke="#d99d9c" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
      <Sparkle x={15} y={27} s={0.5} fill="#d7f8ff" />
      <Sparkle x={66} y={25} s={0.4} fill="#d7f8ff" />
    </>
  );
}

function MossClasp({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f1d07a" />
          <stop offset="100%" stopColor="#a87732" />
        </linearGradient>
        <radialGradient id={`${id}-moss`} cx="38%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#b3dc7a" />
          <stop offset="55%" stopColor="#71b05d" />
          <stop offset="100%" stopColor="#3f7d4a" />
        </radialGradient>
      </defs>
      <Shadow />
      <circle cx="40" cy="42" r="26" fill={`url(#${id}-rim)`} stroke={INK} strokeWidth="3.4" />
      <circle cx="40" cy="42" r="21" fill="#2c5a41" stroke={INK} strokeWidth="2.8" />
      <path d="M40 16 L40 22 M21 42 L27 42 M53 42 L59 42 M27 27 L31 31 M53 27 L49 31" stroke={INK} strokeWidth="2.4" strokeLinecap="round" opacity="0.55" />
      {/* moss clumps */}
      <g stroke={INK} strokeWidth="2.8" strokeLinejoin="round">
        <path d="M23 46 C21 37 27 31 34 33 C36 28 45 28 48 33 C56 31 60 39 57 46 C60 53 53 60 46 57 C42 62 33 61 31 56 C25 57 21 52 23 46 Z" fill={`url(#${id}-moss)`} />
      </g>
      <g fill="#a9d675" opacity="0.85">
        <circle cx="31" cy="39" r="3" />
        <circle cx="47" cy="38" r="2.4" />
        <circle cx="39" cy="54" r="2.6" />
        <circle cx="52" cy="49" r="2.2" />
      </g>
      <LeafShape x={40} y={45} r={20} s={0.92} a="#c3e286" b="#5b9b55" />
      <path d="M22 24 C27 19 31 18 35 18" fill="none" stroke="#ffe7a6" strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />
      <circle cx="30" cy="48" r="2.4" fill="#c4f1f7" stroke={INK} strokeWidth="1.5" />
      <circle cx="52" cy="43" r="2" fill="#c4f1f7" stroke={INK} strokeWidth="1.5" />
      <circle cx="44" cy="35" r="1.7" fill="#c4f1f7" stroke={INK} strokeWidth="1.4" />
    </>
  );
}

function StormCoil({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-copper`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#b5622e" />
          <stop offset="40%" stopColor="#f6a95c" />
          <stop offset="70%" stopColor="#d57a3c" />
          <stop offset="100%" stopColor="#8c4a27" />
        </linearGradient>
        <linearGradient id={`${id}-core`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#51616a" />
          <stop offset="50%" stopColor="#98a9b0" />
          <stop offset="100%" stopColor="#36444c" />
        </linearGradient>
        <linearGradient id={`${id}-bolt`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff3a8" />
          <stop offset="100%" stopColor="#ffc63f" />
        </linearGradient>
      </defs>
      <Shadow />
      <rect x="33" y="16" width="14" height="50" rx="5.5" fill={`url(#${id}-core)`} stroke={INK} strokeWidth="3.2" />
      {[24, 34, 44, 54].map((y, i) => (
        <g key={y}>
          <path d={`M20 ${y} C20 ${y - 7} 60 ${y - 7} 60 ${y} C60 ${y + 7} 20 ${y + 7} 20 ${y}`} fill="none" stroke={INK} strokeWidth="8.5" strokeLinecap="round" />
          <path d={`M20 ${y} C20 ${y - 7} 60 ${y - 7} 60 ${y} C60 ${y + 7} 20 ${y + 7} 20 ${y}`} fill="none" stroke={`url(#${id}-copper)`} strokeWidth="4.6" strokeLinecap="round" />
          <path d={`M26 ${y - 2.4} C31 ${y - 4.4} 38 ${y - 4.8} 44 ${y - 4.4}`} fill="none" stroke="#ffe0a8" strokeWidth="1.5" strokeLinecap="round" opacity={0.75 - i * 0.08} />
        </g>
      ))}
      <path d="M46 9 L36 23 L45 23 L39 37 L55 20 L46 20 L52 9 Z" fill={`url(#${id}-bolt)`} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M60 44 L56 50 L61 50 L57 58" fill="none" stroke="#ffe46b" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <Sparkle x={17} y={22} s={0.5} fill="#ffe680" />
      <Sparkle x={64} y={34} s={0.38} fill="#ffe680" />
    </>
  );
}

function StormBattery({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#d7fbff" stopOpacity="0.95" />
          <stop offset="45%" stopColor="#79d4e6" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#2d8fb8" stopOpacity="0.9" />
        </linearGradient>
        <linearGradient id={`${id}-cork`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e3b276" />
          <stop offset="100%" stopColor="#9e6439" />
        </linearGradient>
        <radialGradient id={`${id}-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff7a8" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#ffd13d" stopOpacity="0" />
        </radialGradient>
      </defs>
      <Shadow />
      <circle cx="40" cy="46" r="27" fill={`url(#${id}-glow)`} opacity="0.65" />
      {/* electrodes */}
      <path d="M29 27 L29 19 M51 27 L51 19" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <path d="M29 27 L29 19 M51 27 L51 19" stroke="#e9c35c" strokeWidth="2.4" strokeLinecap="round" />
      <rect x="24" y="25" width="32" height="43" rx="11" fill={`url(#${id}-glass)`} stroke={INK} strokeWidth="3.4" />
      <path d="M29 36 C29 31 33 29 37 29" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
      <path d="M30 56 C34 61 46 61 50 56" fill="none" stroke="#1b6e96" strokeWidth="2.2" strokeLinecap="round" opacity="0.6" />
      <rect x="29" y="13" width="22" height="13" rx="5" fill={`url(#${id}-cork)`} stroke={INK} strokeWidth="3.2" />
      <path d="M34 19 C36 17 40 21 44 18" fill="none" stroke="#7d4c2a" strokeWidth="1.8" strokeLinecap="round" opacity="0.75" />
      <path d="M44 33 L35 45 L42 45 L36 61 L50 42 L43 42 L49 33 Z" fill="#ffe159" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <circle cx="30" cy="49" r="2.2" fill="#e9fbff" opacity="0.9" />
      <circle cx="50" cy="37" r="1.7" fill="#e9fbff" opacity="0.9" />
      <circle cx="49" cy="53" r="1.4" fill="#e9fbff" opacity="0.85" />
      <Sparkle x={63} y={22} s={0.6} fill="#ffe56e" />
      <Sparkle x={15} y={36} s={0.48} fill="#ffe56e" />
    </>
  );
}

function DewMoss({ id }: { id: string }) {
  return (
    <>
      <defs>
        <radialGradient id={`${id}-moss`} cx="36%" cy="28%" r="80%">
          <stop offset="0%" stopColor="#b8df80" />
          <stop offset="55%" stopColor="#6eb160" />
          <stop offset="100%" stopColor="#377257" />
        </radialGradient>
        <linearGradient id={`${id}-rock`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#9db1a3" />
          <stop offset="100%" stopColor="#566c66" />
        </linearGradient>
      </defs>
      <Shadow />
      {/* roots / rock base */}
      <path d="M16 62 C22 52 31 55 36 59 C43 51 58 52 64 62 C59 68 24 69 16 62 Z" fill={`url(#${id}-rock)`} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      {/* moss mounds */}
      <path d="M14 55 C10 44 19 34 29 36 C31 26 46 24 51 33 C62 31 70 42 66 53 C68 61 56 65 48 61 C41 67 28 66 24 61 C19 63 14 60 14 55 Z" fill={`url(#${id}-moss)`} stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M24 42 C28 36 34 35 38 37 M48 36 C54 36 58 40 60 45 M30 54 C34 49 40 49 44 52" fill="none" stroke="#c8ea90" strokeWidth="2.4" strokeLinecap="round" opacity="0.85" />
      <g fill="#f4d97d" opacity="0.95">
        <circle cx="25" cy="50" r="2.2" />
        <circle cx="54" cy="50" r="2" />
        <circle cx="43" cy="34" r="1.7" />
      </g>
      {/* grass blades */}
      <path d="M22 34 C20 25 23 19 28 15 C28 22 29 28 27 34 Z" fill="#79bd65" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M55 34 C60 26 60 20 56 14 C52 21 51 27 51 34 Z" fill="#5fa35d" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      {/* hanging dew drops */}
      <path d="M28 39 C28 46 28 50 28 53 M53 38 C53 44 53 48 53 51 M40 62 C40 66 40 67 40 68" fill="none" stroke="#d5f3c2" strokeWidth="1.8" strokeLinecap="round" opacity="0.65" />
      <Drop x={28} y={54} s={0.82} />
      <Drop x={54} y={52} s={0.66} />
      <Drop x={40} y={66} s={0.5} />
      <Sparkle x={13} y={28} s={0.45} fill="#d4f4ff" />
      <Sparkle x={68} y={30} s={0.4} fill="#d4f4ff" />
    </>
  );
}

function BarkShield({ id }: { id: string }) {
  return (
    <>
      <defs>
        <radialGradient id={`${id}-bark`} cx="35%" cy="28%" r="85%">
          <stop offset="0%" stopColor="#d09b5a" />
          <stop offset="55%" stopColor="#9a6639" />
          <stop offset="100%" stopColor="#5c3a25" />
        </radialGradient>
        <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e8bf7f" />
          <stop offset="100%" stopColor="#7a5233" />
        </linearGradient>
        <radialGradient id={`${id}-boss`} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#b4da7d" />
          <stop offset="100%" stopColor="#4c8d56" />
        </radialGradient>
      </defs>
      <Shadow />
      <circle cx="40" cy="40" r="27" fill={`url(#${id}-rim)`} stroke={INK} strokeWidth="3.4" />
      <circle cx="40" cy="40" r="22.5" fill={`url(#${id}-bark)`} stroke={INK} strokeWidth="2.8" />
      {/* wood grain */}
      <path d="M25 34 C33 30 46 31 56 35 M24 43 C34 39 47 40 56 44 M27 52 C35 48 46 49 53 52" fill="none" stroke="#5a3722" strokeWidth="2" strokeLinecap="round" opacity="0.65" />
      <path d="M32 22 C30 33 31 48 35 58 M45 21 C48 33 48 47 44 58" fill="none" stroke="#5a3722" strokeWidth="1.7" strokeLinecap="round" opacity="0.45" />
      <path d="M21 31 C27 18 38 14 47 16" fill="none" stroke="#f4d69d" strokeWidth="2.2" strokeLinecap="round" opacity="0.65" />
      {/* rivets */}
      {[[40, 16], [64, 40], [40, 64], [16, 40]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="2.4" fill="#f2d182" stroke={INK} strokeWidth="1.8" />
      ))}
      {/* leaf boss */}
      <circle cx="40" cy="41" r="11" fill={`url(#${id}-boss)`} stroke={INK} strokeWidth="3" />
      <path d="M40 34 C46 37 46 45 40 49 C34 45 34 37 40 34 Z" fill="#d9ee9c" stroke={INK} strokeWidth="2" />
      <path d="M40 37 L40 47 M40 41 L44 39 M40 43 L36 41" fill="none" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
    </>
  );
}

function KeenFang({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-ivory`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fffbe8" />
          <stop offset="48%" stopColor="#f2dfb2" />
          <stop offset="100%" stopColor="#b58c5c" />
        </linearGradient>
        <radialGradient id={`${id}-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffe58b" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#ffe58b" stopOpacity="0" />
        </radialGradient>
      </defs>
      <Shadow />
      <circle cx="46" cy="38" r="30" fill={`url(#${id}-glow)`} />
      <path d="M24 16 C36 12 45 21 47 33 C49 45 48 57 55 68 C44 63 33 55 27 43 C21 32 20 23 24 16 Z" fill={`url(#${id}-ivory)`} stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
      <path d="M27 20 C35 19 40 25 42 34 C44 44 45 52 49 60 C42 53 36 46 33 37 C30 30 28 25 27 20 Z" fill="#fffdf1" opacity="0.75" />
      <path d="M33 44 C36 48 40 52 44 56 M25 25 C28 23 33 23 37 25" fill="none" stroke="#a67b4f" strokeWidth="2" strokeLinecap="round" opacity="0.65" />
      {/* root cap */}
      <path d="M21 17 C24 12 31 10 37 13 C36 18 32 21 27 22 C24 22 22 20 21 17 Z" fill="#c99a69" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M22 14 C24 10 28 8 32 9" fill="none" stroke="#f8e7c0" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
      <Sparkle x={18} y={46} s={0.72} fill="#ffe58b" />
      <Sparkle x={60} y={22} s={0.52} fill="#ffe58b" />
      <Sparkle x={34} y={64} s={0.36} fill="#fff3c4" />
    </>
  );
}

function SlowEmber({ id }: { id: string }) {
  return (
    <>
      <defs>
        <radialGradient id={`${id}-stone`} cx="34%" cy="28%" r="82%">
          <stop offset="0%" stopColor="#7a6a63" />
          <stop offset="55%" stopColor="#463a39" />
          <stop offset="100%" stopColor="#241f24" />
        </radialGradient>
        <linearGradient id={`${id}-flame`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffe998" />
          <stop offset="55%" stopColor="#ff9a3e" />
          <stop offset="100%" stopColor="#e34a28" />
        </linearGradient>
        <radialGradient id={`${id}-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ff9c45" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#ff9c45" stopOpacity="0" />
        </radialGradient>
      </defs>
      <Shadow />
      <circle cx="40" cy="43" r="30" fill={`url(#${id}-glow)`} />
      {/* tiny flame */}
      <path d="M52 27 C49 22 53 17 56 12 C56 17 61 20 60 25 C59 30 54 32 52 27 Z" fill={`url(#${id}-flame)`} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M55 26 C54 23 56 21 56 18 C58 21 58 24 55 26 Z" fill="#fff3bd" />
      {/* ember stone */}
      <path d="M17 49 C12 39 19 27 30 24 C38 17 52 21 57 29 C67 33 68 47 61 55 C60 64 46 67 37 63 C27 67 18 60 17 49 Z" fill={`url(#${id}-stone)`} stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
      <path d="M21 40 C25 32 32 28 39 27" fill="none" stroke="#a8958c" strokeWidth="2.4" strokeLinecap="round" opacity="0.7" />
      {/* glowing cracks */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M27 39 L35 44 L31 51 L40 56 L46 50 L55 52" stroke={INK} strokeWidth="5" />
        <path d="M27 39 L35 44 L31 51 L40 56 L46 50 L55 52" stroke="#ff9a3e" strokeWidth="2.8" />
        <path d="M40 56 L42 62 M35 44 L39 39" stroke="#ffd073" strokeWidth="2.2" />
      </g>
      <circle cx="37" cy="46" r="3" fill="#ffd073" opacity="0.9" />
      <circle cx="48" cy="39" r="1.7" fill="#ffb45e" opacity="0.85" />
      <circle cx="25" cy="56" r="1.4" fill="#ffb45e" opacity="0.8" />
      <Sparkle x={15} y={27} s={0.52} fill="#ffc36b" />
      <Sparkle x={65} y={44} s={0.45} fill="#ffc36b" />
    </>
  );
}

function SwapBell({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-brass`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#b47a2d" />
          <stop offset="38%" stopColor="#ffe08b" />
          <stop offset="68%" stopColor="#e3aa4b" />
          <stop offset="100%" stopColor="#9a6428" />
        </linearGradient>
        <linearGradient id={`${id}-teal`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7ee0d2" />
          <stop offset="100%" stopColor="#2b9c98" />
        </linearGradient>
      </defs>
      <Shadow />
      {/* swap arrows circling the bell */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 47 C9 32 20 15 38 13" stroke={INK} strokeWidth="8" />
        <path d="M14 47 C9 32 20 15 38 13" stroke={`url(#${id}-teal)`} strokeWidth="4.4" />
        <path d="M38 13 L29 8 L31 19 Z" fill={`url(#${id}-teal)`} stroke={INK} strokeWidth="2.6" />
        <path d="M66 33 C71 48 60 65 42 67" stroke={INK} strokeWidth="8" />
        <path d="M66 33 C71 48 60 65 42 67" stroke={`url(#${id}-teal)`} strokeWidth="4.4" />
        <path d="M42 67 L51 72 L49 61 Z" fill={`url(#${id}-teal)`} stroke={INK} strokeWidth="2.6" />
      </g>
      {/* handle */}
      <path d="M34 25 C31 15 49 15 46 25" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" />
      <path d="M34 25 C31 15 49 15 46 25" fill="none" stroke="#f0c35f" strokeWidth="3.2" strokeLinecap="round" />
      {/* bell */}
      <path d="M34 32 C27 31 25 39 24 46 C23 51 21 53 19 55 C26 59 54 59 61 55 C59 53 57 51 56 46 C55 39 53 31 46 32 Z" fill={`url(#${id}-brass)`} stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
      <path d="M35 30 C36 26 44 26 45 30 L45 34 L35 34 Z" fill="#f6ce74" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M22 54 C30 58 50 58 58 54" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M32 38 C31 43 30 47 28 51" fill="none" stroke="#fff2c1" strokeWidth="2.8" strokeLinecap="round" opacity="0.8" />
      <circle cx="40" cy="60" r="5.4" fill="#f3c666" stroke={INK} strokeWidth="2.8" />
      <circle cx="39" cy="58.6" r="1.5" fill="#fff3c4" opacity="0.9" />
      <path d="M52 40 C54 43 54 47 53 50" fill="none" stroke="#9c652c" strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />
    </>
  );
}

function FieldNotes({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-cover`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#3e8d75" />
          <stop offset="100%" stopColor="#1f554d" />
        </linearGradient>
        <linearGradient id={`${id}-pageL`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fffaf0" />
          <stop offset="100%" stopColor="#e8d8b7" />
        </linearGradient>
        <linearGradient id={`${id}-pageR`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f7ecd4" />
          <stop offset="100%" stopColor="#d9c29b" />
        </linearGradient>
      </defs>
      <Shadow />
      {/* cover */}
      <rect x="10" y="22" width="60" height="42" rx="7" fill={`url(#${id}-cover)`} stroke={INK} strokeWidth="3.2" transform="rotate(-2 40 43)" />
      {/* pages */}
      <path d="M16 20 C25 17 34 19 40 24 L40 61 C34 56 25 55 16 57 Z" fill={`url(#${id}-pageL)`} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M64 20 C55 17 46 19 40 24 L40 61 C46 56 55 55 64 57 Z" fill={`url(#${id}-pageR)`} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M40 24 L40 61" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
      {/* text lines */}
      <g fill="none" stroke="#8a7659" strokeWidth="1.9" strokeLinecap="round" opacity="0.8">
        <path d="M21 29 C26 28 31 29 35 31 M21 35 C26 34 31 35 35 37 M21 41 C25 40 29 41 32 42 M21 47 C25 46 28 47 30 48" />
        <path d="M45 31 C50 29 55 28 59 29 M45 37 C50 35 55 34 59 35 M45 43 C49 42 53 41 57 42" />
      </g>
      {/* leaf sketch on right page */}
      <path d="M55 54 C51 51 49 47 52 43 C57 45 59 49 55 54 Z" fill="#95c877" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d="M53 52 L55 46" stroke={INK} strokeWidth="1.4" strokeLinecap="round" />
      {/* binding rings */}
      {[28, 37, 46, 55].map((y) => (
        <g key={y}>
          <ellipse cx="40" cy={y} rx="4.2" ry="2.2" fill="none" stroke={INK} strokeWidth="3" />
          <ellipse cx="40" cy={y} rx="4.2" ry="2.2" fill="none" stroke="#e7c073" strokeWidth="1.4" />
        </g>
      ))}
      {/* bookmark leaf */}
      <path d="M48 17 C48 24 48 29 49 34" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <LeafShape x={50} y={34} r={24} s={0.62} a="#a8d87e" b="#5a9b54" />
      <Sparkle x={14} y={13} s={0.48} fill="#ffe9a6" />
    </>
  );
}

function GildedAcorn({ id }: { id: string }) {
  return (
    <>
      <defs>
        <radialGradient id={`${id}-nut`} cx="35%" cy="28%" r="80%">
          <stop offset="0%" stopColor="#fff2ad" />
          <stop offset="38%" stopColor="#f5c54f" />
          <stop offset="100%" stopColor="#b07422" />
        </radialGradient>
        <linearGradient id={`${id}-cap`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#b88345" />
          <stop offset="100%" stopColor="#6f4726" />
        </linearGradient>
        <radialGradient id={`${id}-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffe27a" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#ffe27a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <Shadow />
      <circle cx="40" cy="42" r="31" fill={`url(#${id}-glow)`} />
      {/* stem */}
      <path d="M42 22 C42 16 46 12 52 11" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <path d="M42 22 C42 16 46 12 52 11" fill="none" stroke="#8b5c31" strokeWidth="2.8" strokeLinecap="round" />
      {/* nut */}
      <path d="M24 37 C20 51 27 65 40 68 C53 65 60 51 56 37 C52 31 46 30 40 33 C34 30 28 31 24 37 Z" fill={`url(#${id}-nut)`} stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
      <path d="M48 40 C53 43 56 48 56 53 C55 58 52 62 48 64" fill="none" stroke="#9d6722" strokeWidth="2.6" strokeLinecap="round" opacity="0.65" />
      <path d="M29 43 C27 48 27 53 29 58" fill="none" stroke="#fff8d7" strokeWidth="3" strokeLinecap="round" opacity="0.85" />
      <path d="M34 67 L34 69 M40 68 L40 70 M46 67 L46 69" stroke={INK} strokeWidth="2.2" strokeLinecap="round" opacity="0.55" />
      {/* cap */}
      <path d="M20 35 C20 23 29 15 40 16 C51 15 60 23 60 35 C54 41 47 43 40 42 C33 43 26 41 20 35 Z" fill={`url(#${id}-cap)`} stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
      <g fill="none" stroke="#e9be7f" strokeWidth="1.8" strokeLinecap="round" opacity="0.75">
        <path d="M27 27 C30 30 33 32 37 33 M34 21 C36 25 38 27 40 29 M46 21 C45 25 44 28 42 31 M54 27 C51 30 48 32 45 33" />
      </g>
      <path d="M27 24 C31 20 36 18 41 18" fill="none" stroke="#f2cf98" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
      <Sparkle x={16} y={44} s={0.7} fill="#fff0a8" />
      <Sparkle x={64} y={34} s={0.55} fill="#fff0a8" />
      <Sparkle x={61} y={59} s={0.4} fill="#fff6cc" />
    </>
  );
}

function MerchantSeal({ id }: { id: string }) {
  return (
    <>
      <defs>
        <radialGradient id={`${id}-wax`} cx="36%" cy="28%" r="82%">
          <stop offset="0%" stopColor="#f07a68" />
          <stop offset="48%" stopColor="#c23a3a" />
          <stop offset="100%" stopColor="#7c1f2d" />
        </radialGradient>
        <radialGradient id={`${id}-coin`} cx="35%" cy="28%" r="80%">
          <stop offset="0%" stopColor="#fff1ad" />
          <stop offset="50%" stopColor="#f2bf4a" />
          <stop offset="100%" stopColor="#b27722" />
        </radialGradient>
      </defs>
      <Shadow />
      {/* ribbon tails */}
      <path d="M29 56 L22 72 L31 68 L35 73 L39 57 Z" fill="#2f7265" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M51 56 L58 72 L49 68 L45 73 L41 57 Z" fill="#3f8a7c" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      {/* wax blob with scalloped edge */}
      <path d="M40 14 C45 11 51 14 53 19 C59 18 65 23 64 29 C69 33 68 41 64 45 C67 51 63 58 57 59 C54 65 46 67 41 64 C36 68 28 65 26 60 C20 61 15 55 16 49 C11 44 13 37 17 33 C15 27 20 21 26 21 C29 15 35 13 40 14 Z" fill={`url(#${id}-wax)`} stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
      <path d="M21 36 C22 27 29 21 37 20" fill="none" stroke="#ffb3a4" strokeWidth="2.6" strokeLinecap="round" opacity="0.65" />
      <circle cx="40" cy="41" r="17.5" fill="#9f2b32" stroke={INK} strokeWidth="2.6" />
      <circle cx="40" cy="41" r="14" fill="none" stroke="#f0b95c" strokeWidth="1.8" strokeDasharray="2.4 3" opacity="0.85" />
      {/* gold coin emblem */}
      <circle cx="40" cy="41" r="10.5" fill={`url(#${id}-coin)`} stroke={INK} strokeWidth="2.6" />
      <circle cx="40" cy="41" r="7.3" fill="none" stroke="#9a6a24" strokeWidth="1.5" opacity="0.8" />
      <path d="M40 34 C45 37 45 45 40 48 C35 45 35 37 40 34 Z" fill="#fff0b2" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M40 37 L40 46 M40 40 L43 38.5 M40 42.5 L37 41" fill="none" stroke={INK} strokeWidth="1.4" strokeLinecap="round" />
      <Sparkle x={14} y={22} s={0.5} fill="#ffd58a" />
      <Sparkle x={67} y={28} s={0.4} fill="#ffd58a" />
    </>
  );
}

function HearthTea({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-clay`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f1b077" />
          <stop offset="50%" stopColor="#d47a4f" />
          <stop offset="100%" stopColor="#984a3a" />
        </linearGradient>
        <linearGradient id={`${id}-tea`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#d8a44f" />
          <stop offset="100%" stopColor="#8e5a29" />
        </linearGradient>
        <linearGradient id={`${id}-saucer`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f0c388" />
          <stop offset="100%" stopColor="#b96647" />
        </linearGradient>
      </defs>
      <Shadow />
      {/* steam */}
      <g fill="none" strokeLinecap="round">
        <path d="M33 29 C29 24 36 20 32 14 C30 11 31 9 33 7" stroke={INK} strokeWidth="5" opacity="0.35" />
        <path d="M33 29 C29 24 36 20 32 14 C30 11 31 9 33 7" stroke="#f7f2df" strokeWidth="2.6" opacity="0.95" />
        <path d="M45 27 C42 23 48 19 45 13 C44 11 45 9 47 8" stroke={INK} strokeWidth="5" opacity="0.3" />
        <path d="M45 27 C42 23 48 19 45 13 C44 11 45 9 47 8" stroke="#f7f2df" strokeWidth="2.6" opacity="0.95" />
      </g>
      {/* saucer */}
      <ellipse cx="40" cy="64" rx="28" ry="8" fill={`url(#${id}-saucer)`} stroke={INK} strokeWidth="3.2" />
      <ellipse cx="40" cy="63" rx="18" ry="4.2" fill="none" stroke="#8c4935" strokeWidth="2" opacity="0.65" />
      {/* handle */}
      <path d="M54 42 C67 39 68 55 53 55" fill="none" stroke={INK} strokeWidth="8.4" strokeLinecap="round" />
      <path d="M54 42 C67 39 68 55 53 55" fill="none" stroke="#d98b5b" strokeWidth="4.2" strokeLinecap="round" />
      {/* cup */}
      <path d="M20 35 C20 51 27 61 40 61 C53 61 60 51 60 35 Z" fill={`url(#${id}-clay)`} stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
      <ellipse cx="40" cy="35" rx="20" ry="6.6" fill="#f8d7a5" stroke={INK} strokeWidth="3.2" />
      <ellipse cx="40" cy="36" rx="15.5" ry="4.2" fill={`url(#${id}-tea)`} stroke={INK} strokeWidth="1.8" />
      <path d="M31 36 C35 34 40 38 44 35 C46 34 48 34 49 35" fill="none" stroke="#f4cf87" strokeWidth="1.6" strokeLinecap="round" opacity="0.8" />
      <path d="M25 44 C26 49 28 53 31 56" fill="none" stroke="#ffe1b6" strokeWidth="2.8" strokeLinecap="round" opacity="0.75" />
      {/* wave band */}
      <path d="M23 50 C29 54 34 47 40 50 C46 53 51 47 57 50" fill="none" stroke="#f7e2bd" strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />
      {/* tea tag */}
      <path d="M22 36 C15 38 14 47 17 54" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M22 36 C15 38 14 47 17 54" fill="none" stroke="#f3dfb7" strokeWidth="1.2" strokeLinecap="round" />
      <rect x="10" y="53" width="14" height="12" rx="3" fill="#86bb6e" stroke={INK} strokeWidth="2.6" transform="rotate(-10 17 59)" />
      <path d="M15 60 C17 57 20 57 22 59 C20 62 17 62 15 60 Z" fill="#e6f2b5" stroke={INK} strokeWidth="1.3" transform="rotate(-10 17 59)" />
    </>
  );
}

function HeartwoodCore({ id }: { id: string }) {
  return (
    <>
      <defs>
        <radialGradient id={`${id}-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffd06b" stopOpacity="0.75" />
          <stop offset="100%" stopColor="#ffb24d" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-bark`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#b47a45" />
          <stop offset="52%" stopColor="#7e4d31" />
          <stop offset="100%" stopColor="#4a2c25" />
        </linearGradient>
        <radialGradient id={`${id}-heart`} cx="45%" cy="40%" r="65%">
          <stop offset="0%" stopColor="#fff4bd" />
          <stop offset="55%" stopColor="#ffb347" />
          <stop offset="100%" stopColor="#e5652e" />
        </radialGradient>
      </defs>
      <Shadow />
      <circle cx="40" cy="41" r="32" fill={`url(#${id}-glow)`} />
      {/* warm rays */}
      <g stroke="#ffd77d" strokeWidth="2.4" strokeLinecap="round" opacity="0.85">
        <path d="M40 7 L40 13 M12 20 L17 24 M68 20 L63 24 M9 44 L14 44 M71 44 L66 44" />
      </g>
      {/* heart-shaped wood knot */}
      <path d="M40 66 C25 58 14 49 14 36 C14 25 23 18 32 19 C36 19 39 22 40 26 C41 22 44 19 48 19 C57 18 66 25 66 36 C66 49 55 58 40 66 Z" fill={`url(#${id}-bark)`} stroke={INK} strokeWidth="3.6" strokeLinejoin="round" />
      <path d="M23 30 C20 37 22 44 28 50 M57 30 C60 37 58 44 52 50" fill="none" stroke="#d6a06b" strokeWidth="2.2" strokeLinecap="round" opacity="0.65" />
      <path d="M40 66 C39 56 39 48 40 42" fill="none" stroke="#4a2c25" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
      {/* glowing inner heart */}
      <path d="M40 56 C32 51 26 45 26 37 C26 31 31 27 36 29 C38 30 39 32 40 34 C41 32 42 30 44 29 C49 27 54 31 54 37 C54 45 48 51 40 56 Z" fill={`url(#${id}-heart)`} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M33 36 C33 40 36 44 40 47" fill="none" stroke="#fff6ce" strokeWidth="2.4" strokeLinecap="round" opacity="0.9" />
      <circle cx="45" cy="39" r="2.4" fill="#fff6ce" opacity="0.85" />
      {/* little leaves at base */}
      <LeafShape x={22} y={61} r={-58} s={0.56} a="#9ed27a" b="#4f9454" />
      <LeafShape x={59} y={61} r={58} s={0.5} a="#a8d982" b="#4f9454" />
      <Sparkle x={15} y={15} s={0.55} fill="#ffe9a6" />
      <Sparkle x={66} y={14} s={0.45} fill="#ffe9a6" />
      <Sparkle x={68} y={59} s={0.4} fill="#ffe9a6" />
    </>
  );
}

/* --------------------------- Forged held items -------------------------- */

function CinderCrown({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffe79a" />
          <stop offset="45%" stopColor="#f2b24b" />
          <stop offset="100%" stopColor="#9e5c25" />
        </linearGradient>
        <radialGradient id={`${id}-coal`} cx="40%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#ffe6a0" />
          <stop offset="45%" stopColor="#ff8a3d" />
          <stop offset="100%" stopColor="#bf3324" />
        </radialGradient>
        <radialGradient id={`${id}-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ff9f45" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#ff9f45" stopOpacity="0" />
        </radialGradient>
      </defs>
      <Shadow />
      <circle cx="40" cy="43" r="31" fill={`url(#${id}-glow)`} />
      {/* crown band */}
      <path d="M16 55 C22 61 30 63 40 63 C50 63 58 61 64 55 L61 42 C54 48 46 50 40 50 C34 50 26 48 19 42 Z" fill={`url(#${id}-gold)`} stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
      {/* crown points */}
      <path d="M18 43 L13 22 L28 34 L40 14 L52 34 L67 22 L62 43 C53 49 27 49 18 43 Z" fill={`url(#${id}-gold)`} stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M23 39 C30 43 50 43 57 39" fill="none" stroke="#8a4d21" strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />
      {/* ember jewels */}
      <circle cx="40" cy="31" r="6.4" fill={`url(#${id}-coal)`} stroke={INK} strokeWidth="2.6" />
      <circle cx="25" cy="36" r="3.6" fill="#ffb347" stroke={INK} strokeWidth="2.2" />
      <circle cx="55" cy="36" r="3.6" fill="#ffb347" stroke={INK} strokeWidth="2.2" />
      <path d="M23 53 C30 57 50 57 57 53" fill="none" stroke="#fff0b8" strokeWidth="2.4" strokeLinecap="round" opacity="0.75" />
      <Sparkle x={14} y={13} s={0.62} fill="#ffd071" />
      <Sparkle x={67} y={14} s={0.48} fill="#ffd071" />
      <Sparkle x={65} y={62} s={0.38} fill="#ffd071" />
    </>
  );
}

function TidalBloom({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-petal`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e8fbff" />
          <stop offset="48%" stopColor="#8adbe8" />
          <stop offset="100%" stopColor="#2b82ad" />
        </linearGradient>
        <radialGradient id={`${id}-pearl`} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#fff2dc" />
          <stop offset="100%" stopColor="#dfa9ae" />
        </radialGradient>
      </defs>
      <Shadow />
      {/* lily pad base */}
      <path d="M13 58 C20 50 31 50 40 54 C49 50 60 50 67 58 C61 68 20 68 13 58 Z" fill="#4b9b6a" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M40 54 L40 65" stroke={INK} strokeWidth="2" opacity="0.5" />
      {/* petals */}
      <path d="M40 48 C27 37 25 24 34 15 C43 22 46 35 40 48 Z" fill={`url(#${id}-petal)`} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M40 49 C28 49 17 42 14 31 C26 30 38 37 40 49 Z" fill={`url(#${id}-petal)`} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M40 49 C52 49 63 42 66 31 C54 30 42 37 40 49 Z" fill={`url(#${id}-petal)`} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M40 48 C34 57 25 61 19 57 C22 48 31 44 40 48 Z" fill="#6bc8d8" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M40 48 C46 57 55 61 61 57 C58 48 49 44 40 48 Z" fill="#6bc8d8" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
      {/* pearl heart */}
      <circle cx="40" cy="45" r="8.4" fill={`url(#${id}-pearl)`} stroke={INK} strokeWidth="2.8" />
      <ellipse cx="37" cy="42" rx="2.4" ry="1.7" fill="#ffffff" opacity="0.95" transform="rotate(-26 37 42)" />
      <Drop x={19} y={20} s={0.58} />
      <Sparkle x={64} y={22} s={0.5} fill="#d7f8ff" />
      <Sparkle x={66} y={45} s={0.36} fill="#d7f8ff" />
    </>
  );
}

function IronbarkHeart({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-bark`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#c08a52" />
          <stop offset="52%" stopColor="#7e4d31" />
          <stop offset="100%" stopColor="#432a24" />
        </linearGradient>
        <radialGradient id={`${id}-moss`} cx="35%" cy="28%" r="82%">
          <stop offset="0%" stopColor="#c2e58c" />
          <stop offset="55%" stopColor="#6fb05d" />
          <stop offset="100%" stopColor="#376f4b" />
        </radialGradient>
      </defs>
      <Shadow />
      {/* shield silhouette of bark */}
      <path d="M40 11 C51 18 60 19 66 20 C64 41 58 57 40 68 C22 57 16 41 14 20 C20 19 29 18 40 11 Z" fill={`url(#${id}-bark)`} stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
      <path d="M24 26 C23 38 26 48 33 57 M56 26 C57 38 54 48 47 57" fill="none" stroke="#d4a06c" strokeWidth="2.2" strokeLinecap="round" opacity="0.65" />
      {/* moss mantle */}
      <path d="M22 24 C27 14 35 13 40 18 C45 13 54 14 58 24 C62 32 56 38 49 36 C45 42 35 42 31 36 C24 38 18 32 22 24 Z" fill={`url(#${id}-moss)`} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
      <LeafShape x={40} y={35} r={18} s={0.78} a="#c3e286" b="#5b9b55" />
      <circle cx="40" cy="24" r="3.2" fill="#ffd76d" stroke={INK} strokeWidth="1.8" />
      <path d="M40 30 L40 42 M40 35 L45 32 M40 38 L35 35" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
      <Sparkle x={15} y={47} s={0.48} fill="#ffe9a6" />
      <Sparkle x={65} y={48} s={0.42} fill="#ffe9a6" />
    </>
  );
}

function StormLantern({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-copper`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#9d5a2b" />
          <stop offset="42%" stopColor="#f5aa5e" />
          <stop offset="100%" stopColor="#834322" />
        </linearGradient>
        <radialGradient id={`${id}-glass`} cx="44%" cy="38%" r="68%">
          <stop offset="0%" stopColor="#fff8b0" />
          <stop offset="45%" stopColor="#ffd347" />
          <stop offset="100%" stopColor="#e58a25" />
        </radialGradient>
        <radialGradient id={`${id}-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffe46b" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#ffe46b" stopOpacity="0" />
        </radialGradient>
      </defs>
      <Shadow />
      <circle cx="40" cy="44" r="32" fill={`url(#${id}-glow)`} />
      {/* handle */}
      <path d="M29 24 C29 8 51 8 51 24" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <path d="M29 24 C29 8 51 8 51 24" fill="none" stroke={`url(#${id}-copper)`} strokeWidth="2.4" strokeLinecap="round" />
      {/* glass body */}
      <rect x="25" y="25" width="30" height="36" rx="9" fill={`url(#${id}-glass)`} stroke={INK} strokeWidth="3.2" />
      {/* bolt inside */}
      <path d="M43 31 L34 45 L41 45 L36 58 L49 40 L42 40 L47 31 Z" fill="#fff4a3" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      {/* copper cage */}
      <path d="M25 33 L55 33 M25 53 L55 53 M39 25 L39 61 M34 26 L34 60 M46 26 L46 60" fill="none" stroke={INK} strokeWidth="3.4" strokeLinecap="round" opacity="0.85" />
      <path d="M25 33 L55 33 M25 53 L55 53 M39 25 L39 61" fill="none" stroke={`url(#${id}-copper)`} strokeWidth="1.6" strokeLinecap="round" />
      {/* cap and base */}
      <path d="M28 25 C32 20 48 20 52 25 Z" fill={`url(#${id}-copper)`} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
      <rect x="24" y="60" width="32" height="7" rx="3.5" fill={`url(#${id}-copper)`} stroke={INK} strokeWidth="3" />
      <Sparkle x={14} y={31} s={0.58} fill="#ffe680" />
      <Sparkle x={67} y={46} s={0.46} fill="#ffe680" />
    </>
  );
}

function HearthPearl({ id }: { id: string }) {
  return (
    <>
      <defs>
        <radialGradient id={`${id}-pearl`} cx="36%" cy="30%" r="76%">
          <stop offset="0%" stopColor="#fffbe6" />
          <stop offset="42%" stopColor="#ffd9a1" />
          <stop offset="100%" stopColor="#e58a61" />
        </radialGradient>
        <linearGradient id={`${id}-nest`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#a6d479" />
          <stop offset="100%" stopColor="#4d8a55" />
        </linearGradient>
        <radialGradient id={`${id}-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffd06b" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#ffd06b" stopOpacity="0" />
        </radialGradient>
      </defs>
      <Shadow />
      <circle cx="40" cy="41" r="32" fill={`url(#${id}-glow)`} />
      {/* steam curls */}
      <g fill="none" strokeLinecap="round">
        <path d="M30 24 C26 19 33 15 29 9" stroke={INK} strokeWidth="4.4" opacity="0.3" />
        <path d="M30 24 C26 19 33 15 29 9" stroke="#fff6df" strokeWidth="2.2" />
        <path d="M50 23 C47 18 53 14 50 8" stroke={INK} strokeWidth="4.4" opacity="0.3" />
        <path d="M50 23 C47 18 53 14 50 8" stroke="#fff6df" strokeWidth="2.2" />
      </g>
      {/* leaf cradle */}
      <path d="M12 54 C22 46 31 49 40 53 C49 49 58 46 68 54 C62 66 52 70 40 70 C28 70 18 66 12 54 Z" fill={`url(#${id}-nest)`} stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M26 56 C33 61 47 61 54 56" fill="none" stroke="#d5eea5" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
      {/* pearl */}
      <circle cx="40" cy="42" r="19" fill={`url(#${id}-pearl)`} stroke={INK} strokeWidth="3.4" />
      <path d="M28 35 C31 28 37 25 43 25" fill="none" stroke="#ffffff" strokeWidth="3.4" strokeLinecap="round" opacity="0.85" />
      <path d="M27 49 C31 54 36 57 42 58" fill="none" stroke="#bd6b4f" strokeWidth="2.2" strokeLinecap="round" opacity="0.55" />
      {/* tiny leaf stamp */}
      <path d="M40 34 C46 37 46 45 40 49 C34 45 34 37 40 34 Z" fill="#fff4c8" stroke={INK} strokeWidth="2" />
      <path d="M40 37 L40 47 M40 41 L44 39 M40 43 L36 41" fill="none" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
      <Sparkle x={14} y={25} s={0.56} fill="#ffe9a6" />
      <Sparkle x={67} y={26} s={0.46} fill="#ffe9a6" />
      <Sparkle x={64} y={60} s={0.36} fill="#fff3c4" />
    </>
  );
}

/* --------------------------- Trail trinkets ------------------------------ */

type TrinketShape = 'knot' | 'bell' | 'net' | 'whistle' | 'moss' | 'stone' | 'lens' | 'paint' | 'satchel';

function TrailTrinket({ id, shape, body, accent }: { id: string; shape: TrinketShape; body: string; accent: string }) {
  return (
    <>
      <defs>
        <radialGradient id={`${id}-body`} cx="38%" cy="30%" r="75%">
          <stop offset="0%" stopColor={accent} />
          <stop offset="60%" stopColor={body} />
          <stop offset="100%" stopColor={INK} stopOpacity="0.85" />
        </radialGradient>
      </defs>
      <Shadow />
      <circle cx="40" cy="39" r="25" fill={`url(#${id}-body)`} stroke={INK} strokeWidth="3.2" />
      {shape === 'knot' && (
        <g fill="none" strokeLinecap="round">
          <path d="M28 43 C28 29 40 28 40 39 C40 50 52 49 52 35" stroke={INK} strokeWidth="5.4" />
          <path d="M28 43 C28 29 40 28 40 39 C40 50 52 49 52 35" stroke={accent} strokeWidth="2.6" />
        </g>
      )}
      {shape === 'bell' && (
        <>
          <path d="M27 50 C27 32 32 24 40 24 C48 24 53 32 53 50 Z" fill={accent} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
          <circle cx="40" cy="54" r="4.2" fill="#f6c65b" stroke={INK} strokeWidth="2.2" />
        </>
      )}
      {shape === 'net' && (
        <path
          d="M25 32 L55 46 M25 46 L55 32 M33 25 L33 53 M47 25 L47 53"
          fill="none"
          stroke={INK}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      )}
      {shape === 'whistle' && (
        <>
          <path d="M27 43 L50 38 C55 37 56 45 51 46 L34 50 Z" fill={accent} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          <circle cx="48" cy="42" r="3" fill={INK} />
          <path d="M30 27 C33 24 37 23 40 24" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
      {shape === 'moss' && <LeafShape x={40} y={38} r={-12} s={0.95} a={accent} b={body} />}
      {shape === 'stone' && (
        <>
          <path d="M26 48 C23 38 29 27 40 26 C50 26 57 36 54 47 C50 55 31 56 26 48 Z" fill={accent} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M41 35 C36 40 36 46 40 49 C44 46 45 40 41 35 Z" fill="#ff9a3e" stroke={INK} strokeWidth="1.6" />
        </>
      )}
      {shape === 'lens' && (
        <>
          <circle cx="37" cy="36" r="10" fill={accent} stroke={INK} strokeWidth="2.8" />
          <path d="M45 44 L54 53" fill="none" stroke={INK} strokeWidth="5.4" strokeLinecap="round" />
          <path d="M45 44 L54 53" fill="none" stroke={body} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M32 33 C34 30 37 29 40 30" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.85" />
        </>
      )}
      {shape === 'paint' && (
        <>
          <path d="M28 48 C32 32 48 30 52 48" fill="none" stroke={accent} strokeWidth="7" strokeLinecap="round" opacity="0.9" />
          <path d="M30 42 L50 36 M31 49 L49 47" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
        </>
      )}
      {shape === 'satchel' && (
        <>
          <rect x="27" y="33" width="27" height="21" rx="6" fill={accent} stroke={INK} strokeWidth="2.8" />
          <path d="M27 40 C34 34 47 34 54 40" fill="none" stroke={INK} strokeWidth="2.4" />
          <circle cx="40" cy="43" r="2.6" fill={INK} />
        </>
      )}
      <Sparkle x={63} y={19} s={0.5} fill={accent} />
    </>
  );
}

export function RelicArt({ relicId, className }: { relicId: string; className?: string }) {
  const id = uidOf(useId());
  let art: ReactNode;
  switch (relicId) {
    case 'ember_charm':
      art = <EmberCharm id={id} />;
      break;
    case 'tide_locket':
      art = <TideLocket id={id} />;
      break;
    case 'moss_clasp':
      art = <MossClasp id={id} />;
      break;
    case 'storm_coil':
      art = <StormCoil id={id} />;
      break;
    case 'storm_battery':
      art = <StormBattery id={id} />;
      break;
    case 'dew_moss':
      art = <DewMoss id={id} />;
      break;
    case 'bark_shield':
      art = <BarkShield id={id} />;
      break;
    case 'keen_fang':
      art = <KeenFang id={id} />;
      break;
    case 'slow_ember':
      art = <SlowEmber id={id} />;
      break;
    case 'swap_bell':
      art = <SwapBell id={id} />;
      break;
    case 'field_notes':
      art = <FieldNotes id={id} />;
      break;
    case 'gilded_acorn':
      art = <GildedAcorn id={id} />;
      break;
    case 'merchant_seal':
      art = <MerchantSeal id={id} />;
      break;
    case 'hearth_tea':
      art = <HearthTea id={id} />;
      break;
    case 'heartwood_core':
      art = <HeartwoodCore id={id} />;
      break;
    case 'cinder_crown':
      art = <CinderCrown id={id} />;
      break;
    case 'tidal_bloom':
      art = <TidalBloom id={id} />;
      break;
    case 'ironbark_heart':
      art = <IronbarkHeart id={id} />;
      break;
    case 'storm_lantern':
      art = <StormLantern id={id} />;
      break;
    case 'hearth_pearl':
      art = <HearthPearl id={id} />;
      break;
    case 'quickroot_knot':
      art = <TrailTrinket id={id} shape="knot" body="#5fa05a" accent="#c9ef8e" />;
      break;
    case 'echo_bell':
      art = <TrailTrinket id={id} shape="bell" body="#b7793a" accent="#ffe79a" />;
      break;
    case 'hollow_net':
      art = <TrailTrinket id={id} shape="net" body="#7a8f9c" accent="#d7f1fa" />;
      break;
    case 'trailwhistle':
      art = <TrailTrinket id={id} shape="whistle" body="#4f8f6a" accent="#ffe08a" />;
      break;
    case 'mending_moss':
      art = <TrailTrinket id={id} shape="moss" body="#4c8b52" accent="#bfe89a" />;
      break;
    case 'kindling_stone':
      art = <TrailTrinket id={id} shape="stone" body="#b6542e" accent="#ffb347" />;
      break;
    case 'hunters_lens':
      art = <TrailTrinket id={id} shape="lens" body="#3f7f8c" accent="#c9f4ee" />;
      break;
    case 'war_paint':
      art = <TrailTrinket id={id} shape="paint" body="#a83e3a" accent="#ffd0a6" />;
      break;
    case 'wide_satchel':
      art = <TrailTrinket id={id} shape="satchel" body="#8a6238" accent="#f4d59a" />;
      break;
    default:
      art = (
        <>
          <Shadow />
          <circle cx="40" cy="40" r="23" fill="#f6c65b" stroke={INK} strokeWidth="3.2" />
          <Sparkle x={40} y={40} s={2.2} fill="#fff3c4" />
        </>
      );
  }
  return <RelicSvg className={className}>{art}</RelicSvg>;
}
