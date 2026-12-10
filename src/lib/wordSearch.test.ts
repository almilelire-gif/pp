import { describe, expect, it } from 'vitest';
import { buildWordGrid, lineCells, readCells, toGridWord } from './wordSearch';

describe('buildWordGrid', () => {
  const labels = ['Niebla', 'Turbo', 'Rayo', 'Gengar', 'Garchomp', 'Ferrothorn', 'Liga'];
  const grid = buildWordGrid(labels, 10, 14, 3);

  it('coloca cada palabra y se puede leer en la cuadrícula', () => {
    expect(grid.words.length).toBe(labels.length);
    for (const w of grid.words) {
      const cells = lineCells(w.start, w.end)!;
      expect(readCells(grid, cells)).toBe(w.word);
    }
  });

  it('normaliza tildes y espacios', () => {
    expect(toGridWord('Casi Campeón')).toBe('CASICAMPEON');
  });

  it('rechaza selecciones que no son líneas rectas', () => {
    expect(lineCells([0, 0], [1, 3])).toBeNull();
  });
});
