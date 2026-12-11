import type { Biome, Tournament } from '../../data/types';

/**
 * Medallas de los torneos, en pixel art a color (no en los tonos de la Game Boy).
 * Cada carácter es un color de la paleta de la medalla; '.' es transparente.
 */
export interface ColorSprite {
  w: number;
  h: number;
  rows: readonly string[];
  palette: Readonly<Record<string, string>>;
}

export interface MedalDesign {
  name: string;
  /** Qué representa el dibujo; sale en la ficha del torneo. */
  meaning: string;
  sprite: ColorSprite;
}

const FLOWER = [
    '.........oooo.........',
    '.......ooYYYyoo.......',
    '......oYwwYyyyyo......',
    '......oYYYyyyyyo......',
    '...ooobYYyyyyybbooo...',
    '..oYYYbbyyyyybbbYYyo..',
    '.oYYYYybYYYYyybYYyyyo.',
    'oYYYwyyYYdgddyyYyyyybo',
    'oYYwyyYYddGdgdyyyyybbo',
    'oYYyyyYdgdGdGddbyybbbo',
    'oYyyyyYdGdGdGddbybbbbo',
    '.oyyyYYdGdGdGddbbbbbo.',
    '.oyybbbdGgGgGddbbbbbo.',
    '..oobYyyddddddbbbboo..',
    '..oYYYyyyddddbbyybbo..',
    '..oYYyyyybbbbbyybbbo..',
    '..oYyyyyybbyyyybbbbo..',
    '...oyyyybbbyyybbbbo...',
    '...oyyybbbbyybbbbbo...',
    '....oybbbboobbbbbo....',
    '.....ooooo..ooooo.....',
];

const GOLD = { o: '#3b2a0e', y: '#e9b730', Y: '#f9df7b', b: '#b5801c', w: '#fffbe6', g: '#3f9a43', G: '#9bd66e', d: '#24622a' };

/** Paletas para los torneos que aún no tienen medalla propia: la misma flor, con el color de su paisaje. */
const BY_BIOME: Record<Biome, Partial<typeof GOLD>> = {
  meadow: {},
  coast: { y: '#5aa9dd', Y: '#a9dcf7', b: '#2f73a8', o: '#14304a' },
  snow: { y: '#c3ccd6', Y: '#eef3f8', b: '#8994a3', o: '#2d3540' },
  volcano: { y: '#e0663a', Y: '#f6a983', b: '#a8391b', o: '#3d140a' },
};

const flower = (palette: Record<string, string>): ColorSprite => ({ w: FLOWER[0].length, h: FLOWER.length, rows: FLOWER, palette });

/** Medallas diseñadas a propósito para cada torneo, por id. */
export const MEDALS: Record<string, MedalDesign> = {
  'copa-fundadores': {
    name: 'Medalla Fundadores',
    meaning: 'Cinco pétalos dorados, uno por cada fundador de la liga, alrededor de la hierba alta que da nombre a todo esto.',
    sprite: flower(GOLD),
  },
};

export function medalFor(t: Tournament): MedalDesign {
  return (
    MEDALS[t.id] ?? {
      name: `Medalla de la ${t.name}`,
      meaning: 'La flor de la liga, con los colores del paisaje de este torneo.',
      sprite: flower({ ...GOLD, ...BY_BIOME[t.biome] }),
    }
  );
}

/** La medalla se entrega cuando el torneo ha terminado y tiene campeón. */
export const hasMedal = (t: Tournament) => t.status === 'finished' && !!t.winnerId;

/** Torneos ganados por un entrenador, del más reciente al más antiguo. */
export function medalsOf(playerId: string, tournaments: readonly Tournament[]): Tournament[] {
  return tournaments
    .filter((t) => hasMedal(t) && t.winnerId === playerId)
    .sort((a, b) => +(b.endDate ?? b.startDate) - +(a.endDate ?? a.startDate));
}
