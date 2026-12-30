import type { CSSProperties } from 'react';

const RAYS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

/** Sparkle burst shown when a wildkin is caught. Sits inside a positioned parent. */
export function CatchBurst() {
  return (
    <span className="catch-burst" aria-hidden="true">
      {RAYS.map((index) => (
        <span
          key={index}
          className="catch-burst__ray"
          style={
            {
              '--ray-angle': `${index * 36}deg`,
              '--ray-delay': `${(index % 5) * 45}ms`,
              '--ray-dist': `${48 + (index % 3) * 12}px`,
            } as CSSProperties
          }
        />
      ))}
    </span>
  );
}
