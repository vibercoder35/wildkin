# Wildkin

**Play now:** <https://wildkin-d17iwz-preview.freebuff.site>

**Wildkin** is an original, offline-first monster-taming roguelike deckbuilder that runs in the browser and installs as a PWA. Catch wild creatures, add their signature cards to your deck, climb the 13-floor Verdant Spire to face one of three Grove Wardens — Gloomstag, Terravore, or Rimefang — then keep climbing into the Summit.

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

You lead a small party of wildkin up the Verdant Spire. Each floor offers a fork in the path: wild encounters, trainer elites, rest sites, wandering shops, reactive events and rare landmarks, with a Grove Warden waiting at the crown and the Summit waiting above.

Battles are turn-based card fights. Each turn you get 3 Energy and draw 5 cards. Every enemy shows its next move, so you can plan around attacks, guards, and debuffs. Weaken a wild enemy below 30% HP and you can catch it. Caught wildkin join your party or reserve, bring four signature cards into your deck, and fight beside you on the climb.

## Features

- **25 wildkin** — 4 starters, 12 recruitable wild creatures (6 early, 6 late), 6 trainer elites, and 3 bosses (Gloomstag, Terravore, and Rimefang). Each run picks its Grove Warden from the seed.
- **75 cards, two upgrade paths each** — attacks, skills, powers, switch cards, and Capture Orbs. Nine neutral reward cards reward switching and enemy statuses: **Tandem Strike**, **Trail Ward**, **Ember Tap**, **Cinder Burst**, **Weak Point**, **Expose Weakness**, **Stoke**, **Primal Roar** and **Scatter Spores** (hits all enemies). At a rest site, pick a card and choose between the classic upgrade and a distinct alternative path; both full results are shown before you pick.
- **24 base held items + 5 forged held items** — base items sell in shops, drop from elites, or appear as a pick-one choice of three after a gatekeeper or Warden win. Many change rules, not only numbers: Quickroot Knot and Echo Bell lower the first Skill or card cost each turn, Hollow Net lowers Capture Orb cost, Trailwhistle draws on a switch, Mending Moss heals on a switch, Kindling Stone and Hunter's Lens boost Burn and status hits, War Paint starts each battle with Strength, and Wide Satchel adds a fourth card choice. At any shop, fuse two related base items into an evolved forged item once per run.
- **30 events** — 5 standard mystery events, 12 species encounters and 13 multi-step story events in 5 chains. Standard events react to your party, held items, floor, and earlier choices. Each recruitable wild species has its own encounter on its home floors. Story choices can open later chapters, shown as active leads on the map, in the run menu and with story markers on event screens.
- **Optional Spire Pacts** — after every third battle starting with battle 2 (2, 5, 8, 11, ...), while fewer than 6 pacts are active, the reward screen may offer two optional pacts. Accepting one pays its reward at once (held item, card upgrades, gold, max HP or a rare card) and adds a lasting burden for the rest of the climb (stronger or tougher enemies, weaker rest, less gold or pricier shops, or less first-turn Energy). You can decline both, and active pacts are listed on the HUD and in the run menu.
- **Rare map landmarks** — every map has two landmark stops of different kinds, placed on separate middle floors in place of wild stops: a **Wildkin Nest** (catch one of three wildkin, take a nest blessing for bond, or take gold), a **Star Well** (pay gold for party max HP, offer 15% active HP for more max HP, or rest for healing), or a **Card Shrine** (duplicate a card with its upgrade, or transform a card into another of the same rarity).
- **Short win screen** — winning or catching a battle pauses on a victory screen with the foe, battle summary and spoils button before the reward draft opens.
- **Seeded 13-floor branching map** — floor 1 is always wild encounters, floor 7 is always a gatekeeper elite stop on every path, and floor 12 is always rest sites. Each seed shuffles the other nine middle rows (3 shop rows, 1 rest row, 2 elite rows, 2 event rows, 1 wild row), then replaces wild stops in rows 1–10 with two different rare landmarks (never on the gatekeeper row). Shops never sit on adjacent floors, and a rest row always lands between floors 4 and 10.
- **Gatekeeper & item-choice rewards** — floor 7 is always a gatekeeper elite (its species comes from the seed). Every path crosses it. A gatekeeper or Warden win offers extra gold, rarer card choices, and a pick-one choice of three held items; pick one or leave it.
- **Wildkin packs** — some wild stops past floor 1 (25%) hold two wildkin: the normal wildkin plus a second from the same floor pool at 55% max HP. Tap an enemy to target it; single-target cards and Capture hit the target, while cards like Scatter Spores hit all enemies. Every living enemy acts each enemy turn, and the battle ends when all are defeated. Capture still ends the battle and catches the targeted wildkin.
- **Party-weighted card rewards** — battle card rewards favor your party and reserve: cards of a party species weigh 3×, cards of a party element 2×, and neutral cards 1.25×. Every draft guarantees at least one relevant choice.
- **3-monster party** with a bench, free auto-switch when the active wildkin faints, and manual swaps.
- **6-element type chart**: Fire beats Grass and Frost; Water beats Fire and Earth; Grass beats Water and Earth; Electric beats Water; Earth beats Electric and Fire; Frost beats Grass. Every element has at least one weakness. Super effective hits deal 1.5× damage; the reverse matchup deals 0.75×.
- **Type-match moves**: when the active wildkin plays a damaging card that matches its own element, that hit deals 1.25× damage. A damaging card of another element deals 0.8×; neutral cards are unchanged. For example, Cindercub (Fire) gets the bonus on Fire cards but hits softer with a Water card, while Tidepaw (Water) hits harder with that same Water card.
- **Statuses and keywords**: Block, Burn, Weak, Vulnerable, Strength, Exhaust, Capture, and Switch.
- **Catching**: weaken a wild enemy below 30% HP (marked on its HP bar), then use a Capture Orb or press Catch. In a pack, Capture catches the targeted wildkin and ends the battle. A Scout view shows each wildkin's catch cards and whether it joins the party or reserve. The Warden's HP bar marks its enrage line: 50% HP, or 65% at Oath IX (+2 Strength). Caught wildkin join the party (or reserve), add 4 signature cards to your deck, and give full gold.
- **Battle review tools**: selecting a card previews its real result (damage per hit and total, type and status modifiers, Block, heal, lethal). Draw, discard, and exhaust piles open in grouped viewers, and each enemy's intent shows its next two moves.
- **Elite & Warden habits** — each of the 6 trainer elites and 3 Grove Wardens has one battle habit, shown in a chip under its name in battle (tap or hover for the full rule). **Magmaw** gains 1 Strength when you play a Fire card. **Tidalon** gains 2 Block when you gain Block from a card. **Bramblehorn** makes your active wildkin take 1 damage when you play an Attack (ignores Block). **Stormtalon** gains 1 Strength when you play a Skill. **Cairnox** takes 2 less damage from each attack hit (minimum 1). **Winterwing** gives your active wildkin 1 Weak on the first Attack you play each turn. **Gloomstag** heals 3 HP when you play a Grass card. **Terravore** deals 3 damage to your active wildkin every third card you play each turn (ignores Block). **Rimefang** gives your active wildkin 1 Weak on the first Skill you play each turn. Wardens also enrage once at their enrage line (50% HP, or 65% at Oath IX) for +2 Strength. At Oath X, a Warden also has one elite habit, shown beside its own.
- **Climb report** — the result screen shows a Climb report for the whole climb: total damage dealt (including damage absorbed by Block), cards played, the best card by total damage, wildkin caught, and bond points earned. It covers wins, losses and Summit legs, and hides itself for older saved climbs without stats.
- **Defeat recap** — lost runs show **How the run ended** on the result screen: the enemy and floor, turns in the final battle, total damage taken, and the biggest hit.
- **Deck check** — the deck viewer shows a read-only Deck check panel: energy curve (0–3 Energy, plus 4+ when present), counts of Attacks, Skills, Powers, other cards, Block cards (and total Block) and upgrades, and up to three short hints when the deck has no Block, low Block, no attacks, many 2+ Energy cards, or no upgrades. It never changes the deck.
- **Battle log & damage math**: press **Battle log** or `L` in battle for a newest-first history of card plays, enemy moves, Block, healing, statuses and faints. Tap a damage line to expand the exact calculation: base damage, Strength, Weak, Vulnerable, type matchup, hits, Block absorbed and HP lost.
- **Incoming damage preview**: next to the enemy intents and the End turn button, see the total damage from all living enemies that will get through Block and statuses, the HP your active wildkin will have left, and a Lethal warning.
- **Skippable first-run tutorial**: a short coach covers the map, selecting and playing cards, reading intent, ending the turn, and catching wildkin below 30% HP. Skip it or replay it from the title screen or run menu.
- **Comfort settings**: battle speed (Normal, Fast, Instant), larger text, reduced motion, a volume slider, and a **Helpful tips** toggle, saved on this device and available from the title screen and in-run menu.
- **First-time tips**: dismissible tips appear the first time Burn, Weak, Vulnerable, switching, shops, elite rewards, Summit boons or bond upgrades matter. Turn all tips off from any tip or in Settings.
- **Deck review**: group identical copies, filter by type, element, or upgraded state, and preview upgrades on demand. The shop removal list reuses the same tools.
- **Map preview & route preview**: every stop can be tapped. A glowing next stop previews what waits there before you enter — the likely wildkin pool for that floor range, elite, gatekeeper or Warden options, elements, and warnings when your party is weak to or resists them. Future stops show their type and the shortest highlighted route from your available next stops.
- **Complete keyboard battle play**: select and play cards, catch, swap, scout, open pile views, end the turn, and show the key legend from the keyboard. Dialogs trap Tab focus and restore focus when closed.
- **Seeds and the Daily Spire** — every run comes from a seed code. Enter a code to replay or share a run, or play the Daily Spire: every player gets the same seed, fixed starter, fixed Oath, and one rotating rule from nine each UTC day (extra gold, extra rest healing, tougher enemies, starting Block, cheaper shops, an extra turn-1 draw, starting Strength, extra card choices, or stronger Burn). Each date also sets a local Daily goal (reach floor 8, 10 or 12, or defeat the Warden), shown with its met state on the title screen and in the Field Guide. Only your first attempt of the day is scored; later tries are practice runs. Daily history tracks your current and best streak.
- **Daily archive** — replay any of the last 7 completed UTC days from the title screen using that date's fixed Daily setup. Archive runs are unscored practice: they never change streaks, records, Daily attempts or today's scored try.
- **Challenge runs** — optional twists separate from Warden's Oath: Wild Card (random starter), Empty Paws (no held items), One Note (one-element party), and Iron Champions (stronger elites and Warden). Each adds a score bonus and can be combined with an unlocked Oath rank.
- **Bonds & growth** — playing a species' signature cards and winning beside it earns bond points for each catchable species. Trainer partners and Grove Wardens cannot be caught, so they earn no bond. The reward screen shows the bond points gained, a bar toward the next level, and a banner for each new bond level. At Bond Lv 2 (Bonded), signature cards start upgraded and each starter's alternate 9-card opening deck unlocks; at Bond Lv 3 (Ascended), the species unlocks an evolved look in the Field Guide and battle.
- **Alternate starter loadouts** — each starter has a second 9-card opening deck with a different play style, unlocked at Bond Lv 2 (8 bond points) for that species. Pick Classic or the alternate deck on the title screen before a new climb. Daily runs and Wild Card always use Classic.
- **Wildkin requests** — a party species asks for a small battle task, shown in battle and on rewards. Progress resets each battle; win after completing it to earn bond points, gold, or an upgrade to that species' signature card.
- **Assist mode** — optional title-screen toggles for **More party health** (+25% party max and current HP, including new recruits) and **Weaker enemies** (enemy attacks deal 25% less damage). Assisted runs are marked Assisted and stay out of best scores, records, run unlocks, Daily Spire and scored milestones; Field Guide discoveries and bond points still update.
- **Milestones & profile titles** — local goals such as catching wildkin, winning with every starter, Oath III, all challenges, Summit 2, and large decks or parties. Unlocking a milestone grants a cosmetic profile title only, chosen in the Field Guide and shown on the title screen. Titles never add gameplay power.
- **Warden's Oath** — 10 optional, stacking difficulty ranks unlocked one by one by winning runs, with separate records for each rank. Ranks I–V raise enemy health, rest costs, gold and Strength; ranks VI–X add new rules: fewer card choices, a starting Pact burden, smaller shop stock, an earlier Warden enrage, and a second Warden habit.
- **Endless Summit** — after you defeat the Warden, keep climbing into new, harder maps with the same party, deck, held items, and gold. Summit legs use seed-based alternate elite and Warden move sets, and each cleared leg offers a pick-one Summit boon (heal, max HP, gold, card upgrades, or a held item). Floors, catches, items, and Warden wins keep adding to the score, and your best Summit floor is saved.
- **Field Guide** — a journal of all 25 wildkin (unseen, seen, caught, or faced) with bond progress for catchable species and evolved looks. Every species page shows **Where to find** it (wild stops, its Wildkin encounter floors, or the starter, trainer elite or Warden route). Faced trainer elites and Wardens unlock **Battle notes**: their battle habit, weak and strong elements, base moves (with a note that numbers rise on higher floors and Summit legs), the Warden's enrage line (65% at Oath IX), and a Summit move-set note. A **Bonds** tab lists all 16 catchable species in one place with level, progress bar and points left to the next unlock. Cards and Held items tabs cover all 75 cards and 29 held items (24 base plus the 5 forged items) with seen, owned, and unknown states, full text, and upgrade previews. A Milestones tab tracks goals and profile titles. It also keeps per-starter and per-Oath records, best results by seed, a 30-run climb log with Replay, Copy and Assisted/Daily archive/Practice tags, Daily streak and a 14-day calendar, and Oath progress.
- **3 saved climb slots** — a new run starts in a free slot. Switch between saved climbs or abandon one from the title screen; when all slots are full, choose which climb to replace. Active Oath and Daily Spire badges appear in the run header and menu, with the active rules listed in the menu.
- **Back up and restore** — copy or download a save code (records, unlocks, and all saved climbs) and restore it in another browser or device. Wildkin also keeps the last 3 automatic local backups and offers **Restore previous save** in Back up & restore.
- **Meta progression**: best score, expeditions won, deepest floor, total wildkin caught, and a fourth starter (Voltfin) unlocked by defeating the boss.
- **Autosave and safer saves** — saves after every action through `localStorage`, plus saved-climb cards on the title screen and 3 rolling automatic backups. Wildkin requests persistent storage after you start or continue a climb, warns when saving is unavailable, and warns when the game is open in another tab. Saves from versions 1–6 upgrade in place.
- **Original art and sound** — inline SVG art for wildkin, cards, items, and icons; synthesized sound effects with the Web Audio API (no audio files) and a mute toggle.
- **Easier install** — an **Install** button on the title screen opens the browser install prompt when available, or shows step-by-step instructions for iPhone/iPad (Share → Add to Home Screen), Android, and desktop. The web app manifest, icons, and service worker precache every built asset for offline play. When a new version is ready, an **Update now** toast offers a reload that keeps every saved climb.
- **Responsive** for portrait and landscape phones, tablets, and desktop, with keyboard shortcuts, hover/tap tooltips, and motion effects.

