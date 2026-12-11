import type { Biome } from '../../../data/types';
import type { Rng } from '../../../lib/rng';
import { BULBASAUR, BUTTERFREE, CATERPIE, ODDISH, PIDGEY, RATTATA } from './meadow';
import type { Terrain, WildBehavior, WildOptions, WildPlacement, WildSpecies } from './types';

/** Quién vive en cada paisaje. Costa, nieve y volcán llegan en la siguiente fase. */
export const WILD_BY_BIOME: Record<Biome, readonly WildSpecies[]> = {
  meadow: [PIDGEY, CATERPIE, ODDISH, RATTATA, BUTTERFREE, BULBASAUR],
  coast: [],
  snow: [],
  volcano: [],
};

const size = (s: WildSpecies) => {
  const first = Object.values(s.frames)[0];
  return { w: first[0].length, h: first.length };
};

function behaviorOf(s: WildSpecies, t: Terrain, rng: Rng): WildBehavior {
  switch (s.id) {
    case 'pidgey':
      return t.tree ? 'perch' : 'peck';
    case 'caterpie':
      return t.tree && rng.next() < 0.6 ? 'climb' : 'crawl';
    case 'oddish':
      return 'hide';
    case 'rattata':
      return 'run';
    case 'butterfree':
      return 'flutter';
    default:
      return 'sleep';
  }
}

/**
 * Elige y coloca a los Pokémon salvajes de una escena. Con la misma semilla sale lo mismo;
 * la escena le pasa una semilla nueva en cada visita para que cambien.
 */
export function placeWild(t: Terrain, biome: Biome, rng: Rng, opts: WildOptions = {}): WildPlacement[] {
  const roster = WILD_BY_BIOME[biome];
  if (!roster.length) return [];
  const [z0, z1] = opts.zone ?? [0.03, 0.97];
  const [s0, s1] = opts.sky ?? [0.55, 0.97];
  const max = t.w < 200 ? 2 : rng.int(3, 5);
  const taken: [number, number][] = [];
  const free = (a: number, b: number) => taken.every(([c, d]) => b + 6 < c || a > d + 6);
  // Cerca del árbol no se pone nadie en el suelo: taparía el tronco.
  if (t.tree) taken.push([t.tree.x - 12, t.tree.x + 8]);
  const groundAt = (x: number) => t.ground[Math.max(0, Math.min(t.w - 1, Math.round(x)))];

  /** Busca hueco en la franja; el primero intenta ir al centro, que es lo que se ve en el móvil. */
  const spot = (w: number, a: number, b: number, central: boolean): number | null => {
    const lo = Math.ceil(t.w * a);
    const hi = Math.floor(t.w * b) - w;
    if (hi <= lo) return null;
    for (let i = 0; i < 24; i++) {
      const x = central && i < 12 ? rng.int(Math.max(lo, Math.round(t.w * 0.4)), Math.min(hi, Math.round(t.w * 0.6) - w)) : rng.int(lo, hi);
      if (free(x, x + w)) return x;
    }
    return null;
  };

  const out: WildPlacement[] = [];
  let onGround = 0;
  for (const species of rng.shuffle(roster)) {
    if (out.length >= max) break;
    const { w, h } = size(species);
    const behavior = behaviorOf(species, t, rng);
    const flip = rng.next() < 0.5;
    const base = { species, behavior, flip, delay: 0, dur: 0 };
    let p: WildPlacement | null = null;

    if (behavior === 'perch' && t.tree) {
      // En la copa, mirando hacia fuera del dibujo para que eche a volar por el lado libre.
      p = { ...base, flip: t.tree.x < t.w / 2, x: t.tree.x - Math.round(w / 2), y: t.tree.canopyTop - h + 3, dur: 18 };
    } else if (behavior === 'climb' && t.tree) {
      // Sube por el tronco de abajo arriba: el sprite va girado y el «avance» es hacia arriba.
      const climb = Math.max(4, t.tree.ground - t.tree.trunkTop - w - 2);
      p = { ...base, flip: false, x: t.tree.x - Math.round(h / 2), y: t.tree.ground - 1, dur: 26, from: 0, to: climb };
    } else if (behavior === 'flutter') {
      const x = spot(w, Math.max(z0, s0), Math.min(z1, s1), false);
      if (x !== null) p = { ...base, x, y: groundAt(x + w / 2) - h - rng.int(7, 12), dur: 7 };
    } else if (behavior === 'run') {
      // Cruza toda la escena; en reposo (movimiento reducido) se queda en su sitio.
      const x = spot(w, z0, z1, false);
      if (x !== null) {
        const behind = (flip ? t.w - x : x + w) + 6;
        const ahead = (flip ? x + w : t.w - x) + 6;
        p = { ...base, x, y: groundAt(x + w / 2) + 3 - h, dur: 17, from: -behind, to: ahead };
      }
    } else {
      const x = spot(w, z0, z1, onGround === 0);
      if (x !== null) {
        const g = Math.min(...[0, Math.floor(w / 2), w - 1].map((dx) => groundAt(x + dx)));
        // Los pies, metidos en la hierba; Oddish, enterrado hasta las hojas.
        const y = behavior === 'hide' ? g + 2 - 5 : g + 3 - h;
        p = { ...base, x, y, dur: behavior === 'hide' ? 11 : behavior === 'sleep' ? 2.8 : behavior === 'crawl' ? 18 : 4.2, from: 0, to: behavior === 'crawl' ? 10 : undefined };
        taken.push(behavior === 'crawl' ? [x - 10, x + w + 10] : [x, x + w]);
        onGround++;
      }
    }
    if (p) {
      p.delay = -Number((rng.next() * p.dur).toFixed(2));
      out.push(p);
    }
  }
  return out;
}

export const wildSize = size;
