/**
 * Sprites de 4 tonos al estilo Game Boy, dibujados a mano para la consola de la portada.
 * Cada fila es una línea de píxeles: '.' transparente, 'w' claro, 'l' medio claro,
 * 'd' medio oscuro y 'k' oscuro. Los colores reales los pone el CSS (.gb-*).
 *
 * Para añadir el sprite de otro entrenador o Pokémon: dibuja su rejilla aquí y
 * regístrala en TRAINER_SPRITES (por id de jugador) o POKEMON_SPRITES (por nombre).
 */

export type Shade = 'w' | 'l' | 'd' | 'k';

export interface Sprite {
  w: number;
  h: number;
  rows: readonly string[];
  /** Escala en la consola: los Pokémon grandes se pintan algo mayores que el entrenador. */
  scale?: number;
  /** Animación en reposo: `sleep` respira despacio y suelta zetas. */
  idle?: 'sleep';
  /** Filas que ocupa la cabeza (hasta la barbilla): es lo que se ve en los avatares. */
  head?: number;
}

function sprite(rows: string[], extra: Pick<Sprite, 'scale' | 'idle' | 'head'> = {}): Sprite {
  const w = Math.max(...rows.map((r) => r.length));
  return { w, h: rows.length, rows: rows.map((r) => r.padEnd(w, '.')), ...extra };
}

/** Andres en "modo Slaking": pelo revuelto, aro, bigote fino y barba de tres días, bostezando con los ojos cerrados; camiseta clara con un dibujo pequeño y la serpiente tatuada en el antebrazo. */
export const ANDRES: Sprite = sprite([
    '.......k..k.k.......',
    '......kdk.kdkdk.k...',
    '.....kdlkkdllldkdk..',
    '.....klllddlllk.....',
    '....kldlllllldlk....',
    '...klllldlldllllk...',
    '...kldlllllllldlk...',
    '...kllkllllllkllk...',
    '...kldkwkllkwwkdlk..',
    '...kkwwwwwwwwwwkk...',
    '....kwkkwwwwkkwk....',
    '...kkwwwwwwwwwwkk...',
    '..kwkwwwwwwwwwwkwk..',
    '..kwkwkkwwwwkkwkwk..',
    '...kkwwwwwwwwwwkk...',
    '..k.kwwwwllwwwwk....',
    '...kkwwlddddlwwk....',
    '....kwlwkddkwlwk....',
    '.....kllwkkwllk.....',
    '......kkkkkkkk......',
    '.......kwwwwk.......',
    '...kkkkkwwwwkkkkk...',
    '..kwwwwkkkkkkwwwwk..',
    '.kwwwwwwwwwwwwwwwwk.',
    'kwwlwwwwwwwwkdkwlwwk',
    'kwwlwwwwwwwwdkdwlwwk',
    'kkkkwwwwwwwwwwwwkkkk',
    'kddkwwwwwwwwwwwwkwwk',
    'kwdkwwwwwwwwwwwwkwwk',
    'kdwklwwwwwwwwwwlkwwk',
    'kwdklwwwwwwwwwwlkwwk',
    'kdwkkkkkkkkkkkkkkwkk',
    'kwwkddddddddddddkwwk',
    '.kkkdlddddddddldkkk.',
    '...kddddlkklddddk...',
    '...kddddlkklddddk...',
    '...kddddlkklddddk...',
    '...kkkkkkkkkkkkkk...',
    '..kkkklkk..kklkkkk..',
], { head: 20 });

