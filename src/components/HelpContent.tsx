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
          trainer elites, rest sites, wandering shops and mystery events all wait along the way.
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
            <strong>Mystery events</strong>
            <p>Each choice has a real cost or reward. Read the hint before you commit.</p>
          </div>
        </div>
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
            <p>Press Daily seed to fill in today’s shared code. Every player gets the same Daily Spire seed on the same UTC day.</p>
          </div>
          <div className="help-card">
            <strong>Replay &amp; share</strong>
            <p>The result screen shows the seed and has Copy result and Replay this seed buttons. Copy result copies a short summary with a play link. Today’s best Daily Spire score shows on the title screen.</p>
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
          and in the result text you copy.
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
          The guide is for tracking only and does not change the rules. Its <strong>Records</strong> tab shows the best
          score, deepest floor and win count for each starter, plus your recent Daily Spire results.
        </p>
      </section>

      <section className="help-section">
        <h3>Back up &amp; restore</h3>
        <p>
          Records, unlocks, Field Guide progress and the active run stay in this browser only. Open{' '}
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
