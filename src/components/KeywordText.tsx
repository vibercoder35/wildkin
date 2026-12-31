import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';

export const KEYWORD_TIPS: Record<string, string> = {
  'Super effective': 'Fire beats Grass, Grass beats Water, Water beats Fire, and Electric beats Water. Super effective hits deal 1.5× damage. The reverse matchup deals 0.75×.',
  Block: 'Block absorbs damage. Your Block resets at the start of your next turn. Enemy Block resets at the start of the enemy’s turn.',
  Burn: 'At the end of that monster’s turn, it takes damage equal to its Burn (this ignores Block). Then Burn drops by 1.',
  Weak: 'A Weak monster deals 25% less attack damage. Weak drops by 1 at the end of its turn.',
  Vulnerable: 'A Vulnerable monster takes 50% more attack damage. Vulnerable drops by 1 at the end of its turn.',
  Strength: 'Each point of Strength adds +1 damage to every attack hit. It lasts for the whole battle.',
  Energy: 'Energy pays for cards. You get 3 Energy at the start of every turn. Swapping wildkin costs 1 Energy.',
  Exhaust: 'After you play an Exhaust card, it is removed from your deck for the rest of this battle.',
  Capture: 'When a wild enemy is below 30% HP, play a Capture Orb or press Catch to recruit it and add its cards to your deck.',
  Catch: 'When a wild enemy is below 30% HP, play a Capture Orb or press Catch to recruit it and add its cards to your deck.',
  Switch: 'Swapping the active wildkin costs 1 Energy. Switch cards do it for free.',
};

export const KEYWORD_SHORT: Record<string, string> = {
  'Super effective': '1.5× damage',
  Block: 'absorbs damage, resets next turn',
  Burn: 'damage at end of turn, ignores Block',
  Weak: 'deals 25% less damage',
  Vulnerable: 'takes 50% more damage',
  Strength: '+1 damage per attack hit',
  Energy: 'pays for cards',
  Exhaust: 'removed after play this battle',
  Capture: 'recruit a wild enemy below 30% HP',
  Catch: 'recruit a wild enemy below 30% HP',
  Switch: 'free swap without spending Energy',
};

const KEYWORD_RE = /(Super effective|Vulnerable|Strength|Capture|Exhaust|Energy|Switch|Block|Burn|Weak|Catch)/g;

const TIP_EDGE = 8;
const TIP_GAP = 8;

interface TipPosition {
  left: number;
  top: number;
}

/** Only one keyword tooltip stays open at a time. */
let closeActiveKeywordTip: (() => void) | null = null;

function claimKeywordTip(close: () => void): void {
  if (closeActiveKeywordTip && closeActiveKeywordTip !== close) closeActiveKeywordTip();
  closeActiveKeywordTip = close;
}

function releaseKeywordTip(close: () => void): void {
  if (closeActiveKeywordTip === close) closeActiveKeywordTip = null;
}

/** True while some part of the keyword is visible inside the viewport and its clipping ancestors. */
function isAnchorVisible(anchor: HTMLElement): boolean {
  const rect = anchor.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return false;
  if (rect.right <= 0 || rect.bottom <= 0 || rect.left >= window.innerWidth || rect.top >= window.innerHeight) {
    return false;
  }

  for (
    let el = anchor.parentElement;
    el && el !== document.body && el !== document.documentElement;
    el = el.parentElement
  ) {
    const style = getComputedStyle(el);
    if (style.overflowX === 'visible' && style.overflowY === 'visible') continue;
    const clip = el.getBoundingClientRect();
    if (style.overflowX !== 'visible' && (rect.right <= clip.left || rect.left >= clip.right)) return false;
    if (style.overflowY !== 'visible' && (rect.bottom <= clip.top || rect.top >= clip.bottom)) return false;
  }
  return true;
}

interface KeywordProps {
  word: string;
  tip: string;
  interactive: boolean;
}

/**
 * One hoverable / tappable keyword. The tip renders in a fixed portal so card
 * and scroll containers cannot clip it, and it sits next to the keyword while
 * staying inside the viewport.
 */
