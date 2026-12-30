import { useId } from 'react';

/**
 * Unique, DOM-safe id prefix for SVG defs inside one art instance.
 * Two copies of the same wildkin on one screen get different prefixes,
 * so their gradients and filters never collide.
 */
export function useArtUid(prefix = 'wk'): string {
  const raw = useId();
  return `${prefix}-${raw.replace(/[^a-zA-Z0-9_-]/g, '')}`;
}
