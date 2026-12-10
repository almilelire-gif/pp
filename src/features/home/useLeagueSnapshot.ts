import { useMemo } from 'react';
import { useLeague } from '../../data/LeagueProvider';
import { computeStandings } from '../../data/standings';

/** Datos derivados del torneo actual: los comparten la consola de la portada y el bloque del torneo. */
export function useLeagueSnapshot() {
  const { currentTournament: t, tournaments, matches, players } = useLeague();
  return useMemo(() => {
    if (!t) return null;
    const tMatches = matches.filter((m) => m.tournamentId === t.id);
    // La clasificación de un torneo es la de su liguilla; la eliminatoria se lee en el cuadro.
    const standings = computeStandings(tMatches.filter((m) => m.stage === 'grupo'), players);
    const last = tMatches[0] ?? null;
    const upcoming = tournaments.find((x) => x.status === 'upcoming' && x.id !== t.id) ?? null;
    return { tournament: t, matches: tMatches, standings, last, upcoming };
  }, [t, tournaments, matches, players]);
}
