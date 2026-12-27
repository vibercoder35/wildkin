import { useState } from 'react';
import { ArrowRight, Check, Coins, ShoppingBag, Sparkles, Trash2 } from 'lucide-react';
import { sfx } from '../audio/sound';
import { RelicArt } from '../art/RelicArt';
import { getCardDef, getRelicDef, relicAmount } from '../game/rules';
import {
  getShopCardPrice,
  getShopRelicPrice,
  getShopRemovalPrice,
} from '../game/run';
import type { CardInstance } from '../game/types';
import { CardView } from './CardView';
import { keywordHelpSuffix } from './KeywordText';
import { Modal } from './Modal';
import type { RunScreenProps } from './ScreenProps';
import { RunHud } from './RunHud';

/** The Wandering Shop: relics, cards, and a one-time card removal service. */
export function ShopScreen({ run, actions, muted, onMute, onDeck, onBag, onMenu }: RunScreenProps) {
  const stock = run.shop;
  const [removing, setRemoving] = useState(false);
  const [removeUid, setRemoveUid] = useState<string | null>(null);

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
              shelves. Everything here is yours for a price.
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
            <span className="chip chip--gold hide-xs">
              <Sparkles size={13} aria-hidden="true" /> {stock.cardIds.length} cards
            </span>
          </div>
          <div className="shop-cards">
            {stock.cardIds.map((cardId) => {
              const def = getCardDef(cardId);
              const sold = stock.soldCards.includes(cardId);
              const price = getShopCardPrice(run, cardId);
              const afford = run.gold >= price;
              return (
                <article key={cardId} className={`shop-item shop-card-item surface ${sold ? 'is-sold' : ''}`}>
                  <div className="shop-card-item__card">
                    <CardView cardId={cardId} />
                    {sold ? (
                      <span className="shop-card-item__stamp">
                        <Check size={15} aria-hidden="true" /> Sold
                      </span>
                    ) : null}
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
            Choose one card to remove from your deck for the rest of the run. This costs {removalPrice} gold and cannot be
            undone.
          </p>
          <div className="card-grid card-grid--remove">
            {run.deck.map((inst) => {
              const def = getCardDef(inst.cardId);
              const selected = inst.uid === removeUid;
              return (
                <button
                  key={inst.uid}
                  type="button"
                  className={`card-btn ${selected ? 'is-chosen' : ''}`}
                  onClick={() => {
                    if (removeUid !== inst.uid) {
                      setRemoveUid(inst.uid);
                      sfx.play('select');
                    }
                  }}
                  aria-pressed={selected}
                  aria-label={`${def.name}${inst.upgraded ? ' plus' : ''}. ${def.text}${keywordHelpSuffix(def.text)}`}
                >
                  <CardView cardId={inst.cardId} upgraded={inst.upgraded} keywordsInButton />
                  {selected ? (
                    <span className="reward-card-check" aria-hidden="true">
                      <Check size={16} strokeWidth={3.2} />
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

export default ShopScreen;