/** Slaking tumbado de lado, con la cabeza apoyada en la mano. Haciendo lo que mejor sabe hacer. */
export const SLAKING: Sprite = sprite([
    '.......kkkkk............................',
    '......kwwwwwk...........................',
    '.....kwkkkkkkk..........................',
    '.....kkdddddddk.........................',
    '.....kdddddddddk........................',
    '....kdddddddddddk.......................',
    '...kdddddddddddddk......................',
    '..kdddddddddddddddk.....................',
    '..kdddlllwwwllldddk.....................',
    '..kdddkkkwwwkkkdddkkkkkkkkk.............',
    '..kddwwwwwwwwwwwddkkkkdddddkkkk.........',
    '..kddwwwwkkkwwwwddkdddddddddddkwk.......',
    '.kkkdwwwwwkwwwwwdkkdddddddddddkwdk......',
    'kdddkwwkwwwwwkwwkddkkkdddddkkkddddk.....',
    'kdwdwkwwkkkkkwwkdwwwwwkkkkkddddddddkk...',
    'kdddddkdddwdddkwwwwwwwwwwwwwdddddddkwk..',
    'kdddddkkkkkkkkwwwwwwwwwwwwwwwwdddddkdk..',
    'kdddddk..kdddwwwwwwwwwwwwwwwwwdddddkdw..',
    'kdddddk...kddwwwwwwwwwwwwwwwwwddddkddk..',
    'kdddddk....kdddwwwwwwwwwwwwwdddddkddwk..',
    'kdddddk.....kkdddwwwwwwwwwdddddkkddddk..',
    '.kkkkk........kkkkdddddddddkkkkkdddkk...',
    '..................kkkkkkkkk.....kkk.....',
    '........................................',
], { scale: 2.5, idle: 'sleep' });

/** Prego: gafas de pasta, pelo corto, barba y la sonrisa de siempre, pendientes de rombo a cuadros, camiseta blanca de "Rhythm" y bandolera negra. */
export const PREGO: Sprite = sprite([
    '....................',
    '......kkkkkkkk......',
    '....kkddddddddkk....',
    '...kdddlddddldddk...',
    '...kddddddddddddk...',
    '...kdddwwwwwwdddk...',
    '...kdwwwwwwwwwwdk...',
    '...kwkkkwwwwkkkwk...',
    '..kkkkkkkkkkkkkkkk..',
    '..kwkwkwwkkwwkwkwk..',
    '..kwkwwwwkkwwwwkwk..',
    '..kkkkkkkkkkkkkkkk..',
    '..kkwwwwwwwwwwwwkk..',
    '..kkwwwwwllwwwwwkk..',
    '.kwkdwwwwwwwwwwdkwk.',
    '..kkddwkkkkkkwddkk..',
    '...kddkwwwwwwkddk...',
    '...kdddkkkkkkdddk...',
    '....kkddddddddkk....',
    '......kkkkkkkk......',
    '.......kwwwwk.......',
    '...kkkkkwwwwkkkkk...',
    '..kwwwwkkkkkkwkwwk..',
    '.kwwwwwwwwwwwwkwwwk.',
    'kwwlwwwwwwwwwkwwlwwk',
    'kwwlwwwwwwwwwkwwlwwk',
    'kkkkwwwwwwwwkwwwkkkk',
    'kwwkwwwwwwwwkwldlwwk',
    'kwwkwwwwwkkkkkwwkwwk',
    'kwwklwwwwkdddkwlkwwk',
    'kwwklwwwwkkkkkwlkwwk',
    'kwwkkkkkkkkkkkkkkwwk',
    'kwwkddddddddddddkwwk',
    '.kkkddddddddddddkkk.',
    '...kddddlkklddddk...',
    '...kddddlkklddddk...',
    '...kddddlkklddddk...',
    '...kkkkkkkkkkkkkk...',
    '..kkkklkk..kklkkkk..',
], { head: 20 });

