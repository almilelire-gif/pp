import { useMemo } from 'react';
import type { Shade, Sprite } from './sprites';

/**
 * Pinta un sprite de 4 tonos como SVG nítido. Junta los píxeles seguidos del mismo
 * tono de cada fila en un solo rectángulo: un sprite de 40×24 baja de ~600 nodos a ~150.
 */
export function PixelSprite({ sprite, scale = 2, className }: { sprite: Sprite; scale?: number; className?: string }) {
  const runs = useMemo(() => {
    const out: { x: number; y: number; w: number; c: Shade }[] = [];
    sprite.rows.forEach((row, y) => {
      let x = 0;
      while (x < row.length) {
        const c = row[x];
        let end = x + 1;
        while (end < row.length && row[end] === c) end++;
        if (c !== '.') out.push({ x, y, w: end - x, c: c as Shade });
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
        <rect key={`${r.x}-${r.y}`} x={r.x} y={r.y} width={r.w} height={1} className={`gb-${r.c}`} />
      ))}
    </svg>
  );
}