## How to play

1. **Pick a starter** on the title screen: Emberkit (Fire), Tidepaw (Water), or Mossling (Grass). Voltfin (Electric) unlocks after you defeat a Grove Warden.
2. **Optional setup.** Type a **seed** (1–7 letters or numbers) to replay a run, or press **Daily** for today's shared Daily Spire (fixed starter, Oath, and rule). If you have unlocked **Warden's Oath** ranks, pick a rank, and optionally pick a **Challenge** twist for a score bonus. At Bond Lv 2 for your starter, pick the alternate 9-card opening deck. Before a non-Daily climb you can also toggle **Assist mode** (unscored). Open **Full deck & cards** to read the starter's opening deck and signature cards, or open **Daily archive** to replay one of the last 7 UTC days as practice. New runs use a free climb slot (up to 3).
3. **Choose a glowing node** on the map. A glowing next stop shows a preview of the likely wildkin pool, elite or boss options, elements, and party weakness/resist warnings before you enter. Tap any future stop to preview its type and highlighted route from your available next stops. Every path crosses the gatekeeper elite on floor 7; it scales from a lower row, so it is a little softer than a full elite at that floor. Each path ends at the Warden on floor 13.
4. **Fight with cards.** You get 3 Energy per turn and draw 5 cards. Select a card to read it and see its real result preview, then play it to attack, guard, apply statuses, or call a switch card. In a wildkin pack, tap an enemy to target it; single-target cards and Capture hit the target, while cards like Scatter Spores hit all enemies. Open **Battle log** (or press `L`) to review the turn history; tap any damage line to see its damage breakdown.
5. **Watch enemy intent.** The bubble above each enemy shows its next move, plus the two moves after it, including damage, Block, and status effects. Trainer elites and Grove Wardens also show a battle habit chip under their name; tap or hover it to read the rule. At Oath X, a Warden shows a second habit chip.
6. **Catch wildkin.** When a wild enemy is below 30% HP (marked on its HP bar), a Capture Orb in your hand (or the Catch button) recruits it. In a pack, Capture catches the targeted wildkin and ends the battle. Press **Scout** to see its catch cards and party/reserve destination. Trainer partners and the Warden cannot be caught.
7. **Rest, shop, and explore.** Rest sites heal 30% max HP for the whole party or upgrade one card along one of its two paths. Shops sell held items and cards, can forge two owned base items into a forged item (once per run), and can remove one card from your deck (50 gold, once per shop, deck must keep at least 5 cards). Events offer choices with different rewards and risks; some choices open only when your party, held items, floor, or earlier choices match, and story choices can open later chapters. Rare landmarks offer a catch, a well bargain, or a card shrine. After a battle, a short victory screen pauses before the reward draft, where optional Spire Pacts may appear. Reward drafts favor cards that fit your party and always include at least one relevant choice. Gatekeeper and Warden wins also offer a pick-one choice of three held items. Gold-cost options stay visible but locked until you have enough gold.
8. **Beat the Warden.** Defeating the Grove Warden completes the base climb, unlocks Voltfin, and records your score. Your first win also unlocks Warden's Oath rank I. On the result screen, **Keep climbing** starts a harder Summit map with the same party, deck, held items, gold, and current HP. The run ends at your first defeat.

