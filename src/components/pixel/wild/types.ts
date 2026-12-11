/** Un Pokémon salvaje: sus fotogramas comparten tamaño y paleta. El primero es el de reposo. */
export interface WildSpecies {
  id: string;
  name: string;
  palette: Readonly<Record<string, string>>;
  frames: Readonly<Record<string, readonly string[]>>;
}

/**
 * Lo que hace en la escena:
 * - perch: posado en la copa del árbol; de vez en cuando echa a volar y vuelve.
 * - peck: en el suelo, picoteando.
 * - climb: trepando por el tronco, muy despacio.
 * - crawl: avanzando por la hierba y dando la vuelta.
 * - hide: escondido en la hierba; solo asoman las hojas y a ratos saca la cabeza.
 * - run: cruza la escena corriendo de punta a punta.
 * - flutter: revoloteando sobre la hierba.
 * - sleep: durmiendo, respira y echa zetas.
 */
export type WildBehavior = 'perch' | 'peck' | 'climb' | 'crawl' | 'hide' | 'run' | 'flutter' | 'sleep';

export interface WildPlacement {
  species: WildSpecies;
  behavior: WildBehavior;
  /** Esquina superior izquierda del sprite en reposo, en píxeles de la escena. */
  x: number;
  y: number;
  /** Mira hacia la izquierda. */
  flip: boolean;
  /** Duración del ciclo y desfase (negativo) para que no vayan todos a la vez, en segundos. */
  dur: number;
  delay: number;
  /** Recorrido de su paseo, en píxeles de la escena (crawl, climb, run). */
  from?: number;
  to?: number;
}

/** Lo que la escena sabe de su terreno, para poner a cada Pokémon con los pies en el suelo. */
export interface Terrain {
  w: number;
  h: number;
  /** Altura del suelo del primer plano en cada columna. */
  ground: readonly number[];
  tree?: { x: number; ground: number; trunkTop: number; canopyTop: number };
}

export interface WildOptions {
  /** Franja horizontal (0-1) del suelo donde pueden estar: fuera de ella hay texto o la consola. */
  zone?: [number, number];
  /** Franja horizontal (0-1) donde pueden revolotear. */
  sky?: [number, number];
}
