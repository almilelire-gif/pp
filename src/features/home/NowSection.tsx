import { Link } from 'react-router';
import { TournamentCover } from '../../components/tournament/TournamentCover';
import { Medal } from '../../components/ui/Medal';
import { Skeleton } from '../../components/ui/States';
import { useLeague } from '../../data/LeagueProvider';
import { tournamentStandings } from '../../data/standings';
import type { Tournament } from '../../data/types';
import { formatDate } from '../../lib/format';
import { Reveal, stagger } from '../../motion/Reveal';

const ORDER: Record<Tournament['status'], number> = { live: 0, upcoming: 1, finished: 2 };

/** Todos los torneos como cajas de juego en una estantería: el que está en juego, primero. */
function Shelf() {
  const { tournaments, matches, players, playersById } = useLeague();
  const list = [...tournaments].sort(
    (a, b) => ORDER[a.status] - ORDER[b.status] || (b.endDate ?? b.startDate).getTime() - (a.endDate ?? a.startDate).getTime(),
  );
  return (
    <ul className="shelf">
      {list.map((t, i) => {
        const champion = t.status === 'finished' && t.winnerId ? playersById.get(t.winnerId) : null;
        const leader = t.status === 'live' ? tournamentStandings(t, matches, players)[0] : null;
        return (
          <li key={t.id} className="shelf__item">
            <Link to={`/torneos/${t.id}`} className="shelf__link">
              <TournamentCover tournament={t} eager={i === 0} />
              <span className="shelf__name">
                {t.name}
                <span className="shelf__season">{t.season}</span>
              </span>
            </Link>
            <p className="shelf__status">
              {t.status === 'live' ? (
                <>
                  <span className="live-dot">En juego</span>
                  {leader && leader.points > 0 && (
                    <span>
                      Lidera {playersById.get(leader.playerId)?.name} con {leader.points} {leader.points === 1 ? 'punto' : 'puntos'}
                    </span>
                  )}
                </>
              ) : champion ? (
                <>
                  <Medal tournament={t} size="xs" />
                  <span>
                    Campeón: <strong>{champion.name}</strong>
                  </span>
                </>
              ) : t.status === 'upcoming' ? (
                <span>Empieza el {formatDate(t.startDate)}</span>
              ) : (
                <span>Terminado</span>
              )}
            </p>
          </li>
        );
      })}
      {!list.some((t) => t.status === 'upcoming') && (
        <li className="shelf__item shelf__item--ghost" aria-hidden="true">
          <span className="shelf__slot">Aquí irá el próximo torneo</span>
        </li>
      )}
    </ul>
  );
}

/**
 * Bloque 2 de la portada: la estantería con todos los torneos. La clasificación, los
 * combates y el mapa de jornadas viven en la ficha de cada torneo.
 */
export function NowSection() {
  const { ready, tournaments, currentTournament: t } = useLeague();
  const loading = !ready.matches || !ready.tournaments || !ready.players;

  if (!loading && !tournaments.length) return null;

  const live = t?.status === 'live';

  return (
    <section id="torneo" className="section now" aria-labelledby="now-title">
      <Reveal className="container now__head">
        <h2 id="now-title" className="section__title ri" style={stagger(0)}>
          Los torneos
          <span className="section__title-soft">
            {live && t ? `${t.name}, en juego` : `${tournaments.length} ${tournaments.length === 1 ? 'edición' : 'ediciones'}`}
          </span>
        </h2>
        <Link to="/torneos" className="btn btn--ghost btn--s ri" style={stagger(1)}>
          Palmarés y todas las ediciones
        </Link>
      </Reveal>

      <Reveal className="container">
        <div className="ri" style={stagger(1)}>
          {loading ? <div className="panel"><Skeleton lines={6} /></div> : <Shelf />}
        </div>
      </Reveal>

    </section>
  );
}
