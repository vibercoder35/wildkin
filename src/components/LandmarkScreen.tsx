import { useMemo, useState } from 'react';
import { ArrowRight, Check, Coins, Copy, Egg, Heart, Sparkles, Star } from 'lucide-react';
import { sfx } from '../audio/sound';
import { ElementIcon } from '../art/ElementIcon';
import { MonsterArt } from '../art/MonsterArt';
import { CatchBurst } from './CatchBurst';
import { MONSTERS } from '../data/monsters';
import { getLandmarkChoices, type LandmarkChoice } from '../game/landmarks';
import { getNodeLabel } from '../game/map';
import { ELEMENT_INFO, getCardDef } from '../game/rules';
import type { LandmarkKind } from '../game/types';
import { CardView } from './CardView';
import { DeckBrowser } from './DeckBrowser';
import type { RunScreenProps } from './ScreenProps';
import { RunHud } from './RunHud';
import '../styles/followup-landmarks.css';

type ShrineMode = 'duplicate' | 'transform';

const LANDMARK_META: Record<LandmarkKind, { kicker: string; title: string; intro: string }> = {
  nest: {
    kicker: 'Rare Landmark',
    title: 'Wildkin Nest',
    intro:
      'A warm hollow lined with moss, shed feathers and a few bright trinkets. Young wildkin peek out, each waiting to see who will offer them a home.',
  },
  well: {
    kicker: 'Rare Landmark',
    title: 'Star Well',
    intro:
      'A still basin of night-blue water lies cupped in pale roots. Stars drift across its surface, and the well hums when you come near — it asks for an offering, and offers something lasting in return.',
  },
  shrine: {
    kicker: 'Rare Landmark',
    title: 'Card Shrine',
    intro:
      'A ring of carved stones stands around a low stone table. Two empty frames wait on the table, one echoing with a copy of your deck, the other shimmering with shapes not yet chosen.',
  },
};

function wellChoiceIcon(id: string) {
  if (id === 'gold') return <Coins size={22} aria-hidden="true" />;
  if (id === 'blood') return <Heart size={22} aria-hidden="true" />;
  return <Sparkles size={22} aria-hidden="true" />;
}

function wellActionLabel(choice: LandmarkChoice): string {
  if (choice.id === 'gold') return `Give ${choice.requiresGold ?? 30} gold`;
  if (choice.id === 'blood') return 'Offer 15% HP';
  return 'Drink and rest';
}

