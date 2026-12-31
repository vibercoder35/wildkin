import { Fragment, useState } from 'react';
import { ArrowRight, Check, Coins, ShoppingBag, Sparkles, Trash2 } from 'lucide-react';
import { sfx } from '../audio/sound';
import { RelicArt } from '../art/RelicArt';
import { FORGE_RECIPES, getRecipeIngredients } from '../game/forging';
import { getCardHelperInfo } from '../game/cardFit';
import { getCardDef, getRelicDef, relicAmount } from '../game/rules';
import {
  getForgeCheck,
  getShopCardPrice,
  getShopRelicPrice,
  getShopRemovalPrice,
} from '../game/run';
import type { CardInstance } from '../game/types';
import { CardView } from './CardView';
import { DeckBrowser } from './DeckBrowser';
import { Modal } from './Modal';
import type { RunScreenProps } from './ScreenProps';
import { RunHud } from './RunHud';
import '../styles/followup-pacts-forge.css';
import '../styles/card-helpers.css';

/** The Wandering Shop: relics, cards, forging, and a one-time card removal service. */
export function ShopScreen({ run, actions, muted, onMute, onDeck, onBag, onMenu }: RunScreenProps) {
  const stock = run.shop;
  const [removing, setRemoving] = useState(false);
  const [removeUid, setRemoveUid] = useState<string | null>(null);
  const [showUpgrades, setShowUpgrades] = useState(false);

  if (!stock) return null;

  const discount = relicAmount(run, 'shopDiscountPercent');
  const removalPrice = getShopRemovalPrice(run);
  const removalBlockedReason = stock.removeUsed
    ? 'Used at this shop'
    : run.deck.length <= 5
      ? 'Deck must keep at least 5 cards'
      : run.gold < removalPrice
        ? `Need ${removalPrice - run.gold} more gold`
        : null;
  const canRemove = removalBlockedReason === null;

  const removedCandidate: CardInstance | null = removeUid ? run.deck.find((c) => c.uid === removeUid) ?? null : null;

  const forgeRecipes = FORGE_RECIPES.map((recipe) => {
    const result = getRelicDef(recipe.resultRelicId);
    const ingredients = getRecipeIngredients(recipe).map((def) => ({
      def,
      owned: run.relics.includes(def.id),
    }));
    const check = getForgeCheck(run, recipe.id);
    return { recipe, result, ingredients, check };
  });

  const handleForge = (recipeId: string) => {
    const before = run.forgedRelics?.length ?? 0;
    const res = actions.forgeRelic(recipeId);
    const forged = !!res.run && (res.run.forgedRelics?.length ?? 0) > before;
    sfx.play(forged ? 'relic' : 'error');
  };

  const handleBuyRelic = (relicId: string) => {
    const before = run.gold;
    const res = actions.buyRelic(relicId);
    const bought = !!res.run && res.run.gold < before;
    sfx.play(bought ? 'relic' : 'error');
  };

  const handleBuyCard = (cardId: string) => {
    const before = run.gold;
    const res = actions.buyCard(cardId);
    const bought = !!res.run && res.run.gold < before;
    sfx.play(bought ? 'card' : 'error');
  };

  const openRemoval = () => {
    if (!canRemove) {
      sfx.play('error');
      return;
    }
    sfx.play('click');
    setRemoveUid(null);
    setRemoving(true);
  };

  const closeRemoval = () => {
    setRemoving(false);
    setRemoveUid(null);
  };

  const confirmRemoval = () => {
    if (!removeUid) return;
    const before = run.gold;
    const beforeDeck = run.deck.length;
    const res = actions.shopRemoveCard(removeUid);
    const done = !!res.run && res.run.gold < before && res.run.deck.length < beforeDeck;
    if (done) {
      sfx.play('card');
      closeRemoval();
    } else {
      sfx.play('error');
    }
  };

  const handleLeave = () => {
    sfx.play('click');
    actions.leaveShop();
  };

  return (
    <div className="sub-screen shop-screen">
      <div className="sub-glow sub-glow--amber" aria-hidden="true" />
      <RunHud run={run} subtitle="The Wandering Shop" onDeck={onDeck} onBag={onBag} onMenu={onMenu} muted={muted} onMute={onMute} />

      <main className="sub-content shop-content">
        <header className="sub-hero shop-hero">
          <div>
            <span className="sub-kicker">The Wandering Shop</span>
            <h1>Lanterns &amp; Oddities</h1>
            <p>
              “For travelers with coin—or good stories—I have just the thing.” A hooded peddler tips their lantern toward the
              shelves. Everything here is yours for a price—or bring two old treasures and I’ll forge something new.
            </p>
          </div>
          <div className="shop-purse paper">
            <span className="label" style={{ color: 'rgba(24,41,31,.56)' }}>
              Your purse
            </span>
            <strong>
              <Coins size={20} aria-hidden="true" /> {run.gold}
            </strong>
            {discount > 0 ? (
              <span className="shop-seal">
                <Sparkles size={12} aria-hidden="true" /> Merchant’s Seal −{discount}%
              </span>
            ) : (
              <span className="shop-purse__hint">Prices in gold</span>
            )}
          </div>
        </header>

        <section className="shop-section" aria-label="Held items for sale">
          <div className="sub-section-head">
            <div>
              <h2>Held items</h2>
              <p>Passive boons that last for the whole run.</p>
            </div>
            <span className="chip chip--gold hide-xs">{stock.relicIds.length} relics</span>
          </div>
          <div className="shop-relics">
            {stock.relicIds.map((relicId) => {
              const def = getRelicDef(relicId);
              const sold = stock.soldRelics.includes(relicId);
              const owned = run.relics.includes(relicId);
              const price = getShopRelicPrice(run, relicId);
              const afford = run.gold >= price;
              const unavailable = sold || owned;
              return (
                <article key={relicId} className={`shop-item shop-relic surface ${unavailable ? 'is-sold' : ''}`}>
                  <div className="shop-relic__top">
                    <span className="shop-relic__art">
                      <RelicArt relicId={relicId} />
                    </span>
                    <div className="shop-relic__name">
                      <h3>{def.name}</h3>
                      <span className={`rarity rarity--${def.rarity}`}>{def.rarity}</span>
                    </div>
                  </div>
                  <p className="shop-relic__desc">{def.description}</p>
                  <div className="shop-item__foot">
                    {unavailable ? (
                      <span className="shop-sold-tag">
                        <Check size={14} aria-hidden="true" /> {sold ? 'Sold' : 'Owned'}
                      </span>
                    ) : (
                      <>
                        <span className="shop-price">
                          <Coins size={15} aria-hidden="true" /> {price}
                        </span>
                        <button
                          type="button"
                          className="btn btn-gold btn-sm"
                          onClick={() => handleBuyRelic(relicId)}
                          disabled={!afford}
                        >
                          {afford ? 'Buy' : `Need ${price - run.gold} more`}
                        </button>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className="shop-section" aria-label="Cards for sale">
          <div className="sub-section-head">
            <div>
              <h2>Cards</h2>
              <p>New tricks for your deck. Each card can be bought once.</p>
            </div>
            <div className="card-helper-head">
              <button
                type="button"
                className={`card-helper-toggle ${showUpgrades ? 'is-active' : ''}`}
                aria-pressed={showUpgrades}
                title="Preview the classic upgraded version of each card"
                onClick={() => {
                  setShowUpgrades((value) => !value);
                  sfx.play('click');
                }}
              >
                <Sparkles size={13} aria-hidden="true" /> {showUpgrades ? 'Showing upgrades' : 'Show upgrades'}
              </button>
              <span className="chip chip--gold hide-xs">
                <Sparkles size={13} aria-hidden="true" /> {stock.cardIds.length} cards
              </span>
            </div>
          </div>
          <div className="shop-cards">
            {stock.cardIds.map((cardId) => {
              const def = getCardDef(cardId);
              const sold = stock.soldCards.includes(cardId);
              const price = getShopCardPrice(run, cardId);
              const afford = run.gold >= price;
              const helper = getCardHelperInfo(run, cardId, showUpgrades);
              return (
                <article key={cardId} className={`shop-item shop-card-item surface ${sold ? 'is-sold' : ''}`}>
                  <div className="shop-card-item__card">
                    <CardView cardId={cardId} upgraded={showUpgrades} />
                    {sold ? (
                      <span className="shop-card-item__stamp">
                        <Check size={15} aria-hidden="true" /> Sold
                      </span>
                    ) : null}
                  </div>
                  <div className={`card-helper shop-card-helper ${showUpgrades ? 'is-upgrade-preview' : ''}`}>
                    <div className="card-helper__row">
                      <span className={`card-helper__owned ${helper.isNew ? 'is-new' : ''}`}>{helper.ownedLabel}</span>
                      <span className={`card-helper__fit card-helper__fit--${helper.fit.kind}`} title={helper.fit.detail}>
                        {helper.fit.label}
                      </span>
                    </div>
                    <div className="card-helper__tags">
                      {helper.tags.map((tag) => (
                        <span key={tag} className="card-helper__tag">
                          {tag}
                        </span>
                      ))}
                    </div>
                    <p className="card-helper__note">{helper.fit.detail}</p>
                  </div>
                  <div className="shop-item__foot">
                    {sold ? (
                      <span className="shop-sold-tag">
                        <Check size={14} aria-hidden="true" /> Added to deck
                      </span>
                    ) : (
                      <>
                        <span className="shop-price">
                          <Coins size={15} aria-hidden="true" /> {price}
                        </span>
                        <button
                          type="button"
                          className="btn btn-gold btn-sm"
                          onClick={() => handleBuyCard(cardId)}
                          disabled={!afford}
                          aria-label={`Buy ${def.name} for ${price} gold`}
                        >
                          {afford ? 'Buy' : `Need ${price - run.gold} more`}
                        </button>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className="shop-section shop-forge" aria-label="Forge held items">
          <div className="sub-section-head">
            <div>
              <h2>Forge held items</h2>
              <p>Fuse two related held items into one evolved item. Available once per run.</p>
            </div>
            <span className={`chip chip--gold hide-xs ${run.forgeUsed ? 'shop-forge__used-chip' : ''}`}>
              <Sparkles size={13} aria-hidden="true" /> {run.forgeUsed ? 'Forge used' : `${FORGE_RECIPES.length} recipes`}
            </span>
          </div>
          {run.forgeUsed ? (
            <p className="shop-forge__used-note" role="status">
              <Check size={14} strokeWidth={3} aria-hidden="true" /> Forge used this run. Your forged item is already in your pack.
            </p>
          ) : null}
          <div className="shop-forge__grid">
            {forgeRecipes.map(({ recipe, result, ingredients, check }) => {
              const ready = check.ok;
              const isUsed = !ready && Boolean(run.forgeUsed);
              return (
                <article
                  key={recipe.id}
                  className={`shop-forge-card surface ${ready ? 'is-ready' : ''} ${isUsed ? 'is-used' : ''}`}
                  data-recipe-id={recipe.id}
                >
                  <div className="shop-forge-card__head">
                    <span className="shop-forge-card__art">
                      <RelicArt relicId={result.id} />
                    </span>
                    <div className="shop-forge-card__title">
                      <span className="label" style={{ color: 'rgba(246, 196, 83, 0.9)' }}>
                        Forged held item
                      </span>
                      <h3>{result.name}</h3>
                    </div>
                    {ready ? <span className="shop-forge-card__ready">Ready to forge</span> : null}
                  </div>
                  <p className="shop-forge-card__desc">{result.description}</p>
                  <p className="shop-forge-card__blurb">{recipe.blurb}</p>
                  <div className="shop-forge-card__recipe">
                    <span className="shop-forge-card__recipe-label">Fuse</span>
                    <div className="shop-forge-card__ingredients">
                      {ingredients.map(({ def, owned }, index) => (
                        <Fragment key={def.id}>
                          {index > 0 ? (
                            <span className="shop-forge-card__plus" aria-hidden="true">
                              +
                            </span>
                          ) : null}
                          <span
                            className={`shop-forge-ingredient ${owned ? 'is-owned' : 'is-missing'}`}
                            title={owned ? `${def.name} is in your pack` : `${def.name} is missing`}
                          >
                            <span className="shop-forge-ingredient__art" aria-hidden="true">
                              <RelicArt relicId={def.id} />
                            </span>
                            <span className="shop-forge-ingredient__name">{def.name}</span>
                            {owned ? (
                              <Check size={12} strokeWidth={3} aria-hidden="true" className="shop-forge-ingredient__icon" />
                            ) : (
                              <span className="shop-forge-ingredient__missing">Missing</span>
                            )}
                          </span>
                        </Fragment>
                      ))}
                    </div>
                  </div>
                  <div className="shop-forge-card__foot">
                    <span className={`shop-forge-card__reason ${ready ? 'is-ready' : ''}`}>
                      {ready ? 'Both items owned. Fuse them now.' : check.reason ?? 'Not ready'}
                    </span>
                    <button
                      type="button"
                      className="btn btn-gold btn-sm"
                      onClick={() => handleForge(recipe.id)}
                      disabled={!ready}
                      aria-label={`Forge ${result.name} from ${ingredients.map((item) => item.def.name).join(' and ')}`}
                    >
                      Forge
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className="shop-section" aria-label="Card removal service">
          <div className="sub-section-head">
            <div>
              <h2>Trim your deck</h2>
              <p>A lighter deck draws its strongest cards more often.</p>
            </div>
          </div>
          <div className={`shop-service surface ${stock.removeUsed ? 'is-sold' : ''}`}>
            <span className="shop-service__art" aria-hidden="true">
              <Trash2 size={26} />
            </span>
            <div className="shop-service__body">
              <h3>Remove one card</h3>
              <p>
                Pick any card in your deck and it is gone for the rest of the run. Available once per shop. Your deck must
                keep at least 5 cards.
              </p>
              {removalBlockedReason ? <span className="shop-service__note">{removalBlockedReason}</span> : null}
            </div>
            <div className="shop-service__action">
              <span className="shop-price">
                <Coins size={15} aria-hidden="true" /> {removalPrice}
              </span>
              <button type="button" className="btn btn-primary btn-sm" onClick={openRemoval} disabled={!canRemove}>
                {stock.removeUsed ? 'Service used' : 'Remove a card'}
              </button>
            </div>
          </div>
        </section>
      </main>

      <div className="sticky-actions-wrap">
        <div className="sticky-actions">
          <span className="sticky-actions__note hide-xs">
            <ShoppingBag size={15} aria-hidden="true" /> Purchases are saved automatically
          </span>
          <button type="button" className="btn btn-gold" onClick={handleLeave}>
            Leave shop
            <ArrowRight size={17} aria-hidden="true" />
          </button>
        </div>
      </div>

      {removing ? (
        <Modal
          title={`Remove a card · ${removalPrice} gold`}
          onClose={closeRemoval}
          footer={
            <>
              <button type="button" className="btn btn-ghost" onClick={closeRemoval}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary" onClick={confirmRemoval} disabled={!removeUid}>
                {removedCandidate ? `Remove ${getCardDef(removedCandidate.cardId).name}` : 'Choose a card'}
              </button>
            </>
          }
        >
          <p className="modal-lede">
            Choose one card to remove from your deck for the rest of the run. Identical copies are grouped; removing a
            group removes one copy. This costs {removalPrice} gold and cannot be undone.
          </p>
          <DeckBrowser
            deck={run.deck}
            mode="select"
            selectedUid={removeUid}
            onSelect={(uid) => {
              if (removeUid !== uid) {
                setRemoveUid(uid);
                sfx.play('select');
              }
            }}
          />
        </Modal>
      ) : null}
    </div>
  );
}

export default ShopScreen;
