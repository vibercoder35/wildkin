import { ElementIcon } from '../art/ElementIcon';
import { MonsterArt } from '../art/MonsterArt';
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
              Your party holds up to <strong>3 wildkin</strong>: one active and two on the bench. Swapping the active
              wildkin costs <strong>1 Energy</strong>. Switch cards like <strong>Tag Out</strong> do it for free and add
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
            <p>Heal 30% max HP for the whole party (revives fainted allies), or upgrade one card in your deck.</p>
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
    </div>
  );
}

export default HelpContent;
