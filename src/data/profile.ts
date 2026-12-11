import { computeHistory, tournamentStandings, type HistoryRow, type StandingRow } from './standings';
import type { Match, Player, Tournament } from './types';

export interface RivalRecord {
  rivalId: string;
  played: number;
  wins: number;
  losses: number;
  gamesFor: number;
  gamesAgainst: number;
}

export interface PlayerProfile {
  history: HistoryRow | null;
  /** Su fila en el torneo actual, si participa. */
  current: StandingRow | null;
  matches: Match[];
  rivals: RivalRecord[];
  /** Rival al que mejor se le da (más diferencia a favor) y al que peor. */
  favoriteVictim: RivalRecord | null;
  nemesis: RivalRecord | null;
  pokemon: { name: string; count: number }[];
  titles: Tournament[];
}

/** Todo lo que se cuenta de un entrenador en su ficha, calculado de los datos de la liga. */
export function playerProfile(
  playerId: string,
  current: Tournament | null,
  tournaments: Tournament[],
  matches: Match[],
  players: Player[],
): PlayerProfile {
  const mine = matches
    .filter((m) => m.playerAId === playerId || m.playerBId === playerId)
    .sort((a, b) => b.playedAt.getTime() - a.playedAt.getTime());

  const rivals = new Map<string, RivalRecord>();
  const mons = new Map<string, number>();
  for (const m of mine) {
    const isA = m.playerAId === playerId;
    const rivalId = isA ? m.playerBId : m.playerAId;
    const r = rivals.get(rivalId) ?? { rivalId, played: 0, wins: 0, losses: 0, gamesFor: 0, gamesAgainst: 0 };
    r.played++;
    if (m.winnerId === playerId) r.wins++;
    else r.losses++;
    r.gamesFor += isA ? m.scoreA : m.scoreB;
    r.gamesAgainst += isA ? m.scoreB : m.scoreA;
    rivals.set(rivalId, r);
    for (const mon of isA ? m.teamA : m.teamB) mons.set(mon, (mons.get(mon) ?? 0) + 1);
  }
  const list = [...rivals.values()].sort((a, b) => b.played - a.played);
  const byDiff = [...list].sort((a, b) => b.gamesFor - b.gamesAgainst - (a.gamesFor - a.gamesAgainst));
  const best = byDiff[0];
  const worst = byDiff.at(-1);

  const currentRow = current ? tournamentStandings(current, matches, players).find((r) => r.playerId === playerId) ?? null : null;

  return {
    history: computeHistory(tournaments, matches, players).find((r) => r.playerId === playerId) ?? null,
    current: currentRow && (currentRow.matchdays > 0 || currentRow.played > 0) ? currentRow : null,
    matches: mine,
    rivals: list,
    favoriteVictim: best && best.gamesFor > best.gamesAgainst ? best : null,
    nemesis: worst && worst.gamesFor < worst.gamesAgainst ? worst : null,
    pokemon: [...mons.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'es')),
    titles: tournaments.filter((t) => t.winnerId === playerId),
  };
}
