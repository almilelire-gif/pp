import { useMemo } from 'react';
import { colorRuns, type ColorSprite } from './colorSprite';

/** Pinta un sprite a color con rectángulos agrupados por filas, nítido a cualquier escala. */
export function ColorPixels({ sprite, scale = 2, className }: { sprite: ColorSprite; scale?: number; className?: string }) {
  const runs = useMemo(() => colorRuns(sprite.rows, sprite.palette), [sprite]);
  return (
    <svg
      className={className}
      viewBox={`0 0 ${sprite.w} ${sprite.h}`}
      width={sprite.w * scale}
      height={sprite.h * scale}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      {runs.map((r) => (
        <rect key={`${r.x}-${r.y}`} x={r.x} y={r.y} width={r.w} height={1} fill={r.fill} />
      ))}
    </svg>
  );
}
