import { describe, expect, it } from 'vitest';
import { computeStandings, tournamentStandings } from './standings';
import { DEFAULT_FILTERS, filterMatches, filtersFromParams, filtersToParams } from './matchFilters';
import { buildSeed } from './seed';
import type { Match, Player, Tournament } from './types';

const players: Player[] = [
  { id: 'a', name: 'Ana', nickname: 'A', color: '#000', favoritePokemon: 'Pikachu' },
  { id: 'b', name: 'Bea', nickname: 'B', color: '#000', favoritePokemon: 'Eevee' },
  { id: 'c', name: 'Carla', nickname: 'C', color: '#000', favoritePokemon: 'Mew' },
];

const match = (id: string, a: string, b: string, sa: number, sb: number, day: number): Match => ({
  id, tournamentId: 't', stage: 'grupo', round: `Jornada ${day}`, matchday: day, playedAt: new Date(Date.UTC(2026, 0, day)),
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

describe('Copa Fundadores (datos reales)', () => {
  // La copa tal y como estaba en juego tras la jornada 3.
  const enJuego = async () => {
    const { REAL_PLAYERS, COPA_FUNDADORES: t, FUNDADORES_J3 } = await import('./fundadores');
    const COPA_FUNDADORES = { ...t, status: 'live' as const, winnerId: null, endDate: null, carryOver: FUNDADORES_J3 };
    return { REAL_PLAYERS, COPA_FUNDADORES };
  };

  it('la tabla final, tras la jornada 5, deja a Andres de campeón', async () => {
    const { REAL_PLAYERS, COPA_FUNDADORES } = await import('./fundadores');
    const rows = tournamentStandings(COPA_FUNDADORES, [], REAL_PLAYERS);
    expect(COPA_FUNDADORES).toMatchObject({ status: 'finished', winnerId: 'p-andres' });
    expect(rows[0]).toMatchObject({ playerId: 'p-andres', matchdays: 5, points: 45 });
    // 30 partidas por jornada y 12 por entrenador: los números cuadran.
    expect(rows.reduce((s, r) => s + r.points, 0)).toBe(150);
    expect(rows.every((r) => r.points + r.gamesAgainst === 60)).toBe(true);
  });

  it('reproduce la tabla tras la jornada 3 a partir del resumen', async () => {
    const { REAL_PLAYERS, COPA_FUNDADORES } = await enJuego();
    const rows = tournamentStandings(COPA_FUNDADORES, [], REAL_PLAYERS);
    expect(rows.map((r) => [r.playerId, r.matchdays, r.points, r.gamesAgainst, r.diff])).toEqual([
      ['p-andres', 3, 27, 9, 18],
      ['p-prego', 3, 20, 16, 4],
      ['p-frodo', 3, 18, 18, 0],
      ['p-isma', 3, 16, 20, -4],
      ['p-mile', 3, 9, 27, -18],
    ]);
    expect(rows.every((r) => r.previousRank === null)).toBe(true);
  });

  it('suma una jornada nueva encima del resumen y calcula el movimiento', async () => {
    const { REAL_PLAYERS, COPA_FUNDADORES } = await enJuego();
    const ids = REAL_PLAYERS.map((p) => p.id);
    // Jornada 4 inventada solo para el test: Mile gana 3-0 todos sus combates, el resto 2-1 alternos.
    const j4: Match[] = [];
    let n = 0;
    for (let i = 0; i < ids.length; i++) {
      for (let k = i + 1; k < ids.length; k++) {
        const a = ids[i], b = ids[k];
        const [sa, sb] = b === 'p-mile' ? [0, 3] : a === 'p-mile' ? [3, 0] : n % 2 ? [2, 1] : [1, 2];
        j4.push({ ...match(`j4-${n++}`, a, b, sa, sb, 4), tournamentId: 'copa-fundadores' });
      }
    }
    const rows = tournamentStandings(COPA_FUNDADORES, j4, REAL_PLAYERS);
    const mile = rows.find((r) => r.playerId === 'p-mile')!;
    expect(mile).toMatchObject({ matchdays: 4, points: 21, gamesAgainst: 27, previousRank: 5 });
    expect(rows.every((r) => r.matchdays === 4)).toBe(true);
    // 30 puntos por jornada en total: 90 del resumen + 30 nuevos.
    expect(rows.reduce((s, r) => s + r.points, 0)).toBe(120);
    // La tabla de antes de la jornada 4 sigue disponible.
    expect(tournamentStandings(COPA_FUNDADORES, j4, REAL_PLAYERS, 3).map((r) => r.points)).toEqual([27, 20, 18, 16, 9]);
  });

  it('desempata por enfrentamiento directo cuando coinciden puntos y diferencia', () => {
    const t = { id: 't', scoring: 'partidas', carryOver: null, playerIds: [] } as unknown as Tournament;
    const ms = [match('1', 'a', 'b', 1, 2, 1), match('2', 'b', 'c', 1, 2, 1), match('3', 'c', 'a', 1, 2, 1)];
    // Todos 3 a favor y 3 en contra; b ganó a a, c a b, a a c: sigue empatado y decide el nombre.
    expect(tournamentStandings(t, ms, players).map((r) => r.playerId)).toEqual(['a', 'b', 'c']);
    const ms2 = [match('1', 'a', 'b', 2, 1, 1), match('2', 'c', 'a', 2, 1, 1), match('3', 'b', 'c', 2, 1, 1)];
    const extra = match('4', 'b', 'a', 2, 1, 2); // b recupera el directo contra a
    const rows = tournamentStandings(t, [...ms2, extra], players);
    expect(rows.map((r) => r.playerId)).toEqual(['b', 'a', 'c']);
  });
});
