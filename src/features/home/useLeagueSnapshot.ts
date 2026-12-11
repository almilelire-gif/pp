import { useMemo } from 'react';
import { useLeague } from '../../data/LeagueProvider';
import { lastMatchday, tournamentStandings } from '../../data/standings';

/** Datos derivados del torneo actual: los comparten la consola de la portada y el bloque del torneo. */
export function useLeagueSnapshot() {
  const { currentTournament: t, tournaments, matches, players } = useLeague();
  return useMemo(() => {
    if (!t) return null;
    const tMatches = matches.filter((m) => m.tournamentId === t.id);
    // La clasificación de un torneo es la de su liguilla (con el arrastre de jornadas previas);
    // la eliminatoria, si la hay, se lee en el cuadro.
    const standings = tournamentStandings(t, matches, players);
    const last = tMatches[0] ?? null;
    const day = lastMatchday(tMatches.filter((m) => m.stage === 'grupo')) ?? t.carryOver?.matchdays ?? null;
    const upcoming = tournaments.find((x) => x.status === 'upcoming' && x.id !== t.id) ?? null;
    return { tournament: t, matches: tMatches, standings, last, upcoming, day };
  }, [t, tournaments, matches, players]);
}
