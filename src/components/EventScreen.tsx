import { ArrowRight, BookOpen, Check, Coins, Heart, Sparkles } from 'lucide-react';
import { sfx } from '../audio/sound';
import { MonsterArt } from '../art/MonsterArt';
import { EVENTS } from '../data/events';
import { getMonsterDef } from '../game/rules';
import { getEventOptionAvailable, getVisibleEventOptions } from '../game/run';
import type { RunScreenProps } from './ScreenProps';
import { HpBar } from './HpBar';
import { RunHud } from './RunHud';
import '../styles/battle-extras.css';

/** Party HP and fainted state, shown before an event choice so risk is clear. */
function PartyStatusPanel({ run, label }: { run: RunScreenProps['run']; label: string }) {
  const activeUid = run.battle?.activeUid ?? run.party[0]?.uid ?? null;
  return (
    <section className="surface event-party event-party--pre" aria-label={label}>
      <h3 className="panel-heading">{label}</h3>
      <div className="event-party__list">
        {run.party.map((m) => {
          const def = getMonsterDef(m.speciesId);
          const fainted = m.hp <= 0;
          const active = m.uid === activeUid;
          return (
            <div
              key={m.uid}
              className={`event-member ${active ? 'is-active' : ''} ${fainted ? 'is-fainted' : ''}`}
            >
              <div className="event-member__top">
                <strong>{def.name}</strong>
                <span>
                  {fainted ? 'Fainted' : `${m.hp}/${m.maxHp}`}
                </span>
              </div>
              <HpBar value={m.hp} max={m.maxHp} showText={false} />
              <div className="event-member__tags">
                {fainted ? <span className="event-member__tag is-fainted">Fainted</span> : null}
                {active && !fainted ? <span className="event-member__tag is-active">Active</span> : null}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** Mystery Event or Wildkin Encounter: read the omen, pick a choice, then continue up the Spire. */
export function EventScreen({ run, actions, muted, onMute, onDeck, onBag, onMenu }: RunScreenProps) {
  const visit = run.eventVisit;
  const eventDef = visit ? EVENTS.find((e) => e.id === visit.eventId) : undefined;
  if (!visit || !eventDef) return null;

  // Signature encounters show the species that owns the event; standard events have no speciesId.
  const encounterDef = eventDef.speciesId ? getMonsterDef(eventDef.speciesId) : null;
  // Options with unmet species, element, relic, earlier-choice or floor conditions stay hidden.
  const visibleOptions = getVisibleEventOptions(run, eventDef);
  const chosenOption = visit.chosenOptionId ? eventDef.options.find((o) => o.id === visit.chosenOptionId) : null;

  const choose = (optionId: string) => {
    const option = visibleOptions.find((o) => o.id === optionId);
    if (!option || !getEventOptionAvailable(run, option)) {
      sfx.play('error');
      return;
    }
    sfx.play('select');
    actions.chooseEventOption(optionId);
  };

  const handleContinue = () => {
    sfx.play('click');
    actions.leaveEvent();
  };

  return (
    <div className="sub-screen event-screen">
      <div className="sub-glow sub-glow--violet" aria-hidden="true" />
      <RunHud
        run={run}
        subtitle={encounterDef ? 'Wildkin Encounter' : eventDef.story ? 'Story Event' : 'Mystery Event'}
        onDeck={onDeck}
        onBag={onBag}
        onMenu={onMenu}
        muted={muted}
        onMute={onMute}
      />

      <main className="sub-content event-content">
        <article className={`paper event-card anim-rise ${encounterDef ? 'event-card--encounter' : ''}`}>
          <div className="event-card__deco" aria-hidden="true">
            <Sparkles size={18} />
          </div>
          <header className="event-card__head">
            <span className="event-kicker">
              {encounterDef ? 'Wildkin Encounter' : eventDef.story ? 'Story Event' : 'Mystery Event'}
            </span>
            <h1>{eventDef.title}</h1>
            <div className="event-pills">
              {encounterDef ? (
                <span
                  className="event-pill event-encounter-pill"
                  aria-label={`${encounterDef.name}, ${encounterDef.title}`}
                >
                  <span className="event-encounter-pill__art" aria-hidden="true">
                    <MonsterArt monsterId={encounterDef.id} />
                  </span>
                  <span className="event-encounter-pill__text" aria-hidden="true">
                    <strong>{encounterDef.name}</strong>
                    <span>{encounterDef.title}</span>
                  </span>
                </span>
              ) : null}
              <span className="event-pill">
                <Coins size={14} aria-hidden="true" /> {run.gold} gold
              </span>
              <span className="event-pill">
                <Heart size={14} aria-hidden="true" /> {run.party.length} in party
              </span>
            </div>
          </header>

          {eventDef.story ? (
            <div
              className="event-story-banner"
              aria-label={`Story: ${eventDef.story.chainTitle}, step ${eventDef.story.step} of ${eventDef.story.totalSteps}`}
            >
              <span className="event-story-banner__icon" aria-hidden="true">
                <BookOpen size={17} />
              </span>
              <div className="event-story-banner__body">
                <span className="event-story-banner__step">
                  {eventDef.story.chainTitle} · Step {eventDef.story.step} of {eventDef.story.totalSteps}
                </span>
                {eventDef.story.leadHint ? (
                  <p className="event-story-banner__hint">{eventDef.story.leadHint}</p>
                ) : null}
              </div>
            </div>
          ) : null}

          <p className="event-description">{eventDef.description}</p>

          {!visit.resolved ? (
            <PartyStatusPanel run={run} label="Your party before you choose" />
          ) : null}

          {!visit.resolved ? (
            <div className="event-options" role="group" aria-label="Choose how to respond">
              {visibleOptions.map((option) => {
                const affordable = getEventOptionAvailable(run, option);
                const cost = option.requiresGold;
                return (
                  <button
                    key={option.id}
                    type="button"
                    className={`event-option ${affordable ? '' : 'is-locked'}`}
                    onClick={() => choose(option.id)}
                    disabled={!affordable}
                  >
                    <span className="event-option__marker" aria-hidden="true" />
                    <span className="event-option__body">
                      <strong>{option.label}</strong>
                      {option.hint ? <span className="event-option__hint">{option.hint}</span> : null}
                      {cost !== undefined && !affordable ? (
                        <span className="event-option__locked">Needs {cost} gold — you have {run.gold}.</span>
                      ) : null}
                    </span>
                    <ArrowRight size={18} aria-hidden="true" className="event-option__arrow" />
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="event-result anim-pop">
              <span className="event-result__stamp">
                <Check size={15} strokeWidth={3} aria-hidden="true" /> Choice made
              </span>
              {chosenOption ? <h3>{chosenOption.label}</h3> : null}
              <p>{visit.resultText}</p>
            </div>
          )}
        </article>

        {visit.resolved ? (
          <div className="event-after">
            <section className="surface event-party" aria-label="Party after the event">
              <h3 className="panel-heading">Party</h3>
              <div className="event-party__list">
                {run.party.map((m) => {
                  const def = getMonsterDef(m.speciesId);
                  return (
                    <div className="event-member" key={m.uid}>
                      <div className="event-member__top">
                        <strong>{def.name}</strong>
                        <span>
                          {m.hp}/{m.maxHp}
                        </span>
                      </div>
                      <HpBar value={m.hp} max={m.maxHp} showText={false} />
                    </div>
                  );
                })}
              </div>
            </section>
            <div className="event-continue">
              <button type="button" className="btn btn-primary btn-lg" onClick={handleContinue}>
                Continue climb
                <ArrowRight size={19} aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : null}
      </main>
    </div>
  );
}

export default EventScreen;
