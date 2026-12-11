import { Link } from 'react-router';
import { LeagueGraph } from '../../components/graph/LeagueGraph';
import { Avatar } from '../../components/ui/Avatar';
import { Score } from '../../components/ui/Score';
import { Skeleton } from '../../components/ui/States';
import { useLeague } from '../../data/LeagueProvider';
import { formatDate, formatShortDate } from '../../lib/format';
import { Reveal, stagger } from '../../motion/Reveal';
import { useLeagueSnapshot } from './useLeagueSnapshot';

/**
 * Bloque 2 de la portada: todo lo del torneo en curso en un solo sitio
 * (jornadas o cuadro, clasificación y últimos combates). Entre ediciones,
 * enseña cómo terminó la última y anuncia la siguiente si ya existe.
 */
export function NowSection() {
  const { playersById, ready } = useLeague();
  const snap = useLeagueSnapshot();
  const loading = !ready.matches || !ready.tournaments || !ready.players;
  const name = (id: string) => playersById.get(id)?.name ?? '';

  if (!loading && !snap) return null;

  const t = snap?.tournament;
  const live = t?.status === 'live';
  const champion = t?.winnerId ? playersById.get(t.winnerId) : null;
  const recent = snap?.matches.slice(0, 5) ?? [];
  const knockout = t?.knockout ?? false;
  const day = snap?.day ?? null;
  const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

  return (
    <section id="torneo" className="section now" aria-labelledby="now-title">
      <Reveal className="container now__head">
        <h2 id="now-title" className="section__title ri" style={stagger(0)}>
          {!t ? 'El torneo' : live ? `Así va la ${t.name}` : `Así terminó la ${t.name}`}
          {t && (
            <span className="section__title-soft">
              {live ? `${t.format}, ${t.season}` : champion ? `Campeón: ${champion.name}` : t.season}
            </span>
          )}
        </h2>
        {t && (
          <Link to={`/torneos/${t.id}`} className="btn btn--ghost btn--s ri" style={stagger(1)}>
            Ficha completa del torneo
          </Link>
        )}
      </Reveal>

      {snap?.upcoming && (
        <Reveal className="container">
          <p className="now__upcoming ri" style={stagger(0)}>
            <strong>Próxima edición: {snap.upcoming.name}.</strong> Empieza el {formatDate(snap.upcoming.startDate)}.
          </p>
        </Reveal>
      )}

      <Reveal className="container">
        <div className="ri" style={stagger(1)}>
          {loading || !t ? <div className="panel graph graph--loading"><Skeleton lines={6} /></div> : <LeagueGraph tournament={t} />}
        </div>
      </Reveal>

      <Reveal className="container now__grid">
        <div className="panel now__panel ri" style={stagger(2)}>
          <div className="now__panel-head">
            <h3 className="now__panel-title">{knockout ? 'Liguilla' : 'Clasificación'}</h3>
            <span className="now__panel-note">
              {knockout ? 'Los cuatro primeros pasan a semifinales' : day ? `Tras la jornada ${day}` : 'Sin jornadas todavía'}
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
