import { useId, useState, type ReactNode } from 'react';
import type { CSSProperties } from 'react';

export interface TipProps {
  tip: ReactNode;
  children: ReactNode;
  className?: string;
  triggerClassName?: string;
  /** Tooltip horizontal alignment. */
  align?: 'center' | 'left' | 'right';
  label?: string;
}

/**
 * Hover + tap tooltip. The trigger is a real button so it works on touch and
 * with the keyboard. Used for status chips, intent icons and info badges.
 */
export function Tip({ tip, children, className = '', triggerClassName = '', align = 'center', label }: TipProps) {
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const visible = open || hovered;
  const id = useId();
  const bubbleStyle = {
    transform: align === 'center' ? 'translateX(-50%)' : align === 'left' ? 'translateX(-12%)' : 'translateX(-88%)',
  } as CSSProperties;
  const wrapStyle = { position: 'relative' } as CSSProperties;

  return (
    <span
      className={`tip-wrap ${className}`}
      style={wrapStyle}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <button
        type="button"
        className={`tip-trigger ${triggerClassName}`}
        aria-label={label}
        aria-describedby={visible ? id : undefined}
        aria-expanded={visible}
        onClick={(event) => {
          event.stopPropagation();
          setOpen((v) => !v);
        }}
        onBlur={() => setOpen(false)}
      >
        {children}
      </button>
      {visible ? (
        <span className="tip-bubble" id={id} role="tooltip" style={bubbleStyle}>
          {tip}
        </span>
      ) : null}
    </span>
  );
}

export default Tip;
