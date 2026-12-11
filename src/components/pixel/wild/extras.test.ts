import { describe, expect, it } from 'vitest';
import { createRng } from '../../../lib/rng';
import { MAGIKARP } from './coast';
import { ODDISH } from './meadow';
import { placeWild, wildSize } from './place';
import { rotateHue, shinyPalette } from './shiny';
import type { Terrain } from './types';
import { wildMessage } from './WildLayer';

const flat = (w: number): Terrain => ({ w, h: 180, ground: Array(w).fill(160), mid: Array(w).fill(150), horizon: 108 });

describe('Variocolor', () => {
  it('cambia los colores vivos pero respeta contornos, blancos y grises', () => {
    expect(rotateHue('#ffffff', 150)).toBe('#ffffff');
    expect(rotateHue('#1f3a2a', 150)).toBe('#1f3a2a');
    expect(rotateHue('#8a8a9a', 150)).toBe('#8a8a9a');
    expect(rotateHue('#4fa646', 150)).not.toBe('#4fa646');
    expect(rotateHue('#4fa646', 0)).toBe('#4fa646');
  });

  it('usa los colores conocidos cuando los hay y no toca la paleta original', () => {
    const before = { ...MAGIKARP.palette };
    expect(shinyPalette(MAGIKARP).r).toBe('#f0b429');
    expect(MAGIKARP.palette).toEqual(before);
    const oddish = shinyPalette(ODDISH);
    expect(Object.keys(oddish).sort()).toEqual(Object.keys(ODDISH.palette).sort());
    expect(oddish).not.toEqual(ODDISH.palette);
  });

  it('salen de vez en cuando, y siempre si se fuerzan', () => {
    const all = Array.from({ length: 300 }, (_, s) => placeWild(flat(320), 'meadow', createRng(s))).flat();
    const rate = all.filter((p) => p.shiny).length / all.length;
    expect(rate).toBeGreaterThan(0.01);
    expect(rate).toBeLessThan(0.1);
    expect(placeWild(flat(320), 'snow', createRng(1), { shiny: 1 }).every((p) => p.shiny)).toBe(true);
    expect(placeWild(flat(320), 'snow', createRng(1), { shiny: 0 }).some((p) => p.shiny)).toBe(false);
  });
});

describe('Ho-Oh', () => {
  const hooh = (seed: number, legend?: number) => placeWild(flat(320), 'meadow', createRng(seed), { zone: [0.03, 0.62], legend }).find((p) => p.behavior === 'legend');

  it('solo aparece donde se le invita, y rara vez', () => {
    expect(Array.from({ length: 200 }, (_, s) => hooh(s)).some(Boolean)).toBe(false);
    const seen = Array.from({ length: 400 }, (_, s) => hooh(s, 1 / 8)).filter(Boolean).length;
    expect(seen).toBeGreaterThan(20);
    expect(seen).toBeLessThan(90);
  });

  it('entra por la derecha y se pierde antes de llegar al final de la zona', () => {
    const p = hooh(3, 1)!;
    expect(p.species.id).toBe('hooh');
    expect(p.x).toBeGreaterThan(320);
    expect(p.x + p.to!).toBe(Math.round(320 * 0.62));
    expect(p.y + wildSize(p.species).h).toBeLessThan(108);
  });
});

describe('Mensajes al tocarlos', () => {
  it('como en los juegos', () => {
    expect(wildMessage({ species: ODDISH, behavior: 'hide' })).toBe('¡Un Oddish salvaje apareció!');
    expect(wildMessage({ species: ODDISH, behavior: 'hide', shiny: true })).toBe('¡Un Oddish salvaje apareció! ¡Y es variocolor!');
    expect(wildMessage({ species: ODDISH, behavior: 'sleep' })).toContain('durmiendo');
  });
});
