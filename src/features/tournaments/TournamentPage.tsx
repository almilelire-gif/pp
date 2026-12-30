import { useMemo } from 'react';
import { Link, useParams } from 'react-router';
import { LeagueGraph } from '../../components/graph/LeagueGraph';
import { PixelScene } from '../../components/pixel/PixelScene';
import { TerrainEdge } from '../../components/pixel/TerrainEdge';
import { Avatar } from '../../components/ui/Avatar';
import { Medal } from '../../components/ui/Medal';
import { hasMedal, medalFor } from '../../components/pixel/medals';
import { FormDots } from '../../components/ui/Score';
import { EmptyState, Loading } from '../../components/ui/States';
import { useLeague } from '../../data/LeagueProvider';
import { carryOverTotals, lastMatchday, tournamentStandings } from '../../data/standings';
import { categoryLabel } from '../../data/types';
import { formatDate, formatWeekday } from '../../lib/format';

const STATUS = { live: 'En juego', finished: 'Terminado', upcoming: 'Próximamente' } as const;

export default function TournamentPage() {
  const { id } = useParams();
  const { tournaments, matches, players, playersById, posts, ready, isMember } = useLeague();
  const t = tournaments.find((x) => x.id === id);
  const tMatches = useMemo(() => matches.filter((m) => m.tournamentId === id), [matches, id]);
  const group = useMemo(() => (t ? tournamentStandings(t, matches, players) : []), [t, matches, players]);

  if (!ready.tournaments) return <div className="page-loading"><Loading /></div>;
  if (!t) {
    return (
      <section className="container narrow section-pad page-offset">
        <EmptyState title="Este torneo no existe" action={<Link to="/torneos" className="btn btn--primary">Ver todos los torneos</Link>} />
      </section>
    );
  }

  const winner = t.winnerId ? playersById.get(t.winnerId) : null;
  const carried = carryOverTotals(t);
  const day = lastMatchday(tMatches.filter((m) => m.stage === 'grupo')) ?? t.carryOver?.matchdays ?? null;
  const started = tMatches.length > 0 || carried.matches > 0;
  // Cualquiera de la pandilla con cuenta apunta resultados mientras el torneo siga abierto.
  const canRecord = isMember && t.status !== 'finished';
  const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
  const medal = medalFor(t);
  const awarded = hasMedal(t) && winner;
  const related = posts.filter((p) => p.tournamentId === t.id && p.status === 'published');

  return (
    <>
      <header className={`t-hero t-hero--${t.biome}`}>
        <PixelScene biome={t.biome} seed={t.edition * 101} w={320} h={120} horizon={0.68} tree={t.biome === "meadow" ? "right" : false} clearLeft parallax wild className="t-hero__scene" />
        <div className="container t-hero__content">
          <p className="t-hero__kicker">
            Edición {t.edition}, {t.season}
          </p>
          <h1 className="t-hero__title">{t.name}</h1>
          <p className="t-hero__meta">
            <span className={`status status--${t.status}`}>{STATUS[t.status]}</span>
            <span>{t.format}</span>
            <span>Desde el {formatDate(t.startDate)}</span>
          </p>
        </div>
        <TerrainEdge side="bottom" seed={t.edition + 30} />
      </header>

      <section className="container section-pad t-body">
        <div className="t-intro">
          <p className="t-intro__text">{t.description}</p>
          <div className="t-intro__facts">
            {winner ? (
              <div className="fact">
                <span className="fact__label">Campeón</span>
                <span className="fact__value"><Avatar player={winner} size="s" /> {winner.name}</span>
              </div>
            ) : t.nextMatchAt ? (
              <div className="fact">
                <span className="fact__label">{t.nextMatchLabel ?? 'Próximo combate'}</span>
                <span className="fact__value">{formatWeekday(t.nextMatchAt)}</span>
              </div>
            ) : null}
            {t.knockout ? (
              <div className="fact">
                <span className="fact__label">Combates jugados</span>
                <span className="fact__value">{tMatches.length}</span>
              </div>
            ) : (
              <div className="fact">
                <span className="fact__label">Jornadas jugadas</span>
                <span className="fact__value">{day ?? 0}</span>
              </div>
            )}
          </div>
        </div>

        <aside className={`medal-card panel${awarded ? '' : ' medal-card--open'}`} aria-labelledby="medal-title">
          <Medal tournament={t} size="l" />
          <div className="medal-card__text">
            <h2 id="medal-title" className="medal-card__name">{medal.name}</h2>
            {awarded ? (
              <p className="medal-card__owner">
                <Avatar player={winner} size="s" />
                <span>En manos de <Link to={`/entrenadores/${winner.id}`}>{winner.name}</Link>, campeón de esta edición.</span>
              </p>
            ) : (
              <p className="medal-card__owner">Aún no tiene dueño: se la llevará quien gane el torneo.</p>
            )}
            <p className="medal-card__meaning muted">{medal.meaning}</p>
          </div>
        </aside>

        {started ? (
          <LeagueGraph tournament={t} />
        ) : (
          <EmptyState
            title="Aún no se ha jugado ningún combate"
            action={canRecord ? <Link to={`/jornada?torneo=${t.id}`} className="btn btn--primary">Apuntar la primera jornada</Link> : undefined}
          >
            {t.knockout ? 'El cuadro aparecerá con el primer resultado.' : 'Las jornadas aparecerán aquí en cuanto se apunte la primera.'}
          </EmptyState>
        )}

        <div className="t-grid">
          <div>
            <h2 className="section__title section__title--s">{t.knockout ? 'Liguilla' : 'Clasificación'}</h2>
            <ol className="group-list panel">
              {group.map((r) => (
                <li key={r.playerId} className={`group-list__row${t.knockout && r.rank <= 4 ? ' is-qualified' : ''}`}>
                  <span className="group-list__rank">{r.rank}</span>
                  <Avatar player={playersById.get(r.playerId)} size="s" />
                  <Link to={`/entrenadores/${r.playerId}`} className="group-list__name">{playersById.get(r.playerId)?.name}</Link>
                  <FormDots form={r.form} />
                  <span className="group-list__rec">
                    {t.knockout ? `${r.wins}-${r.losses}` : signed(r.diff)}
                    <span className="sr-only">{t.knockout ? ' victorias y derrotas' : ' de diferencia'}</span>
                  </span>
                  <span className="group-list__pts">{r.points}<span className="sr-only"> puntos</span></span>
                </li>
              ))}
            </ol>
            <p className="muted">
              {t.knockout
                ? 'Los cuatro primeros pasan a semifinales.'
                : `${day ? `Tras la jornada ${day}. ` : ''}${t.scoring === 'partidas' ? 'Un punto por partida ganada' : 'Puntos por combate ganado'}; si hay empate, manda la diferencia y después el enfrentamiento directo.`}
            </p>
            <div className="actions">
              {canRecord && started && (
                <Link to={`/jornada?torneo=${t.id}`} className="btn btn--primary btn--s">Apuntar resultados</Link>
              )}
              {tMatches.length > 0 && (
                <Link to={`/combates?torneo=${t.id}`} className={`btn ${canRecord ? 'btn--ghost' : 'btn--primary'} btn--s`}>Ver los {tMatches.length} combates</Link>
              )}
              <Link to={`/clasificacion?torneo=${t.id}`} className="btn btn--ghost btn--s">Clasificación de la edición</Link>
            </div>
          </div>
          <div>
            <h2 className="section__title section__title--s">Novedades de esta edición</h2>
            {related.length ? (
              <ul className="related-list">
                {related.map((p) => (
                  <li key={p.id}>
                    <Link to={`/novedades/${p.id}`} className="related-list__item panel">
                      <span className={`cat cat--${p.category}`}>{categoryLabel(p.category)}</span>
                      <span className="related-list__title">{p.title}</span>
                      <span className="muted">{formatDate(p.publishedAt ?? p.createdAt)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">Nadie ha escrito todavía sobre esta edición.</p>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
