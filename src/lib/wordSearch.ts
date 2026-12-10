import { createRng } from './rng';

export interface PlacedWord {
  word: string;
  /** Texto que se muestra en la lista (con tildes y espacios). */
  label: string;
  start: [number, number];
  end: [number, number];
}

export interface WordGrid {
  rows: number;
  cols: number;
  cells: string[][];
  words: PlacedWord[];
}

const DIRECTIONS: [number, number][] = [
  [0, 1], [1, 0], [1, 1], [-1, 1],
];

export function toGridWord(label: string) {
  return label.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z]/g, '').toUpperCase();
}

/**
 * Coloca las palabras en horizontal, vertical y diagonal (nunca al revés, para que
 * sea amable en móvil) y rellena el resto con letras aleatorias. Determinista por semilla.
 */
export function buildWordGrid(labels: string[], rows: number, cols: number, seed = 7): WordGrid {
  const rng = createRng(seed);
  const cells: string[][] = Array.from({ length: rows }, () => Array(cols).fill(''));
  const words: PlacedWord[] = [];
  const candidates = [...new Map(labels.map((l) => [toGridWord(l), l])).entries()]
    .filter(([w]) => w.length >= 3 && w.length <= Math.max(rows, cols))
    .sort((a, b) => b[0].length - a[0].length);

  for (const [word, label] of candidates) {
    let placed = false;
    for (let attempt = 0; attempt < 400 && !placed; attempt++) {
      const [dr, dc] = rng.pick(DIRECTIONS);
      const r0 = rng.int(0, rows - 1);
      const c0 = rng.int(0, cols - 1);
      const r1 = r0 + dr * (word.length - 1);
      const c1 = c0 + dc * (word.length - 1);
      if (r1 < 0 || r1 >= rows || c1 < 0 || c1 >= cols) continue;
      let ok = true;
      for (let i = 0; i < word.length; i++) {
        const cell = cells[r0 + dr * i][c0 + dc * i];
        if (cell && cell !== word[i]) { ok = false; break; }
      }
      if (!ok) continue;
      for (let i = 0; i < word.length; i++) cells[r0 + dr * i][c0 + dc * i] = word[i];
      words.push({ word, label, start: [r0, c0], end: [r1, c1] });
      placed = true;
    }
  }

  const alphabet = 'ABCDEFGHIJKLMNOPRSTUVWXYZ';
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (!cells[r][c]) cells[r][c] = rng.pick(alphabet.split(''));
  return { rows, cols, cells, words };
}

/** Celdas entre dos puntos si forman una línea recta (horizontal, vertical o diagonal). */
export function lineCells(a: [number, number], b: [number, number]): [number, number][] | null {
  const dr = b[0] - a[0];
  const dc = b[1] - a[1];
  if (dr !== 0 && dc !== 0 && Math.abs(dr) !== Math.abs(dc)) return null;
  const len = Math.max(Math.abs(dr), Math.abs(dc));
  const sr = Math.sign(dr);
  const sc = Math.sign(dc);
  return Array.from({ length: len + 1 }, (_, i) => [a[0] + sr * i, a[1] + sc * i] as [number, number]);
}

export function readCells(grid: WordGrid, cells: [number, number][]) {
  return cells.map(([r, c]) => grid.cells[r][c]).join('');
}
