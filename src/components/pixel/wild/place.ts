import type { Biome } from '../../../data/types';
import type { Rng } from '../../../lib/rng';
import { KRABBY, MAGIKARP, PSYDUCK, STARYU, WINGULL } from './coast';
import { BULBASAUR, BUTTERFREE, CATERPIE, ODDISH, PIDGEY, RATTATA } from './meadow';
import { DELIBIRD, SNEASEL, SNORUNT, SPHEAL, SWINUB } from './snow';
import type { Terrain, WildBehavior, WildOptions, WildPlacement, WildSpecies } from './types';
import { HOOH } from './legend';
import { CHARMANDER, NUMEL, PONYTA, SLUGMA, TORKOAL } from './volcano';

/** Dónde vive cada uno: en el suelo, en la arena, en el mar, en el cielo o en el árbol. */
type Where = 'ground' | 'sand' | 'sea' | 'sky';

interface Resident {
  species: WildSpecies;
  behavior: WildBehavior;
  where: Where;
  /** Duración del ciclo (s) y recorrido (px) si no valen los de su comportamiento. */
  dur?: number;
  dist?: number;
  visible?: number;
  pool?: [string, string];
}

/** Quién vive en cada paisaje y qué hace. */
export const WILD_BY_BIOME: Record<Biome, readonly Resident[]> = {
  meadow: [
    { species: PIDGEY, behavior: 'peck', where: 'ground' },
    { species: CATERPIE, behavior: 'crawl', where: 'ground' },
    { species: ODDISH, behavior: 'hide', where: 'ground', visible: 5 },
    { species: RATTATA, behavior: 'run', where: 'ground' },
    { species: BUTTERFREE, behavior: 'flutter', where: 'sky' },
    { species: BULBASAUR, behavior: 'sleep', where: 'ground' },
  ],
  coast: [
    { species: MAGIKARP, behavior: 'leap', where: 'sea' },
    { species: KRABBY, behavior: 'scuttle', where: 'sand' },
    { species: PSYDUCK, behavior: 'peck', where: 'ground', dur: 5.6 },
    { species: WINGULL, behavior: 'glide', where: 'sky' },
    { species: STARYU, behavior: 'peck', where: 'sand', dur: 3.4 },
  ],
  snow: [
    { species: SNORUNT, behavior: 'hide', where: 'ground', visible: 5 },
    { species: SWINUB, behavior: 'crawl', where: 'ground', dur: 14, dist: 8 },
    { species: SPHEAL, behavior: 'roll', where: 'ground' },
    { species: DELIBIRD, behavior: 'peck', where: 'ground', dur: 5 },
    { species: SNEASEL, behavior: 'lurk', where: 'ground', visible: 6 },
  ],
  volcano: [
    { species: CHARMANDER, behavior: 'flicker', where: 'ground' },
    { species: SLUGMA, behavior: 'hide', where: 'ground', visible: 4, pool: ['#ff8a2a', '#e5401e'] },
    { species: PONYTA, behavior: 'run', where: 'ground', dur: 11 },
    { species: TORKOAL, behavior: 'puff', where: 'ground' },
    { species: NUMEL, behavior: 'crawl', where: 'ground', dur: 26, dist: 14 },
  ],
};

const DUR: Record<WildBehavior, number> = {
  perch: 18,
  peck: 4.2,
  climb: 26,
  crawl: 18,
  scuttle: 8,
  hide: 11,
  lurk: 6,
  run: 17,
  roll: 22,
  flutter: 7,
  glide: 26,
  leap: 9,
  flicker: 0.5,
  puff: 3.6,
  sleep: 2.8,
  legend: 16,
};

const size = (s: WildSpecies) => {
  const first = Object.values(s.frames)[0];
  return { w: first[0].length, h: first.length };
};

