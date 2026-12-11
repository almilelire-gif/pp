import { Link } from 'react-router';
import { TournamentCover } from '../../components/tournament/TournamentCover';
import { Avatar } from '../../components/ui/Avatar';
import { Medal } from '../../components/ui/Medal';
import { Score } from '../../components/ui/Score';
import { Skeleton } from '../../components/ui/States';
import { useLeague } from '../../data/LeagueProvider';
import { tournamentStandings } from '../../data/standings';
import type { Tournament } from '../../data/types';
import { formatDate, formatShortDate } from '../../lib/format';
import { Reveal, stagger } from '../../motion/Reveal';
import { useLeagueSnapshot } from './useLeagueSnapshot';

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
 * Bloque 2 de la portada: la estantería con todos los torneos y, debajo, cómo va el
 * actual (clasificación y últimos combates). El mapa de jornadas vive en la ficha de cada torneo.
 */
export function NowSection() {
  const { playersById, ready, tournaments } = useLeague();
  const snap = useLeagueSnapshot();
  const loading = !ready.matches || !ready.tournaments || !ready.players;
  const name = (id: string) => playersById.get(id)?.name ?? '';

  if (!loading && !snap) return null;

  const t = snap?.tournament;
  const live = t?.status === 'live';
  const recent = snap?.matches.slice(0, 5) ?? [];
  const knockout = t?.knockout ?? false;
  const day = snap?.day ?? null;
  const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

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

      <Reveal className="container now__grid">
        <div className="panel now__panel ri" style={stagger(2)}>
          <div className="now__panel-head">
            <h3 className="now__panel-title">{knockout ? 'Liguilla' : 'Clasificación'}</h3>
            <span className="now__panel-note">
              {t?.name}
              {knockout ? '. Los cuatro primeros pasan a semifinales' : day ? `, tras la jornada ${day}` : ', sin jornadas todavía'}
            </span>
          </div>
          {loading ? (
            <Skeleton lines={6} />
          ) : (
            <ol className="now-table">
              <li className="now-table__row now-table__head" aria-hidden="true">
                <span />
                <span />
                <span />
                <span className="now-table__record">{knockout ? 'V-D' : 'DIF'}</span>
                <span className="now-table__pts">PTS</span>
              </li>
              {snap!.standings.map((r) => (
                <li key={r.playerId} className="now-table__row" data-top={knockout && r.rank <= 4 ? '' : undefined}>
                  <span className="now-table__rank">{r.rank}</span>
                  <Avatar player={playersById.get(r.playerId)} size="s" />
                  <Link to={`/entrenadores/${r.playerId}`} className="now-table__name">{name(r.playerId)}</Link>
                  <span className="now-table__record">
                    {knockout ? `${r.wins}-${r.losses}` : signed(r.diff)}
                    <span className="sr-only">{knockout ? ' victorias y derrotas' : ' de diferencia'}</span>
                  </span>
                  <span className="now-table__pts">{r.points}<span className="sr-only"> puntos</span></span>
                </li>
              ))}
            </ol>
          )}
          <Link to={t ? `/clasificacion?torneo=${t.id}` : '/clasificacion'} className="now__more">
            Clasificación completa
          </Link>
        </div>

        <div className="panel now__panel ri" style={stagger(3)}>
          <div className="now__panel-head">
            <h3 className="now__panel-title">Últimos combates</h3>
            {snap && <span className="now__panel-note">{snap.matches.length} en este torneo</span>}
          </div>
          {loading ? (
            <Skeleton lines={5} />
          ) : recent.length === 0 ? (
            <p className="now__empty">
              {t?.carryOver ? `${t.carryOver.label}: solo hay el resumen de la tabla. Los combates aparecen aquí desde la jornada ${t.carryOver.matchdays + 1}.` : 'Aún no se ha jugado ningún combate.'}
            </p>
          ) : (
            <ul className="now-results">
              {recent.map((m) => (
                <li key={m.id} className="now-results__row">
                  <span className="now-results__when">
                    <span>{m.round}</span>
                    <span>{formatShortDate(m.playedAt)}</span>
                  </span>
                  <span className="now-results__vs">
                    <span className={m.winnerId === m.playerAId ? 'is-winner' : ''}>{name(m.playerAId)}</span>
                    <Score match={m} size="s" />
                    <span className={m.winnerId === m.playerBId ? 'is-winner' : ''}>{name(m.playerBId)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Link to={t ? `/combates?torneo=${t.id}` : '/combates'} className="now__more">
            Todos los combates de este torneo
          </Link>
        </div>
      </Reveal>
    </section>
  );
}
