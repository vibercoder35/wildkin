import { useId, useMemo, useState } from 'react';
import { Check, Eye, EyeOff, FilterX } from 'lucide-react';
import { sfx } from '../audio/sound';
import {
  createDefaultDeckFilters,
  DECK_TYPE_OPTIONS,
  DECK_UPGRADE_OPTIONS,
  filterDeckGroups,
  groupDeck,
  hasActiveDeckFilters,
  type DeckElementFilter,
  type DeckFilters,
  type DeckGroup,
  type DeckTypeFilter,
  type DeckUpgradeFilter,
} from '../game/deck';
import { ELEMENT_ORDER, ELEMENT_INFO, getCardStats } from '../game/rules';
import { getUpgradeVariants } from '../game/cardUpgrades';
import { analyzeDeck } from '../game/deckCheck';
import type { CardInstance } from '../game/types';
import { CardView } from './CardView';
import '../styles/deck-check.css';

export interface DeckBrowserProps {
  deck: readonly CardInstance[];
  /** `view` shows the deck; `select` lets the player pick one copy for a one-copy action. */
  mode?: 'view' | 'select';
  /** Uid of the selected copy in select mode. */
  selectedUid?: string | null;
  /** Called with one underlying copy uid when a group is picked in select mode. */
  onSelect?: (uid: string) => void;
}

const ELEMENT_OPTIONS: Array<{ value: DeckElementFilter; label: string }> = [
  { value: 'all', label: 'All elements' },
  ...ELEMENT_ORDER.map((element) => ({ value: element as DeckElementFilter, label: ELEMENT_INFO[element].label })),
  { value: 'none', label: ELEMENT_INFO.none.label },
];

function upgradePathLabel(group: DeckGroup): string {
  return getUpgradeVariants(group.def).find((variant) => variant.path === group.upgradePath)?.label ?? 'Classic';
}

function groupAriaLabel(group: DeckGroup, showUpgraded: boolean, count: number, selectMode: boolean): string {
  const def = group.def;
  const path = group.upgraded ? group.upgradePath : 'a';
  const stats = getCardStats(def, showUpgraded, path);
  const copies = `${count} ${count === 1 ? 'copy' : 'copies'} in deck`;
  const state = group.upgraded
    ? group.upgradePath === 'b'
      ? `Upgraded, ${upgradePathLabel(group)} path`
      : 'Upgraded'
    : showUpgraded
      ? 'Classic upgrade preview'
      : 'Base';
  const action = selectMode ? ' Choose one copy to remove.' : '';
  return `${stats.name}. ${state}. ${copies}. ${stats.text}${action}`;
}

/**
 * Shared deck reviewer: groups identical copies by card and upgrade state,
 * filters by type, element, and upgrade state, and previews upgrades on demand.
 */
