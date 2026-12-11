/**
 * Sprites a color (medallas, Pokémon salvajes): cada carácter es un color de la paleta
 * y '.' es transparente. A diferencia de los sprites de la Game Boy, no usan los cuatro verdes.
 */
export interface ColorSprite {
  w: number;
  h: number;
  rows: readonly string[];
  palette: Readonly<Record<string, string>>;
}

export interface ColorRun {
  x: number;
  y: number;
  w: number;
  fill: string;
}

/** Agrupa los píxeles iguales seguidos de cada fila en un solo rectángulo. */
export function colorRuns(rows: readonly string[], palette: Readonly<Record<string, string>>): ColorRun[] {
  const out: ColorRun[] = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const c = row[x];
      let end = x + 1;
      while (end < row.length && row[end] === c) end++;
      const fill = palette[c];
      if (fill) out.push({ x, y, w: end - x, fill });
      x = end;
    }
  });
  return out;
}
