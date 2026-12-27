# Wildkin

**Play now:** <https://wildkin-d17iwz-preview.freebuff.site>

**Wildkin** is an original, offline-first monster-taming roguelike deckbuilder that runs in the browser and installs as a PWA. Catch wild creatures, add their signature cards to your deck, climb the 13-floor Verdant Spire to face Gloomstag, the Grove Warden, then keep climbing into the Summit.

Playable on desktop and mobile with mouse, touch, or keyboard.

## Screenshots

<p align="center">
  <img src="docs/screenshots/title.webp" alt="Wildkin title screen with starter selection, seed input and Daily Spire button" width="49%">
  <img src="docs/screenshots/map.webp" alt="The Verdant Spire branching map with a wild encounter selected" width="49%">
</p>
<p align="center">
  <img src="docs/screenshots/battle.webp" alt="A card battle against Cindercub on desktop" width="67%">
  <img src="docs/screenshots/mobile-battle.webp" alt="Wildkin card battle on a phone, with Ember Pounce selected" width="24%">
</p>

*Title screen, the Verdant Spire map, a desktop battle, and the phone layout.*

## What is Wildkin?

You lead a small party of wildkin up the Verdant Spire. Each floor offers a fork in the path: wild encounters, trainer elites, rest sites, wandering shops, and reactive events, with the Warden waiting at the crown and the Summit waiting above.

Battles are turn-based card fights. Each turn you get 3 Energy and draw 5 cards. Every enemy shows its next move, so you can plan around attacks, guards, and debuffs. Weaken a wild enemy below 30% HP and you can catch it. Caught wildkin join your party or reserve, bring four signature cards into your deck, and fight beside you on the climb.

## Features

- **17 wildkin** — 4 starters, 8 recruitable wild creatures (4 early, 4 late), 4 trainer elites, and the boss Gloomstag.
- **50 cards** — attacks, skills, switch cards, and Capture Orbs. Cards can be upgraded at rest sites.
- **15 held items** with passive effects, sold in shops or dropped by elites.
- **13 events** — 5 standard mystery events and 8 species encounters. Standard events react to your party, held items, floor, and earlier choices. Each recruitable wild species has its own encounter on its home floors.
- **Seeded 13-floor branching map** — floor 1 is always wild encounters and floor 12 is always rest sites. Each seed shuffles the middle rows (3 shop rows, 1 rest row, 3 elite rows, 2 event rows, 1 wild row) under fixed rules: shops never sit on adjacent floors, and a rest row always lands between floors 4 and 10.
- **3-monster party** with a bench, free auto-switch when the active wildkin faints, and manual swaps.
- **4-element type chart**: Fire beats Grass, Grass beats Water, Water beats Fire, and Electric beats Water. Super effective hits deal 1.5× damage; the reverse matchup deals 0.75×.
- **Statuses and keywords**: Block, Burn, Weak, Vulnerable, Strength, Exhaust, Capture, and Switch.
- **Catching**: weaken a wild enemy below 30% HP, then use a Capture Orb or press Catch. Caught wildkin join the party (or reserve), add 4 signature cards to your deck, and give full gold.
- **Seeds and the Daily Spire** — every run comes from a seed code. Enter a code to replay or share a run, or play the Daily Spire, which gives every player the same seed each UTC day. Daily history tracks your current and best streak.
- **Warden's Oath** — 5 optional, stacking difficulty ranks unlocked one by one by winning runs, with separate records for each rank.
- **Endless Summit** — after you defeat the Warden, keep climbing into new, harder maps with the same party, deck, held items, and gold. Floors, catches, items, and Warden wins keep adding to the score, and your best Summit floor is saved.
- **Field Guide** — a journal of all 17 wildkin (unseen, seen, caught, or faced), plus per-starter and per-Oath records, best results by seed, a 30-run climb log with Replay and Copy, Daily streak and a 14-day calendar, and Oath progress.
- **Back up and restore** — copy or download a save code (records, unlocks, and the active climb) and restore it in another browser or device.
- **Meta progression**: best score, expeditions won, deepest floor, total wildkin caught, and a fourth starter (Voltfin) unlocked by defeating the boss.
- **Autosave** after every action through `localStorage`, plus a Continue card on the title screen. Saves from versions 1 and 2 upgrade in place.
- **Original art and sound** — inline SVG art for wildkin, cards, items, and icons; synthesized sound effects with the Web Audio API (no audio files) and a mute toggle.
- **Offline-first PWA** — web app manifest, icons, and a service worker that precaches every built asset.
- **Responsive** for portrait and landscape phones, tablets, and desktop, with keyboard shortcuts, hover/tap tooltips, and motion effects.

