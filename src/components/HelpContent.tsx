import { ElementIcon } from '../art/ElementIcon';
import { MonsterArt } from '../art/MonsterArt';
import { OATH_RULES, oathRoman } from '../game/oath';
import { ELEMENT_INFO, ELEMENT_ORDER, STRONG_AGAINST, getWeaknesses } from '../game/rules';
import { KEYWORD_TIPS } from './KeywordText';

const TYPE_ROWS = ELEMENT_ORDER.flatMap((attacker) =>
  STRONG_AGAINST[attacker].map((defender) => ({ attacker, defender })),
);
const WEAKNESS_LINE = ELEMENT_ORDER.map(
  (element) =>
    `${ELEMENT_INFO[element].label} is weak to ${getWeaknesses(element)
      .map((weak) => ELEMENT_INFO[weak].label)
      .join(' and ')}`,
).join('; ');

const KEY_ROWS = ['Block', 'Burn', 'Weak', 'Vulnerable', 'Strength', 'Exhaust'] as const;

/** Complete rules reference, shown on the title screen and from the in-run menu. */
export function HelpContent() {
  return (
    <div className="help-content">
      <section className="help-section">
        <h3>The climb</h3>
        <p>
          Guide your party up the <strong>Verdant Spire</strong>, a branching path of 13 floors, to face one of three{' '}
          <strong>Grove Wardens</strong> at the crown: Gloomstag, Terravore, or Rimefang. Pick a path at each fork: wild
          battles, trainer elites, rest sites, wandering shops, events and rare landmarks all wait along the way. Every
          path crosses a gatekeeper elite on floor 7, and some wild stops hold packs of two wildkin. Defeat the Warden to
          complete the base climb, then keep climbing into the Summit.
        </p>
        <p>
          Your climbs save after every action. You can keep up to <strong>3 saved climbs</strong> at once. A new run
          starts in a free slot; when all 3 slots are full, the title screen asks which selected climb to replace. Close
          the app and continue any saved climb from the title screen, even offline.
        </p>
        <p className="help-note">
          When a new version is ready, an           <strong>Update now</strong> notice appears at the bottom of the screen. Reloading
          loads the new version and keeps your saved climbs. Press <strong>Install</strong> on the title screen to install
          the app, or open it for iPhone and iPad steps: in Safari tap Share → Add to Home Screen → Add. Wildkin asks the
          browser for persistent storage after you start or continue a climb, and warns you if saving is unavailable or
          Wildkin is open in another tab.
        </p>
      </section>

      <section className="help-section">
        <h3>Your turn</h3>
        <div className="help-grid">
          <div className="help-card">
            <strong>3 Energy, 5 cards</strong>
            <p>Each turn you draw 5 cards and refill to 3 Energy. Cards cost Energy. Unplayed cards are discarded at end of turn.</p>
          </div>
          <div className="help-card">
            <strong>Telegraphed intents & previews</strong>
            <p>Each enemy shows its next move plus the two moves after it. Select a card to see its real result: damage per hit and total, type and status modifiers, Block, heal, and a Lethal tag when it kills. Next to the intents and End turn you also see total incoming damage from all living enemies after your Block and statuses, the HP you will have left, and a Lethal warning when the hit would faint you.</p>
          </div>
          <div className="help-card">
            <strong>Battle log & damage math</strong>
            <p>Press <strong>Battle log</strong> or <strong>L</strong> in battle for a newest-first history of card plays, enemy moves, Block, healing and statuses. Tap a damage line to see how it was worked out: base damage, Strength, Weak, Vulnerable, type matchup, hits, Block absorbed, and HP lost.</p>
          </div>
          <div className="help-card">
            <strong>Reshuffle, piles & exhaust</strong>
            <p>When your draw pile runs out, your discard pile is shuffled back in. Exhaust cards leave the fight after one use. Open any pile to see grouped copies and upgrades; the draw pile never shows draw order.</p>
          </div>
          <div className="help-card">
            <strong>Fainting</strong>
            <p>If the active wildkin faints, the next conscious party member steps in for free. If nobody is left, the run ends.</p>
          </div>
          <div className="help-card">
            <strong>Targeting &amp; packs</strong>
            <p>Some wild stops hold a pack of two wildkin (the second has 55% HP). Tap an enemy to target it. Single-target cards and Capture hit the target; Scatter Spores and other all-enemy cards hit every living enemy. Every living enemy acts each enemy turn, and the battle ends when all are defeated.</p>
          </div>
          <div className="help-card">
            <strong>Elite &amp; Warden habits</strong>
            <p>Every trainer elite and Grove Warden has one battle habit, shown in a chip under its name in battle. Tap or hover the chip to read the rule. For example, Magmaw gains Strength when you play Fire cards, Cairnox takes 2 less damage from each attack hit, and Terravore deals 3 damage to your active wildkin every third card you play each turn. Wardens enrage at 50% HP (65% at Oath IX). At Oath X, the Warden also has one elite habit. After you face one, its Field Guide page lists the habit, weak element and moves.</p>
          </div>
        </div>
      </section>

      <section className="help-section">
        <h3>First-run tutorial &amp; comfort settings</h3>
        <div className="help-grid">
          <div className="help-card">
            <strong>Skippable tutorial</strong>
            <p>Your first climb shows a short coach that covers the map, selecting and playing a card, reading enemy intent, ending the turn, and catching a wildkin below 30% HP. Use Next and Back to move through it, or Skip to hide it. Replay it any time from the title screen or the in-run menu.</p>
          </div>
          <div className="help-card">
            <strong>Battle speed</strong>
            <p>Open Settings from the title screen or run menu to pick Normal, Fast, or Instant. Fast halves enemy-turn and effect waits; Instant skips them.</p>
          </div>
          <div className="help-card">
            <strong>Larger text &amp; reduced motion</strong>
            <p>Settings can make text larger across the game and reduce motion, which turns off shakes, floating numbers, fireflies, and most animations.</p>
          </div>
          <div className="help-card">
            <strong>Volume</strong>
            <p>Use the Volume slider in Settings to set sound effects from 0% to 100%, or use the mute buttons on the title screen and run HUD.</p>
          </div>
          <div className="help-card">
            <strong>First-time tips</strong>
            <p>Short tips appear the first time a rule matters: Burn, Weak, Vulnerable, switching, shops, elite rewards, Summit boons and bond upgrades. Press <strong>Got it</strong> to dismiss a tip. Press <strong>Turn off tips</strong> in a tip, or switch off <strong>Helpful tips</strong> in Settings, to stop them all.</p>
          </div>
          <div className="help-card">
            <strong>Assist mode</strong>
            <p>Before a new climb, turn on <strong>More party health</strong> (+25% party max and current HP) or <strong>Weaker enemies</strong> (enemy attacks deal 25% less damage), or both. Assisted runs are marked <strong>Assisted</strong> and stay out of best scores, records, run unlocks, Daily Spire and scored milestones. Field Guide discoveries and bond points still update. Daily Spire cannot use assists.</p>
          </div>
        </div>
      </section>

      <section className="help-section">
        <h3>Elemental matchups</h3>
        <div className="type-chart" aria-label="Type chart">
          {TYPE_ROWS.map(({ attacker: a, defender: b }) => (
            <div className="type-chart__row" key={`${a}-${b}`}>
              <span className="type-chip" style={{ background: ELEMENT_INFO[a].soft }}>
                <ElementIcon element={a} /> {ELEMENT_INFO[a].label}
              </span>
              <span className="type-chart__arrow" aria-hidden="true">
                beats
              </span>
              <span className="type-chip" style={{ background: ELEMENT_INFO[b].soft }}>
                <ElementIcon element={b} /> {ELEMENT_INFO[b].label}
              </span>
              <span className="type-chart__mult">1.5×</span>
            </div>
          ))}
        </div>
        <p className="help-note">
          A card’s element is checked against the enemy’s element. <strong>Super effective</strong> hits deal 1.5× damage,
          and the reverse matchup is <strong>resisted</strong> for 0.75×. Everything else is neutral. Every element has a
          weakness: {WEAKNESS_LINE}. Enemy attacks follow the same chart against your active wildkin.
        </p>
        <p className="help-note">
          <strong>Type-match moves:</strong> when the active wildkin plays a damaging card that matches its own element,
          that hit deals 1.25× damage. A damaging card of another element deals 0.8×. Neutral cards are unchanged. For
          example, Cindercub (Fire) gets the bonus on Fire cards but hits softer with a Water card, while Tidepaw (Water)
          gets the bonus on that same Water card.
        </p>
      </section>

      <section className="help-section">
        <h3>Statuses</h3>
        <dl className="help-keywords">
          {KEY_ROWS.map((word) => (
            <div key={word}>
              <dt>{word}</dt>
              <dd>{KEYWORD_TIPS[word]}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="help-section">
        <h3>Catching & switching</h3>
        <div className="catch-demo">
          <div className="catch-demo__art">
            <MonsterArt monsterId="sparkit" />
          </div>
          <div>
            <p>
              When a <strong>wild</strong> enemy drops below <strong>30% HP</strong>, its Catch button lights up. The
              enemy HP bar marks that 30% catch line. Play a <strong>Capture Orb</strong> card or press <strong>Catch</strong>{' '}
              (1 Energy, needs a Capture Orb in hand) to recruit it. In a pack, Capture catches the targeted wildkin and ends
              the battle. Captured wildkin join your party if there is room, or
              wait in reserve, and their four signature cards are added to your deck. Press <strong>Scout</strong> or{' '}
              <strong>S</strong> in battle to see a wildkin’s catch cards and where it will join.
            </p>
            <p>
              Your party holds up to <strong>3 wildkin</strong>: one active and two on the bench. Swapping the active wildkin
              costs <strong>1 Energy</strong>. Switch cards like <strong>Tag Out</strong> do it for free and add
              their own bonus. Every party member keeps their own HP and battle statuses.
            </p>
            <p>
              Trainer elites and Grove Wardens cannot be caught. Each one has its own battle habit (shown in the chip under its
              name; tap or hover it to read the rule) and earns no bond. A Warden’s HP bar marks its enrage line: <strong>50%</strong> HP, or <strong>65%</strong> at Oath IX. At or below that line the Warden
              enrages once and gains <strong>+2 Strength</strong>. At Oath X, a Warden also has one elite habit.
            </p>
          </div>
        </div>
      </section>

      <section className="help-section">
        <h3>Battle controls &amp; review tools</h3>
        <div className="help-grid">
          <div className="help-card">
            <strong>Keyboard battle play</strong>
            <p>
              <strong>1–9</strong> select a card, <strong>P</strong> or <strong>Enter</strong> plays it, <strong>C</strong>{' '}
              catches, <strong>X</strong> swaps to the next living wildkin, <strong>D</strong>/<strong>F</strong>/<strong>H</strong>{' '}
              open the draw, discard, and exhaust piles, <strong>S</strong> scouts, <strong>L</strong> opens the battle log,{' '}
              <strong>E</strong> ends the turn, and <strong>K</strong> or <strong>?</strong> shows every key. <strong>Esc</strong>{' '}
              clears a selection or closes a dialog. Dialogs keep Tab focus inside and return focus when they close.
            </p>
          </div>
          <div className="help-card">
            <strong>Map preview &amp; route preview</strong>
            <p>
              Every stop on the map can be tapped. Pick a glowing next stop to preview it before entering: the likely
              wildkin pool for that floor range, elite options or the Warden, elements you may face, and warnings when
              your party is weak to or resists those elements. Pick a future stop to see its type and the highlighted
              shortest route from your available next stops to it. You still travel only from a glowing stop.
            </p>
          </div>
          <div className="help-card">
            <strong>Deck review &amp; deck check</strong>
            <p>
              Open your deck to group identical copies, filter by type, element, or upgraded state, and preview an
              upgrade before you spend it. The <strong>Deck check</strong> panel shows the energy curve, counts of
              Attacks, Skills, Powers, Block cards and upgrades, and short hints when the deck lacks Block, has no
              attacks, or leans on costly cards. The shop’s card removal list uses the same tools.
            </p>
          </div>
          <div className="help-card">
            <strong>Climb report</strong>
            <p>
              The result screen shows a <strong>Climb report</strong> for the climb: total damage dealt, cards played,
              the best card by total damage, wildkin caught, and bond points earned.               The report counts the whole climb,
              including Summit legs. Older saved climbs without these stats hide the report. Lost runs also show
              <strong>How the run ended</strong>: the enemy and floor, turns in the final battle, total damage taken,
              and the biggest hit.
            </p>
          </div>
          <div className="help-card">
            <strong>Card rewards &amp; held items</strong>
            <p>
              Battle card rewards favor your party and reserve, and every draft includes at least one relevant choice.
              Some held items change rules: Quickroot Knot and Echo Bell lower the first Skill or card cost each turn,
              Hollow Net lowers Capture Orb cost, Trailwhistle and Mending Moss reward switching, Kindling Stone and
              Hunter’s Lens boost Burn and status hits, War Paint starts each battle with Strength, and Wide Satchel adds
              a fourth card choice. Gatekeeper and Warden wins offer a pick-one choice of three held items (or leave it).
            </p>
          </div>
          <div className="help-card">
            <strong>Field Guide cards</strong>
            <p>
              Known wildkin in the Field Guide show their signature cards in full, with cost, full rules text, and
              keyword tips. On the title screen, open <strong>Full deck &amp; cards</strong> to read every starter card.
            </p>
          </div>
        </div>
      </section>

      <section className="help-section">
        <h3>Between battles</h3>
        <div className="help-grid">
          <div className="help-card">
            <strong>Rest sites &amp; branching upgrades</strong>
            <p>Heal 30% max HP for the whole party (revives fainted allies), or upgrade one card in your deck. Every card offers two upgrade paths: Classic and a distinct alternative with its own effect, text and sometimes cost. Both results are shown in full before you pick. Oath II lowers the heal to 20%.</p>
          </div>
          <div className="help-card">
            <strong>Shops &amp; held-item forging</strong>
            <p>Spend gold on held items, new cards, and a one-time card removal service. Once per run, you can also forge two owned base items into a stronger forged item (five recipes). Empty Paws disables held items and forging. The removal picker groups copies and supports the same filters and upgrade preview as your deck.</p>
          </div>
          <div className="help-card">
            <strong>Rare landmarks</strong>
            <p>Every map hides two different landmarks on middle floors. A <strong>Wildkin Nest</strong> lets you catch one of three wildkin, take +2 bond with each party species, or take gold. A <strong>Star Well</strong> trades gold or 15% active HP for party max HP, or heals the party for free. A <strong>Card Shrine</strong> duplicates a chosen card with its upgrade, or transforms it into a random card of the same rarity (starter and special cards become a random reward card).</p>
          </div>
          <div className="help-card">
            <strong>Victory screen &amp; Spire Pacts</strong>
            <p>Winning or catching a battle stops on a short victory screen. Press <strong>Gather spoils</strong> (or Enter/Space) to open the reward draft. After battles 2, 5, 8 and 11, two optional <strong>Spire Pacts</strong> may appear there. Accepting pays an immediate reward and adds a lasting burden for the rest of the climb; declining adds nothing. Leaving with an offer open counts as declining. Active burdens stack and show on the HUD and in the menu.</p>
          </div>
          <div className="help-card">
            <strong>Trainer elites &amp; gatekeeper</strong>
            <p>Tough single foes. Elite wins award extra gold, a held item, and a rarer card choice. Floor 7 is always a gatekeeper elite on every path; its win awards extra gold, rarer card choices, and a pick-one choice of three held items.</p>
          </div>
          <div className="help-card">
            <strong>Events &amp; story leads</strong>
            <p>Each choice has a real cost or reward. Some options open only for the right party, held item, floor, or earlier choice. Story events form chains: the right choice opens a lead to a later chapter, shown on the map and in the run menu. Active leads come first at event stops, then unseen species encounters, new story starters and standard events. Inactive later chapters never appear.</p>
          </div>
        </div>
      </section>

      <section className="help-section">
        <h3>Wildkin requests, loadouts &amp; milestones</h3>
        <div className="help-grid">
          <div className="help-card">
            <strong>Wildkin requests</strong>
            <p>A party species asks for a small battle task. Its current request shows in battle and on the reward screen. Progress resets at the start of each battle; win the battle after meeting the goal to earn bond points, gold, or an upgrade to that species’ signature card. The reward is paid on the reward screen.</p>
          </div>
          <div className="help-card">
            <strong>Alternate starter decks</strong>
            <p>Each starter has a second 9-card opening deck with a different play style. It unlocks at Bond Lv 2 (8 bond points) for that starter. Pick Classic or the alternate deck on the title screen before a new climb. Daily runs and Wild Card always use the Classic deck.</p>
          </div>
          <div className="help-card">
            <strong>Milestones &amp; titles</strong>
            <p>The Field Guide’s <strong>Milestones</strong> tab tracks local goals such as catching wildkin, winning with each starter, Oath III, challenges, Summit 2, and large decks or parties. An unlocked milestone grants a cosmetic profile title only, never gameplay power. Choose a title in the Milestones tab; it shows on the title screen.</p>
          </div>
          <div className="help-card">
            <strong>Unscored runs</strong>
            <p>Assisted runs, Daily archive replays and practice attempts stay out of best scores, scored records, run unlocks and scored milestones. Field Guide discoveries and bond points still update. The Field Guide climb log marks them with <strong>Assisted</strong>, <strong>Daily archive</strong> or <strong>Practice</strong> tags.</p>
          </div>
        </div>
      </section>

      <section className="help-section">
        <h3>Events &amp; wildkin encounters</h3>
        <p>
          Standard mystery events react to your run. Alongside the usual choices, extra options can appear when you
          own a wildkin of a certain species or element, hold a specific item, reach a later floor, or made a
          particular choice at an earlier event. Gold costs stay visible but locked until you can pay them. Five
          multi-step story chains add 13 linked events; a story banner on the event screen shows the chain title and step.
        </p>
        <p>
          Each recruitable wild species also has a signature encounter tied to its home floors: floors 2–6 for the
          early species and floors 6–11 for the late species. An encounter appears only while that wildkin is in
          your party or reserve. Its training option upgrades one of the species’ signature cards; if every
          signature card is already upgraded, you gain 25 gold instead.
        </p>
      </section>

      <section className="help-section">
        <h3>Seeds &amp; Daily Spire</h3>
        <p>
          Every run starts from a <strong>seed</strong>: a short code of 1–7 letters or numbers. The seed shapes the map,
          the wildkin you meet, your rewards and your draws, so the same seed and the same choices give the same climb.
        </p>
        <div className="help-grid">
          <div className="help-card">
            <strong>Enter a seed</strong>
            <p>Type a code in the Seed box on the title screen before you start. Leave the box empty for a random seed.</p>
          </div>
          <div className="help-card">
            <strong>Daily Spire</strong>
            <p>Press Daily for today’s shared climb. Every player gets the same seed, fixed starter, fixed Oath, and one rotating rule from nine for that UTC day (gold, rest healing, tougher enemies, starting Block, shop prices, turn-1 draw, starting Strength, card choices, or Burn). Each date also has a local Daily goal: reach floor 8, 10 or 12, or defeat the Warden. The title screen and Field Guide show the goal and whether it is met. Your first attempt of the day is scored; later attempts are practice runs that do not change records. Your current Daily streak shows on the Daily button.</p>
          </div>
          <div className="help-card">
            <strong>Replay &amp; share</strong>
            <p>The result screen shows the seed and has Copy result and Replay this seed buttons. Copy result copies a short summary with a play link; Summit runs show “Summit 1 · Floor 16” or “Summit 1 WIN”. Today’s best Daily Spire score shows on the title screen.</p>
          </div>
          <div className="help-card">
            <strong>Daily archive</strong>
            <p>Open <strong>Daily archive</strong> on the title screen to replay any of the last 7 completed UTC days as practice. Each date keeps its fixed seed, starter, Oath and rule. Archive runs are unscored practice: they never change Daily streaks, records, attempts or today’s scored try.</p>
          </div>
        </div>
      </section>

      <section className="help-section">
        <h3>Warden’s Oath</h3>
        <p>
          Your first win unlocks <strong>Warden’s Oath</strong>, a set of 10 optional harder ranks. Each rank adds one rule,
          and the rules stack: Oath III uses ranks I, II and III, and Oath X uses all ten. Ranks I–V raise stats and
          costs; ranks VI–X add new rules. Pick the rank in the Oath box on the title screen before you start a climb.
        </p>
        <ol className="help-oath-list">
          {OATH_RULES.map((rule) => (
            <li key={rule.rank}>
              <strong>
                Oath {oathRoman(rule.rank)} — {rule.name}.
              </strong>{' '}
              {rule.description}
            </li>
          ))}
        </ol>
        <p className="help-note">
          Each win at an Oath rank unlocks the next rank, up to Oath X. Your current Oath rank shows on the result screen
          and in the result text you copy. Each rank keeps its own runs, wins, best score and best floor in the Field
          Guide, and the result screen shows your best score at that Oath rank.
        </p>
      </section>

      <section className="help-section">
        <h3>Challenge runs</h3>
        <p>
          Challenge runs are optional twists chosen in the Challenge box on the title screen. They are separate from
          Warden’s Oath: you can combine a challenge with any unlocked Oath rank, and each challenge adds its own score
          bonus on top of the normal formula.
        </p>
        <div className="help-grid">
          <div className="help-card">
            <strong>Wild Card (+20% score)</strong>
            <p>Your starter is chosen at random from all four starters when the climb begins.</p>
          </div>
          <div className="help-card">
            <strong>Empty Paws (+25% score)</strong>
            <p>Held items never appear. You start with no relic and find no relic rewards.</p>
          </div>
          <div className="help-card">
            <strong>One Note (+30% score)</strong>
            <p>Your party must share one element. Wildkin of other elements cannot join or be caught.</p>
          </div>
          <div className="help-card">
            <strong>Iron Champions (+35% score)</strong>
            <p>Elite wildkin and the Warden have 35% more HP. Elites start each battle with +2 Strength.</p>
          </div>
        </div>
      </section>

      <section className="help-section">
        <h3>Bonds &amp; growth</h3>
        <p>
          Each catchable wildkin species grows closer to you as you play its signature cards and win battles beside it.
          Trainer partners and Grove Wardens cannot be caught, so they do not earn bond. Every catchable species has
          four bond levels: New bond, Trusted, Bonded, and Ascended. At <strong>Bonded</strong> (Bond Lv 2,
          8 points), that species’ signature cards are improved when they join a run, and at <strong>Ascended</strong>{' '}
          (Bond Lv 3, 15 points) the species unlocks its evolved look in the Field Guide and on the title screen. Bond
          progress is saved with your records. The Field Guide’s <strong>Bonds</strong> tab lists all 16 catchable
          species with their level and points left to the next unlock.
        </p>
        <p>
          Bond gains show during a run. The reward screen lists each species’ new bond points, a bar toward its next
          level, and a banner when a species reaches a new bond level. At Bond Lv 2 you also unlock an alternate 9-card
          opening deck for that starter, picked on the title screen before a new climb.
        </p>
      </section>

      <section className="help-section">
        <h3>Endless Summit</h3>
        <p>
          After you defeat a Grove Warden, the result screen offers <strong>Keep climbing</strong>. Your party, deck, held
          items, gold and current HP carry into a new, harder map, and floors continue past 13: floor 14 is the first
          floor of Summit 1. Enemies keep growing stronger, and Oath rules stay in effect.
        </p>
        <p>
          Every cleared Summit leg adds another Warden to your score (+300 each, including the base Warden). Floors,
          battles, catches, held items and gold all count for the whole run. Summit legs use seed-based alternate move
          sets for elites and the Warden. After each cleared Summit leg, pick one Summit boon from three choices (heal,
          max HP, gold, card upgrades, or a held item) before you keep climbing. The climb ends at your first defeat.
          Returning to title keeps the cleared leg’s record.
        </p>
        <p className="help-note">
          A Summit result updates your original climb-log entry instead of adding a new run or win, and the Field
          Guide records your best Summit floor. A base victory stays counted in runs won and in seed and Daily records
          if you later fall in the Summit; those rows show “Warden down” with the floor reached, while the Climb log
          shows the Summit loss. Voltfin and the next Oath rank still unlock only on a base Spire win. If you abandon in
          the Summit, your base victory stays saved, but the unfinished Summit leg is not scored.
        </p>
      </section>

      <section className="help-section">
        <h3>Scoring</h3>
        <p>
          You score <strong>30</strong> points per fully cleared floor, <strong>10</strong> per battle won,{' '}
          <strong>25</strong> per wildkin caught, <strong>15</strong> per held item, and <strong>1</strong> point per 2
          gold carried. Each <strong>Warden defeated</strong> adds <strong>300</strong>: once for the base Spire and
          once for every cleared Summit leg.
        </p>
        <p className="help-note">
          Only fully cleared floors score, while a loss still records the floor where the climb ended. Abandoned runs
          are not scored.
        </p>
      </section>

      <section className="help-section">
        <h3>Field Guide</h3>
        <p>
          Open the <strong>Field Guide</strong> from the title screen to see every wildkin in the Spire. A wildkin starts
          as unknown, shows as <strong>seen</strong> after you meet it in battle, and becomes <strong>caught</strong> once
          you recruit it. Faced trainer elites and the Warden are recorded too. Known wildkin show their signature cards
          in full, including rules text and keyword tips. Catchable wildkin also show their bond level and Ascended look
          when unlocked.
        </p>
        <p>
          Every species entry shows <strong>Where to find</strong> it: wild stops and its Wildkin encounter floors, or the
          starter, trainer elite or Warden route. After you face a trainer elite or Grove Warden, its page unlocks{' '}
          <strong>Battle notes</strong>: its battle habit, weak and strong elements, base moves (with a note that numbers
          rise on higher floors and Summit legs), the Warden’s enrage line (65% at Oath IX), and whether it learns a new move set in
          the Summit.
        </p>
        <p>
          The <strong>Bonds</strong> tab lists all 16 catchable species in one place, grouped as starters and wild wildkin.
          Each row shows the species’ bond level, progress bar and points left to the next unlock: Bonded (Lv 2) for
          upgraded signature cards (and the starter’s alternate deck), then Ascended (Lv 3) for the evolved look. Select a
          row to open that species’ page in the Wildkin tab.
        </p>
        <p>
          The <strong>Cards</strong> and <strong>Held items</strong> tabs list all 75 cards and 29 held items (24 base plus
          5 forged) with seen, owned, and unknown states. Known cards show full rules text, and each card can be
          previewed with its upgrade cost and upgraded text.
        </p>
        <p>
          The guide is for tracking only and does not change the rules beyond bond card upgrades and evolved looks. Its <strong>Records</strong> tab shows overall
          records (including best Summit floor and Daily streak), a record table for every Oath rank, starter records,
          your best result for each seed, and the <strong>Climb log</strong>. The <strong>Milestones</strong> tab shows
          every local milestone, its progress and unlock date, and lets you pick or clear your cosmetic profile title.
        </p>
        <p>
          The Climb log keeps your last 30 finished runs. Each row shows the outcome, score, seed, Oath rank and Daily
          date when they apply, plus <strong>Assisted</strong>, <strong>Daily archive</strong> or <strong>Practice</strong>{' '}
          tags for unscored runs. <strong>Replay</strong> starts the same starter, seed and Oath rank in a free climb slot
          (Daily rows do not change Daily results; if all 3 slots are full, the game asks before replacing a climb), and{' '}
          <strong>Copy</strong> copies the result and play link. Below the log,
          Daily Spire shows current and best streaks, days played and won, a 14-day UTC calendar, and recent results.
        </p>
      </section>

      <section className="help-section">
        <h3>Back up &amp; restore</h3>
        <p>
          Records, unlocks, Field Guide progress, the climb log and all saved climbs stay in this browser only. Open{' '}
          <strong>Back up &amp; restore</strong> from the title screen or the in-run menu to copy a save code or download
          a save file. The backup includes every saved climb slot. Paste a code or load a file on another browser or
          device to restore it.
        </p>
        <p>
          <strong>Automatic backups</strong> keep the last 3 saves in this browser. Wildkin snapshots your saves
          automatically during a climb and just before a climb is replaced or abandoned, or a save is imported or
          restored. In Back up &amp; restore, the Automatic backups list shows each save with its reason and time.
          Press <strong>Restore previous save</strong>, then <strong>Replace &amp; restore</strong>, to roll back. Your current
          saves are snapshotted first.
        </p>
        <p className="help-note">
          Restoring a save or backup replaces the records and all saved climbs on this device. Copy or download your
          current save first if you want to keep it.
        </p>
      </section>
    </div>
  );
}

export default HelpContent;
