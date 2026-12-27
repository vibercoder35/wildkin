import { ElementIcon } from '../art/ElementIcon';
import { MonsterArt } from '../art/MonsterArt';
import { OATH_RULES, oathRoman } from '../game/oath';
import { ELEMENT_INFO } from '../game/rules';
import { KEYWORD_TIPS } from './KeywordText';

const TYPE_TRIADS: Array<{ a: 'fire' | 'water' | 'grass' | 'electric'; b: 'fire' | 'water' | 'grass' | 'electric' }> = [
  { a: 'fire', b: 'grass' },
  { a: 'grass', b: 'water' },
  { a: 'water', b: 'fire' },
  { a: 'electric', b: 'water' },
];

const KEY_ROWS = ['Block', 'Burn', 'Weak', 'Vulnerable', 'Strength', 'Exhaust'] as const;

/** Complete rules reference, shown on the title screen and from the in-run menu. */
export function HelpContent() {
  return (
    <div className="help-content">
      <section className="help-section">
        <h3>The climb</h3>
        <p>
          Guide your party up the <strong>Verdant Spire</strong>, a branching path of 13 floors, to face{' '}
          <strong>Gloomstag</strong>, Warden of the Verdant Crown. Pick a path at each fork: wild battles,
          trainer elites, rest sites, wandering shops and events all wait along the way. Defeat the Warden to
          complete the base climb, then keep climbing into the Summit.
        </p>
        <p>
          Your run saves itself after every action. Close the app and continue from the title screen at any time,
          even offline.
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
            <strong>Telegraphed intents</strong>
            <p>The enemy always shows its next move. Hover or tap the intent for details, then block, weaken, or switch before it lands.</p>
          </div>
          <div className="help-card">
            <strong>Reshuffle & exhaust</strong>
            <p>When your draw pile runs out, your discard pile is shuffled back in. Exhaust cards leave the fight after one use.</p>
          </div>
          <div className="help-card">
            <strong>Fainting</strong>
            <p>If the active wildkin faints, the next conscious party member steps in for free. If nobody is left, the run ends.</p>
          </div>
        </div>
      </section>

      <section className="help-section">
        <h3>Elemental matchups</h3>
        <div className="type-chart" aria-label="Type chart">
          {TYPE_TRIADS.map(({ a, b }) => (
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
          A card’s element is checked against the enemy’s element. <strong>Super effective</strong> hits deal 1.5× damage.
          The reverse matchups (Grass hitting Fire, Fire hitting Water, Water hitting Electric, Electric hitting Grass)
          are <strong>resisted</strong> and deal 0.75×. Everything else is neutral. Enemy attacks follow the same chart
          against your active wildkin.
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
              When a <strong>wild</strong> enemy drops below <strong>30% HP</strong>, its Catch button lights up.
              Play a <strong>Capture Orb</strong> card or press <strong>Catch</strong> (1 Energy, needs a Capture Orb in hand)
              to recruit it. Captured wildkin join your party if there is room, or wait in reserve, and their four
              signature cards are added to your deck.
            </p>
            <p>
              Your party holds up to <strong>3 wildkin</strong>: one active and two on the bench. Swapping the active wildkin
              costs <strong>1 Energy</strong>. Switch cards like <strong>Tag Out</strong> do it for free and add
              their own bonus. Every party member keeps their own HP and battle statuses.
            </p>
            <p>Trainer elites and the boss cannot be caught.</p>
          </div>
        </div>
      </section>

      <section className="help-section">
        <h3>Between battles</h3>
        <div className="help-grid">
          <div className="help-card">
            <strong>Rest sites</strong>
            <p>Heal 30% max HP for the whole party (revives fainted allies), or upgrade one card in your deck. Oath II lowers this heal to 20%.</p>
          </div>
          <div className="help-card">
            <strong>Shops</strong>
            <p>Spend gold on held items, new cards, and a one-time card removal service.</p>
          </div>
          <div className="help-card">
            <strong>Trainer elites</strong>
            <p>Tough single foes. Victory awards extra gold, a held item, and a rarer card choice.</p>
          </div>
          <div className="help-card">
            <strong>Events</strong>
            <p>Each choice has a real cost or reward. Some options open only for the right party, held item, floor, or earlier choice.</p>
          </div>
        </div>
      </section>

      <section className="help-section">
        <h3>Events &amp; wildkin encounters</h3>
        <p>
          Standard mystery events react to your run. Alongside the usual choices, extra options can appear when you
          own a wildkin of a certain species or element, hold a specific item, reach a later floor, or made a
          particular choice at an earlier event. Gold costs stay visible but locked until you can pay them.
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
            <p>Press Daily seed to fill in today’s shared code. Every player gets the same Daily Spire seed on the same UTC day. Your current Daily streak shows on the Daily button.</p>
          </div>
          <div className="help-card">
            <strong>Replay &amp; share</strong>
            <p>The result screen shows the seed and has Copy result and Replay this seed buttons. Copy result copies a short summary with a play link; Summit runs show “Summit 1 · Floor 16” or “Summit 1 WIN”. Today’s best Daily Spire score shows on the title screen.</p>
          </div>
        </div>
      </section>

      <section className="help-section">
        <h3>Warden’s Oath</h3>
        <p>
          Your first win unlocks <strong>Warden’s Oath</strong>, a set of optional harder ranks. Each rank adds one rule,
          and the rules stack: Oath III uses ranks I, II and III. Pick the rank in the Oath box on the title screen
          before you start a climb.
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
          Each win at an Oath rank unlocks the next rank, up to Oath V. Your current Oath rank shows on the result screen
          and in the result text you copy. Each rank keeps its own runs, wins, best score and best floor in the Field
          Guide, and the result screen shows your best score at that Oath rank.
        </p>
      </section>

      <section className="help-section">
        <h3>Endless Summit</h3>
        <p>
          After you defeat Gloomstag, the result screen offers <strong>Keep climbing</strong>. Your party, deck, held
          items, gold and current HP carry into a new, harder map, and floors continue past 13: floor 14 is the first
          floor of Summit 1. Enemies keep growing stronger, and Oath rules stay in effect.
        </p>
        <p>
          Every cleared Summit leg adds another Warden to your score (+300 each, including the base Warden). Floors,
          battles, catches, held items and gold all count for the whole run. The climb ends at your first defeat.
          After clearing a Summit leg, Keep climbing starts the next one; returning to title keeps the cleared leg’s
          record.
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
          you recruit it. Faced trainer elites and the Warden are recorded too.
        </p>
        <p>
          The guide is for tracking only and does not change the rules. Its <strong>Records</strong> tab shows overall
          records (including best Summit floor and Daily streak), a record table for every Oath rank, starter records,
          your best result for each seed, and the <strong>Climb log</strong>.
        </p>
        <p>
          The Climb log keeps your last 30 finished runs. Each row shows the outcome, score, seed, Oath rank and Daily
          date when they apply. <strong>Replay</strong> starts the same starter, seed and Oath rank as a normal seeded
          climb (Daily rows do not change Daily results; the game asks first if a climb is in progress), and{' '}
          <strong>Copy</strong> copies the result and play link. Below the log,
          Daily Spire shows current and best streaks, days played and won, a 14-day UTC calendar, and recent results.
        </p>
      </section>

      <section className="help-section">
        <h3>Back up &amp; restore</h3>
        <p>
          Records, unlocks, Field Guide progress, the climb log and the active run stay in this browser only. Open{' '}
          <strong>Back up &amp; restore</strong> from the title screen or the in-run menu to copy a save code or download
          a save file. Paste a code or load a file on another browser or device to restore it.
        </p>
        <p className="help-note">
          Restoring a save replaces the records and active run on this device. Copy or download your current save first
          if you want to keep it.
        </p>
      </section>
    </div>
  );
}

export default HelpContent;