## How to play

1. **Pick a starter** on the title screen: Emberkit (Fire), Tidepaw (Water), or Mossling (Grass). Voltfin (Electric) unlocks after you defeat Gloomstag.
2. **Optional setup.** Type a **seed** (1–7 letters or numbers) to replay a run, or press **Daily** for today's shared seed. If you have unlocked **Warden's Oath** ranks, pick a rank at the title screen.
3. **Choose a glowing node** on the map. Each path ends at the Warden on floor 13.
4. **Fight with cards.** You get 3 Energy per turn and draw 5 cards. Select a card to read it, then play it to attack, guard, apply statuses, or call a switch card.
5. **Watch enemy intent.** The bubble above each enemy shows its next move, including damage, Block, and status effects.
6. **Catch wildkin.** When a wild enemy is below 30% HP, a Capture Orb in your hand (or the Catch button) recruits it. Trainer partners and the Warden cannot be caught.
7. **Rest, shop, and explore.** Rest sites heal 30% max HP for the whole party or upgrade one card. Shops sell held items and cards and can remove one card from your deck (50 gold, once per shop, deck must keep at least 5 cards). Events offer choices with different rewards and risks; some choices open only when your party, held items, floor, or earlier choices match.
8. **Beat the Warden.** Defeating Gloomstag completes the base climb, unlocks Voltfin, and records your score. Your first win also unlocks Warden's Oath rank I. On the result screen, **Keep climbing** starts a harder Summit map with the same party, deck, held items, gold, and current HP. The run ends at your first defeat.

### Key rules

- **Block** absorbs damage and resets at the start of your next turn. Enemy Block resets at the start of the enemy's turn.
- **Burn** deals damage equal to its stack at the end of that monster's turn (it ignores Block), then drops by 1.
- **Weak** makes a monster deal 25% less attack damage; it drops by 1 at the end of its turn.
- **Vulnerable** makes a monster take 50% more attack damage; it drops by 1 at the end of its turn.
- **Strength** adds +1 damage to every attack hit for the rest of the battle.
- **Switching** to the next living wildkin costs 1 Energy. Switch cards do it for free. A fainted active wildkin is replaced for free.
- **Energy** refills to 3 at the start of each turn.

### Seeds and the Daily Spire

- A seed is a base-36 code of 1–7 letters or digits (0–9, A–Z), such as `TEST` or `WILDKIN`. Every valid code maps to one seed number.
- Leave the seed field empty for a random seed. The field accepts only letters and digits and shows them in uppercase.
- The same seed and the same actions always produce the same run: map, encounters, shops, events, rewards, and card draws. This includes card draw piles and enemy move order.
- **Daily** fills in today's Daily Spire seed, which is derived from the UTC date (YYYY-MM-DD) and is the same for every player. Press Daily again to clear it. Your best Daily result for each UTC day is stored (the latest 60 days are kept). The title screen shows your current streak on the Daily button, and the Field Guide shows current and best streaks, days played and won, a 14-day UTC calendar, and recent results.
- The result screen has a **Copy result** button that copies a short summary plus a play link:

  ```text
  Wildkin — WIN with Emberkit · 1,240 pts · Seed ABC123
  Play: https://wildkin-d17iwz-preview.freebuff.site
  ```

  A run that ends in the Summit names the leg instead: `Summit 1 · Floor 16` for a loss on floor 16, or `Summit 1 WIN` for clearing a Summit leg. Oath runs add `(Oath II)` after the starter name, and Daily runs add `· Daily 2026-12-27`.
