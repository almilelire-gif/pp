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
 * - peck: quieto, y a ratos cambia de postura (picotea, parpadea, brilla).
 * - climb: trepando por el tronco, muy despacio.
 * - crawl: avanzando por el suelo y dando la vuelta.
 * - scuttle: avanzando de lado y volviendo, sin darse la vuelta (Krabby).
 * - hide: escondido; solo asoma la parte de arriba y a ratos saca la cabeza.
 * - lurk: escondido del todo; solo se le ven los ojos, que parpadean.
 * - run: cruza la escena corriendo de punta a punta.
 * - roll: cruza la escena rodando.
 * - flutter: revoloteando sobre el suelo.
 * - glide: planeando por el cielo.
 * - leap: salta del agua y vuelve a caer.
 * - flicker: quieto, con una llama que parpadea.
 * - puff: quieto, echando humo.
 * - sleep: durmiendo, respira y echa zetas.
 * - legend: un legendario que cruza el cielo muy de vez en cuando.
 */
export type WildBehavior =
  | 'perch'
  | 'peck'
  | 'climb'
  | 'crawl'
  | 'scuttle'
  | 'hide'
  | 'lurk'
  | 'run'
  | 'roll'
  | 'flutter'
  | 'glide'
  | 'leap'
  | 'flicker'
  | 'puff'
  | 'sleep'
  | 'legend';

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
  /** Escondidos: filas que asoman en reposo y cuánto suben al asomarse. */
  visible?: number;
  rise?: number;
  /** Variocolor: otros colores y un destello. */
  shiny?: boolean;
  /** Charco de colores a ras de suelo, delante de un escondido (la lava de Slugma). */
  pool?: [string, string];
}

/** Lo que la escena sabe de su terreno, para poner a cada Pokémon con los pies en el suelo. */
export interface Terrain {
  w: number;
  h: number;
  /** Altura del suelo del primer plano en cada columna. */
  ground: readonly number[];
  /** Altura del plano medio (la arena en la costa) y del horizonte. */
  mid: readonly number[];
  horizon: number;
  /** Primera fila del mar, solo en la costa. */
  sea?: number;
  tree?: { x: number; ground: number; trunkTop: number; canopyTop: number };
}

export interface WildOptions {
  /** Franja horizontal (0-1) del suelo donde pueden estar: fuera de ella hay texto o la consola. */
  zone?: [number, number];
  /** Franja horizontal (0-1) donde pueden revolotear. */
  sky?: [number, number];
  /** Probabilidad de que cada uno salga variocolor (por defecto, 1 de cada 24). */
  shiny?: number;
  /** Probabilidad de que en esta visita cruce Ho-Oh por el cielo (0 = nunca). */
  legend?: number;
}