/** Isma: pelo oscuro tipo casco con el flequillo cayendo de lado, cara redonda con mofletes, barba de pocos días y bigote fino, aro en la oreja y polo negro con cuello, camiseta blanca asomando y cremallera plateada con tirador. */
export const ISMA: Sprite = sprite([
    '....................',
    '......kkkkkkkk......',
    '....kkddddddddkk....',
    '...kddddddlddddddk..',
    '..kdddddddddlddddk..',
    '..kddddddddddddldk..',
    '..kddwwwdddddddddk..',
    '..kdwwwwwwwddddddk..',
    '..kdwwwwwwwwwkdddk..',
    '..kdwwwwwwwwwwkddk..',
    '..kdwkkkwwwwkkkwdk..',
    '...kwwwwwwwwwwwwk...',
    '.kwkwwkwwwwwwkwwkwk.',
    '.kwkwwkwwwwwwkwwkwk.',
    '..kkwwwwwwwwwwwwkk..',
    '..lkwwwwwwlwwwwwwk..',
    '..kwwwwwlllllwwwwk..',
    '..kdwwwwkkkkkwwwdk..',
    '..kddwwwwwwwwwwddk..',
    '...kddwwwddwwwddk...',
    '....kkddddddddkk....',
    '......kkwwwwkk......',
    '...kkkkkwwwwkkkkk...',
    '..kddkkkkwwkkkkddk..',
    '.kddddkddkllkdddddk.',
    'kdddddddkllkdddddddk',
    'kddddddddkllkddddddk',
    'kddkddddddklkdddkddk',
    'kddkddddddklkdddkddk',
    'kddkddddddkwwkddkddk',
    'kddkdddddddwwdddkddk',
    'kddkddddddddddddkddk',
    'kddkkkkkkkkkkkkkkddk',
    'kwwkllllllllllllkwwk',
    '.kkkllllllllllllkkk.',
    '...kllllwkkwllllk...',
    '...kllllwkkwllllk...',
    '...kllllwkkwllllk...',
    '...kkkkkkkkkkkkkk...',
    '..kkkklkk..kklkkkk..',
], { head: 21 });

/** Frodo: gorra roja hacia atrás con botón y visera asomando, guiño y media sonrisa con perilla, pendiente, camiseta negra con la estrella blanca, bandolera cruzada hasta la riñonera y el brazalete de dos bandas tatuado en el antebrazo. */
export const FRODO: Sprite = sprite([
    '.........kk.........',
    '.......kkwlkk.......',
    '.....kkllllllkk.....',
    '....kllllllwwllk....',
    '...kllllllllwlllk...',
    'kkkklllllkkkkllllk..',
    'kwwlllllkddddklllk..',
    'kkkkkkkkkddddkkkkk..',
    '...kdwwwwwwwwwwdk...',
    '...kkwwwwwwwwwwkk...',
    '....kwkkwwwwkkwk....',
    '...kkwwwwwwwwwwkk...',
    '..kwkwwkwwwwwwwkwk..',
    '..kwkwwkwwwkkwwkwk..',
    '..klkwwwwwwwwwwkk...',
    '....kwwwwllwwwwk....',
    '....kwwddddddwwk....',
    '....kwwkwwwwwkwk....',
    '.....kwwkkkkkwk.....',
    '......kkwddwkk......',
    '........kddk........',
    '.......kwwwwk.......',
    '...kkkkkwwwwkkkkk...',
    '..kddkdkkkkkkddddk..',
    '.kddddkddddddwddddk.',
    'kddddddkdddwwwwwdddk',
    'kdddddddkdddwwwddddk',
    'kkkkdddddkddwdwdkkkk',
    'kwwkddddddkdddddkwwk',
    'kwwkddddddkkkkkdkkkk',
    'kwwkddddddkwllkdkwwk',
    'kwwkddddddkkkkkdkkkk',
    'kwwkkkkkkkkkkkkkkwwk',
    'kwwkllllllllllllkwwk',
    '.kkkllllllllllllkkk.',
    '...kllllwkkwllllk...',
    '...kllllwkkwllllk...',
    '...kllllwkkwllllk...',
    '...kkkkkkkkkkkkkk...',
    '..kkkkwkk..kkwkkkk..',
], { head: 21 });

/** Mile: capucha negra puesta, flequillo despeinado, cejas pobladas, aro en la nariz y cara de pocos amigos. */
export const MILE: Sprite = sprite([
    '.......kkkkkk.......',
    '.....kkddddddkk.....',
    '....kddddddddddk....',
    '...kddddddddddddk...',
    '..kdddkkkkkkkkdddk..',
    '..kddkdldlldldkddk..',
    '..kddkldddldldkddk..',
    '..kddkdwldwdldkddk..',
    '..kddkwwdwwwdwkddk..',
    '..kddkkkkwwkkkkddk..',
    '..kddkwkwwwwkwkddk..',
    '..kddkwwwwwwwwkddk..',
    '..kddkwwwwlwwwkddk..',
    '..kddkwwwklwwwkddk..',
    '..kddklwwwwwwlkddk..',
    '..kddklwddddwlkddk..',
    '..kddkklwwwwlkkddk..',
    '..kdddkkllllkkdddk..',
    '..kddddkkkkkkddddk..',
    '..kddddddkkddddddk..',
    '.kddddddddkddddddddk',
    '.kddddddddkdddddddk.',
    'kdddddddddlddddddddk',
    'kdddddddddkddddddddk',
    'kddkddddddkdddddkddk',
    'kddkddddddkdddddkddk',
    'kddkddddddkdddddkddk',
    'kddkddddddkdddddkddk',
    'kddkddddddkdddddkddk',
    'kddkkkkkkkkkkkkkkddk',
    'kwwkllllllllllllkwwk',
    '.kkkllllllllllllkkk.',
    '...kllllwkkwllllk...',
    '...kllllwkkwllllk...',
    '...kllllwkkwllllk...',
    '...kkkkkkkkkkkkkk...',
    '..kkkkwkk..kkwkkkk..',
], { head: 20 });