- It also has a **Replay this seed** button that starts the same starter, seed, and Oath rank again from floor 1.

### Events and wildkin encounters

There are 13 events in the Spire: 5 standard mystery events and 8 species encounters. Every event keeps at least two options that are always shown, so you can always make a choice.

- **Standard events react to your run.** Extra options appear when you meet their condition:
  - **Party species or element** — bring Sparkit to the Lost Satchel, let a water wildkin listen at the Whispering Spring (upgrade one water card), let a grass wildkin weave a wreath at the Mossy Shrine (+8 max HP to each party member), or train beside the fire with a fire wildkin at the Ember Campfire (upgrade one fire card). Element card upgrades grant 20 gold instead when every matching card is already upgraded.
  - **Held items** — the Tide Locket, Field Notes, and Hearthleaf Tea each open a new option at one event.
  - **Floor** — the Wandering Merchant's rare scroll appears from floor 7.
  - **Earlier choices** — sparing the bramble at the Lost Satchel adds an option at the Mossy Shrine, and praying at the Mossy Shrine adds an option at the Wandering Merchant.

  Gold-cost options stay visible but locked until you have enough gold.
- **Species encounters.** Each recruitable wild species has one signature encounter, tied to its home floors: Cindercub, Bubblefin, Thistleback, and Sparkit on floors 2–6; Pyrelash, Coralisk, Bloommoth, and Zaprook on floors 6–11. An encounter is offered only while that species is in your party or reserve. When an unseen eligible encounter is available at an event node, it is chosen before unseen standard events.
- Each species encounter has a training option that upgrades one un-upgraded signature card of that species. If all of its signature cards are already upgraded, you gain 25 gold instead. Other options heal the party, raise max HP, grant gold, or trade a little HP for gold.

Species encounters are marked **Wildkin Encounter** on the event screen and show the species portrait. Events you have already seen can repeat only after no unseen eligible event remains.

### Warden's Oath

Warden's Oath is an optional harder climb. Rules stack: Oath III applies ranks I, II, and III. The Oath rank does not change the score formula.

| Rank | Rule | Effect |
| --- | --- | --- |
| I | Thick Hide | All enemies have 10% more max HP. |
| II | Thin Air | Rest sites heal 20% max HP instead of 30%. |
| III | Warden's Ferment | Trainer elites and the Warden start each battle with +1 Strength. |
| IV | Sparse Coin | Battle gold rewards are 25% lower. |
| V | Crown of Thorns | The Warden has 25% more max HP and starts each battle with +2 Strength. |

- Winning a run at Oath rank 0 (No Oath) unlocks Oath I. Winning at rank I unlocks rank II, and so on up to rank V.
- Pick any unlocked rank on the title screen before you start a run. Locked ranks show a lock icon.
- Each Oath rank keeps its own record table in the Field Guide: runs, wins, best score, and best floor. The result screen shows your best score at the Oath rank you played.

### Endless Summit

After you defeat Gloomstag, the result screen offers **Keep climbing · Summit 1**. You keep the same run, party, deck, held items, gold, and current HP. A new 13-floor map is generated for the Summit leg from the seed and leg number, so the same seed always gives the same Summit. Enemies keep scaling past the base Spire, and Oath rules still apply.

