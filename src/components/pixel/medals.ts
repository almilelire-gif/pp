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

const GEM = [
  '......oooooooooo......',
  '.....oYYYYYwYYYyo.....',
  '....oYYYYYYYYYyyyo....',
  '...oYYYYbbbbbbyyyyo...',
  '..oYYYYbbGGGGbbyyyyo..',
  '.oYYYYbbGGGGGGbbyyyyo.',
  'oYYYYbbGGGGGGGGYYyyybo',
  'oYYYbbGGGGGGGGgdYYybbo',
  'oYwbbGGGwwGGggdddYYwbo',
  'oYYbGGGGwGGgggddddYbbo',
  'oYYbGGGGGGggggddddYbbo',
  'oYYbGGGGGgggggddddYbbo',
  'oYYbGGGGggggggddddYbbo',
  'oYYbbGGGggggggdddYYbbo',
  'oYyybbGgddddddddYYbbbo',
  'oyyyybYddddddddYYbbbbo',
  '.oyyyyYYddddddYYbbbbo.',
  '..oyyyyYYddddYYbbbbo..',
  '...oywyyYYYYYYbbwbo...',
  '....oyybbbbbbbbbbo....',
  '.....obbbbbbbbbbo.....',
  '......oooooooooo......',
];

const GOLD = { o: '#3b2a0e', y: '#e9b730', Y: '#f9df7b', b: '#b5801c', w: '#fffbe6', g: '#3f9a43', G: '#9bd66e', d: '#24622a' };

/** Los torneos sin medalla propia llevan la misma gema, tallada en la piedra de su paisaje. */
const BY_BIOME: Record<Biome, Partial<typeof GOLD>> = {
  meadow: {},
  coast: { G: '#9fd0f5', g: '#3f86d1', d: '#1f4f91' },
  snow: { G: '#ffffff', g: '#c6dcec', d: '#7f9db6' },
  volcano: { G: '#f7a08a', g: '#d6402f', d: '#86211a' },
};

const gem = (palette: Record<string, string>): ColorSprite => ({ w: GEM[0].length, h: GEM.length, rows: GEM, palette });

/** Medallas diseñadas a propósito para cada torneo, por id. */
export const MEDALS: Record<string, MedalDesign> = {
  'copa-fundadores': {
    name: 'Medalla Fundadores',
    meaning: 'Una esmeralda verde como la hierba alta, en un marco dorado con cinco remaches: uno por cada fundador de la liga.',
    sprite: gem(GOLD),
  },
};

export function medalFor(t: Tournament): MedalDesign {
  return (
    MEDALS[t.id] ?? {
      name: `Medalla de la ${t.name}`,
      meaning: 'La gema de la liga, tallada en la piedra del paisaje de este torneo.',
      sprite: gem({ ...GOLD, ...BY_BIOME[t.biome] }),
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
