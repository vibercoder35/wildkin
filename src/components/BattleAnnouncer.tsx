import { useEffect, useRef, useState } from 'react';

export interface BattleAnnouncerProps {
  /** Message to read to assistive tech. */
  message: string;
  /** Changes whenever a new announcement should be spoken, even when the text repeats. */
  nonce: number;
}

/**
 * Visually hidden polite live region for battle narration.
 * Clears briefly before each new message so repeating text is announced again.
 */
export function BattleAnnouncer({ message, nonce }: BattleAnnouncerProps) {
  const [text, setText] = useState(message);
  const initial = useRef(true);

  useEffect(() => {
    if (initial.current) {
      initial.current = false;
      setText(message);
      return;
    }
    if (!message) {
      setText('');
      return;
    }
    setText('');
    const timer = window.setTimeout(() => setText(message), 40);
    return () => window.clearTimeout(timer);
  }, [message, nonce]);

  return (
    <div className="sr-only battle-announcer" role="status" aria-live="polite" aria-atomic="true">
      {text}
    </div>
  );
}

export default BattleAnnouncer;
