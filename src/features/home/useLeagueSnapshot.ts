import { useMemo } from 'react';
import { useLeague } from '../../data/LeagueProvider';
import { computeStandings } from '../../data/standings';

/** Datos derivados del torneo actual que usan varias secciones de la portada. */
export function useLeagueSnapshot() {
  const { currentTournament: t, matches, players } = useLeague();
  return useMemo(() => {
    if (!t) return null;
    const tMatches = matches.filter((m) => m.tournamentId === t.id);
    const group = tMatches.filter((m) => m.stage === 'grupo');
    const standings = computeStandings(tMatches, players);
    const groupStandings = computeStandings(group, players);
    const last = tMatches[0] ?? null;
    return { tournament: t, matches: tMatches, standings, groupStandings, last };
  }, [t, matches, players]);
}
