import { useMemo } from 'react';
import { Link } from 'react-router';
import { Avatar } from '../../components/ui/Avatar';
import { Skeleton } from '../../components/ui/States';
import { useLeague } from '../../data/LeagueProvider';
import { carryOverTotals } from '../../data/standings';
import { Reveal, stagger } from '../../motion/Reveal';

const STATUS_LABEL = { live: 'En juego', upcoming: 'Próximamente', finished: 'Terminado' } as const;

/** Bloque 4 de la portada: cifras de toda la liga y el palmarés, edición a edición. */
export function HistorySection() {
  const { tournaments, matches, players, playersById, ready } = useLeague();
  const loading = !ready.tournaments || !ready.matches || !ready.players;

  const stats = useMemo(() => {
    const titles = new Map<string, number>();
    for (const t of tournaments) if (t.winnerId) titles.set(t.winnerId, (titles.get(t.winnerId) ?? 0) + 1);
    const most = Math.max(0, ...titles.values());
    const leaders = [...titles].filter(([, n]) => n === most).map(([id]) => playersById.get(id)?.name ?? '');
    // Las jornadas que solo existen como resumen también cuentan.
    const carried = tournaments.map(carryOverTotals).reduce((a, b) => ({ matches: a.matches + b.matches, games: a.games + b.games }), { matches: 0, games: 0 });
    return {
      matches: matches.length + carried.matches,
      games: matches.reduce((sum, m) => sum + m.scoreA + m.scoreB, 0) + carried.games,
      leaders:
        most === 0
          ? 'Nadie aún'
          : `${new Intl.ListFormat('es', { type: 'conjunction' }).format(leaders)} (${leaders.length > 1 ? `${most} cada uno` : most})`,
    };
  }, [tournaments, matches, playersById]);

  const editions = [...tournaments].sort((a, b) => b.edition - a.edition);

  return (
    <section id="historia" className="section history" aria-labelledby="history-title">
      <Reveal className="container now__head">
        <h2 id="history-title" className="section__title ri" style={stagger(0)}>
          La historia de la liga
          <span className="section__title-soft">desde la primera jornada</span>
        </h2>
      </Reveal>

      <Reveal className="container history__grid">
        <div className="history__aside">
          <dl className="history__stats ri" style={stagger(1)}>
            <div><dt>Ediciones</dt><dd>{loading ? '–' : tournaments.length}</dd></div>
            <div><dt>Combates</dt><dd>{loading ? '–' : stats.matches}</dd></div>
            <div><dt>Partidas</dt><dd>{loading ? '–' : stats.games}</dd></div>
            <div><dt>Entrenadores</dt><dd>{loading ? '–' : players.length}</dd></div>
            <div className="history__stat-wide"><dt>Más títulos</dt><dd className="history__leader">{loading ? '–' : stats.leaders}</dd></div>
          </dl>
          <div className="history__links ri" style={stagger(2)}>
            <Link to="/combates" className="btn btn--primary btn--s">Buscar en el historial</Link>
            <Link to="/clasificacion" className="btn btn--ghost btn--s">Clasificación histórica</Link>
          </div>
        </div>

        <div className="panel history__panel ri" style={stagger(2)}>
          <h3 className="now__panel-title history__panel-title">Palmarés</h3>
          {loading ? (
            <Skeleton lines={4} />
          ) : (
            <ol className="palmares-home">
              {editions.map((t) => {
                const champ = t.winnerId ? playersById.get(t.winnerId) : null;
                return (
                  <li key={t.id}>
                    <Link to={`/torneos/${t.id}`} className="palmares-home__row">
                      <span className="palmares-home__ed" aria-label={`Edición ${t.edition}`}>{t.edition}</span>
                      <span className="palmares-home__name">
                        <span>{t.name}</span>
                        <span className="palmares-home__season">{t.season}, {t.format}</span>
                      </span>
                      {champ ? (
                        <span className="palmares-home__champ">
                          <Avatar player={champ} size="s" />
                          <span>{champ.name}</span>
                        </span>
                      ) : (
                        <span className={`status status--${t.status}`}>{STATUS_LABEL[t.status]}</span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ol>
          )}
          <Link to="/torneos" className="now__more">Todas las ediciones</Link>
        </div>
      </Reveal>
    </section>
  );
}
