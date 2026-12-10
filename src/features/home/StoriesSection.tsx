import { Link } from 'react-router';
import { PixelIcon } from '../../components/pixel/PixelIcon';
import { Avatar } from '../../components/ui/Avatar';
import { FormDots, Score } from '../../components/ui/Score';
import { useLeague } from '../../data/LeagueProvider';
import { categoryLabel } from '../../data/types';
import { formatRelative, formatShortDate } from '../../lib/format';
import { Reveal, stagger } from '../../motion/Reveal';
import { useLeagueSnapshot } from './useLeagueSnapshot';

/** Bloques narrativos: columna editorial a la izquierda y paneles superpuestos a la derecha. */
export function StoriesSection() {
  return (
    <section className="section stories" aria-labelledby="stories-title">
      <Reveal className="container section__head">
        <h2 id="stories-title" className="section__title ri" style={stagger(0)}>
          Lo que pasa en la liga
          <span className="section__title-soft">contado por quienes juegan</span>
        </h2>
        <p className="section__lead ri" style={stagger(1)}>Crónicas, normas y resultados, escritos por la pandilla y enlazados a cada combate.</p>
        <div className="ri" style={stagger(2)}>
          <Link to="/novedades" className="btn btn--primary btn--s">Ver todas las novedades</Link>
        </div>
      </Reveal>
      <NewsStory />
      <StandingsStory />
      <HistoryStory />
    </section>
  );
}

function StoryText({ icon, title, children, links }: { icon: Parameters<typeof PixelIcon>[0]['name']; title: string; children: React.ReactNode; links: { to: string; label: string }[] }) {
  return (
    <div className="story__text">
      <span className="ri" style={stagger(0)}><PixelIcon name={icon} size={40} /></span>
      <h3 className="story__title ri" style={stagger(1)}>{title}</h3>
      <p className="story__body ri" style={stagger(2)}>{children}</p>
      <ul className="story__links ri" style={stagger(3)}>
        {links.map((l) => (
          <li key={l.to}><Link to={l.to}>{l.label}</Link></li>
        ))}
      </ul>
    </div>
  );
}

function NewsStory() {
  const { posts, playersById, matches, ready } = useLeague();
  const published = posts.filter((p) => p.status === 'published');
  const featured = published.find((p) => p.pinned) ?? published[0];
  const second = published.find((p) => p !== featured);
  const related = second?.matchId ? matches.find((m) => m.id === second.matchId) : null;
  const name = (id: string) => playersById.get(id)?.name ?? '';

  return (
    <Reveal className="container story">
      <StoryText
        icon="news"
        title="Crónicas y anuncios de la pandilla"
        links={[{ to: '/novedades', label: 'Leer novedades' }, { to: '/publicar', label: 'Escribir una' }]}
      >
        Cualquier miembro puede publicar: el anuncio de la próxima jornada, la crónica de una final o un cambio de reglas. Todo queda enlazado a su torneo.
      </StoryText>
      <div className="story__stage">
        {!ready.posts || !featured ? (
          <div className="float-card float-card--main skeleton-card" />
        ) : (
          <>
            <Link to={`/novedades/${featured.id}`} className="float-card float-card--main post-preview ri" style={stagger(1)}>
              <span className="post-preview__meta">
                <span className={`cat cat--${featured.category}`}>{categoryLabel(featured.category)}</span>
                <span>{formatRelative(featured.publishedAt ?? featured.createdAt)}</span>
              </span>
              <span className="post-preview__title">{featured.title}</span>
              <span className="post-preview__excerpt">{featured.excerpt}</span>
              <span className="post-preview__author">Por {featured.authorName}</span>
            </Link>
            {second && (
              <Link to={`/novedades/${second.id}`} className="float-card float-card--side ri" style={stagger(2)}>
                <span className={`cat cat--${second.category}`}>{categoryLabel(second.category)}</span>
                <span className="float-card__title">{second.title}</span>
                {related && (
                  <span className="mini-match">
                    {name(related.playerAId)} <Score match={related} size="s" /> {name(related.playerBId)}
                  </span>
                )}
              </Link>
            )}
          </>
        )}
      </div>
    </Reveal>
  );
}

