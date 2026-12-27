# Wildkin

**Wildkin** is an original, offline-first monster-taming roguelike deckbuilder that runs in the browser and installs as a PWA. Catch wild creatures, add their signature cards to your deck, and climb the 13-floor Verdant Spire to face Gloomstag, the Grove Warden.

Playable on desktop and mobile with mouse, touch, or keyboard.

## Screenshots

<p align="center">
  <img src="docs/screenshots/title.webp" alt="Wildkin title screen with starter selection" width="49%">
  <img src="docs/screenshots/map.webp" alt="The Verdant Spire branching map with a wild encounter selected" width="49%">
</p>
<p align="center">
  <img src="docs/screenshots/battle.webp" alt="A card battle against Cindercub on desktop" width="67%">
  <img src="docs/screenshots/mobile-battle.webp" alt="Wildkin card battle on a phone, with Ember Pounce selected" width="24%">
</p>

*Title screen, the Verdant Spire map, a desktop battle, and the phone layout.*

## What is Wildkin?

You lead a small party of wildkin up the Verdant Spire. Each floor offers a fork in the path: wild encounters, trainer elites, rest sites, wandering shops, and mystery events, with the Warden waiting at the crown.

Battles are turn-based card fights. Each turn you get 3 Energy and draw 5 cards. Every enemy shows its next move, so you can plan around attacks, guards, and debuffs. Weaken a wild enemy below 30% HP and you can catch it. Caught wildkin join your party or reserve, bring four signature cards into your deck, and fight beside you on the climb.

## Features

- **17 wildkin** — 4 starters, 12 wild and elite creatures, and the boss Gloomstag.
- **50 cards** — attacks, skills, switch cards, and Capture Orbs. Cards can be upgraded at rest sites.
- **15 held items** with passive effects, sold in shops or dropped by elites.
- **5 mystery events**, each with multiple choices and outcomes.
- **13-floor branching map** with wild encounters, trainer elites, rest sites, shops, events, and the Grove Warden.
- **3-monster party** with a bench, free auto-switch when the active wildkin faints, and manual swaps.
- **4-element type chart**: Fire beats Grass, Grass beats Water, Water beats Fire, and Electric beats Water. Super effective hits deal 1.5× damage; the reverse matchup deals 0.75×.
- **Statuses and keywords**: Block, Burn, Weak, Vulnerable, Strength, Exhaust, Capture, and Switch.
- **Catching**: weaken a wild enemy below 30% HP, then use a Capture Orb or press Catch. Caught wildkin join the party (or reserve), add 4 signature cards to your deck, and give full gold.
- **Meta progression**: best score, expeditions won, deepest floor, total wildkin caught, and a fourth starter (Voltfin) unlocked by defeating the boss.
- **Autosave** after every action through `localStorage`, plus a Continue card on the title screen.
- **Original art and sound** — inline SVG art for wildkin, cards, items, and icons; synthesized sound effects with the Web Audio API (no audio files) and a mute toggle.
- **Offline-first PWA** — web app manifest, icons, and a service worker that precaches every built asset.
- **Responsive** for portrait and landscape phones, tablets, and desktop, with keyboard shortcuts, hover/tap tooltips, and motion effects.

## How to play

1. **Pick a starter** on the title screen: Emberkit (Fire), Tidepaw (Water), or Mossling (Grass). Voltfin (Electric) unlocks after you defeat Gloomstag.
2. **Choose a glowing node** on the map. Each path ends at the Warden on floor 13.
3. **Fight with cards.** You get 3 Energy per turn and draw 5 cards. Select a card to read it, then play it to attack, guard, apply statuses, or call a switch card.
4. **Watch enemy intent.** The bubble above each enemy shows its next move, including damage, Block, and status effects.
5. **Catch wildkin.** When a wild enemy is below 30% HP, a Capture Orb in your hand (or the Catch button) recruits it. Trainer partners and the Warden cannot be caught.
6. **Rest, shop, and explore.** Rest sites heal 30% max HP for the whole party or upgrade one card. Shops sell held items and cards and can remove one card from your deck (50 gold, once per shop, deck must keep at least 5 cards). Events offer choices with different rewards and risks.
7. **Beat the Warden.** Defeating Gloomstag completes the run, unlocks Voltfin, and records your score.

### Key rules

- **Block** absorbs damage and resets at the start of your next turn. Enemy Block resets at the start of the enemy's turn.
- **Burn** deals damage equal to its stack at the end of that monster's turn (it ignores Block), then drops by 1.
- **Weak** makes a monster deal 25% less attack damage; it drops by 1 at the end of its turn.
- **Vulnerable** makes a monster take 50% more attack damage; it drops by 1 at the end of its turn.
- **Strength** adds +1 damage to every attack hit for the rest of the battle.
- **Switching** to the next living wildkin costs 1 Energy. Switch cards do it for free. A fainted active wildkin is replaced for free.
- **Energy** refills to 3 at the start of each turn.

### Scoring

`score = 30 × floors climbed + 10 × battles won + 25 × wildkin caught + 15 × held items + floor(gold ÷ 2) + 300 (if the Warden is defeated)`

A finished run updates your best score, win count, deepest floor, and caught total. Abandoned runs are not scored.

### Controls

