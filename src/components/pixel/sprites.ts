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
}

function sprite(rows: string[], extra: Pick<Sprite, 'scale' | 'idle'> = {}): Sprite {
  const w = Math.max(...rows.map((r) => r.length));
  return { w, h: rows.length, rows: rows.map((r) => r.padEnd(w, '.')), ...extra };
}

/** Andres: pelo castaño revuelto con flequillo, aro negro, bigote fino, barba de tres días, camiseta clara y la serpiente tatuada en el antebrazo. */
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
    '..kwkwwkwwwwkwwkwk..',
    '..kwkwwkwwwwkwwkwk..',
    '...kkwwwwwwwwwwkk...',
    '..k.kwwwwllwwwwk....',
    '...kkwwlddddlwwk....',
    '....kwlwkkkkwlwk....',
    '.....klwlwwlwlk.....',
    '......kkkkkkkk......',
    '.......kwwwwk.......',
    '...kkkkkwwwwkkkkk...',
    '..kwwwwkkkkkkwwwwk..',
    '.kwwwwwwwwwwwwwwwwk.',
    'kwwlwwwwwwwwwwwwlwwk',
    'kwwlwwwwwwwwwwwwlwwk',
    'kkkkwwwwwwwwwwwwkkkk',
    'kwwkwwwwwwwwwwwwkwdk',
    'kwwkwwwwwwwwwwwwkwwd',
    'kwwklwwwwwwwwwwlkwdk',
    'kwwklwwwwwwwwwwlkwwd',
    'kwwkkkkkkkkkkkkkkwkk',
    'kwwkddddddddddddkwwk',
    '.kkkddddddddddddkkk.',
    '...kddddlkklddddk...',
    '...kddddlkklddddk...',
    '...kddddlkklddddk...',
    '...kkkkkkkkkkkkkk...',
    '..kkkklkk..kklkkkk..',
]);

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
};

export const POKEMON_SPRITES: Record<string, Sprite> = {
  slaking: SLAKING,
};

export const trainerSprite = (playerId: string) => TRAINER_SPRITES[playerId] ?? GENERIC_TRAINER;

/** `null` si no hay sprite para ese Pokémon: la consola enseña una Poké Ball. */
export const pokemonSprite = (name: string) => POKEMON_SPRITES[name.trim().toLowerCase()] ?? null;
