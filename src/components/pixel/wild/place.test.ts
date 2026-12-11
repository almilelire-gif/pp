import { describe, expect, it } from 'vitest';
import { createRng } from '../../../lib/rng';
import { placeWild, wildSize } from './place';
import type { Terrain } from './types';

const flat = (w: number, y: number, tree?: Terrain['tree'], sea?: number): Terrain => ({ w, h: 96, ground: Array(w).fill(y), mid: Array(w).fill(y - 9), horizon: 67, sea, tree });
const GROUND = ['peck', 'crawl', 'hide', 'sleep', 'lurk', 'flicker', 'puff'];

describe('Pokémon salvajes', () => {
  it('cada paisaje tiene sus propios Pokémon', () => {
    const seen = (biome: 'meadow' | 'coast' | 'snow' | 'volcano') =>
      new Set(Array.from({ length: 30 }, (_, s) => placeWild(flat(320, 85, undefined, 65), biome, createRng(s)).map((p) => p.species.id)).flat());
    expect([...seen('coast')].sort()).toEqual(['krabby', 'magikarp', 'psyduck', 'staryu', 'wingull']);
    expect([...seen('snow')].sort()).toEqual(['delibird', 'sneasel', 'snorunt', 'spheal', 'swinub']);
    expect([...seen('volcano')].sort()).toEqual(['charmander', 'numel', 'ponyta', 'slugma', 'torkoal']);
  });

  it('en la costa: Magikarp bajo el agua, Krabby y Staryu en la arena', () => {
    for (let s = 0; s < 30; s++) {
      for (const p of placeWild(flat(320, 85, undefined, 65), 'coast', createRng(s))) {
        const { h } = wildSize(p.species);
        if (p.species.id === 'magikarp') expect(p.y).toBeGreaterThan(65);
        if (p.species.id === 'krabby' || p.species.id === 'staryu') expect(p.y + h - 1).toBeLessThan(85);
        if (p.species.id === 'wingull') expect(p.y + h).toBeLessThan(67);
      }
      // Sin mar en la escena, Magikarp no aparece.
      expect(placeWild(flat(320, 85), 'coast', createRng(s)).some((p) => p.species.id === 'magikarp')).toBe(false);
    }
  });

  it('con la misma semilla sale lo mismo y con otra cambia', () => {
    const ids = (seed: number) => placeWild(flat(320, 85), 'meadow', createRng(seed)).map((p) => `${p.species.id}@${p.x}`).join();
    expect(ids(7)).toBe(ids(7));
    const all = new Set(Array.from({ length: 12 }, (_, i) => ids(i)));
    expect(all.size).toBeGreaterThan(6);
  });

  it('pocos y bien repartidos: de 3 a 5, y no más de 2 en escenas estrechas', () => {
    for (let s = 0; s < 40; s++) {
      const n = placeWild(flat(320, 85), 'meadow', createRng(s)).length;
      expect(n).toBeGreaterThanOrEqual(3);
      expect(n).toBeLessThanOrEqual(5);
      expect(placeWild(flat(96, 80), 'meadow', createRng(s)).length).toBeLessThanOrEqual(2);
    }
  });

  it('los de suelo quedan dentro de su franja, con los pies en la hierba y sin pisarse', () => {
    for (let s = 0; s < 40; s++) {
      const list = (['meadow', 'snow', 'volcano'] as const)
        .flatMap((b) => placeWild(flat(320, 85), b, createRng(s), { zone: [0.1, 0.6] }))
        .filter((p) => GROUND.includes(p.behavior));
      list.forEach((p) => {
        const { w, h } = wildSize(p.species);
        expect(p.x).toBeGreaterThanOrEqual(32);
        expect(p.x + w).toBeLessThanOrEqual(192);
        if (p.visible) expect(p.y + p.visible).toBe(87);
        else expect(p.y + h).toBe(88);
      });
    }
  });

  it('en una misma escena, los de suelo no se pisan', () => {
    for (let s = 0; s < 40; s++) {
      const boxes = placeWild(flat(320, 85), 'snow', createRng(s))
        .filter((p) => GROUND.includes(p.behavior))
        .map((p) => [p.x, p.x + wildSize(p.species).w]);
      boxes.forEach(([a, b], i) => boxes.slice(i + 1).forEach(([c, d]) => expect(b <= c || d <= a).toBe(true)));
    }
  });

  it('sin árbol, Pidgey se queda en el suelo; con árbol, se posa en la copa', () => {
    const tree = { x: 270, ground: 85, trunkTop: 60, canopyTop: 40 };
    for (let s = 0; s < 30; s++) {
      for (const p of placeWild(flat(320, 85), 'meadow', createRng(s))) expect(['perch', 'climb']).not.toContain(p.behavior);
      const perch = placeWild(flat(320, 85, tree), 'meadow', createRng(s)).find((p) => p.species.id === 'pidgey');
      if (perch) {
        expect(perch.behavior).toBe('perch');
        expect(perch.y + wildSize(perch.species).h).toBe(43);
      }
    }
  });
});
