import type { Rng } from '../../lib/rng';

/** Una fila de píxeles del mismo color fusionada en un único rect. */
export interface Run {
  x: number;
  y: number;
  w: number;
  h?: number;
  fill: string;
}

export type Grid = (string | null)[][];

/** Convierte una cuadrícula de colores en rects fusionando tramos horizontales. */
export function gridToRuns(grid: Grid, ox = 0, oy = 0): Run[] {
  const runs: Run[] = [];
  grid.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const fill = row[x];
      if (!fill) { x++; continue; }
      let w = 1;
      while (x + w < row.length && row[x + w] === fill) w++;
      runs.push({ x: ox + x, y: oy + y, w, fill });
      x += w;
    }
  });
  return runs;
}

/** Sprite desde un mapa ASCII: cada carácter se traduce con la paleta ('.' es transparente). */
export function asciiToRuns(map: string[], palette: Record<string, string>, ox = 0, oy = 0): Run[] {
  return gridToRuns(map.map((line) => line.split('').map((ch) => palette[ch] ?? null)), ox, oy);
}

/** Línea de terreno con ruido suave cuantizado a píxeles enteros. */
export function ridge(rng: Rng, width: number, base: number, amp: number, step: number, jitter = 0): number[] {
  const points = Array.from({ length: Math.ceil(width / step) + 2 }, () => rng.range(-1, 1));
  const out: number[] = [];
  for (let x = 0; x < width; x++) {
    const i = Math.floor(x / step);
    const t = (x % step) / step;
    const s = (1 - Math.cos(t * Math.PI)) / 2;
    const v = points[i] * (1 - s) + points[i + 1] * s;
    out.push(Math.round(base + v * amp + (jitter ? rng.int(-jitter, jitter) * (rng.next() < 0.25 ? 1 : 0) : 0)));
  }
  return out;
}

/** Path SVG escalonado que rellena desde la línea de alturas hasta `bottom`. */
export function ridgePath(heights: number[], bottom: number, offsetY = 0): string {
  let d = `M0 ${bottom}V${heights[0] + offsetY}`;
  for (let x = 1; x < heights.length; x++) {
    if (heights[x] !== heights[x - 1]) d += `H${x}V${heights[x] + offsetY}`;
  }
  return `${d}H${heights.length}V${bottom}Z`;
}

/** Nube procedural: unión de círculos con la base plana y una franja de sombra. */
export function cloudGrid(rng: Rng, w: number, h: number, light: string, shade: string): Grid {
  const count = rng.int(3, 5);
  const blobs = Array.from({ length: count }, (_, i) => {
    const cx = ((i + 0.5) / count) * w + rng.range(-2, 2);
    const r = rng.range(h * 0.35, h * 0.62);
    return { cx, cy: h - r * 0.75, r };
  });
  const grid: Grid = Array.from({ length: h }, () => Array(w).fill(null));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const inside = blobs.some((b) => (x + 0.5 - b.cx) ** 2 + ((y + 0.5 - b.cy) * 1.15) ** 2 < b.r ** 2);
      if (inside) grid[y][x] = light;
    }
  }
  // Sombra en la fila inferior y en los píxeles sin nada debajo.
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!grid[y][x]) continue;
      const below = y + 1 < h ? grid[y + 1][x] : null;
      if (y >= h - 2 || !below) grid[y][x] = shade;
    }
  }
  return grid;
}

/** Copa de árbol: círculos con luz desde arriba a la izquierda y tramado en las transiciones. */
export function canopyGrid(rng: Rng, w: number, h: number, tones: [string, string, string]): Grid {
  const blobs = Array.from({ length: 7 }, () => ({
    cx: rng.range(w * 0.36, w * 0.64),
    cy: rng.range(h * 0.4, h * 0.62),
    r: rng.range(w * 0.2, w * 0.3),
  }));
  const grid: Grid = Array.from({ length: h }, () => Array(w).fill(null));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const hit = blobs.find((b) => (x - b.cx) ** 2 + (y - b.cy) ** 2 < b.r ** 2);
      if (!hit) continue;
      const nx = (x - hit.cx) / hit.r;
      const ny = (y - hit.cy) / hit.r;
      const light = -0.6 * nx - 0.8 * ny;
      const checker = (x + y) % 2 === 0;
      let tone = 1;
      if (light > 0.45 || (light > 0.3 && checker)) tone = 0;
      else if (light < -0.35 || (light < -0.2 && checker)) tone = 2;
      grid[y][x] = tones[tone];
    }
  }
  return grid;
}
