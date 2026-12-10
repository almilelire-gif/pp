import { useId, useMemo, useRef } from 'react';
import { useParallax, usePauseOffscreen } from '../../motion/hooks';
import { buildScene, type SceneOptions } from './scenes';

interface PixelSceneProps extends Omit<SceneOptions, 'idPrefix' | 'w' | 'h'> {
  w?: number;
  h?: number;
  className?: string;
  /** Mueve las capas a distinta velocidad con el scroll. */
  parallax?: boolean;
  /** Sin vida ambiental (tarjetas pequeñas, listas). */
  still?: boolean;
  /** Alineación del recorte cuando la escena no cabe entera. */
  align?: 'xMidYMax' | 'xMinYMax' | 'xMaxYMax' | 'xMidYMid';
  label?: string;
}

/** Paisaje pixel art procedural: siempre igual para la misma semilla. */
export function PixelScene({ className = '', parallax = false, still = false, align = 'xMidYMax', label, w = 320, h = 180, ...opts }: PixelSceneProps) {
  const rawId = useId();
  const idPrefix = `px${rawId.replace(/[^a-zA-Z0-9]/g, '')}`;
  const ref = useRef<HTMLDivElement>(null);
  const { biome, seed, horizon, tree, landmark, sunflowers, rays, tufts, clearLeft, cloudZone, treeX, treeSize } = opts;
  const layers = useMemo(
    () => buildScene({ biome, seed, w, h, horizon, tree, landmark, sunflowers, rays, tufts, clearLeft, cloudZone, treeX, treeSize, idPrefix }),
    [biome, seed, w, h, horizon, tree, landmark, sunflowers, rays, tufts, cloudZone?.join(), clearLeft, treeX, treeSize, idPrefix],
  );
  usePauseOffscreen(ref, !still);
  useParallax(ref, parallax);

  return (
    <div
      ref={ref}
      className={`px-scene${still ? ' px-scene--still' : ''} ${className}`}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    >
      {layers.map((l) => (
        <svg
          key={l.key}
          className={`px-layer px-layer--${l.key}`}
          viewBox={`0 0 ${w} ${h}`}
          preserveAspectRatio={`${align} slice`}
          shapeRendering="crispEdges"
          style={{ ['--depth' as string]: l.depth }}
          aria-hidden="true"
          focusable="false"
        >
          {l.content}
        </svg>
      ))}
    </div>
  );
}
