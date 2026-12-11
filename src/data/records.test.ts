import { describe, expect, it } from 'vitest';
import { computeRecords } from './records';
import type { Match, Tournament } from './types';

let n = 0;
/** Combate de prueba: `a` gana `sa`-`sb` a `b` el día `day` de la jornada `md`. */
function m(a: string, b: string, sa: number, sb: number, day: number, md: number | null = 1, teamA: string[] = [], teamB: string[] = []): Match {
  n++;
  return {
    id: `m${String(n).padStart(3, '0')}`, tournamentId: 't1', stage: md == null ? 'eliminatoria' : 'grupo', round: md == null ? 'Final' : `Jornada ${md}`,
    matchday: md, playedAt: new Date(Date.UTC(2026, 0, day)), playerAId: a, playerBId: b, scoreA: sa, scoreB: sb,
    winnerId: sa > sb ? a : b, format: '', teamA, teamB, notes: '', createdBy: 'x',
  };
}

const tournament = (id: string, status: Tournament['status'], winnerId: string | null, end: number): Tournament => ({
  id, edition: 1, name: id, season: '2026', format: '', status, startDate: new Date(Date.UTC(2025, 0, 1)), endDate: status === 'finished' ? new Date(Date.UTC(2026, end, 1)) : null,
  biome: 'meadow', description: '', rules: [], winnerId, nextMatchAt: null, nextMatchLabel: null, scoring: 'partidas', gamesPerMatch: 3, knockout: false, playerIds: [], carryOver: null,
});

describe('récords', () => {
  it('sin combates no hay récords, solo el muro de campeones si lo hay', () => {
    const r = computeRecords([], [tournament('t1', 'live', null, 0)]);
    expect(r.totals).toEqual({ matches: 0, games: 0, pokemon: 0 });
    expect(r.longestStreak).toBeNull();
    expect(r.sweeps).toBeNull();
    expect(r.bestMatchday).toBeNull();
    expect(r.nemesis).toBeNull();
    expect(r.champions).toEqual([]);
  });

  it('la racha más larga va en orden de fecha, aunque lleguen desordenados', () => {
    const list = [m('a', 'b', 2, 1, 3), m('a', 'c', 2, 1, 1), m('a', 'b', 3, 0, 2), m('b', 'a', 2, 1, 4), m('c', 'b', 2, 1, 5), m('c', 'a', 2, 1, 6)];
    const r = computeRecords(list, []);
    expect(r.longestStreak).toEqual({ playerIds: ['a'], count: 3, ongoing: false });
    expect(r.currentStreak).toEqual({ playerIds: ['c'], count: 2 });
  });

  it('una racha empatada sale con todos, y se marca si sigue viva', () => {
    const r = computeRecords([m('a', 'b', 2, 1, 1), m('a', 'b', 2, 1, 2), m('c', 'a', 2, 1, 3), m('c', 'b', 2, 1, 4)], []);
    expect(r.longestStreak).toEqual({ playerIds: ['a', 'c'], count: 2, ongoing: true });
  });

  it('barridas, mejor jornada y jornadas perfectas', () => {
    const list = [
      m('a', 'b', 3, 0, 1, 1), m('a', 'c', 2, 1, 1, 1), m('b', 'c', 3, 0, 1, 1),
      m('a', 'b', 1, 2, 2, 2), m('c', 'a', 0, 3, 2, 2), m('c', 'b', 2, 1, 2, 2),
    ];
    const r = computeRecords(list, []);
    expect(r.sweeps).toEqual({ playerIds: ['a'], count: 2 });
    expect(r.bestMatchday).toMatchObject({ playerId: 'a', matchday: 1, gamesWon: 5, games: 6, perfect: true });
    expect(r.perfectMatchdays).toEqual({ playerIds: ['a'], count: 1 });
    expect(r.totals.games).toBe(18);
  });

  it('bestia negra y clásico, con un mínimo de combates entre ellos', () => {
    const list = [
      m('a', 'b', 2, 1, 1), m('a', 'b', 2, 1, 2), m('b', 'a', 1, 2, 3), m('a', 'b', 0, 3, 4),
      m('c', 'd', 2, 1, 5), m('d', 'c', 2, 1, 6), m('c', 'd', 2, 1, 7), m('d', 'c', 2, 1, 8),
      m('a', 'c', 3, 0, 9), m('a', 'c', 3, 0, 10),
    ];
    const r = computeRecords(list, []);
    expect(r.nemesis).toEqual({ winnerId: 'a', loserId: 'b', wins: 3, losses: 1, played: 4 });
    expect(r.classic).toMatchObject({ wins: 2, losses: 2, played: 4 });
    expect([r.classic!.winnerId, r.classic!.loserId].sort()).toEqual(['c', 'd']);
  });

  it('Pokémon: los más usados y el que más gana, sin contar repetidos ni mayúsculas', () => {
    const list = [
      m('a', 'b', 2, 1, 1, 1, ['Gengar', 'gengar', 'Snorlax'], ['Snorlax']),
      m('a', 'b', 2, 1, 2, 1, ['Gengar'], ['Snorlax ']),
      m('b', 'a', 2, 1, 3, 1, ['Snorlax'], ['Gengar']),
    ];
    const r = computeRecords(list, []);
    expect(r.totals.pokemon).toBe(2);
    expect(r.pokemon.mostUsed).toEqual([{ name: 'Snorlax', uses: 4, wins: 2 }, { name: 'Gengar', uses: 3, wins: 2 }]);
    expect(r.pokemon.best).toEqual({ name: 'Gengar', uses: 3, wins: 2 });
  });

  it('muro de campeones: solo torneos terminados con campeón, del más reciente al más antiguo', () => {
    const r = computeRecords([], [tournament('t1', 'finished', 'a', 1), tournament('t2', 'live', null, 0), tournament('t3', 'finished', 'b', 5), tournament('t4', 'finished', 'a', 3)]);
    expect(r.champions.map((c) => c.tournament.id)).toEqual(['t3', 't4', 't1']);
    expect(r.titles).toEqual({ playerIds: ['a'], count: 2 });
  });
});