- **Floors continue past 13.** Results, records, and share text count Summit floors from 14 onward: floor 14 is the first floor of Summit 1 and floor 26 is its Warden. The in-run HUD names the Summit leg and its local floor on the 13-floor map. Each cleared Summit leg adds another Warden to your score (+300 each). Floors, battles, catches, held items, and gold all count for the whole run.
- **The run ends at your first defeat in the Summit.** You can also stop after clearing a Summit leg and return to the title screen; that leg is already recorded. Clearing a leg offers **Keep climbing** again for the next Summit leg, with the same party, deck, items, gold, and current HP.
- **One run in the records.** A Summit continuation updates the original climb-log entry and best records instead of adding a new run or win. Runs played, runs won, and per-starter and per-Oath run and win counts count the base run once. Best score, deepest floor, best floor records, best-by-seed, and the Daily result (when higher) update with the Summit result.
- **Records and unlocks.** The Field Guide shows your **best Summit floor**. Voltfin and the next Warden's Oath rank still unlock only on a base Spire win.
- **Abandoning in the Summit** ends the active climb, but your base victory (and any cleared Summit leg already recorded) stays saved. The unfinished Summit leg is not scored.

### Field Guide

Open the **Field Guide** from the title screen to see:

- **Wildkin tab** — every starter (always known), wild wildkin (unknown, seen, or caught), trainer elites, and the Grove Warden. Unknown entries show a silhouette and a hint; known entries show art, flavor, element, and signature cards. Encountering a species records it as seen, and catching it records it as caught, even during an active run.
- **Records tab** — overall records (best score, runs won and played, deepest floor, best Summit floor, total caught, highest Oath unlocked, current Daily streak); Oath rules and a **Records by Oath rank** table for No Oath and ranks I–V (runs, wins, best score, best floor); **starter records**; **Best by seed** (top 10 seeds by score; up to 100 recent seeds are kept, each with its best result); the **Climb log** (last 30 finished runs, newest first, with Replay and Copy buttons); and **Daily Spire** (current and best streak, days played and Warden wins, a 14-day UTC calendar, and recent results).

**Climb log rows** show the starter, outcome (Victory, Floor N, Summit N · Floor N, or Summit N cleared), score, seed code, Oath rank, Daily date, and finish date. **Replay** starts the same starter, seed, and Oath rank as a normal seeded climb (Daily rows do not keep the Daily flag or change a Daily result); if a climb is active, the game asks before replacing it. **Copy** copies the same summary and play link as the result screen. A Summit continuation updates the same row, and abandoned runs are not added.

### Back up and restore

Saves live only in the browser that plays the game. Open **Back up & restore** from the title screen (database icon) or the in-run menu:

- **Back up** — copy the save code or download `wildkin-save-YYYY-MM-DD.json`. The code holds your records (including the climb log, best-by-seed, and per-Oath records), unlocks, and active climb (if any).
- **Restore** — paste a code or load a backup file, then confirm. Restoring replaces the records and active run on that device. A restored active climb appears as **Continue** on the title screen.

### Scoring

`score = 30 × floors climbed + 10 × battles won + 25 × wildkin caught + 15 × held items + floor(gold ÷ 2) + 300 × Wardens defeated`

- `floors climbed` counts only fully cleared floors, across the base Spire and every Summit leg. Floor 14 is the first floor of Summit 1.
- `battles won`, `wildkin caught`, `held items`, and `gold carried` count for the whole run, including Summit legs.
- `Wardens defeated` is 1 for a base win plus 1 for each cleared Summit leg. A run that beats the base Warden and then falls in the Summit keeps its base +300 bonus and any bonus from cleared Summit legs.

A lost run records the floor where the climb ended: a loss in the first battle records floor 1, a loss to the base Warden records floor 13, a loss on the first Summit floor records floor 14, and a loss to the Summit 1 Warden records floor 26. That reached floor is used for deepest floor, best floor per starter, best floor per Oath rank, Daily Spire history, best Summit floor, and the share text.

