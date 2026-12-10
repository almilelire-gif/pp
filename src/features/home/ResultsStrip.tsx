import { Link } from 'react-router';
import { useLeague } from '../../data/LeagueProvider';
import { Score } from '../../components/ui/Score';

/** Franja tras la portada con los últimos resultados, como la fila de logos de la referencia. */
export function ResultsStrip() {
  const { matches, playersById, tournamentsById, ready } = useLeague();
  const latest = matches.slice(0, 5);
  const name = (id: string) => playersById.get(id)?.name ?? '';

  return (
    <section className="results-strip container" aria-labelledby="strip-title">
      <h2 id="strip-title" className="results-strip__title">Últimos resultados</h2>
      <ul className="results-strip__list">
        {(ready.matches ? latest : Array.from({ length: 5 }, () => null)).map((m, i) =>
          m ? (
            <li key={m.id}>
              <Link to={`/combates?torneo=${m.tournamentId}`} className="strip-result">
                <span className="strip-result__players">
                  <span className={m.winnerId === m.playerAId ? 'is-winner' : ''}>{name(m.playerAId)}</span>
                  <Score match={m} size="s" />
                  <span className={m.winnerId === m.playerBId ? 'is-winner' : ''}>{name(m.playerBId)}</span>
                </span>
                <span className="strip-result__meta">
                  {tournamentsById.get(m.tournamentId)?.name}, {m.round.toLowerCase()}
                </span>
              </Link>
            </li>
          ) : (
            <li key={i} className="strip-result strip-result--ghost" aria-hidden="true" />
          ),
        )}
      </ul>
    </section>
  );
}
