import { ArrowRight, Check, Gift, Sparkles } from 'lucide-react';
import { sfx } from '../audio/sound';
import { getRunSummitModifier } from '../game/summitModifiers';
import { getFloorNumber } from '../game/map';
import { getSummitStopChoices } from '../game/run';
import { RunHud } from './RunHud';
import type { RunScreenProps } from './ScreenProps';
import '../styles/summit-modifiers.css';

/** Summit-only Warden's Cache stop. The player must pick one Summit boon. */
export function SummitStopScreen({ run, muted, onMute, onDeck, onBag, onMenu, actions }: RunScreenProps) {
  const visit = run.summitStop;
  if (!visit) return null;
  const choices = getSummitStopChoices(run);
  const modifier = getRunSummitModifier(run);
  const podiumFloor = getFloorNumber(run);

  return (
    <div className="sub-screen landmark-screen summit-stop-screen">
      <div className="sub-glow sub-glow--violet" aria-hidden="true" />
      <RunHud
        run={run}
        subtitle="Warden’s Cache"
        onDeck={onDeck}
        onBag={onBag}
        onMenu={onMenu}
        muted={muted}
        onMute={onMute}
      />

      <main className="sub-content landmark-content">
        {!visit.resolved ? (
          <>
            <header className="sub-hero landmark-hero">
              <div>
                <span className="sub-kicker">Summit {run.summitLeg ?? 1} · Floor {podiumFloor} · Summit-only stop</span>
                <h1>Warden’s Cache</h1>
                <p>
                  A sealed vault left by a Warden who climbed before you. Choose one gift to carry up the Summit. Pick
                  one to continue.
                </p>
              </div>
              <div className="landmark-hero__art summit-stop-screen__art" aria-hidden="true">
                <Gift size={56} strokeWidth={1.7} />
              </div>
            </header>

            {modifier ? (
              <p className="summit-stop-screen__twist">
                <Sparkles size={14} aria-hidden="true" />
                <span>
                  Summit twist · <strong>{modifier.name}</strong> — {modifier.description}
                </span>
              </p>
            ) : null}

            <section className="landmark-section" aria-label="Choose your cache gift">
              <div className="sub-section-head">
                <div>
                  <h2>Choose one gift</h2>
                  <p>Your pick applies at once. The cache closes when you leave.</p>
                </div>
                <span className="chip chip--gold hide-xs">
                  <Gift size={13} aria-hidden="true" /> 3 choices
                </span>
              </div>
              <div className="landmark-options-grid summit-stop-choices" role="group" aria-label="Cache gifts">
                {choices.map((boon) => (
                  <article key={boon.id} className="landmark-option landmark-option--utility surface" data-boon-id={boon.id}>
                    <span className="landmark-option__icon" aria-hidden="true">
                      <Sparkles size={22} />
                    </span>
                    <div className="landmark-option__body">
                      <h3>{boon.name}</h3>
                      <p>{boon.description}</p>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm landmark-option__btn"
                      onClick={() => {
                        sfx.play('select');
                        actions.resolveSummitStop(boon.id);
                      }}
                    >
                      Take this gift
                      <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  </article>
                ))}
              </div>
            </section>
          </>
        ) : (
          <section className="landmark-result surface anim-pop" aria-labelledby="summit-stop-result-title">
            <div className="landmark-result__head">
              <span className="landmark-result__stamp">
                <Check size={14} strokeWidth={3} aria-hidden="true" /> Cache opened
              </span>
              <span className="landmark-result__kind">Warden’s Cache</span>
            </div>
            <h1 id="summit-stop-result-title">Gift claimed</h1>
            <p className="landmark-result__text">{visit.resultText}</p>
            <button
              type="button"
              className="btn btn-primary btn-lg landmark-result__continue"
              onClick={() => {
                sfx.play('click');
                actions.leaveSummitStop();
              }}
            >
              Continue climb
              <ArrowRight size={19} aria-hidden="true" />
            </button>
          </section>
        )}
      </main>
    </div>
  );
}

export default SummitStopScreen;
