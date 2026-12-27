// Generates the Wildkin PWA icons (PNG) from an inline SVG with sharp.
// Usage: node scripts/generate-icons.mjs
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import sharp from 'sharp';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, '..', 'public', 'icons');

function buildSvg({ fullBleed, artScale, artOffsetY = 0 }) {
  const bgRect = fullBleed
    ? '<rect x="0" y="0" width="512" height="512" fill="url(#bg)"/>'
    : '<rect x="0" y="0" width="512" height="512" rx="112" fill="url(#bg)"/>';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <radialGradient id="bg" cx="50%" cy="38%" r="78%">
      <stop offset="0" stop-color="#234a3a"/>
      <stop offset="0.55" stop-color="#17382e"/>
      <stop offset="1" stop-color="#0d1f19"/>
    </radialGradient>
    <linearGradient id="gold" x1="0.15" y1="0" x2="0.85" y2="1">
      <stop offset="0" stop-color="#ffe08a"/>
      <stop offset="0.5" stop-color="#f6bf4c"/>
      <stop offset="1" stop-color="#e89a35"/>
    </linearGradient>
    <linearGradient id="cream" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff6dd"/>
      <stop offset="1" stop-color="#edd9b0"/>
    </linearGradient>
    <linearGradient id="coral" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ff9a63"/>
      <stop offset="1" stop-color="#f0643a"/>
    </linearGradient>
    <linearGradient id="leaf" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#a8dd7c"/>
      <stop offset="1" stop-color="#5fae58"/>
    </linearGradient>
  </defs>

  ${bgRect}

  <!-- soft halo behind the wildkin -->
  <circle cx="256" cy="262" r="190" fill="#4b8f68" opacity="0.16"/>
  <circle cx="256" cy="262" r="150" fill="#f6c453" opacity="0.08"/>

  <!-- collectible badge ring -->
  <g transform="translate(256 256) scale(${artScale}) translate(-256 ${-256 - artOffsetY})">
    <circle cx="256" cy="256" r="212" fill="none" stroke="#f3e7c9" stroke-width="8" opacity="0.88"/>
    <circle cx="256" cy="256" r="196" fill="none" stroke="#f3e7c9" stroke-width="3" opacity="0.34" stroke-dasharray="3 13" stroke-linecap="round"/>

    <!-- sprout leaves peeking from the ears -->
    <g stroke="#0c1c17" stroke-width="11" stroke-linejoin="round">
      <path d="M148 170 C118 138 126 96 136 86 C172 96 190 130 186 170 Z" fill="url(#leaf)"/>
      <path d="M364 170 C394 138 386 96 376 86 C340 96 322 130 326 170 Z" fill="url(#leaf)"/>
    </g>
    <path d="M140 160 C136 132 142 108 150 100 M372 160 C376 132 370 108 362 100" fill="none" stroke="#eaf6cf" stroke-width="5" stroke-linecap="round" opacity="0.6"/>

    <!-- ears -->
    <g stroke="#0c1c17" stroke-width="14" stroke-linejoin="round" stroke-linecap="round">
      <path d="M128 246 L164 80 Q170 66 182 78 L250 164 Z" fill="url(#gold)"/>
      <path d="M384 246 L348 80 Q342 66 330 78 L262 164 Z" fill="url(#gold)"/>
    </g>
    <path d="M164 114 L188 206 L230 170 Z" fill="url(#coral)" stroke="#0c1c17" stroke-width="9" stroke-linejoin="round"/>
    <path d="M348 114 L324 206 L282 170 Z" fill="url(#coral)" stroke="#0c1c17" stroke-width="9" stroke-linejoin="round"/>
    <path d="M174 124 L188 182 L210 164 Z" fill="#ffd6a8" opacity="0.75"/>
    <path d="M338 124 L324 182 L302 164 Z" fill="#ffd6a8" opacity="0.75"/>

    <!-- cheek fluff -->
    <g stroke="#0c1c17" stroke-width="14" stroke-linejoin="round">
      <path d="M126 314 L66 330 L106 360 L58 388 L124 396 Z" fill="url(#cream)"/>
      <path d="M386 314 L446 330 L406 360 L454 388 L388 396 Z" fill="url(#cream)"/>
    </g>

    <!-- head base -->
    <path d="M256 136 C316 136 366 156 398 196 C424 250 416 334 374 384 C342 420 300 438 256 444 C212 438 170 420 138 384 C96 334 88 250 114 196 C146 156 196 136 256 136 Z" fill="url(#gold)" stroke="#0c1c17" stroke-width="15" stroke-linejoin="round"/>

    <!-- cream face mask -->
    <path d="M256 248 C310 248 366 270 398 306 C386 358 340 408 256 434 C172 408 126 358 114 306 C146 270 202 248 256 248 Z" fill="url(#cream)" stroke="#0c1c17" stroke-width="11" stroke-linejoin="round"/>

    <!-- forehead flame mark -->
    <path d="M256 170 C274 198 288 214 272 236 C264 246 248 246 240 236 C224 214 238 198 256 170 Z" fill="url(#coral)" stroke="#0c1c17" stroke-width="9" stroke-linejoin="round"/>
    <path d="M256 204 C263 215 264 224 256 230 C248 224 249 215 256 204 Z" fill="#ffe08a"/>

    <!-- brow ridges for expression -->
    <path d="M158 262 C188 242 222 244 240 262" fill="none" stroke="#0c1c17" stroke-width="12" stroke-linecap="round"/>
    <path d="M354 262 C324 242 290 244 272 262" fill="none" stroke="#0c1c17" stroke-width="12" stroke-linecap="round"/>

    <!-- eyes -->
    <g>
      <path d="M172 288 Q202 262 234 288 Q204 314 172 288 Z" fill="#0c1c17"/>
      <path d="M340 288 Q310 262 278 288 Q308 314 340 288 Z" fill="#0c1c17"/>
      <circle cx="196" cy="282" r="9" fill="#fff8e6"/>
      <circle cx="316" cy="282" r="9" fill="#fff8e6"/>
      <circle cx="216" cy="296" r="4.5" fill="#ffb35c"/>
      <circle cx="296" cy="296" r="4.5" fill="#ffb35c"/>
      <path d="M180 306 Q202 316 226 306" fill="none" stroke="#0c1c17" stroke-width="6" stroke-linecap="round" opacity="0.45"/>
      <path d="M332 306 Q310 316 286 306" fill="none" stroke="#0c1c17" stroke-width="6" stroke-linecap="round" opacity="0.45"/>
    </g>

    <!-- cheek blush + freckles -->
    <ellipse cx="160" cy="340" rx="22" ry="12" fill="#ff8b5e" opacity="0.55"/>
    <ellipse cx="352" cy="340" rx="22" ry="12" fill="#ff8b5e" opacity="0.55"/>
    <g fill="#0c1c17" opacity="0.65">
      <circle cx="190" cy="334" r="4.5"/>
      <circle cx="206" cy="346" r="3.6"/>
      <circle cx="322" cy="334" r="4.5"/>
      <circle cx="306" cy="346" r="3.6"/>
    </g>

    <!-- nose + smile -->
    <path d="M232 356 Q256 344 280 356 Q274 378 256 384 Q238 378 232 356 Z" fill="#0c1c17"/>
    <path d="M244 358 Q252 354 258 357" fill="none" stroke="#fff8e6" stroke-width="5" stroke-linecap="round" opacity="0.7"/>
    <path d="M256 384 C256 400 240 406 224 398 M256 384 C256 400 272 406 288 398" fill="none" stroke="#0c1c17" stroke-width="9" stroke-linecap="round"/>

    <!-- sparks -->
    <path d="M404 122 L412 144 L434 152 L412 160 L404 182 L396 160 L374 152 L396 144 Z" fill="#ffe08a" stroke="#0c1c17" stroke-width="7" stroke-linejoin="round"/>
    <path d="M104 190 L109 203 L122 208 L109 213 L104 226 L99 213 L86 208 L99 203 Z" fill="#ff9a63" stroke="#0c1c17" stroke-width="6" stroke-linejoin="round"/>
    <circle cx="426" cy="228" r="7" fill="#f3e7c9" opacity="0.8"/>
    <circle cx="84" cy="274" r="5" fill="#f6c453" opacity="0.85"/>
  </g>
</svg>`;
}

const targets = [
  { file: 'icon-192.png', size: 192, opts: { fullBleed: false, artScale: 1.0 } },
  { file: 'icon-512.png', size: 512, opts: { fullBleed: false, artScale: 1.0 } },
  // Maskable: full-bleed background, art kept inside the ~80% safe zone.
  { file: 'icon-maskable-512.png', size: 512, opts: { fullBleed: true, artScale: 0.78, artOffsetY: 0 } },
  // Apple touch icon: full-bleed, slightly larger art to suit iOS masking.
  { file: 'apple-touch-icon.png', size: 180, opts: { fullBleed: true, artScale: 0.88, artOffsetY: 0 } },
];

await mkdir(outDir, { recursive: true });
for (const target of targets) {
  const svg = buildSvg(target.opts);
  const outPath = join(outDir, target.file);
  await sharp(Buffer.from(svg)).resize(target.size, target.size).png({ compressionLevel: 9 }).toFile(outPath);
  const meta = await sharp(outPath).metadata();
  console.log(`[icons] ${target.file}: ${meta.width}x${meta.height} (${meta.format})`);
}