### Key rules

- **Block** absorbs damage and resets at the start of your next turn. Enemy Block resets at the start of the enemy's turn.
- **Burn** deals damage equal to its stack at the end of that monster's turn (it ignores Block), then drops by 1.
- **Weak** makes a monster deal 25% less attack damage; it drops by 1 at the end of its turn.
- **Vulnerable** makes a monster take 50% more attack damage; it drops by 1 at the end of its turn.
- **Type-match moves** — a damaging card that matches the active wildkin's own element deals 1.25× damage; a card of another element deals 0.8×; neutral cards are unchanged.
- **Strength** adds +1 damage to every attack hit for the rest of the battle.
- **Switching** to the next living wildkin costs 1 Energy. Switch cards do it for free. A fainted active wildkin is replaced for free.
- **Pack fights** — some wild stops hold two wildkin. Tap an enemy to target it; single-target cards and Capture hit the target, while Scatter Spores hits all. Every living enemy acts each enemy turn, and the battle ends when all are defeated.
- **Energy** refills to 3 at the start of each turn.

### Seeds and the Daily Spire

- A seed is a base-36 code of 1–7 letters or digits (0–9, A–Z), such as `TEST` or `WILDKIN`. Every valid code maps to one seed number.
- Leave the seed field empty for a random seed. The field accepts only letters and digits and shows them in uppercase.
- The same seed and the same actions always produce the same run: map, encounters, shops, events, rewards, and card draws. This includes card draw piles and enemy move order.
- **Daily** starts the real Daily Spire for the current UTC date. The seed, starter, Oath, and one rotating rule from nine (extra gold, extra rest healing, tougher enemies, starting Block, cheaper shops, an extra turn-1 draw, starting Strength, extra card choices, or stronger Burn) are fixed for everyone that day. Each date also sets a local Daily goal: reach floor 8, 10 or 12, or defeat the Warden. The title screen and Field Guide show the goal and whether it is met. Your first attempt is scored and recorded; later attempts are practice runs that do not change records. Press Daily again to leave Daily mode. The latest 60 scored days are kept. The title screen shows today's setup, your attempts, and your streak; the Field Guide shows Daily history, a 14-day UTC calendar, and recent results.
- The result screen has a **Copy result** button that copies a short summary plus a play link:

  ```text
  Wildkin — WIN with Emberkit · 1,240 pts · Seed ABC123
  Play: https://wildkin-d17iwz-preview.freebuff.site
  ```

  A run that ends in the Summit names the leg instead: `Summit 1 · Floor 16` for a loss on floor 16, or `Summit 1 WIN` for clearing a Summit leg. Oath runs add `(Oath II)` after the starter name, and Daily runs add `· Daily 2026-12-27`.
