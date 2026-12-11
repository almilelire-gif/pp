import { describe, expect, it } from 'vitest';
import { parseTeam } from './showdown';
import { scoreOptions, scoreProblem } from '../data/jornada';

describe('parseTeam', () => {
  it('lee un export de Showdown con motes, género y objetos', () => {
    const text = `Chompy (Garchomp) (M) @ Choice Scarf
Ability: Rough Skin
EVs: 252 Atk / 4 SpD / 252 Spe
- Earthquake

Rotom-Wash @ Leftovers
Ability: Levitate

Slaking (F)
Ability: Truant`;
    expect(parseTeam(text)).toEqual(['Garchomp', 'Rotom-Wash', 'Slaking']);
  });

  it('acepta una lista separada por comas', () => {
    expect(parseTeam('Gengar, Pikachu ,  ,Mew')).toEqual(['Gengar', 'Pikachu', 'Mew']);
  });
});

describe('marcadores', () => {
  it('por partidas se juegan todas', () => {
    expect(scoreOptions({ scoring: 'partidas', gamesPerMatch: 3 })).toEqual([[3, 0], [2, 1], [1, 2], [0, 3]]);
    expect(scoreProblem({ scoring: 'partidas', gamesPerMatch: 3 }, 2, 0)).toMatch(/3 partidas/);
    expect(scoreProblem({ scoring: 'partidas', gamesPerMatch: 3 }, 2, 1)).toBeNull();
  });
  it('por victorias es al mejor de', () => {
    expect(scoreOptions({ scoring: 'victorias', gamesPerMatch: 3 })).toEqual([[2, 0], [2, 1], [1, 2], [0, 2]]);
    expect(scoreProblem({ scoring: 'victorias', gamesPerMatch: 3 }, 2, 0)).toBeNull();
  });
});

describe('pairings', () => {
  it('cinco entrenadores: diez combates, todos distintos', async () => {
    const { pairings } = await import('../data/jornada');
    const ps = pairings(['a', 'b', 'c', 'd', 'e']);
    expect(ps).toHaveLength(10);
    expect(new Set(ps.map((p) => p.join('-'))).size).toBe(10);
    // Los dos primeros combates no comparten entrenador.
    expect(new Set([...ps[0], ...ps[1]]).size).toBe(4);
  });
});
