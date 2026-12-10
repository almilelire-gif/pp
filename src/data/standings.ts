import { LEAGUE } from '../config/league';
import type { Match, Player } from './types';

export type Outcome = 'V' | 'D';

export interface StandingRow {
  playerId: string;
  rank: number;
  /** Posición antes del último día de combates (para la flecha de movimiento). `null` si no jugaba. */
  previousRank: number | null;
  played: number;
  wins: number;
  losses: number;
  gamesFor: number;
  gamesAgainst: number;
  diff: number;
  points: number;
  winRate: number;
  /** Últimos 5 resultados, del más reciente al más antiguo. */
  form: Outcome[];
  streak: { type: Outcome; count: number } | null;
}

function tally(matches: Match[]): Omit<StandingRow, 'rank' | 'previousRank'>[] {
  const rows = new Map<string, Omit<StandingRow, 'rank' | 'previousRank'> & { history: { at: number; o: Outcome }[] }>();
  const ensure = (id: string) => {
    if (!rows.has(id)) {
      rows.set(id, { playerId: id, played: 0, wins: 0, losses: 0, gamesFor: 0, gamesAgainst: 0, diff: 0, points: 0, winRate: 0, form: [], streak: null, history: [] });
    }
    return rows.get(id)!;
  };
  // Solo entran jugadores que han disputado algún combate del ámbito elegido.
  for (const m of matches) {
    const a = ensure(m.playerAId);
    const b = ensure(m.playerBId);
    const aWon = m.winnerId === m.playerAId;
    a.played++; b.played++;
    a.gamesFor += m.scoreA; a.gamesAgainst += m.scoreB;
    b.gamesFor += m.scoreB; b.gamesAgainst += m.scoreA;
    if (aWon) { a.wins++; b.losses++; } else { b.wins++; a.losses++; }
    const at = m.playedAt.getTime();
    a.history.push({ at, o: aWon ? 'V' : 'D' });
    b.history.push({ at, o: aWon ? 'D' : 'V' });
  }
  return [...rows.values()].map(({ history, ...r }) => {
    history.sort((x, y) => y.at - x.at);
    const form = history.slice(0, 5).map((h) => h.o);
    let streak: StandingRow['streak'] = null;
    if (history.length) {
      let count = 0;
      for (const h of history) { if (h.o === history[0].o) count++; else break; }
      streak = { type: history[0].o, count };
    }
    return {
      ...r,
      diff: r.gamesFor - r.gamesAgainst,
      points: r.wins * LEAGUE.pointsPerWin + r.losses * LEAGUE.pointsPerLoss,
      winRate: r.played ? r.wins / r.played : 0,
      form,
      streak,
    };
  });
}

function sortRows<T extends { points: number; diff: number; wins: number; playerId: string }>(rows: T[], players: Player[]): T[] {
  const nameOf = (id: string) => players.find((p) => p.id === id)?.name ?? id;
  return rows.sort((x, y) => y.points - x.points || y.diff - x.diff || y.wins - x.wins || nameOf(x.playerId).localeCompare(nameOf(y.playerId), 'es'));
}

/**
 * Clasificación calculada a partir de los combates: 3 puntos por victoria,
 * desempate por diferencia de partidas y después por victorias.
 */
export function computeStandings(matches: Match[], players: Player[]): StandingRow[] {
  const current = sortRows(tally(matches), players);

  // Posiciones antes del último día con combates, para mostrar subidas y bajadas.
  const lastDay = matches.reduce((max, m) => Math.max(max, dayKey(m.playedAt)), 0);
  const before = matches.filter((m) => dayKey(m.playedAt) < lastDay);
  const previous = before.length ? sortRows(tally(before), players) : [];
  const prevRank = new Map(previous.map((r, i) => [r.playerId, i + 1]));

  return current.map((r, i) => ({ ...r, rank: i + 1, previousRank: prevRank.get(r.playerId) ?? null }));
}

function dayKey(d: Date) {
  return Math.floor(d.getTime() / 86_400_000);
}