- It also has a **Replay this seed** button that starts the same starter, seed, and Oath rank again from floor 1.

### Daily archive

Today's Daily Spire stays scored on your first attempt. Open **Daily archive · last 7 days** on the title screen to replay any of the last 7 completed UTC days as unscored practice. Each row shows that date's fixed starter, Oath, rule and whether you played it.

- An archive replay uses that date's exact fixed seed, starter, Oath and rule, and always uses the Classic starter deck.
- Archive runs are practice: they never add a Daily attempt, never change today's scored chance, and never change streaks, Daily results, best scores, records, run unlocks or scored milestones. Field Guide discoveries and bond points still update.
- If all 3 climb slots are full, the archive asks before replacing the selected climb. The finished archive run appears in the Field Guide climb log with a **Daily archive** tag.

### Branching upgrades, story events, pacts, landmarks & forging

- **Branching card upgrades.** Every card has two upgrade paths. Path A is the classic upgrade; Path B is a distinct alternative with its own label, summary, text, and sometimes Energy cost. Rest sites show both results side by side before you choose. Cards upgraded along the alternative path are marked in your deck and battle piles, and automatic upgrades (events, requests, boons, pact rewards) use the classic path.
- **Multi-step story events.** 13 story events form five chains of two or three chapters. Choosing the right option opens a lead to the next chapter. While a lead is active, the map and run menu name it, and the next eligible unseen event stop is chosen from active leads before species encounters, new story starters, or standard events. Choosing another option ends that lead. Inactive later chapters never appear.
- **Spire Pacts.** After battle 2 and every third battle after it (2, 5, 8, 11, ...), while fewer than 6 pacts are active, up to two pacts are offered on the reward screen. A pact adds one lasting burden for the rest of the climb and pays its reward immediately. Accept one or decline both; leaving the reward screen with an open offer counts as declining. Active burdens stack and are listed on the HUD and in the run menu.
- **Rare landmarks.** Every map has two landmark stops of different kinds (Wildkin Nest, Star Well, Card Shrine) on separate middle floors, replacing wild cells. Landmarks resolve in place and then return to the map. A Wildkin Nest catches one of three offered wildkin (joining party or reserve with four signature cards), grants +2 bond with each party species, or gives 32 gold. A Star Well takes 30 gold for +6 max HP (and heals 6) to each party member, takes 15% of the active wildkin’s max HP for +8 max HP (and heals 8) to each, or heals 10% max HP for free. A Card Shrine duplicates a chosen card with its upgrade, or transforms it into a random card of the same rarity (starter/special cards fall back to a reward card).
- **Held-item forging.** Five recipes fuse two owned base items at a shop, once per run: Cinder Charm + Slow Ember → Cinder Crown; Tide Locket + Dewdrop Moss → Tidal Bloom; Moss Clasp + Ironbark Buckler → Ironbark Heart; Storm Coil + First Spark Battery → Storm Lantern; Hearthleaf Tea + Heartwood Core → Hearth Pearl. Forged items keep both effects at stronger values and never appear in random shops or rewards. Empty Paws disables forging. Hearth Pearl grants +14 max HP and heals 14 HP when forged.
- **Win screen.** Defeating or catching an enemy stops on a short victory screen with the foe, turn count, cards played, party standing and gold earned. Press **Gather spoils** (or Enter/Space) to open the reward draft. The fight and reward state are saved during this pause.

