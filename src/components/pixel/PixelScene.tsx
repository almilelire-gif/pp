import { useId, useMemo, useRef, useState } from 'react';
import { createRng } from '../../lib/rng';
import { useParallax, usePauseOffscreen } from '../../motion/hooks';
import { buildScene, type SceneOptions } from './scenes';
import { placeWild } from './wild/place';
import type { WildOptions } from './wild/types';
import { WildLayer } from './wild/WildLayer';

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
  /** Pokémon salvajes viviendo en el paisaje; cambian en cada visita. */
  wild?: boolean | WildOptions;
}

/** Paisaje pixel art procedural: siempre igual para la misma semilla. */
export function PixelScene({ className = '', parallax = false, still = false, align = 'xMidYMax', label, w = 320, h = 180, wild = false, ...opts }: PixelSceneProps) {
  const rawId = useId();
  const idPrefix = `px${rawId.replace(/[^a-zA-Z0-9]/g, '')}`;
  const ref = useRef<HTMLDivElement>(null);
  const { biome, seed, horizon, tree, landmark, sunflowers, rays, tufts, clearLeft, cloudZone, treeX, treeSize } = opts;
  const { layers, terrain } = useMemo(
    () => buildScene({ biome, seed, w, h, horizon, tree, landmark, sunflowers, rays, tufts, clearLeft, cloudZone, treeX, treeSize, idPrefix }),
    [biome, seed, w, h, horizon, tree, landmark, sunflowers, rays, tufts, cloudZone?.join(), clearLeft, treeX, treeSize, idPrefix],
  );
  // Una semilla por visita: el paisaje es siempre el mismo, pero sus habitantes cambian.
  const [visit] = useState(() => Math.floor(Math.random() * 2 ** 31));
  // ?variocolor y ?ho-oh en la dirección los fuerzan, para enseñárselos a alguien.
  const [force] = useState(() => {
    const q = typeof window === 'undefined' ? '' : window.location.search;
    return { shiny: /[?&]variocolor\b/.test(q), legend: /[?&]ho-oh\b/.test(q) };
  });
  const wildOpts = typeof wild === 'object' ? wild : undefined;
  const placements = useMemo(
    () =>
      wild && !still
        ? placeWild(terrain, biome, createRng(visit + seed), {
            ...wildOpts,
            shiny: force.shiny ? 1 : wildOpts?.shiny,
            legend: wildOpts?.legend && force.legend ? 1 : wildOpts?.legend,
          })
        : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [terrain, biome, visit, seed, Boolean(wild), still, wildOpts?.zone?.join(), wildOpts?.sky?.join(), wildOpts?.shiny, wildOpts?.legend, force],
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
      {placements.length > 0 && (
        <svg
          className="px-layer px-layer--wild"
          viewBox={`0 0 ${w} ${h}`}
          preserveAspectRatio={`${align} slice`}
          shapeRendering="crispEdges"
          style={{ ['--depth' as string]: 0 }}
          aria-hidden="true"
          focusable="false"
        >
          <WildLayer placements={placements} idPrefix={idPrefix} />
        </svg>
      )}
    </div>
  );
}