/** Los que se mueven de punta a punta no ocupan un sitio fijo en el suelo. */
const CROSSES: WildBehavior[] = ['run', 'roll'];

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
  const at = (line: readonly number[], x: number) => line[Math.max(0, Math.min(t.w - 1, Math.round(x)))];
  /** La parte más alta del suelo bajo el sprite, para que no quede flotando en una cuesta. */
  const floor = (line: readonly number[], x: number, w: number) => Math.min(at(line, x), at(line, x + w / 2), at(line, x + w - 1));

  /** Busca hueco en la franja; el primero intenta ir al centro, que es lo que se ve en el móvil. */
  const spot = (w: number, a: number, b: number, central: boolean): number | null => {
    const lo = Math.ceil(t.w * a);
    const hi = Math.floor(t.w * b) - w;
    if (hi <= lo) return null;
    for (let i = 0; i < 24; i++) {
      const x = central && i < 12 ? rng.int(Math.max(lo, Math.round(t.w * 0.4)), Math.max(lo, Math.min(hi, Math.round(t.w * 0.6) - w))) : rng.int(lo, hi);
      if (free(x, x + w)) return x;
    }
    return null;
  };

  const out: WildPlacement[] = [];
  let onGround = 0;
  for (const r of rng.shuffle(roster)) {
    if (out.length >= max) break;
    const { species } = r;
    const { w, h } = size(species);
    let behavior = r.behavior;
    // En la pradera, con árbol, Pidgey se posa en la copa y Caterpie a veces trepa por el tronco.
    if (t.tree && species.id === 'pidgey') behavior = 'perch';
    if (t.tree && species.id === 'caterpie' && rng.next() < 0.6) behavior = 'climb';
    const flip = rng.next() < 0.5;
    const base = { species, behavior, flip, delay: 0, dur: r.dur ?? DUR[behavior] };
    let p: WildPlacement | null = null;

    if (behavior === 'perch' && t.tree) {
      // En la copa, mirando hacia fuera del dibujo para que eche a volar por el lado libre.
      p = { ...base, flip: t.tree.x < t.w / 2, x: t.tree.x - Math.round(w / 2), y: t.tree.canopyTop - h + 3 };
    } else if (behavior === 'climb' && t.tree) {
      // Sube por el tronco de abajo arriba: el sprite va girado y el «avance» es hacia arriba.
      const climb = Math.max(4, t.tree.ground - t.tree.trunkTop - w - 2);
      p = { ...base, flip: false, x: t.tree.x - Math.round(h / 2), y: t.tree.ground - 1, from: 0, to: climb };
    } else if (r.where === 'sky' && behavior === 'flutter') {
      const x = spot(w, Math.max(z0, s0), Math.min(z1, s1), false);
      if (x !== null) p = { ...base, x, y: at(t.ground, x + w / 2) - h - rng.int(7, 12) };
    } else if (r.where === 'sky') {
      // Planea desde la zona libre del cielo hasta salir por el borde; nunca cruza el texto.
      const x = Math.round(t.w * Math.max(z0, s0));
      const dir = Math.round(t.w * Math.min(z1, s1)) - x;
      if (dir > w) p = { ...base, flip: false, x, y: Math.round(t.horizon * rng.range(0.42, 0.62)), from: 0, to: t.w - x + 4 };
    } else if (r.where === 'sea') {
      if (t.sea === undefined) continue;
      // Salta hacia arriba: solo en la parte del mar que no queda bajo el texto.
      const x = spot(w, Math.max(z0, s0), Math.min(z1, s1), false);
      if (x !== null) {
        // Bajo el agua no se ve: solo cuando salta por encima de la línea del agua.
        const water = Math.round(t.sea + (floor(t.mid, x, w) - t.sea) * 0.55);
        p = { ...base, x, y: water + 1, rise: h + 2 };
      }
    } else if (CROSSES.includes(behavior)) {
      // Cruza toda la escena; en reposo (movimiento reducido) se queda en su sitio.
      const x = spot(w, z0, z1, false);
      if (x !== null) {
        const behind = (flip ? t.w - x : x + w) + 6;
        const ahead = (flip ? x + w : t.w - x) + 6;
        p = { ...base, x, y: floor(t.ground, x, w) + 3 - h, from: -behind, to: ahead };
      }
    } else {
      const x = spot(w, z0, z1, r.where === 'ground' && onGround === 0);
      if (x !== null) {
        const dist = r.dist ?? (behavior === 'crawl' ? 10 : behavior === 'scuttle' ? 8 : 0);
        let y: number;
        if (r.where === 'sand') {
          // En la arena, entre el mar y la hierba de delante.
          y = Math.min(floor(t.mid, x, w) + 6, floor(t.ground, x, w) - 1) - h + 1;
        } else if (r.visible) {
          y = floor(t.ground, x, w) + 2 - r.visible;
        } else {
          y = floor(t.ground, x, w) + 3 - h;
        }
        p = { ...base, x, y, from: 0, to: dist || undefined };
        if (r.visible) {
          p.visible = r.visible;
          p.rise = behavior === 'hide' ? h - r.visible - 1 : 0;
          p.pool = r.pool;
        }
        taken.push(dist ? [x - dist, x + w + dist] : [x, x + w]);
        if (r.where === 'ground') onGround++;
      }
    }
    if (p) {
      p.delay = -Number((rng.next() * p.dur).toFixed(2));
      if (rng.next() < (opts.shiny ?? 1 / 24)) p.shiny = true;
      out.push(p);
    }
  }
  // Ho-Oh entra por la derecha y cruza una sola vez la parte libre del cielo, subiendo
  // hasta perderse antes de llegar al final de la zona (en la portada, antes del título).
  if (opts.legend && rng.next() < opts.legend) {
    const left = Math.round(t.w * z1);
    out.push({
      species: HOOH,
      behavior: 'legend',
      flip: false,
      x: t.w + 2,
      y: Math.round(t.horizon * 0.42),
      dur: DUR.legend,
      // Un pequeño respiro tras entrar en la página, para que dé tiempo a verlo llegar.
      delay: 2.5,
      from: 0,
      to: -(t.w + 2 - left),
      rise: 24,
    });
  }
  return out;
}

export const wildSize = size;