/** Pikachu, con sus mofletes y la cola de rayo. */
export const PIKACHU: Sprite = sprite([
    'k.......................k.....',
    'kk.....................kk.....',
    'kkk...................kkk.....',
    '.kkk.................kkk......',
    '.kwwk...............kwwk......',
    '..kwwk.............kwwk.......',
    '..kwwwk...........kwwwk...kkkk',
    '...kwwwkkkkkkkkkkkwwwk...kwwwk',
    '...kwwwwwwwwwwwwwwwwwk..kwwwk.',
    '..kwwwwwwwwwwwwwwwwwwwk.kwwk..',
    '..kwwkkwwwwwwwwwwkkwwwk..kwwk.',
    '..kwwkkwwwwwwwwwwkkwwwk...kwwk',
    '.kdddwwwwwwkkwwwwwwdddk..kwwk.',
    '.kdddwwwwwkwwkwwwwwdddk.kwwk..',
    '..kwwwwwwwwwwwwwwwwwwk..kwk...',
    '...kkwwwwwwwwwwwwwwkk..kwk....',
    '....kwwkwwwwwwwwkwwkkkkdk.....',
    '...kwwwkwwwwwwwwkwwwkddk......',
    '...kwwwwwwwwwwwwwwwwkkk.......',
    '...kwwwwwwwwwwwwwwwwk.........',
    '...kdwwwwwwwwwwwwwwdk.........',
    '....kkwwwwwwwwwwwwkk..........',
    '...kwwwkkkkkkkkkkwwwk.........',
    '...kkkkk........kkkkk.........',
], { scale: 2 });

/** Forretress, con el caparazón entreabierto para asomar los ojos. */
export const FORRETRESS: Sprite = sprite([
    '..........................',
    '..........................',
    '..........kkkkkk..........',
    '.kkkkk..kkkllllkkk..kkkkk.',
    'kddddkkkllllllllllkkkddddk',
    '.kkkkkkdlllllllllldkkkkkk.',
    '....kkddddddddddddddkk....',
    '....kllllllldllllllllk....',
    '...kkllllllldllllllllkk...',
    '...klllllllldlllllllllk...',
    '...kkkkkkkkkkkkkkkkkkkk...',
    '...kkkkkwwkkkkkwwkkkkkk...',
    '...kkkkkkwkkkkkwkkkkkkk...',
    '...kkkkkkkkkkkkkkkkkkkk...',
    '...kllllllllllllllllllk...',
    '...kkllllllllllllllllkk...',
    '....kllllllllllllllllk....',
    '....kkddddddddddddddkk....',
    '.kkkkkkdlllllllllldkkkkkk.',
    'kddddkkkllllllllllkkkddddk',
    '.kkkkk..kkkllllkkk..kkkkk.',
    '..........kkkkkk..........',
    '..........................',
    '..........................',
], { scale: 2.2 });