export function DeckBrowser({ deck, mode = 'view', selectedUid = null, onSelect }: DeckBrowserProps) {
  const selectMode = mode === 'select';
  const [filters, setFilters] = useState<DeckFilters>(createDefaultDeckFilters);
  const [previewKeys, setPreviewKeys] = useState<Set<string>>(() => new Set());
  const idPrefix = useId();

  const allGroups = useMemo(() => groupDeck(deck), [deck]);
  const visibleGroups = useMemo(() => filterDeckGroups(allGroups, filters), [allGroups, filters]);
  const filtersActive = hasActiveDeckFilters(filters);
  const deckCheck = useMemo(() => analyzeDeck(deck), [deck]);
  const maxCurveCount = Math.max(1, ...deckCheck.curve.map((bucket) => bucket.count));

  const totalCards = deck.length;
  const totalGroups = allGroups.length;
  const visibleCards = visibleGroups.reduce((sum, group) => sum + group.count, 0);
  const groupWord = (count: number) => (count === 1 ? 'group' : 'groups');
  const resultText = filtersActive
    ? `Showing ${visibleCards} of ${totalCards} ${totalCards === 1 ? 'card' : 'cards'} · ${visibleGroups.length} ${groupWord(visibleGroups.length)}`
    : `${totalCards} ${totalCards === 1 ? 'card' : 'cards'} · ${totalGroups} ${groupWord(totalGroups)}`;

  const updateFilter = <K extends keyof DeckFilters>(key: K, value: DeckFilters[K]) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    sfx.play('click');
  };

  const clearFilters = () => {
    setFilters(createDefaultDeckFilters());
    sfx.play('click');
  };

  const togglePreview = (key: string) => {
    setPreviewKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
    sfx.play('select');
  };

  return (
    <div className="deck-browser">
      <div className="deck-filters" role="group" aria-label="Deck filters">
        <div className="deck-filter">
          <label htmlFor={`${idPrefix}-type`}>Type</label>
          <select
            id={`${idPrefix}-type`}
            className="deck-filter__select"
            value={filters.type}
            onChange={(event) => updateFilter('type', event.target.value as DeckTypeFilter)}
          >
            {DECK_TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div className="deck-filter">
          <label htmlFor={`${idPrefix}-element`}>Element</label>
          <select
            id={`${idPrefix}-element`}
            className="deck-filter__select"
            value={filters.element}
            onChange={(event) => updateFilter('element', event.target.value as DeckElementFilter)}
          >
            {ELEMENT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div className="deck-filter">
          <label htmlFor={`${idPrefix}-upgrade`}>Upgrade</label>
          <select
            id={`${idPrefix}-upgrade`}
            className="deck-filter__select"
            value={filters.upgraded}
            onChange={(event) => updateFilter('upgraded', event.target.value as DeckUpgradeFilter)}
          >
            {DECK_UPGRADE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-sm deck-clear-filters"
          onClick={clearFilters}
          disabled={!filtersActive}
        >
          <FilterX size={15} aria-hidden="true" />
          Clear filters
        </button>
      </div>

      {!selectMode && deckCheck.total > 0 ? (
        <section className="deck-check" aria-label="Deck check" data-deck-check>
          <div className="deck-check__head">
            <h3 className="deck-check__title">Deck check</h3>
            <span className="deck-check__total">
              Whole deck · {deckCheck.total} {deckCheck.total === 1 ? 'card' : 'cards'}
            </span>
          </div>
          <div className="deck-check__body">
            <div className="deck-check__curve" role="group" aria-label="Energy curve">
              <span className="deck-check__subhead">Energy curve</span>
              <ul className="deck-check__bars">
                {deckCheck.curve.map((bucket) => (
                  <li
                    key={bucket.cost}
                    className="deck-check__bar-row"
                    data-curve-cost={bucket.cost >= 4 ? '4+' : String(bucket.cost)}
                  >
                    <span className="deck-check__bar-label">{bucket.label}</span>
                    <span className="deck-check__bar-track" aria-hidden="true">
                      <span
                        className="deck-check__bar-fill"
                        style={{ width: `${Math.round((bucket.count / maxCurveCount) * 100)}%` }}
                      />
                    </span>
                    <span className="deck-check__bar-count" aria-label={`${bucket.count} ${bucket.count === 1 ? 'card' : 'cards'}`}>
                      {bucket.count}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="deck-check__facts" role="group" aria-label="Deck totals">
              <div className="deck-check__fact" data-stat="attacks">
                <span>Attacks</span>
                <strong>{deckCheck.attacks}</strong>
              </div>
              <div className="deck-check__fact" data-stat="skills">
                <span>Skills</span>
                <strong>{deckCheck.skills}</strong>
              </div>
              <div className="deck-check__fact" data-stat="powers">
                <span>Powers</span>
                <strong>{deckCheck.powers}</strong>
              </div>
              <div className="deck-check__fact" data-stat="other" title="Capture cards and other utility cards">
                <span>Other</span>
                <strong>{deckCheck.other}</strong>
              </div>
              <div className="deck-check__fact" data-stat="block">
                <span>Block cards</span>
                <strong>{deckCheck.blockCards}</strong>
                {deckCheck.totalBlock > 0 ? <small>{deckCheck.totalBlock} Block total</small> : null}
              </div>
              <div className="deck-check__fact" data-stat="upgrades">
                <span>Upgrades</span>
                <strong>
                  {deckCheck.upgraded} of {deckCheck.total}
                </strong>
              </div>
            </div>
          </div>
          {deckCheck.hints.length > 0 ? (
            <ul className="deck-check__hints" aria-label="Deck tips">
              {deckCheck.hints.map((hint) => (
                <li key={hint}>{hint}</li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}

      <p className="deck-result-count" role="status" aria-live="polite">
        {resultText}
      </p>

      {visibleGroups.length === 0 ? (
        <div className="deck-empty">
          <p>{totalCards === 0 ? 'Your deck has no cards.' : 'No cards match these filters.'}</p>
          {filtersActive ? (
            <button type="button" className="btn btn-ghost btn-sm" onClick={clearFilters}>
              Clear filters to see every card
            </button>
          ) : null}
        </div>
      ) : (
        <div className={`deck-grid ${selectMode ? 'deck-grid--select' : 'deck-grid--view'}`}>
          {visibleGroups.map((group) => {
            const isUpgradedCard = group.upgraded;
            const previewing = !isUpgradedCard && previewKeys.has(group.key);
            const showUpgraded = isUpgradedCard || previewing;
            const selected = selectMode && selectedUid !== null && group.uids.includes(selectedUid);
            const countLabel = `×${group.count}`;
            const previewButton = !isUpgradedCard ? (
              <button
                type="button"
                className={`deck-upgrade-preview ${previewing ? 'is-active' : ''}`}
                onClick={() => togglePreview(group.key)}
                aria-pressed={previewing}
                aria-label={
                  previewing
                    ? `Stop previewing upgrade for ${group.def.name}`
                    : `Preview upgraded version of ${group.def.name} for all ${group.count} ${group.count === 1 ? 'copy' : 'copies'}`
                }
                title={previewing ? 'Back to base card' : 'Show upgraded card'}
              >
                {previewing ? <EyeOff size={14} aria-hidden="true" /> : <Eye size={14} aria-hidden="true" />}
                {previewing ? 'Showing upgrade' : 'Preview upgrade'}
              </button>
            ) : null;

            return (
              <article
                key={group.key}
                className={`deck-group ${isUpgradedCard ? 'deck-group--upgraded' : ''} ${previewing ? 'deck-group--previewing' : ''} ${selected ? 'deck-group--chosen' : ''}`}
                data-card-id={group.cardId}
                data-upgraded={group.upgraded ? 'true' : 'false'}
                data-upgrade-path={isUpgradedCard ? group.upgradePath : 'a'}
                data-count={group.count}
              >
                <div className="deck-group__card">
                  {selectMode ? (
                    <button
                      type="button"
                      className={`card-btn deck-group__select ${selected ? 'is-chosen' : ''}`}
                      onClick={() => {
                        if (!onSelect) return;
                        const uid = selected && selectedUid ? selectedUid : group.representative.uid;
                        onSelect(uid);
                      }}
                      aria-pressed={selected}
                      aria-label={groupAriaLabel(group, showUpgraded, group.count, true)}
                    >
                      <CardView
                        cardId={group.cardId}
                        upgraded={showUpgraded}
                        upgradePath={isUpgradedCard ? group.upgradePath : 'a'}
                        keywordsInButton
                      />
                      {selected ? (
                        <span className="reward-card-check deck-group__check" aria-hidden="true">
                          <Check size={16} strokeWidth={3.2} />
                        </span>
                      ) : null}
                    </button>
                  ) : (
                    <CardView
                      cardId={group.cardId}
                      upgraded={showUpgraded}
                      upgradePath={isUpgradedCard ? group.upgradePath : 'a'}
                    />
                  )}
                  <span className="deck-group__count" aria-label={`${group.count} ${group.count === 1 ? 'copy' : 'copies'}`}>
                    {countLabel}
                  </span>
                  {isUpgradedCard ? (
                    <span className="deck-group__flag deck-group__flag--upgraded">
                      {group.upgradePath === 'b' ? `Upgraded · ${upgradePathLabel(group)}` : 'Upgraded'}
                    </span>
                  ) : previewing ? (
                    <span className="deck-group__flag deck-group__flag--preview">Upgrade preview</span>
                  ) : null}
                </div>
                {previewButton}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default DeckBrowser;
