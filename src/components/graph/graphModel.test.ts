import { describe, expect, it } from 'vitest';
import { COPA_FUNDADORES, FUNDADORES_J3, REAL_PLAYERS } from '../../data/fundadores';
import { pairings } from '../../data/jornada';
import { carryOverTotals } from '../../data/standings';
import type { Match } from '../../data/types';
import { buildGraph } from './graphModel';

// La copa en juego tras la jornada 3, antes de cerrarse.
const t = { ...COPA_FUNDADORES, status: 'live' as const, winnerId: null, endDate: null, carryOver: FUNDADORES_J3 };

function jornada(day: number, count = Infinity): Match[] {
  return pairings(t.playerIds).slice(0, count).map(([a, b], i) => ({
    id: `j${day}-${i}`, tournamentId: t.id, stage: 'grupo', round: `Jornada ${day}`, matchday: day,
    playerAId: a, playerBId: b, scoreA: 2, scoreB: 1, winnerId: a, format: 'Individual',
    teamA: [], teamB: [], notes: '', playedAt: new Date(2026, 11, day), createdBy: 'test', replayUrls: [],
  }) as Match);
}

describe('mapa de jornadas', () => {
  it('cuenta lo que cubre el resumen arrastrado', () => {
    expect(carryOverTotals(t)).toEqual({ matches: 30, games: 90 });
  });

  it('encadena resumen, jornadas jugadas, la siguiente y el campeón', () => {
    const g = buildGraph('cuadro', t, [t], jornada(4), REAL_PLAYERS, false);
    expect(g.nodes.map((n) => n.id)).toEqual(['md-carry', 'md-4', 'next', 'champion']);
    expect(g.defaultId).toBe('md-4');
    const next = g.nodes.find((n) => n.kind === 'next');
    expect(next).toMatchObject({ matchday: 5, expected: 10 });
  });

  it('una jornada a medias no se repite como siguiente', () => {
    const g = buildGraph('cuadro', t, [t], [...jornada(4), ...jornada(5, 3)], REAL_PLAYERS, false);
    expect(g.nodes.map((n) => n.id)).toEqual(['md-carry', 'md-4', 'md-5', 'champion']);
    expect(g.nodes.find((n) => n.id === 'md-5')).toMatchObject({ played: 3, expected: 10 });
  });
});