| Action | Mouse / touch | Keyboard |
| --- | --- | --- |
| Select a card in hand | Tap or click it | `1`–`9` |
| Play the selected card | Tap it again or press **Play** | `1`–`9`, then **Play** |
| Clear selection | Tap elsewhere or press **End turn** | `Esc` |
| End turn | **End turn** button | `E` |
| Keyword and status help | Hover, or tap the keyword, status chip, or intent bubble | Tab to the trigger |

The HUD gives quick access to your deck, party and held items, sound, and the menu (resume, how to play, mute, save and return to title, abandon run).

## Run it locally

**Prerequisites:** Node.js 20.19+ (or 22.12+) and npm. Tested with Node 24 and npm 11.

```bash
git clone https://github.com/vibercoder35/wildkin.git
cd wildkin
npm install
npm run dev        # start the dev server at http://localhost:3000
```

Other scripts:

```bash
npm run build      # type-check, build dist/, and generate dist/sw.js
npm run preview    # serve the production build at http://localhost:4173
npm run typecheck  # TypeScript check only
node scripts/generate-icons.mjs  # regenerate the PWA PNG icons from the built-in SVG
```

The dev server listens on `0.0.0.0:3000` and the preview server on `0.0.0.0:4173`, so both work from a phone on the same network.

## Offline play and install

The service worker is registered only in production builds.

```bash
npm run build
npm run preview
```

1. Open the preview URL (or any HTTPS/static host serving `dist/`).
2. Reload once so the generated `/sw.js` installs and precaches the app shell (HTML, CSS, JS, fonts, icons, and manifest).
3. Use the browser's **Install app** or **Add to Home Screen** action. The manifest opens the game in standalone mode.
4. After the first load, the app starts and plays with no network connection. Active runs and records stay in `localStorage`.

How the offline setup works:

- `vite.config.ts` contains a small `offlinePrecachePlugin` that runs after the build, scans every emitted file in `dist/`, and writes `dist/sw.js` from `public/sw.template.js` with a complete precache manifest and a content-hash cache version.
- The service worker serves navigations from the cached `index.html`, serves same-origin assets from Cache Storage, and refreshes old caches when a new version activates.
- `scripts/generate-icons.mjs` renders the PNG icons from an inline SVG with `sharp`.

## Tech stack

| Area | Tools |
| --- | --- |
| UI | React 19, TypeScript, `lucide-react` icons |
| Build | Vite 8, `@vitejs/plugin-react`, TypeScript 7 |
| Styling | Tailwind CSS v4 via `@tailwindcss/vite`, plus hand-written CSS with custom properties, container queries, and responsive breakpoints |
| Fonts | Fraunces (display) and Nunito Sans (text) variable fonts bundled through `@fontsource-variable` — no network font requests |
| Art | Original inline SVG, built as React components (no image assets for gameplay art) |
| Audio | Web Audio API synthesized sound effects (no audio files) |
| PWA / offline | Web App Manifest, build-generated service worker, Cache Storage precache, `localStorage` saves |
| Tooling | `sharp` (dev only) for icon generation; no backend, no runtime third-party services |

There is no server, database, account system, or analytics. Everything runs in the browser.

## Project structure

```text
.
├── index.html                     # HTML shell, meta tags, manifest link
├── package.json
├── vite.config.ts                 # Vite config + offline precache plugin (writes dist/sw.js)
├── tsconfig*.json
├── public/
│   ├── manifest.webmanifest       # PWA manifest (standalone display)
│   ├── sw.template.js             # service worker template filled at build time
│   └── icons/                     # 192, 512, maskable 512, apple-touch icons
├── scripts/
│   └── generate-icons.mjs         # renders PWA icons from SVG with sharp
└── src/
    ├── main.tsx                   # entry: fonts, styles, renders App, registers service worker
    ├── App.tsx                    # app shell: title / game screens, dialogs, confirmations
    ├── pwa.ts                     # service worker registration and standalone detection
    ├── index.css                  # design tokens, base styles, card system
    ├── data/                      # monsters, cards, relics, events
    ├── game/                      # rules, combat, map, run engine, save helpers, useGame hook, types
    ├── components/                # Title, Map, Battle, Reward, Rest, Shop, Event, Result, HUD, modals
    ├── art/                       # inline SVG art for wildkin, cards, relics, elements
    ├── audio/                     # Web Audio sound effects
    └── styles/                    # title/map, battle, and sub-screen CSS
```

## Game data and saves

- Save format version: `SAVE_VERSION = 1`.
- `localStorage` keys:
  - `wildkin.run.v1` — the active run (cleared when a run ends or is abandoned).
  - `wildkin.meta.v1` — unlocked starters, best score, runs played and won, deepest floor, total caught, last starter, mute flag.
  - `wildkin.muted` — sound mute preference.
- Saved runs resume exactly where you left off, including mid-battle turns. Finished runs are recorded once, then removed from the active save.

## Content notes

- All wildkin, cards, items, events, names, and UI copy are original to this project.
- The only third-party assets are open-source packages and their bundled fonts and icons: React, Vite, TypeScript, Tailwind CSS, `lucide-react`, `@fontsource-variable/fraunces`, `@fontsource-variable/nunito-sans`, and `sharp`.