A finished run updates your best score, win count, deepest floor, caught total, per-starter record, per-Oath record, best-by-seed record, climb log, and Daily Spire result. A Summit continuation updates those records for the same run without adding another run or win. A base victory stays counted in runs won and in seed and Daily records if the run later falls in the Summit; those rows show **Warden down** with the floor reached, while the climb log records the final Summit loss. Abandoned runs are not scored; a base victory stays recorded if you later abandon a Summit leg, and Field Guide discoveries (seen and caught species) are kept.

### Controls

| Action | Mouse / touch | Keyboard |
| --- | --- | --- |
| Select a card in hand | Tap or click it | `1`–`9` |
| Play the selected card | Tap it again or press **Play** | `1`–`9`, then **Play** |
| Clear selection | Tap elsewhere or press **End turn** | `Esc` |
| End turn | **End turn** button | `E` |
| Keyword and status help | Hover, or tap the keyword, status chip, or intent bubble | Tab to the trigger |

The HUD gives quick access to your deck, party and held items, sound, and the menu (resume, how to play, mute, back up & restore, save and return to title, abandon run).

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
npm run build        # type-check, build dist/, and generate dist/sw.js
npm run preview      # serve the production build at http://localhost:4173
npm run typecheck    # TypeScript check only
npm test             # Vitest unit tests (game logic, events, records, saves, data)
npm run test:e2e     # build, then run Playwright browser smoke tests
npm run simulate     # balance simulator (see below)
npm run simulate:baseline  # refresh the fixed balance baseline snapshot
npm run simulate:check     # compare simulator output with the baseline (CI uses this)
node scripts/generate-icons.mjs  # regenerate the PWA PNG icons from the built-in SVG
```

The dev server listens on `0.0.0.0:3000` and the preview server on `0.0.0.0:4173`, so both work from a phone on the same network.

`npm run test:e2e` starts its own production preview on port 4174 and needs Chromium for Playwright once:

```bash
npx playwright install chromium
# On a fresh Linux machine, use: npx playwright install --with-deps chromium
```

## Balance simulator

`scripts/simulate.ts` plays seeded runs through the real engine with heuristic player profiles and prints balance data. It never touches your saved game.

```bash
npm run simulate -- 200                          # 200 runs, balanced profile, base starters
npm run simulate -- 200 --oath=3 --seed=2000 --profile=cautious
npm run simulate -- 100 --starters=all --verbose
npm run simulate -- --help                       # all options
npm run simulate:baseline                        # refresh scripts/balance-baseline.json
npm run simulate:check                           # compare current results with the baseline
```

Options: `<runs>` (default 200), `--oath=0..5`, `--starters=base|all|id,id`, `--profile=balanced|cautious|greedy` (default `balanced`), `--seed=N` (base seed, default 1000), `--verbose`.

The profiles make different map, reward, rest, shop, and switching choices:

- **balanced** — rests below 65% HP, avoids elites at low HP, buys one relic with a 25-gold reserve, and stops drafting around 28 cards.
- **cautious** — rests below 80% HP, avoids elites more, keeps a 45-gold reserve, prefers healing and defensive cards, and stops around 24 cards.
- **greedy** — rests below 45% HP, seeks elites, shops, and events, spends gold freely, removes cards, and drafts up to 36 cards.

Reports include:

- Per-starter and overall runs, wins, win rate, average floors, average score, average wildkin caught, and average gold.
- **Floor progression** for floors 1–13 (runs reached, reached %, losses, loss rate) plus Warden reach count and win rate after reaching floor 13.
- **Card report** (highest and lowest pick rates, most played cards), **Relic report** (offered and acquired), **Shop report** (visits, relic and card buys, removals, gold spent), **Rest report** (heal vs upgrade, cards upgraded), and **Event report** (visits and choices).
- **Content coverage** lists cards never offered, offered but never picked, and never played; relics never offered or never acquired; and events never seen or seen with no choice.

Runs are deterministic for the same arguments, so you can compare two versions of the game directly. The profiles are heuristic, so treat win rates as relative signals, not human win rates.

### Balance baseline

`npm run simulate:check` protects against unintended balance drift. It runs a fixed matrix with the base starters and compares the results with `scripts/balance-baseline.json`:

| Config | Profile | Oath | Runs | Base seed |
| --- | --- | --- | --- | --- |
| `balanced-oath0` | balanced | 0 | 200 | 1000 |
| `cautious-oath0` | cautious | 0 | 200 | 1000 |
| `greedy-oath0` | greedy | 0 | 200 | 1000 |
| `balanced-oath3` | balanced | 3 | 150 | 2000 |

`npm run simulate:baseline` (or `--write-baseline`) writes the snapshot. `npm run simulate:check` (or `--check-baseline`) reruns the matrix, prints a PASS/FAIL table with deltas, and exits non-zero if a metric drifts beyond its tolerance. Baseline modes use the fixed matrix and do not accept `<runs>`, `--oath`, `--starters`, `--seed`, or `--profile`.

Tolerances: win rate ±4 percentage points, average floor ±0.4, average score ±5%, average caught ±0.35, average gold ±8%, Warden reach rate ±5 percentage points, Warden win rate after reaching floor 13 ±5 percentage points, max floor loss rate ±6 percentage points, and zero aborted runs.

CI runs `npm run simulate:check` after the unit tests and before the build. When you intentionally change content, rules, events, or simulation policies, run `npm run simulate:baseline` and include the updated `scripts/balance-baseline.json` in your change.

## Tests and CI

- **Unit tests** (`npm test`, Vitest, 8 files / 95 tests): seed codes (including 7-character codes such as `WILDKIN`) and Daily seeds, share text with the play link and Summit outcomes, Oath rules, seeded map layout and reachability across 120+ seeds, combat math and enemy scaling, seeded run determinism, Field Guide merging, run finalization, reached-floor records and unlocks, climb log and per-Oath and best-by-seed records, Daily streak and calendar helpers, Summit floors, scoring, and continuation records, reactive event options and species encounters (conditions, hidden options, signature-card upgrades and gold fallbacks, encounter priority and floor windows), save migration from versions 1 and 2 to 3, meta normalization, export/import validation (including unknown species, cards, relics, nodes, events, and event options, plus Summit battle floors), and game data integrity.
- **Browser smoke tests** (`npm run test:e2e`, Playwright, Chromium): the production build on port 4174, with tests in `e2e/smoke.spec.ts` and `e2e/features.spec.ts`. Tests cover the title controls, custom seed run, battle progress surviving a reload, same-seed map replay, Daily seed, Field Guide, Oath picker, and a backup export/restore round trip, plus the Climb log (Replay, Copy, Oath records, and Daily streak), the base-win **Keep climbing** flow and Summit state persisting across a reload, reactive event options and wildkin encounters, and the 1280×800 title layout with Daily streak data. They also fail on any uncaught page error.
- **CI** (`.github/workflows/ci.yml`): runs on every push to `main` and every pull request with Node 24: `npm ci`, `npm run typecheck`, `npm test`, `npm run simulate:check` (balance baseline check), `npm run build`, `npx playwright install --with-deps chromium`, `npm run test:e2e`.

## Offline play and install

The service worker is registered only in production builds.

```bash
npm run build
npm run preview
```

1. Open the preview URL (or any HTTPS/static host serving `dist/`, such as the Freebuff Sites URL at the top of this README).
2. Reload once so the generated `/sw.js` installs and precaches the app shell (HTML, CSS, JS, fonts, icons, manifest, and share image).
3. Use the browser's **Install app** or **Add to Home Screen** action. The manifest opens the game in standalone mode.
4. After the first load, the app starts and plays with no network connection. Active runs and records stay in `localStorage`.

On some phones, an installed app can use separate storage from the browser. Use **Back up & restore** to move records and an active run from one to the other.

How the offline setup works:

- `vite.config.ts` contains a small `offlinePrecachePlugin` that runs after the build, scans every emitted file in `dist/`, and writes `dist/sw.js` from `public/sw.template.js` with a complete precache manifest and a content-hash cache version.
- The service worker serves navigations from the cached `index.html`, serves same-origin assets from Cache Storage, and refreshes old caches when a new version activates.
- During install it fetches each precached file with `cache: 'reload'` and rebuilds redirected responses as clean copies. Some static hosts (including the Freebuff Sites host) redirect `/index.html` to `/`, and a redirected cached response would otherwise make reloads fail once the worker takes control.
- `scripts/generate-icons.mjs` renders the PNG icons from an inline SVG with `sharp`.

## Hosting (Freebuff Sites)

The playable link at the top of this README is the **preview** environment of the Wildkin site on Freebuff Sites. The site serves the static `dist/` build through `deploy/worker.mjs`; `freebuff-site.json` is the deploy manifest. The site ID, URL, and redeploy steps are in [`deploy/README.md`](deploy/README.md). The production environment is not deployed.

The PWA works on this host because it is served over HTTPS. `index.html` includes Open Graph and Twitter card tags that point to the preview URL and `/og-image.jpg` (1200×630).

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
| Tests | Vitest (unit tests), Playwright (browser smoke tests) |
| Tooling | `sharp` (dev only) for icons and images, `tsx` for the balance simulator and baseline snapshots, GitHub Actions CI |

There is no server, database, account system, or analytics. Everything runs in the browser.

## Project structure

```text
.
├── index.html                     # HTML shell, meta + social preview tags, manifest link
├── package.json
├── vite.config.ts                 # Vite config + offline precache plugin (writes dist/sw.js)
├── vitest.config.ts               # Unit test config (tests/**/*.test.ts)
├── playwright.config.ts           # Browser tests (production preview on port 4174)
├── freebuff-site.json             # Freebuff Sites deploy manifest (worker + dist assets)
├── LICENSE                        # MIT License
├── .github/workflows/ci.yml       # CI: typecheck, unit tests, balance baseline check, build, browser smoke tests
├── public/
│   ├── manifest.webmanifest       # PWA manifest (standalone display)
│   ├── sw.template.js             # Service worker template filled at build time
│   ├── og-image.jpg               # 1200×630 share image
│   └── icons/                     # 192, 512, maskable 512, apple-touch icons
├── deploy/
│   ├── worker.mjs                 # Freebuff Sites worker: serves the static build
│   └── README.md                  # Site ID, preview URL, redeploy notes
├── docs/screenshots/              # README screenshots (WebP)
├── e2e/
│   ├── smoke.spec.ts              # Playwright browser smoke tests
│   └── features.spec.ts           # Climb log, Summit, event, and title layout tests
├── tests/                         # Vitest unit tests (data, events, engine, map, records, rules, save, seeds/Oath)
├── scripts/
│   ├── generate-icons.mjs         # Renders PWA icons from SVG with sharp
│   ├── simulate.ts                # Balance simulator (run with tsx)
│   └── balance-baseline.json      # Fixed balance baseline checked by CI
└── src/
    ├── main.tsx                   # Entry: fonts, styles, renders App, registers service worker
    ├── App.tsx                    # App shell: title / game screens, dialogs, confirmations
    ├── pwa.ts                     # Service worker registration and standalone detection
    ├── index.css                  # Design tokens, base styles, card system
    ├── data/                      # monsters, cards, relics, events
    ├── game/                      # rules, combat, map, run engine, saves, records helpers, RNG, seeds, Oath, useGame hook, types
    ├── components/                # Title, Map, Battle, Reward, Rest, Shop, Event, Result, HUD, modals
    ├── art/                       # Inline SVG art for wildkin, cards, relics, elements
    ├── audio/                     # Web Audio sound effects
    └── styles/                    # title/map, battle, sub-screens, and feature styles