function Keyword({ word, tip, interactive }: KeywordProps) {
  const anchorRef = useRef<HTMLElement | null>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const [pinned, setPinned] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [hoverDismissed, setHoverDismissed] = useState(false);
  const [position, setPosition] = useState<TipPosition | null>(null);
  const visible = pinned || (hovered && !hoverDismissed);
  const tipId = useId();

  const setAnchor = useCallback((node: HTMLElement | null) => {
    anchorRef.current = node;
  }, []);

  const close = useCallback(() => {
    setPinned(false);
    setHovered(false);
    setHoverDismissed(false);
  }, []);

  const place = useCallback(() => {
    const anchor = anchorRef.current;
    const bubble = bubbleRef.current;
    if (!anchor || !bubble) return;
    if (!isAnchorVisible(anchor)) {
      close();
      return;
    }

    const rect = anchor.getBoundingClientRect();
    const bubbleWidth = bubble.offsetWidth;
    const bubbleHeight = bubble.offsetHeight;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const centered = rect.left + rect.width / 2 - bubbleWidth / 2;
    const maxLeft = Math.max(TIP_EDGE, vw - bubbleWidth - TIP_EDGE);
    const left = Math.min(Math.max(centered, TIP_EDGE), maxLeft);

    let top = rect.top - bubbleHeight - TIP_GAP;
    if (top < TIP_EDGE) {
      const below = rect.bottom + TIP_GAP;
      top =
        below + bubbleHeight <= vh - TIP_EDGE
          ? below
          : Math.max(TIP_EDGE, vh - bubbleHeight - TIP_EDGE);
    }

    const next = { left: Math.round(left), top: Math.round(top) };
    setPosition((prev) => (prev && prev.left === next.left && prev.top === next.top ? prev : next));
  }, [close]);

  useLayoutEffect(() => {
    if (visible) place();
  }, [visible, place]);

  useLayoutEffect(() => {
    if (!visible) return;
    claimKeywordTip(close);
    return () => releaseKeywordTip(close);
  }, [visible, close]);

  useEffect(() => {
    if (!visible) return;
    const onViewportChange = () => place();
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (target && (anchorRef.current?.contains(target) || bubbleRef.current?.contains(target))) return;
      close();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      // Keep Escape from also closing a modal that contains the keyword.
      event.stopPropagation();
      close();
    };
    const onFocusIn = (event: FocusEvent) => {
      const target = event.target as Node | null;
      if (target && (anchorRef.current?.contains(target) || bubbleRef.current?.contains(target))) return;
      close();
    };
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('focusin', onFocusIn, true);
    return () => {
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange, true);
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('focusin', onFocusIn, true);
    };
  }, [visible, place, close]);

  const onPointerEnter = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType === 'touch') return;
    setHovered(true);
    setHoverDismissed(false);
  };

  const onPointerLeave = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType === 'touch') return;
    setHovered(false);
    setHoverDismissed(false);
  };

  const onClick = (event: ReactMouseEvent<HTMLElement>) => {
    // Keywords can sit inside card buttons. Toggle the tip without picking or playing the card.
    event.preventDefault();
    event.stopPropagation();
    if (pinned) {
      setPinned(false);
      if (hovered) setHoverDismissed(true);
    } else if (hovered && !hoverDismissed) {
      setPinned(true);
    } else {
      setPinned(true);
      setHoverDismissed(false);
    }
  };

  return (
    <>
      {interactive ? (
        <button
          ref={setAnchor}
          type="button"
          className="kw"
          aria-label={`${word} keyword. Show explanation`}
          aria-expanded={visible}
          aria-describedby={visible ? tipId : undefined}
          onPointerEnter={onPointerEnter}
          onPointerLeave={onPointerLeave}
          onClick={onClick}
        >
          {word}
        </button>
      ) : (
        <span
          ref={setAnchor}
          className="kw"
          aria-describedby={visible ? tipId : undefined}
          onPointerEnter={onPointerEnter}
          onPointerLeave={onPointerLeave}
          onClick={onClick}
        >
          {word}
        </span>
      )}
      {visible
        ? createPortal(
            <div
              ref={bubbleRef}
              id={tipId}
              className="kw-tip"
              role="tooltip"
              style={{
                left: position?.left ?? 0,
                top: position?.top ?? 0,
                visibility: position ? 'visible' : 'hidden',
              }}
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => event.stopPropagation()}
            >
              {tip}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

export interface KeywordTextProps {
  text: string;
  className?: string;
  /** Set false inside a button so keywords do not create nested controls. */
  interactive?: boolean;
}

/** Renders rules text with hoverable and tappable keyword explanations. */
export function KeywordText({ text, className, interactive = true }: KeywordTextProps) {
  const parts: ReactNode[] = [];
  let last = 0;
  let match: RegExpExecArray | null;
  const re = new RegExp(KEYWORD_RE.source, 'g');
  let key = 0;

  while ((match = re.exec(text)) !== null) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    const word = match[0];
    parts.push(<Keyword key={`kw-${key}`} word={word} tip={KEYWORD_TIPS[word]} interactive={interactive} />);
    key += 1;
    last = match.index + word.length;
  }
  if (last < text.length) parts.push(text.slice(last));

  return <span className={className}>{parts}</span>;
}

/** Unique keyword tips that appear in a piece of rules text (used in compact touch UI). */
export function keywordTipsIn(text: string): Array<{ word: string; tip: string; short: string }> {
  const found: Array<{ word: string; tip: string; short: string }> = [];
  const seen = new Set<string>();
  const re = new RegExp(KEYWORD_RE.source, 'g');
  let match: RegExpExecArray | null;
  while ((match = re.exec(text)) !== null) {
    const word = match[0];
    if (seen.has(word)) continue;
    seen.add(word);
    const tip = KEYWORD_TIPS[word];
    if (tip) found.push({ word, tip, short: `${word}: ${KEYWORD_SHORT[word] ?? tip}` });
  }
  return found;
}

/** Full keyword definitions to append to a card button's accessible name. */
export function keywordHelpSuffix(text: string): string {
  const tips = keywordTipsIn(text);
  if (tips.length === 0) return '';
  return ` Keyword help: ${tips.map(({ word, tip }) => `${word}: ${tip}`).join(' ')}`;
}