### Events and wildkin encounters

There are 30 events in the Spire: 5 standard mystery events, 12 species encounters and 13 story events. Every event keeps at least two unconditional options, so you can always make a choice.

- **Standard events react to your run.** Extra options appear when you meet their condition:
  - **Party species or element** — bring Sparkit to the Lost Satchel, let a water wildkin listen at the Whispering Spring (upgrade one water card), let a grass wildkin weave a wreath at the Mossy Shrine (+8 max HP to each party member), or train beside the fire with a fire wildkin at the Ember Campfire (upgrade one fire card). Element card upgrades grant 20 gold instead when every matching card is already upgraded.
  - **Held items** — the Tide Locket, Field Notes, and Hearthleaf Tea each open a new option at one event.
  - **Floor** — the Wandering Merchant's rare scroll appears from floor 7.
  - **Earlier choices** — sparing the bramble at the Lost Satchel adds an option at the Mossy Shrine, and praying at the Mossy Shrine adds an option at the Wandering Merchant.

  Gold-cost options stay visible but locked until you have enough gold.
- **Species encounters.** Each recruitable wild species has one signature encounter, tied to its home floors: Cindercub, Bubblefin, Thistleback, and Sparkit on floors 2–6; Pyrelash, Coralisk, Bloommoth, and Zaprook on floors 6–11. An encounter is offered only while that species is in your party or reserve. Unseen eligible species encounters come after active story leads and before unseen story starters and standard events.
- Each species encounter has a training option that upgrades one un-upgraded signature card of that species. If all of its signature cards are already upgraded, you gain 25 gold instead. Other options heal the party, raise max HP, grant gold, or trade a little HP for gold.

Species encounters are marked **Wildkin Encounter** on the event screen and show the species portrait. Story events show a story banner with the chain title and step number, and active leads appear on the map. Event priority at a stop is: active story lead, unseen species encounter, unseen story starter, unseen standard event, then a repeat of a standalone event. Events you have already seen can repeat only after no unseen eligible event remains. Story events are one-time chapters and never repeat.

### Warden's Oath

Warden's Oath is an optional harder climb. Rules stack: Oath III applies ranks I, II, and III, and Oath X applies all ten ranks. The first five ranks raise stats and costs; ranks VI–X add new rules. The Oath rank does not change the score formula.

| Rank | Rule | Effect |
| --- | --- | --- |
| I | Thick Hide | All enemies have 10% more max HP. |
| II | Thin Air | Rest sites heal 20% max HP instead of 30%. |
| III | Warden's Ferment | Trainer elites and the Warden start each battle with +1 Strength. |
| IV | Sparse Coin | Battle gold rewards are 25% lower. |
| V | Crown of Thorns | The Warden has 25% more max HP and starts each battle with +2 Strength. |
| VI | Lean Pickings | Card rewards offer 2 choices instead of 3. |
| VII | Old Debts | Start each climb with one random Spire Pact burden (no reward). |
| VIII | Sparse Shelves | Shops stock 2 held items and 1 card instead of 3 and 2. |
| IX | Quick Wrath | The Warden enrages at 65% HP instead of 50%. |
| X | Twin Crowns | The Warden also has one elite habit (shown in battle). |

- Winning a run at Oath rank 0 (No Oath) unlocks Oath I. Winning at rank I unlocks rank II, and so on up to rank X.
- Pick any unlocked rank on the title screen before you start a run. Locked ranks show a lock icon.
- Each Oath rank keeps its own record table in the Field Guide: runs, wins, best score, and best floor. The result screen shows your best score at the Oath rank you played.

### Endless Summit

After you defeat a Grove Warden, the result screen offers **Keep climbing · Summit 1**. You keep the same run, party, deck, held items, gold, and current HP. A new 13-floor map is generated for the Summit leg from the seed and leg number, so the same seed always gives the same Summit. Enemies keep scaling past the base Spire, and Oath rules still apply.

