import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Check, X } from 'lucide-react';
import { sfx } from '../audio/sound';

interface TutorialStep {
  title: string;
  body: string;
  tip: string;
  /** Optional selector to outline while this step is shown. */
  target?: string;
}

const STEPS: TutorialStep[] = [
  {
    title: 'Welcome to the Spire',
    body: 'You climb 13 floors to face the Warden. Pick a glowing stop on the map to choose your next battle, rest, shop or event.',
    tip: 'Your run saves after every action. You can return to the title screen at any time.',
    target: '.map-screen',
  },
  {
    title: 'Select a card',
    body: 'Each turn you draw 5 cards and get 3 Energy. Tap a card in your hand to select it and read its real result preview.',
    tip: 'Cards cost Energy shown in the top-left corner of each card.',
    target: '.hand-fan',
  },
  {
    title: 'Play the card',
    body: 'Tap the selected card again, or press the Play button, to play it. Attacks deal damage, guards give Block, and switch cards swap your active wildkin.',
    tip: 'You can play cards in any order until your Energy runs out.',
    target: '.hand-fan',
  },
  {
    title: 'Read the enemy intent',
    body: 'The bubble above the enemy shows its next move and damage. Plan your Block and statuses around it.',
    tip: 'The next two moves are shown below the main intent, so you can plan ahead.',
    target: '.intent-bubble, .battle-enemy',
  },
  {
    title: 'End your turn',
    body: 'When you are done, press End turn. The enemy acts, then your Energy refills and you draw a new hand.',
    tip: 'Unplayed cards are discarded at the end of your turn.',
    target: '.dock-endturn',
  },
  {
    title: 'Catch wildkin',
    body: 'Weaken a wild enemy below 30% HP, then use a Capture Orb or press Catch. Caught wildkin join your party and add their signature cards to your deck.',
    tip: 'Trainer elites and the Warden cannot be caught. You can replay this tutorial from the title screen.',
    target: '.battle-enemy',
  },
];

export interface TutorialCoachProps {
  /** Called when the player finishes the last step. */
  onDone: () => void;
  /** Called when the player skips the tutorial. */
  onSkip: () => void;
  initialStep?: number;
}

/** Non-blocking, skippable first-run coach shown over the first active climb. */
export function TutorialCoach({ onDone, onSkip, initialStep = 0 }: TutorialCoachProps) {
  const safeInitial = Math.max(0, Math.min(STEPS.length - 1, Math.floor(initialStep)));
  const [step, setStep] = useState(safeInitial);
  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;

  useEffect(() => {
    const target = current.target ? document.querySelector<HTMLElement>(current.target) : null;
    if (!target) return;
    target.classList.add('tutorial-highlight');
    return () => target.classList.remove('tutorial-highlight');
  }, [current.target]);

  const goNext = () => {
    sfx.play('click');
    if (isLast) onDone();
    else setStep((value) => Math.min(STEPS.length - 1, value + 1));
  };

  const goBack = () => {
    sfx.play('click');
    setStep((value) => Math.max(0, value - 1));
  };

  const handleSkip = () => {
    sfx.play('click');
    onSkip();
  };

  return (
    <aside className="tutorial-coach" role="dialog" aria-label="First-run tutorial" aria-live="polite">
      <div className="tutorial-coach__card">
        <div className="tutorial-coach__head">
          <span className="tutorial-coach__kicker">
            <BookOpen size={14} aria-hidden="true" /> Tutorial · {step + 1} of {STEPS.length}
          </span>
          <button
            type="button"
            className="tutorial-coach__skip"
            onClick={handleSkip}
            aria-label="Skip tutorial"
          >
            <X size={14} aria-hidden="true" /> Skip
          </button>
        </div>
        <h2 className="tutorial-coach__title">{current.title}</h2>
        <p className="tutorial-coach__body">{current.body}</p>
        <p className="tutorial-coach__tip">{current.tip}</p>
        <div className="tutorial-coach__foot">
          <div className="tutorial-coach__dots" aria-hidden="true">
            {STEPS.map((_, index) => (
              <span key={index} className={index === step ? 'is-active' : index < step ? 'is-done' : ''} />
            ))}
          </div>
          <div className="tutorial-coach__actions">
            <button type="button" className="btn btn-ghost btn-sm" onClick={goBack} disabled={step === 0}>
              <ArrowLeft size={14} aria-hidden="true" /> Back
            </button>
            <button type="button" className="btn btn-gold btn-sm" onClick={goNext}>
              {isLast ? (
                <>
                  <Check size={15} aria-hidden="true" /> Got it
                </>
              ) : (
                <>
                  Next <ArrowRight size={15} aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}

export default TutorialCoach;