/** Skarmory, con el ala de acero en alto. */
export const SKARMORY: Sprite = sprite([
    '.........k.k...................k.',
    '........kdkdk.................kdk',
    '.......kddddk...............kkdlk',
    '....kkkddwkdk.............kkdllk.',
    '..kkllkdddddk...........kkdlllk..',
    'kklllllkdddk..........kkdllldk...',
    '..kkkkkddddk........kkdllllldk...',
    '.......kddk.......kkdlllllddk....',
    '.......kdlk.....kkdlllllddk......',
    '.......kdlk...kkdllllldddk.......',
    '......kddlkkkkdllllldddk.........',
    '.....kdlllllllllllddkk...........',
    '....kdllwwllllllllldkk...........',
    '....kdlwwlllllllllldddkk.........',
    '....kdllllllllllllldddddkk.......',
    '.....kdllllllllllldkkddddkk......',
    '......kddllllllllddk..kkddddk....',
    '.......kkddddddddkk.....kkddk....',
    '.........kkdkkdkk.........kk.....',
    '..........kd..kd.................',
    '..........kd..kd.................',
    '..........kd..kd.................',
    '.........kdk.kdk.................',
    '........kkkk.kkkk................',
], { scale: 2.2 });

/** Entrenador genérico con gorra, para quien aún no tiene sprite propio. */
export const GENERIC_TRAINER: Sprite = sprite([
    '......kkkkkkk.......',
    '....kkdddddddkk.....',
    '...kddddddddddkk....',
    '..kddwwwddddddddk...',
    '..kddddddddddddddk..',
    '..kkkkkkkkkkkkkkkkkk',
    '...kwwwwwwwwwwwk....',
    '...kwkwwwwwwkwwk....',
    '...kwkwwwwwwkwwk....',
    '...kwwwwwwwwwwwk....',
    '....kwwwkkwwwwk.....',
    '.....kkwwwwwkk......',
    '......kkkkkkk.......',
    '.......kwwwk........',
    '....kkkkdddkkkk.....',
    '...kddddkdkddddk....',
    '..kdddddkdkdddddk...',
    '..kdkdddddddddkdk...',
    '..kdkdddddddddkdk...',
    '..kwkdddddddddkwk...',
    '..kwkdddddddddkwk...',
    '...k.kkkkkkkkk.k....',
    '.....klllllllk......',
    '.....klllkklllk.....',
    '.....kllk.klllk.....',
    '.....kllk..kllk.....',
    '.....kkkk..kkkk.....',
    '....kkkkk..kkkkk....',
]);

/** Efectos pequeños para las animaciones de cada ficha (ver profileFx.ts). */
export const FX_SPRITES = {
  /** Destello del guiño. */
  sparkle: sprite([
    '..k..',
    '..k..',
    'kkwkk',
    '..k..',
    '..k..',
  ]),
  /** Chispa de Pikachu. */
  bolt: sprite([
    '...kk',
    '..kwk',
    '.kwk.',
    'kwwwk',
    '.kwk.',
    'kwk..',
    'kk...',
  ]),
  /** Pluma de acero de Skarmory. */
  feather: sprite([
    '..k',
    '.kl',
    'klw',
    'klk',
    'klk',
    'kk.',
    'k..',
  ]),
} satisfies Record<string, Sprite>;

/** Para quien aún no ha elegido Pokémon favorito. */
export const POKE_BALL: Sprite = sprite([
    '....kkkkkk....',
    '..kkddddddkk..',
    '.kddlddddddk..',
    '.kdlddddddddk.',
    'kddddddddddddk',
    'kdddddkkkddddk',
    'kkkkkkwwwkkkkk',
    'kwwwwkwlwkwwwk',
    'kwwwwwkkkwwwwk',
    '.kwwwwwwwwwwk.',
    '.kwwwwwwwwwwk.',
    '..kkwwwwwwkk..',
    '....kkkkkk....',
]);

export const TRAINER_SPRITES: Record<string, Sprite> = {
  'p-andres': ANDRES,
  'p-prego': PREGO,
  'p-frodo': FRODO,
  'p-isma': ISMA,
  'p-mile': MILE,
};

export const POKEMON_SPRITES: Record<string, Sprite> = {
  slaking: SLAKING,
  pikachu: PIKACHU,
  forretress: FORRETRESS,
  skarmory: SKARMORY,
};

export const trainerSprite = (playerId: string) => TRAINER_SPRITES[playerId] ?? GENERIC_TRAINER;

/** `null` si no hay sprite para ese Pokémon: la consola enseña una Poké Ball. */
export const pokemonSprite = (name: string) => POKEMON_SPRITES[name.trim().toLowerCase()] ?? null;