- **Floors continue past 13.** Results, records, and share text count Summit floors from 14 onward: floor 14 is the first floor of Summit 1 and floor 26 is its Warden. The in-run HUD names the Summit leg and its local floor on the 13-floor map. Each cleared Summit leg adds another Warden to your score (+300 each). Floors, battles, catches, held items, and gold all count for the whole run.
- **Alternate move sets and Summit boons.** On Summit legs, elites and the Warden use a seed-based alternate move pattern. After you clear a Summit leg, pick one of three Summit boons before continuing: heal the party, gain max HP, gain gold, upgrade cards, or gain a held item.
- **The run ends at your first defeat in the Summit.** You can also stop after clearing a Summit leg and return to the title screen; that leg is already recorded. Clearing a leg offers **Keep climbing** again for the next Summit leg, with the same party, deck, items, gold, and current HP.
- **One run in the records.** A Summit continuation updates the original climb-log entry and best records instead of adding a new run or win. Runs played, runs won, and per-starter and per-Oath run and win counts count the base run once. Best score, deepest floor, best floor records, best-by-seed, and the Daily result (when higher) update with the Summit result.
- **Records and unlocks.** The Field Guide shows your **best Summit floor**. Voltfin and the next Warden's Oath rank still unlock only on a base Spire win.
- **Abandoning in the Summit** ends the active climb, but your base victory (and any cleared Summit leg already recorded) stays saved. The unfinished Summit leg is not scored.

### Bond gains, requests, loadouts, assists, tips & milestones

- **Bond gains** — during a run, bond points earned from plays, wins and requests accumulate per catchable species. The reward screen shows each species' new points (`+N bond`), its progress toward the next level using your saved total, and banners for any bond level reached. Level 2 (**Bonded**, 8 points) makes that species' signature cards start upgraded in future runs and unlocks its starter's alternate 9-card opening deck; level 3 (**Ascended**, 15 points) unlocks the evolved look.
- **Wildkin requests** — each recruitable species has one small battle request. A request for a species in your party or reserve is shown in battle (progress resets each battle) and on the reward screen. Win after meeting its goal to claim bond points, gold, or one upgrade for that species' signature card (20 gold if none is left to upgrade). Completed requests and the last result show on the reward screen.
- **Alternate starter loadouts** — Emberkit **Twin Flame**, Tidepaw **River Dance**, Mossling **Thorn Guard** and Voltfin **Storm Relay** are 9-card decks with different play styles. They unlock at Bond Lv 2 for that starter and are picked in the title screen loadout box. Daily Spire and Wild Card force Classic.
- **Assist mode** — title-screen toggles for **More party health** (+25% max and current HP for starters and new recruits) and **Weaker enemies** (enemy attacks deal 25% less damage, reflected in intent and battle log). Any active assist marks the run **Assisted** in the HUD, menu and result, and makes it unscored: it adds no best score, seed, Daily, Oath, starter or challenge record, unlocks, new Oath rank or scored milestones. Field Guide discoveries and bond points still update. Daily Spire cannot use assists.
- **First-time tips** — short contextual tips appear once for Burn, Weak, Vulnerable, switching, shops, elite rewards, Summit boons and bond upgrades. **Got it** dismisses the current tip; **Turn off tips** disables all tips, and Settings has a **Helpful tips** switch to turn them back on.
- **Battle log** — each battle keeps a capped log of plays, enemy moves, damage, Block, healing, statuses, faints and turn starts. Open it from the dock, with `L`, or by tapping a log entry's damage line to see the full math.

### Milestones & profile titles

The Field Guide's **Milestones** tab has 12 local goals: First Friend (catch a wild wildkin), Crown Breaker (defeat the Warden in a scored climb), Four of a Kind (win with all 4 starters), Kindred Spirits (catch every wild wildkin), Oathkeeper (win at Oath III+), Trial Master (win all 4 challenges), Above the Crown (clear Summit 2), Treasure Hunter (finish with 5+ held items), Full House (finish with 3 party wildkin), Pathfinder (finish on 10 seeds), Daily Habit (3 scored Daily results) and Deck Fashioner (finish with 25+ cards).

Unlocking a milestone grants a cosmetic profile title only, never gameplay power. The first unlocked title is equipped automatically; pick another with **Show title** or clear it in the tab. The chosen title shows as a badge on the title screen. Assisted, Daily archive and practice runs are ignored for scored milestones.

### Field Guide

Open the **Field Guide** from the title screen to see:

- **Wildkin tab** — every starter (always known), wild wildkin (unknown, seen, or caught), trainer elites, and the Grove Warden. Unknown entries show a silhouette and a hint; known entries show art, flavor, element, and signature cards. Encountering a species records it as seen, and catching it records it as caught, even during an active run.
- **Milestones tab** — every local milestone with its goal, progress bar, unlock date and cosmetic profile title. Unlocked titles can be shown or cleared here; the chosen title appears on the title screen. Titles give no gameplay power, and assisted, archive and practice runs do not count toward scored milestones.
- **Records tab** — overall records (best score, runs won and played, deepest floor, best Summit floor, total caught, highest Oath unlocked, current Daily streak); Oath rules and a **Records by Oath rank** table for No Oath and ranks I–X (runs, wins, best score, best floor); **starter records**; **Best by seed** (top 10 seeds by score; up to 100 recent seeds are kept, each with its best result); the **Climb log** (last 30 finished runs, newest first, with Replay and Copy buttons); and **Daily Spire** (current and best streak, days played and Warden wins, a 14-day UTC calendar, and recent results).

**Climb log rows** show the starter, outcome (Victory, Floor N, Summit N · Floor N, or Summit N cleared), score, seed code, Oath rank, Daily date, and finish date, plus **Assisted**, **Daily archive** or **Practice** tags for unscored runs. **Replay** starts the same starter, seed, and Oath rank as a normal seeded climb (Daily rows do not keep the Daily flag or change a Daily result); if a climb is active, the game asks before replacing it. **Copy** copies the same summary and play link as the result screen, including **Assisted** or Daily practice markers when they apply. A Summit continuation updates the same row, and abandoned runs are not added.