function StandingsStory() {
  const snap = useLeagueSnapshot();
  const { playersById } = useLeague();
  const top = snap?.standings.slice(0, 5) ?? [];
  const hot = [...(snap?.standings ?? [])].filter((r) => r.streak?.type === 'V').sort((a, b) => (b.streak?.count ?? 0) - (a.streak?.count ?? 0))[0];

  return (
    <Reveal className="container story story--flip">
      <StoryText
        icon="trophy"
        title={snap ? `Quién manda en la ${snap.tournament.name}` : 'Quién manda en la liga'}
        links={[{ to: '/clasificacion', label: 'Ver clasificación' }, { to: '/torneos', label: 'Ver ediciones' }]}
      >
        La clasificación se calcula sola a partir de los combates: puntos, diferencia de partidas, racha y forma reciente. Sin hojas de cálculo.
      </StoryText>
      <div className="story__stage">
        <div className="float-card float-card--main mini-table ri" style={stagger(1)}>
          <p className="mini-table__title">{snap?.tournament.name ?? 'Clasificación'}</p>
          <ol className="mini-table__list">
            {top.map((r) => (
              <li key={r.playerId} className="mini-table__row">
                <span className="mini-table__rank">{r.rank}</span>
                <Avatar player={playersById.get(r.playerId)} size="s" />
                <span className="mini-table__name">{playersById.get(r.playerId)?.name}</span>
                <span className="mini-table__pts">{r.points}</span>
              </li>
            ))}
          </ol>
        </div>
        {hot && (
          <div className="float-card float-card--side streak-card ri" style={stagger(2)}>
            <span className="streak-card__label">Mejor racha</span>
            <span className="streak-card__value">{hot.streak?.count} victorias</span>
            <span className="streak-card__who">{playersById.get(hot.playerId)?.name}</span>
            <FormDots form={hot.form} />
          </div>
        )}
      </div>
    </Reveal>
  );
}

function HistoryStory() {
  const { matches, playersById, tournamentsById } = useLeague();
  const recent = matches.slice(0, 4);
  const spotlight = matches.find((m) => m.round === 'Final') ?? matches[0];
  const name = (id: string) => playersById.get(id)?.name ?? '';

  return (
    <Reveal className="container story">
      <StoryText
        icon="ball"
        title="Todos los combates, desde el primero"
        links={[{ to: '/combates', label: 'Buscar combates' }, { to: '/combates?resultado=ajustados', label: 'Ver los más ajustados' }]}
      >
        {matches.length > 0 ? `${matches.length} combates registrados` : 'Cada combate registrado'}, con equipos y notas. Filtra por entrenador, torneo o Pokémon y ordena como quieras.
      </StoryText>
      <div className="story__stage">
        <div className="float-card float-card--main mini-history ri" style={stagger(1)}>
          {recent.map((m) => (
            <div key={m.id} className="mini-history__row">
              <span className="mini-history__date">{formatShortDate(m.playedAt)}</span>
              <span className="mini-history__vs">
                {name(m.playerAId)} <Score match={m} size="s" /> {name(m.playerBId)}
              </span>
              <span className="mini-history__round">{m.round}</span>
            </div>
          ))}
        </div>
        {spotlight && (
          <div className="float-card float-card--side spotlight ri" style={stagger(2)}>
            <span className="spotlight__kicker">{tournamentsById.get(spotlight.tournamentId)?.name}, {spotlight.round.toLowerCase()}</span>
            <span className="spotlight__vs">
              {name(spotlight.playerAId)} <Score match={spotlight} size="m" /> {name(spotlight.playerBId)}
            </span>
            <span className="spotlight__team">
              {spotlight.teamA.slice(0, 4).map((mon) => <span key={mon} className="mon-chip">{mon}</span>)}
            </span>
          </div>
        )}
      </div>
    </Reveal>
  );
}