/** Rare map landmark: Wildkin Nest, Star Well or Card Shrine. */
export function LandmarkScreen({ run, actions, muted, onMute, onDeck, onBag, onMenu }: RunScreenProps) {
  const visit = run.landmarkVisit;
  const [shrineMode, setShrineMode] = useState<ShrineMode | null>(null);
  const [selectedUid, setSelectedUid] = useState<string | null>(null);

  const choices = useMemo(
    () => (visit && !visit.resolved ? getLandmarkChoices(run, visit) : []),
    [run, visit],
  );

  if (!visit) return null;

  const meta = LANDMARK_META[visit.kind];
  const subtitle = getNodeLabel(visit.kind);

  const choose = (choice: LandmarkChoice) => {
    if (!choice.affordable) {
      sfx.play('error');
      return;
    }
    sfx.play('select');
    actions.resolveLandmark(choice.id);
  };

  const chooseMode = (mode: ShrineMode) => {
    if (shrineMode === mode) return;
    sfx.play('select');
    setShrineMode(mode);
    setSelectedUid(null);
  };

  const confirmShrine = () => {
    if (!shrineMode || !selectedUid) {
      sfx.play('error');
      return;
    }
    sfx.play('select');
    actions.resolveLandmark(shrineMode, selectedUid);
  };

  const handleContinue = () => {
    sfx.play('click');
    actions.leaveLandmark();
  };

  const nestCatchChoices = choices.filter((choice) => choice.id.startsWith('catch:'));
  const nestOtherChoices = choices.filter((choice) => !choice.id.startsWith('catch:'));
  const selectedShrineCard = selectedUid ? run.deck.find((card) => card.uid === selectedUid) ?? null : null;
  const selectedShrineDef = selectedShrineCard ? getCardDef(selectedShrineCard.cardId) : null;

  const caughtSpeciesId =
    visit.kind === 'nest' && visit.chosenOptionId?.startsWith('catch:')
      ? visit.chosenOptionId.slice('catch:'.length)
      : null;
  const caughtDef = caughtSpeciesId ? MONSTERS[caughtSpeciesId] ?? null : null;
  // Duplicate and transform keep the chosen card's uid, so read its real state from the deck.
  const resultCard =
    visit.kind === 'shrine' && visit.cardUid ? run.deck.find((item) => item.uid === visit.cardUid) ?? null : null;

  return (
    <div className={`sub-screen landmark-screen landmark-screen--${visit.kind}`}>
      <div className="sub-glow sub-glow--violet" aria-hidden="true" />
      <RunHud
        run={run}
        subtitle={subtitle}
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
                <span className="sub-kicker">{meta.kicker}</span>
                <h1>{meta.title}</h1>
                <p>{meta.intro}</p>
              </div>
              <div className={`landmark-hero__art landmark-hero__art--${visit.kind}`} aria-hidden="true">
                {visit.kind === 'nest' && visit.wildkinOptions?.[0] ? (
                  <MonsterArt monsterId={visit.wildkinOptions[0]} />
                ) : visit.kind === 'well' ? (
                  <Star size={58} strokeWidth={1.7} />
                ) : (
                  <Copy size={54} strokeWidth={1.7} />
                )}
              </div>
            </header>

            {visit.kind === 'nest' ? (
              <>
                <section className="landmark-section" aria-label="Wildkin at the nest">
                  <div className="sub-section-head">
                    <div>
                      <h2>Choose a wildkin to catch</h2>
                      <p>Your new friend joins your party or reserve and adds its four signature cards to your deck.</p>
                    </div>
                    <span className="chip chip--gold hide-xs">
                      <Egg size={13} aria-hidden="true" /> {nestCatchChoices.length} in the nest
                    </span>
                  </div>
                  <div className="landmark-wildkin-grid">
                    {nestCatchChoices.map((choice) => {
                      const speciesId = choice.id.slice('catch:'.length);
                      const def = MONSTERS[speciesId];
                      if (!def) return null;
                      const info = ELEMENT_INFO[def.element];
                      return (
                        <article
                          key={choice.id}
                          className="landmark-option landmark-option--wildkin surface"
                          data-species-id={def.id}
                        >
                          <div
                            className="landmark-wildkin__art"
                            style={{
                              background: `radial-gradient(circle at 50% 42%, ${info.soft}, ${info.color}66 66%, transparent 88%)`,
                            }}
                          >
                            <MonsterArt monsterId={def.id} />
                          </div>
                          <div className="landmark-wildkin__body">
                            <div className="landmark-wildkin__name">
                              <h3>{def.name}</h3>
                              <span>{def.title}</span>
                            </div>
                            <span className="landmark-el-tag">
                              <ElementIcon element={def.element} /> {info.label}
                            </span>
                            <p>{choice.hint}</p>
                          </div>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm landmark-option__btn"
                            onClick={() => choose(choice)}
                          >
                            {choice.label}
                            <ArrowRight size={16} aria-hidden="true" />
                          </button>
                        </article>
                      );
                    })}
                  </div>
                </section>

                <section className="landmark-section" aria-label="Other nest gifts">
                  <div className="sub-section-head">
                    <div>
                      <h2>Or leave the nest in peace</h2>
                      <p>Take a small blessing instead of a new companion.</p>
                    </div>
                  </div>
                  <div className="landmark-options-grid landmark-options-grid--utility">
                    {nestOtherChoices.map((choice) => (
                      <article key={choice.id} className="landmark-option landmark-option--utility surface">
                        <span className="landmark-option__icon" aria-hidden="true">
                          {choice.id === 'bond' ? <Sparkles size={22} /> : <Coins size={22} />}
                        </span>
                        <div className="landmark-option__body">
                          <h3>{choice.label}</h3>
                          <p>{choice.hint}</p>
                        </div>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm landmark-option__btn"
                          onClick={() => choose(choice)}
                          disabled={!choice.affordable}
                        >
                          {choice.id === 'bond' ? 'Take blessing' : 'Take gold'}
                        </button>
                      </article>
                    ))}
                  </div>
                </section>
              </>
            ) : null}

            {visit.kind === 'well' ? (
              <section className="landmark-section" aria-label="Star Well offerings">
                <div className="sub-section-head">
                  <div>
                    <h2>What will you give the well?</h2>
                    <p>Every offering grants a lasting boon for the rest of the climb.</p>
                  </div>
                  <span className="chip chip--gold hide-xs">
                    <Coins size={13} aria-hidden="true" /> {run.gold} gold
                  </span>
                </div>
                <div className="landmark-options-grid">
                  {choices.map((choice) => (
                    <article
                      key={choice.id}
                      className={`landmark-option landmark-option--well surface ${!choice.affordable ? 'is-locked' : ''}`}
                    >
                      <span className="landmark-option__icon" aria-hidden="true">
                        {wellChoiceIcon(choice.id)}
                      </span>
                      <div className="landmark-option__body">
                        <h3>{choice.label}</h3>
                        <p>{choice.hint}</p>
                        {choice.requiresGold !== undefined && !choice.affordable ? (
                          <span className="landmark-locked-note">
                            Needs {choice.requiresGold} gold — you have {run.gold}.
                          </span>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm landmark-option__btn"
                        onClick={() => choose(choice)}
                        disabled={!choice.affordable}
                      >
                        {wellActionLabel(choice)}
                        <ArrowRight size={16} aria-hidden="true" />
                      </button>
                    </article>
                  ))}
                </div>
              </section>
            ) : null}

            {visit.kind === 'shrine' ? (
              <>
                <section className="landmark-section" aria-label="Card Shrine options">
                  <div className="sub-section-head">
                    <div>
                      <h2>Choose how to use the shrine</h2>
                      <p>The shrine acts once, then its stones go quiet.</p>
                    </div>
                  </div>
                  <div className="landmark-modes" role="group" aria-label="Shrine power">
                    {choices.map((choice) => {
                      const mode: ShrineMode = choice.id === 'transform' ? 'transform' : 'duplicate';
                      const active = shrineMode === mode;
                      return (
                        <button
                          key={choice.id}
                          type="button"
                          className={`landmark-mode surface ${active ? 'is-chosen' : ''}`}
                          onClick={() => chooseMode(mode)}
                          aria-pressed={active}
                        >
                          <span className="landmark-mode__icon" aria-hidden="true">
                            {mode === 'duplicate' ? <Copy size={22} /> : <Sparkles size={22} />}
                          </span>
                          <span className="landmark-mode__body">
                            <strong>{choice.label}</strong>
                            <small>{choice.hint}</small>
                          </span>
                          {active ? (
                            <span className="landmark-mode__check" aria-hidden="true">
                              <Check size={15} strokeWidth={3} />
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </section>

                {shrineMode ? (
                  <section className="landmark-shrine-picker surface" aria-label="Choose a card for the shrine">
                    <div className="sub-section-head">
                      <div>
                        <h2>{shrineMode === 'duplicate' ? 'Choose a card to duplicate' : 'Choose a card to transform'}</h2>
                        <p>
                          {shrineMode === 'duplicate'
                            ? 'A copy joins your deck with the same upgrade, if any.'
                            : 'The card becomes a random card of the same rarity. Starter and special cards become a random reward card.'}
                        </p>
                      </div>
                    </div>
                    <DeckBrowser
                      deck={run.deck}
                      mode="select"
                      selectedUid={selectedUid}
                      onSelect={(uid) => {
                        if (uid !== selectedUid) {
                          setSelectedUid(uid);
                          sfx.play('select');
                        }
                      }}
                    />
                    <div className="landmark-shrine-confirm">
                      <span className="landmark-shrine-confirm__note">
                        {selectedShrineCard && selectedShrineDef
                          ? `Selected: ${selectedShrineDef.name}${selectedShrineCard.upgraded ? ' (upgraded)' : ''}`
                          : 'Pick one card above to continue.'}
                      </span>
                      <button
                        type="button"
                        className="btn btn-gold"
                        onClick={confirmShrine}
                        disabled={!selectedUid}
                      >
                        {shrineMode === 'duplicate' ? 'Duplicate this card' : 'Transform this card'}
                        <ArrowRight size={17} aria-hidden="true" />
                      </button>
                    </div>
                  </section>
                ) : null}
              </>
            ) : null}
          </>
        ) : (
          <section className="landmark-result surface anim-pop" aria-labelledby="landmark-result-title">
            <div className="landmark-result__head">
              <span className="landmark-result__stamp">
                <Check size={14} strokeWidth={3} aria-hidden="true" /> Landmark resolved
              </span>
              <span className="landmark-result__kind">{subtitle}</span>
            </div>
            <h1 id="landmark-result-title">{meta.title}</h1>
            {caughtDef ? (
              <div
                className="landmark-result__art"
                style={{
                  background: `radial-gradient(circle at 50% 42%, ${ELEMENT_INFO[caughtDef.element].soft}, ${ELEMENT_INFO[caughtDef.element].color}66 66%, transparent 88%)`,
                }}
                aria-hidden="true"
              >
                <MonsterArt monsterId={caughtDef.id} />
                <CatchBurst />
              </div>
            ) : null}
            <p className="landmark-result__text">{visit.resultText}</p>
            {resultCard ? (
              <div className="landmark-result__card">
                <span className="label">
                  {visit.kind === 'shrine' && visit.chosenOptionId === 'transform'
                    ? 'New card from the shrine'
                    : 'Added to your deck'}
                </span>
                <div className="landmark-result__card-view">
                  <CardView cardId={resultCard.cardId} upgraded={resultCard.upgraded} upgradePath={resultCard.upgradePath} />
                </div>
              </div>
            ) : null}
            <button type="button" className="btn btn-primary btn-lg landmark-result__continue" onClick={handleContinue}>
              Continue climb
              <ArrowRight size={19} aria-hidden="true" />
            </button>
          </section>
        )}
      </main>
    </div>
  );
}

export default LandmarkScreen;