### Back up and restore

Saves live only in the browser that plays the game. Open **Back up & restore** from the title screen (database icon) or the in-run menu:

- **Automatic backups** — Wildkin keeps the last 3 local backups in `wildkin.backups.v1`. It saves automatically while you play (throttled) and takes a forced snapshot before you replace or abandon a climb, import a save, or restore a backup. Each row shows the reason, time, saved-climb count, best score and active climb. Press **Restore previous save**, then **Replace & restore** to roll back; your current saves are snapshotted first.
- **Back up** — copy the save code or download `wildkin-save-YYYY-MM-DD.json`. The code holds your records (including the climb log, best-by-seed, milestones and per-Oath records), unlocks, and active climbs.
- **Restore** — paste a code or load a backup file, then confirm. Restoring replaces the records and saved climbs on that device. A restored active climb appears as **Continue** on the title screen.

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

Options: `<runs>` (default 200), `--oath=0..10`, `--starters=base|all|id,id`, `--profile=balanced|cautious|greedy` (default `balanced`), `--seed=N` (base seed, default 1000), `--verbose`.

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

- **Unit tests** (`npm test`, Vitest): seed codes (including 7-character codes such as `WILDKIN`) and Daily seeds, share text with the play link and Summit outcomes, Oath rules, seeded map layout, landmarks and reachability across 120+ seeds, combat math and enemy scaling, seeded run determinism, Field Guide merging, run finalization, reached-floor records and unlocks, climb log and per-Oath and best-by-seed records, Daily streak and calendar helpers, Summit floors, scoring, continuation records, reactive event options, species encounters and story events, branching card upgrades, Spire Pacts, held-item forging, landmark engine flow, victory-then-reward flow, game data integrity, bond gains and level-ups, Wildkin requests, alternate loadouts, assist mode and unscored finalization, battle-log damage math, milestones, Daily archive, node previews, tips, save migration from versions 1–6 to 7, meta normalization, rolling automatic backups, export/import validation (including unknown species, cards, relics, nodes, events, and event options, plus Summit battle floors), elite and Warden battle habits (all 9 triggers, once-per-turn resets, Stonehide preview parity, faint handling), Climb report run stats and save cleanup, deck check analysis, multi-enemy wild packs and targeting, gatekeeper layout and rewards, party-weighted card rewards, pick-one held item rewards, rule-changing held items, synergy cards (status triggers, switch bonus, Burn detonation and doubling, all-enemy hits), Oath ranks I–X, Daily rules and goals, defeat recap, and Field Guide info (where to find, bond roadmap, battle notes).
- **Browser smoke tests** (`npm run test:e2e`, Playwright, Chromium): the production build on port 4174, with tests in `e2e/smoke.spec.ts`, `e2e/features.spec.ts`, `e2e/upgrades.spec.ts`, `e2e/followup-*.spec.ts` and `e2e/phone-layout.spec.ts`. Tests cover title controls, custom seed run, battle progress surviving a reload, same-seed map replay, Daily seed, Field Guide, Oath picker, backup export/restore, Climb log, the base-win **Keep climbing** flow, reactive events, title layout, PWA update toast, and the follow-up features: bond gains, Wildkin requests, battle log math, node previews, first-time tips, alternate loadouts, assists, Daily archive, milestones, Field Guide milestone titles and automatic backup restore. They also fail on any uncaught page error.
- **Phone layout checks** (`e2e/phone-layout.spec.ts`): runs inside the browser suite at 390×844 and 432×693. It opens the title screen, a wild battle (before and after selecting the top hand card), a Grove Warden battle with its habit chip closed and open, and the Field Guide (Wildkin and Bonds tabs), and fails on sideways page overflow or when any hand card overlaps the action dock or End turn button. Local runs also save screenshots to `qa/phone-layout/` for review; CI skips the screenshots.
- **CI** (`.github/workflows/ci.yml`): runs on every push to `main` and every pull request with Node 24: `npm ci`, `npm run typecheck`, `npm test`, `npm run simulate:check` (balance baseline check), `npm run build`, and `npx playwright install --with-deps chromium`, then `npm run test:e2e`. CI uploads no artifacts.

## Offline play and install

The service worker is registered only in production builds.

```bash
npm run build
npm run preview
```

1. Open the preview URL (or any HTTPS/static host serving `dist/`, such as the Freebuff Sites URL at the top of this README).
2. Reload once so the generated `/sw.js` installs and precaches the app shell (HTML, CSS, JS, fonts, icons, manifest, and share image).
3. Press **Install** on the title screen. When the browser offers a native install prompt, Wildkin opens it. Otherwise the install panel shows the steps: on **iPhone/iPad Safari**, tap **Share → Add to Home Screen → Add**; on **Android Chrome**, open the menu and tap **Install app** or **Add to Home screen**; on **desktop Chrome/Edge**, use the install icon in the address bar or the browser menu.
4. After the first load, the app starts and plays with no network connection. Active runs and records stay in `localStorage`.
5. Wildkin asks the browser for **persistent storage** after you start or continue a climb. If saving is unavailable, a warning says progress will be lost when the tab closes. If Wildkin is open in another tab, a warning notes that progress may overwrite the other tab's save.

On some phones, an installed app can use separate storage from the browser. Use **Back up & restore** to move records and an active run from one to the other.

How the offline setup works:

