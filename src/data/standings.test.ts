import { describe, expect, it } from 'vitest';
import { computeStandings } from './standings';
import { DEFAULT_FILTERS, filterMatches, filtersFromParams, filtersToParams } from './matchFilters';
import { buildSeed } from './seed';
import type { Match, Player } from './types';

const players: Player[] = [
  { id: 'a', name: 'Ana', nickname: 'A', color: '#000', favoritePokemon: 'Pikachu' },
  { id: 'b', name: 'Bea', nickname: 'B', color: '#000', favoritePokemon: 'Eevee' },
  { id: 'c', name: 'Carla', nickname: 'C', color: '#000', favoritePokemon: 'Mew' },
];

const match = (id: string, a: string, b: string, sa: number, sb: number, day: number): Match => ({
  id, tournamentId: 't', stage: 'grupo', round: `Jornada ${day}`, playedAt: new Date(Date.UTC(2026, 0, day)),
  playerAId: a, playerBId: b, scoreA: sa, scoreB: sb, winnerId: sa > sb ? a : b, format: 'Individual',
  teamA: ['Pikachu'], teamB: ['Eevee'], notes: '', createdBy: 'test',
});

describe('computeStandings', () => {
  const matches = [match('1', 'a', 'b', 2, 0, 1), match('2', 'b', 'c', 2, 1, 2), match('3', 'c', 'a', 2, 1, 3)];

  it('suma 3 puntos por victoria y desempata por diferencia de partidas', () => {
    const rows = computeStandings(matches, players);
    expect(rows.map((r) => r.points)).toEqual([3, 3, 3]);
    // a: +2-1 = diff +1 (3-2); b: 2-3 = -1; c: 3-3 = 0
    expect(rows.map((r) => r.playerId)).toEqual(['a', 'c', 'b']);
    expect(rows[0]).toMatchObject({ rank: 1, wins: 1, losses: 1, gamesFor: 3, gamesAgainst: 2, diff: 1 });
  });

  it('calcula racha y forma del más reciente al más antiguo', () => {
    const rows = computeStandings(matches, players);
    const a = rows.find((r) => r.playerId === 'a')!;
    expect(a.form).toEqual(['D', 'V']);
    expect(a.streak).toEqual({ type: 'D', count: 1 });
  });

  it('guarda la posición previa al último día de combates', () => {
    const rows = computeStandings(matches, players);
    const c = rows.find((r) => r.playerId === 'c')!;
    expect(c.previousRank).toBe(3);
    expect(c.rank).toBe(2);
  });
});

describe('filterMatches', () => {
  const seed = buildSeed();
  const pMap = new Map(seed.players.map((p) => [p.id, p]));
  const tMap = new Map(seed.tournaments.map((t) => [t.id, t]));

  it('filtra por jugador y resultado', () => {
    const wins = filterMatches(seed.matches, { ...DEFAULT_FILTERS, player: 'p-marta', result: 'victorias' }, pMap, tMap);
    expect(wins.length).toBeGreaterThan(0);
    expect(wins.every((m) => m.winnerId === 'p-marta')).toBe(true);
  });

  it('busca sin tildes por nombre de Pokémon o entrenador', () => {
    const res = filterMatches(seed.matches, { ...DEFAULT_FILTERS, q: 'lucia gengar' }, pMap, tMap);
    expect(res.length).toBeGreaterThan(0);
    expect(res.every((m) => m.playerAId === 'p-lucia' || m.playerBId === 'p-lucia')).toBe(true);
  });

  it('ordena por fecha descendente por defecto', () => {
    const res = filterMatches(seed.matches, DEFAULT_FILTERS, pMap, tMap);
    for (let i = 1; i < res.length; i++) expect(res[i - 1].playedAt >= res[i].playedAt).toBe(true);
  });

  it('serializa los filtros en la URL y los recupera', () => {
    const f = { ...DEFAULT_FILTERS, q: 'final', player: 'p-sara', result: 'barridas' as const, sort: 'margen' as const, dir: 'asc' as const };
    expect(filtersFromParams(filtersToParams(f))).toEqual(f);
  });
});

describe('seed', () => {
  it('genera resultados coherentes con las reglas de Firestore', () => {
    const { matches, tournaments } = buildSeed();
    for (const m of matches) {
      expect(m.scoreA).not.toBe(m.scoreB);
      expect(m.winnerId).toBe(m.scoreA > m.scoreB ? m.playerAId : m.playerBId);
      expect(m.playerAId).not.toBe(m.playerBId);
    }
    expect(tournaments.filter((t) => t.status === 'finished').every((t) => t.winnerId)).toBe(true);
  });
});
