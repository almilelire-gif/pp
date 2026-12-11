import { useMemo } from 'react';
import type { ColorSprite } from './medals';

/** Pinta un sprite a color con rectángulos agrupados por filas, nítido a cualquier escala. */
export function ColorPixels({ sprite, scale = 2, className }: { sprite: ColorSprite; scale?: number; className?: string }) {
  const runs = useMemo(() => {
    const out: { x: number; y: number; w: number; fill: string }[] = [];
    sprite.rows.forEach((row, y) => {
      let x = 0;
      while (x < row.length) {
        const c = row[x];
        let end = x + 1;
        while (end < row.length && row[end] === c) end++;
        const fill = sprite.palette[c];
        if (fill) out.push({ x, y, w: end - x, fill });
        x = end;
      }
    });
    return out;
  }, [sprite]);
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
