import { describe, expect, it } from 'vitest';
import { createRng } from '../../../lib/rng';
import { placeWild, wildSize } from './place';
import type { Terrain } from './types';

const flat = (w: number, y: number, tree?: Terrain['tree']): Terrain => ({ w, h: 96, ground: Array(w).fill(y), tree });
const GROUND = ['peck', 'crawl', 'hide', 'sleep'];

describe('Pokémon salvajes', () => {
  it('solo la pradera tiene Pokémon por ahora', () => {
    expect(placeWild(flat(320, 85), 'coast', createRng(1))).toEqual([]);
    expect(placeWild(flat(320, 85), 'meadow', createRng(1)).length).toBeGreaterThan(0);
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
      const list = placeWild(flat(320, 85), 'meadow', createRng(s), { zone: [0.1, 0.6] }).filter((p) => GROUND.includes(p.behavior));
      const boxes = list.map((p) => {
        const { w, h } = wildSize(p.species);
        expect(p.x).toBeGreaterThanOrEqual(32);
        expect(p.x + w).toBeLessThanOrEqual(192);
        if (p.behavior !== 'hide') expect(p.y + h).toBe(88);
        return [p.x, p.x + w];
      });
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
