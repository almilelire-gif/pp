import { describe, expect, it } from 'vitest';
import type { Tournament } from '../../data/types';
import { hasMedal, medalFor, medalsOf } from './medals';

const t = (over: Partial<Tournament>): Tournament =>
  ({ id: 'x', name: 'Copa X', edition: 1, season: '2026', biome: 'meadow', status: 'live', startDate: new Date('2026-01-01'), ...over }) as Tournament;

describe('medallas', () => {
  it('la medalla solo se entrega con el torneo terminado y con campeón', () => {
    expect(hasMedal(t({ status: 'live', winnerId: 'mile' }))).toBe(false);
    expect(hasMedal(t({ status: 'finished' }))).toBe(false);
    expect(hasMedal(t({ status: 'finished', winnerId: 'mile' }))).toBe(true);
  });

  it('la Copa Fundadores tiene su medalla propia y el dibujo es rectangular', () => {
    const m = medalFor(t({ id: 'copa-fundadores' }));
    expect(m.name).toBe('Medalla Fundadores');
    for (const row of m.sprite.rows) expect(row.length).toBe(m.sprite.w);
    expect(m.sprite.rows.length).toBe(m.sprite.h);
    for (const c of new Set(m.sprite.rows.join(''))) if (c !== '.') expect(m.sprite.palette[c]).toBeTruthy();
  });

  it('los torneos sin medalla propia la reciben con los colores de su paisaje', () => {
    const m = medalFor(t({ id: 'copa-hielo', name: 'Copa Hielo', biome: 'snow' }));
    expect(m.name).toBe('Medalla de la Copa Hielo');
    expect(medalFor(t({ id: 'nieves', name: 'Torneo de las Nieves' })).name).toBe('Medalla del Torneo de las Nieves');
    expect(m.sprite.palette.g).not.toBe(medalFor(t({ id: 'copa-fundadores' })).sprite.palette.g);
  });

  it('cuenta solo las medallas ganadas, de la más reciente a la más antigua', () => {
    const list = [
      t({ id: 'a', status: 'finished', winnerId: 'mile', startDate: new Date('2025-01-01') }),
      t({ id: 'b', status: 'finished', winnerId: 'mile', startDate: new Date('2026-01-01') }),
      t({ id: 'c', status: 'finished', winnerId: 'isma' }),
      t({ id: 'd', status: 'live', winnerId: 'mile' }),
    ];
    expect(medalsOf('mile', list).map((x) => x.id)).toEqual(['b', 'a']);
  });
});