```

## Game data and saves

- Save data version: `SAVE_VERSION = 3`. The `localStorage` key names stay the same as version 1, so older saves are found and upgraded in place.
- `localStorage` keys:
  - `wildkin.run.v1` — the active run, including `oath`, `isDaily`, `dailyDate`, `summitLeg`, `eventChoices`, `rngState`, `seenSpecies`, and `caughtSpecies`. Cleared when a run ends or is abandoned.
  - `wildkin.meta.v1` — unlocked starters, overall records, `seenSpecies`, `caughtSpecies`, `starterRecords`, `oathRecords` (best records keyed by Oath rank `"0"`–`"5"`), `oathUnlocked`, `seedRecords` (best result per seed; up to 100 recent seeds), `runHistory` (climb log; last 30 finished runs, newest first), `bestSummitFloor`, `dailyResults` (UTC date keys; latest 60 days), last starter, and mute flag.
  - `wildkin.muted` — sound mute preference.
- Saved runs resume exactly where you left off, including mid-battle turns and active Summit legs. Finished runs are recorded as they end, then removed from the active save; choosing **Keep climbing** makes the run active again.
- **Save upgrades:** a version 1 run upgrades to version 2 (Oath 0, daily flag, deterministic RNG state seeded from the run seed, and Field Guide species lists built from the party, reserve, and current enemy), then to version 3 (Summit leg 0 and empty event choices). Version 2 runs upgrade straight to version 3. Older meta data is backfilled with defaults for the climb log, Oath records, seed records, best Summit floor, Field Guide, Oath, and Daily fields without losing existing records. Every part of a run (party, deck, relics, map, path, battle, reward, shop, event, Summit leg, and event choices) is checked against the game data when it loads or imports: unknown species, cards, items, nodes, events, or event options, invalid Summit values, and out-of-range battle floors are rejected instead of crashing the app, and current saves stay untouched. Malformed meta entries are sanitized, deduplicated, and capped when meta loads or is imported.
- **Determinism:** every run starts from a seed. All run and battle randomness (map layout, Summit maps from the seed and leg number, encounters, events, shops, rewards, card draw order, initial draw, and reshuffles) uses a seeded generator whose state is stored in `rngState` and saved with the run. Event choices are stored in `eventChoices` so later events can react to them. Reloading a saved battle replays the same draw pile and card order.
- **Backup format:** `{ "format": "wildkin-save", "version": 3, "exportedAt": "...", "meta": {...}, "run": {...} | null }`. The importer accepts versions 1–3, upgrades version 1 or 2 runs if present, normalizes meta records, and ignores a finished run. Invalid input returns a readable error and leaves current saves untouched.

## Content notes

- All wildkin, cards, items, events, names, and UI copy are original to this project.
- The only third-party assets are open-source packages and their bundled fonts and icons: React, Vite, TypeScript, Tailwind CSS, `lucide-react`, `@fontsource-variable/fraunces`, `@fontsource-variable/nunito-sans`, and `sharp`.

## Contributing

Issues and pull requests are welcome. Before you open a pull request:

1. Run `npm run typecheck`, `npm test`, `npm run simulate:check`, `npm run build`, and `npm run test:e2e` (build the Playwright browser once with `npx playwright install chromium`).
2. Keep game rules in `src/game/` as pure functions with no DOM access, so unit tests and the balance simulator can call them directly. Add tests for rule, map, save, event, record, or seed changes.
3. If you change content, balance, events, or simulator policies, run the simulator before and after (use more than one profile and Oath, e.g. `npm run simulate -- 200` and `npm run simulate -- 200 --oath=3 --profile=cautious`), and include the comparison in your pull request. If the change is intentional, refresh the snapshot with `npm run simulate:baseline` and include `scripts/balance-baseline.json`; otherwise keep `npm run simulate:check` passing.
4. Keep the app fully client-side and offline-first: no backend, no accounts, and no analytics.
5. By contributing, you agree that your contributions are licensed under the MIT License.

## License

[MIT](LICENSE) © 2026 vibercoder35
