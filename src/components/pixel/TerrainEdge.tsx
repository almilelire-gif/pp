import { useMemo } from 'react';
import { createRng } from '../../lib/rng';

interface TerrainEdgeProps {
  /** `bottom`: el borde se come el final de una escena. `top`: el inicio. */
  side: 'top' | 'bottom';
  seed?: number;
  color?: string;
  className?: string;
}

/**
 * Borde escalonado de píxeles entre una escena y una superficie lisa: el terreno se
 * "rompe" en vez de cortarse en línea recta, como en la referencia.
 */
export function TerrainEdge({ side, seed = 3, color = 'var(--paper)', className = '' }: TerrainEdgeProps) {
  const d = useMemo(() => {
    const rng = createRng(seed);
    const w = 160;
    const h = 10;
    let y = rng.int(3, 7);
    let x = 0;
    let path = `M0 ${h}V${y}`;
    while (x < w) {
      x += rng.int(3, 11);
      y = Math.min(h - 1, Math.max(1, y + rng.pick([-2, -1, 1, 2])));
      path += `H${Math.min(x, w)}V${y}`;
    }
    return `${path}V${h}Z`;
  }, [seed]);

  return (
    <svg
      className={`terrain-edge terrain-edge--${side} ${className}`}
      viewBox="0 0 160 10"
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      <path d={d} fill={color} />
    </svg>
  );
}