- `vite.config.ts` contains a small `offlinePrecachePlugin` that runs after the build, scans every emitted file in `dist/`, and writes `dist/sw.js` from `public/sw.template.js` with a complete precache manifest and a content-hash cache version.
- The service worker serves navigations from the cached `index.html`, serves same-origin assets from Cache Storage, and refreshes old caches when a new version activates.
- Open pages check for a new service worker when the tab regains focus or returns to the foreground, when the device reconnects, and every 30 minutes. When a newer worker takes control, Wildkin shows an **Update now** toast. Selecting it reloads into the new build and keeps all saved climbs in `localStorage`. First installs do not show the toast.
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
│   ├── features.spec.ts           # Climb log, Summit, event, and title layout tests
│   ├── upgrades.spec.ts           # Daily, challenges, bonds, Oath, Summit and events
│   ├── followup-*.spec.ts         # Follow-up feature tests (battle/reward, title/result, map/tips, guide/backup)
│   └── phone-layout.spec.ts       # Phone layout checks and screenshots at 390×844 and 432×693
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

- Save data version: `SAVE_VERSION = 7`. The `localStorage` key names for meta, legacy run data, and individual run fields stay compatible, so older saves are found and upgraded in place.
- `localStorage` keys:
  - `wildkin.runs.v1` — JSON array of up to 3 active climbs in slot order. Each run includes `oath`, `isDaily`, `dailyDate`, `dailyArchive`, `starterLoadout`, `assists`, `requests`, `pacts`, `forgedRelics`, `forgeUsed`, `landmarkVisit`, `recentBondGains`, `bondLevelUps`, `summitLeg`, `eventChoices`, `rngState`, `seenSpecies`, `caughtSpecies`, and optional `stats` (Climb report totals: damage dealt, cards played, damage per card, bond earned, damage taken, biggest hit taken). Reward screens with an item choice store `relicChoices`, `relicChoiceMade` and `chosenRelicId`. Battle state includes `enemies` (1–3 enemies) and `targetIndex`, `log` (capped battle log with damage math), `foeTurn` (per-turn counters for an elite or Warden habit) and `turnFlags` (per-turn card, Skill and switch counters for relic and card rules); a Warden at Oath X also stores `extraTraitSpeciesId`. Saves with the old single `enemy` field upgrade on load. Finished runs and abandoned slots are removed.
  - `wildkin.active-run.v1` — id of the climb last open, so reloading returns to it when it is still active.
  - `wildkin.run.v1` — legacy single-run key, kept as a mirror of the active climb (or the first climb) for older tools and saves. A legacy save here loads as the first climb when `wildkin.runs.v1` is absent.
  - `wildkin.meta.v1` — unlocked starters, overall records, `seenSpecies`, `caughtSpecies`, `scoredCaughtSpecies` (catches from scored runs; drives catch milestones, falling back to `caughtSpecies` for older saves), `starterRecords`, `oathRecords` (best records keyed by Oath rank `"0"`–`"10"`), `oathUnlocked`, `seedRecords` (best result per seed; up to 100 recent seeds), `runHistory` (climb log; last 30 finished runs, newest first, including optional `assisted`, `dailyArchive`, `deckSize` and `partySize`), `bestSummitFloor`, `dailyResults` (UTC date keys; latest 60 days), last starter, mute flag, `settings` (battle speed, large text, reduced motion, volume, `tipsEnabled`), `tutorialDone`, `bonds` (bond points per catchable species), `seenCards`, `seenRelics`, `seenTips`, `milestones` (unlock timestamps by milestone id), `equippedMilestone` (chosen profile title), and `dailyAttempts`.
  - `wildkin.backups.v1` — the last 3 rolling automatic backups (payload plus id, time, reason and active climb id), valid for **Restore previous save**.
  - `wildkin.muted` — sound mute preference.
- Saved climbs resume exactly where you left off, including mid-battle turns and active Summit legs. Finished runs are recorded as they end, then removed from the active save; choosing **Keep climbing** makes the run active again. A run's optional `stats` field holds its Climb report totals; older saves stay valid without it, and damaged stats are cleaned or dropped on load.
- **Save upgrades:** a version 1 run upgrades to version 2 (Oath 0, daily flag, deterministic RNG state seeded from the run seed, and Field Guide species lists built from the party, reserve, and current enemy), then to version 3 (Summit leg 0 and empty event choices), version 4 (multi-climb save format), version 5 (challenge, Daily rule and practice flag, bond snapshot, Summit boons, and codex lists), version 6 (Daily archive, loadout, assists, Wildkin requests, visible bond gains, claimed milestones, battle log and assist multiplier), and version 7 (Spire Pacts, forged held items, rare landmarks, branching card upgrade paths and the victory phase). Older single runs and meta data are upgraded in place without losing records. Every part of a run (party, deck, relics, map, path, battle, reward, shop, event, Summit leg, and event choices) is checked against the game data when it loads or imports: unknown species, cards, items, nodes, events, or event options, invalid Summit values, and out-of-range battle floors are rejected instead of crashing the app, and current saves stay untouched. Malformed meta entries are sanitized, deduplicated, and capped when meta loads or is imported.
- **Determinism:** every run starts from a seed. All run and battle randomness (map layout, Summit maps from the seed and leg number, encounters, events, shops, rewards, card draw order, initial draw, and reshuffles) uses a seeded generator whose state is stored in `rngState` and saved with the run. Event choices are stored in `eventChoices` so later events can react to them. Reloading a saved battle replays the same draw pile and card order.
- **Backup format:** `{ "format": "wildkin-save", "version": 7, "exportedAt": "...", "meta": {...}, "run": {...} | null, "runs": [{...}] }`. `runs` holds all active climbs in slot order (up to 3); `run` mirrors the first climb for older readers. The importer accepts versions 1–7, upgrades older runs, reads legacy single-run backups without `runs`, normalizes meta records, and drops finished runs. Too many, duplicate, or damaged climbs are rejected with a readable error, and current saves stay untouched.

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
