import type { ElementIconProps } from './types';

const INK = '#13251f';

/**
 * Elemental sigils: fire, water, grass, electric, earth, frost and neutral ('none').
 * Drawn on a 24px grid with a bold ink outline so they stay readable at 16px.
 */
export function ElementIcon({ element, className }: ElementIconProps) {
  if (element === 'fire') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
        <path
          d="M12.6 2.2c.4 3.1 4.9 4.4 4.5 9.1 1-.5 1.6-1.5 1.8-2.6 1.5 2.1 2.3 4.2 1.9 6.5-.6 3.8-3.6 6.2-7.6 6.2-4.2 0-7.4-2.7-7.7-6.6-.2-2.6.9-5.1 2.9-6.8-.1 1.3.3 2.4 1 3 .2-3.9 2-6.9 3.2-8.8z"
          fill="#FF7A3D"
          stroke={INK}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path
          d="M12.1 11.2c1.6 1.5 3.1 2.8 2.9 5-.2 1.9-1.5 3.2-3.2 3.2-1.8 0-3.1-1.3-3.1-3.1 0-2.1 2.2-3.2 3.4-5.1z"
          fill="#FFD37A"
        />
        <path d="M9.3 7.6c-.6 1.2-.9 2.4-.8 3.6" fill="none" stroke="#FFD37A" strokeWidth="1.2" strokeLinecap="round" opacity="0.8" />
      </svg>
    );
  }

  if (element === 'water') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
        <path
          d="M12 2.3c2.8 3.5 7.2 7.5 7.2 12.2 0 4.2-3 7.2-7.2 7.2s-7.2-3-7.2-7.2C4.8 9.8 9.2 5.8 12 2.3z"
          fill="#52B7F2"
          stroke={INK}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path
          d="M7.2 16.2c1.4.9 2.7.4 3.7-.4 1-.8 2.1-1.2 3.3-.5 1 .6 1.8.7 2.7.3"
          fill="none"
          stroke="#D6F8F5"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path d="M9 8.7c-1 1.2-1.7 2.5-2 3.8" fill="none" stroke="#D6F8F5" strokeWidth="1.5" strokeLinecap="round" opacity="0.85" />
        <circle cx="15.3" cy="13.1" r="1" fill="#E6FDFB" opacity="0.9" />
      </svg>
    );
  }

  if (element === 'grass') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
        <path
          d="M20.6 3.1c.5 7.4-2.2 13.5-8.2 15.6-2.2.8-4.3.8-6 .2 2.9-.7 5.2-2 6.8-4.2-2.6 1.4-5.3 2-7.9 1.8C6.9 10 11.6 4.9 20.6 3.1z"
          fill="#74C25A"
          stroke={INK}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path
          d="M19.2 4.7c-4.7 4.6-7.8 8.6-9.6 12.5"
          fill="none"
          stroke="#183627"
          strokeWidth="1.45"
          strokeLinecap="round"
        />
        <path d="M13.8 9.7c1.5.1 2.7.5 3.7 1.2M11.7 12.7c1.2 0 2.3.3 3.2.8" fill="none" stroke="#C9EF8F" strokeWidth="1.25" strokeLinecap="round" />
      </svg>
    );
  }

  if (element === 'electric') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
        <path
          d="M13.3 1.9 4.6 13.3h5.6l-1.2 8.8 9.1-12.1h-5.8l1-8.1z"
          fill="#FFD24A"
          stroke={INK}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path d="M12.7 4.9 7.9 11.4h4.3L10.8 18" fill="none" stroke="#FFF4BF" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M18.9 3.6 20.7 2.3M19.6 7.2l2.1-.1" fill="none" stroke="#FFE27A" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (element === 'earth') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
        <path
          d="M3.2 19.2 6.8 9.4l5-4.6 6.2 2.4 3 6.2-2 5.8z"
          fill="#C48A4E"
          stroke={INK}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path d="M6.8 9.4h6.3l-1.3 5.2-5.7-.6z" fill="#E7BC82" />
        <path d="M11.8 4.8l4.4 4.5" fill="none" stroke={INK} strokeWidth="1.25" strokeLinecap="round" opacity="0.65" />
        <path
          d="M4.2 16.2h5.2l1.8 2.8H3.4"
          fill="none"
          stroke="#8F5C2B"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.85"
        />
        <path d="M15.6 13.6 18.8 14.4" fill="none" stroke={INK} strokeWidth="1.2" strokeLinecap="round" opacity="0.55" />
      </svg>
    );
  }

  if (element === 'frost') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
        <g fill="none" stroke={INK} strokeWidth="4.6" strokeLinecap="round">
          <path d="M12 2.6v18.8M3.9 7.3l16.2 9.4M20.1 7.3 3.9 16.7" />
        </g>
        <g fill="none" stroke="#A6DCEF" strokeWidth="2.4" strokeLinecap="round">
          <path d="M12 2.6v18.8M3.9 7.3l16.2 9.4M20.1 7.3 3.9 16.7" />
          <path d="M12 6.2 9.4 4M12 6.2 14.6 4M12 17.8l-2.6 2.2M12 17.8l2.6 2.2M6.5 9.4l-3.1-.2M6.5 14.6l-3.1.2M17.5 9.4l3.1-.2M17.5 14.6l3.1.2" />
        </g>
        <circle cx="12" cy="12" r="2.4" fill="#EAF9FF" stroke={INK} strokeWidth="1.4" />
      </svg>
    );
  }

  // 'none' — neutral sparkle
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path
        d="M12 2.1c.8 5 2.9 7.1 7.9 7.9-5 .8-7.1 2.9-7.9 7.9-.8-5-2.9-7.1-7.9-7.9 5-.8 7.1-2.9 7.9-7.9z"
        fill="#E8C98A"
        stroke={INK}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path d="M12 6.5c.35 2.1 1.35 3.1 3.45 3.5-2.1.4-3.1 1.4-3.45 3.5-.35-2.1-1.35-3.1-3.45-3.5 2.1-.4 3.1-1.4 3.45-3.5z" fill="#FFF1C9" />
      <path d="M18.6 16.2c.2 1.4.8 2 2.2 2.2-1.4.2-2 .8-2.2 2.2-.2-1.4-.8-2-2.2-2.2 1.4-.2 2-.8 2.2-2.2z" fill="#FFE3A3" stroke={INK} strokeWidth="1.1" strokeLinejoin="round" />
    </svg>
  );
}
