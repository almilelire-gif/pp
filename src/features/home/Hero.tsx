import { Link } from 'react-router';
import { LEAGUE } from '../../config/league';
import { useLeague } from '../../data/LeagueProvider';
import { PixelScene } from '../../components/pixel/PixelScene';
import { TerrainEdge } from '../../components/pixel/TerrainEdge';
import { formatShortDate } from '../../lib/format';
import { useLeagueSnapshot } from './useLeagueSnapshot';

export function Hero() {
  const { players, tournaments } = useLeague();
  const snap = useLeagueSnapshot();

  return (
    <section className="hero" aria-labelledby="hero-title">
      <PixelScene biome="meadow" seed={2026} w={320} h={180} horizon={0.6} tree="right" treeX={0.95} treeSize={0.2} landmark rays clearLeft parallax className="hero__scene" />
      <div className="container hero__content">
        <h1 id="hero-title" className="hero__title">
          <span className="hero__line">Nuestra liga Pokémon,</span>
          <span className="hero__line">combate a combate</span>
        </h1>
        <p className="hero__lead">
          {players.length > 0
            ? `Resultados, crónicas y clasificación de la ${LEAGUE.name}. ${players.length} entrenadores, ${tournaments.length} ediciones y ninguna excusa.`
            : LEAGUE.description}
        </p>
        <div className="hero__actions">
          <Link to="/clasificacion" className="btn btn--primary">Ver la clasificación</Link>
          <Link to="/novedades" className="btn btn--glass">Leer las novedades</Link>
        </div>
      </div>

      <Handheld snap={snap} />
      <TerrainEdge side="bottom" seed={4} />
    </section>
  );
}

function Handheld({ snap }: { snap: ReturnType<typeof useLeagueSnapshot> }) {
  const { playersById } = useLeague();
  const name = (id: string) => playersById.get(id)?.name ?? '???';
  const leader = snap?.standings[0];
  const t = snap?.tournament;

  return (
    <aside className="handheld" aria-label="Estado del torneo actual">
      <div className="handheld__screen" data-on={snap ? '' : undefined}>
        {snap && t ? (
          <div className="lcd">
            <p className="lcd__row lcd__head" style={{ ['--l' as string]: 0 }}>
              <span>{t.name}</span>
              <span className="lcd__status">{t.status === 'live' ? 'EN JUEGO' : 'FINAL'}</span>
            </p>
            {leader && (
              <p className="lcd__row" style={{ ['--l' as string]: 1 }}>
                <span className="lcd__label">Líder</span>
                <span>{name(leader.playerId)} {leader.points} pts</span>
              </p>
            )}
            {snap.last && (
              <p className="lcd__row" style={{ ['--l' as string]: 2 }}>
                <span className="lcd__label">{snap.last.round}</span>
                <span>
                  {name(snap.last.playerAId)} {snap.last.scoreA}-{snap.last.scoreB} {name(snap.last.playerBId)}
                </span>
              </p>
            )}
            {t.nextMatchAt ? (
              <p className="lcd__row lcd__next" style={{ ['--l' as string]: 3 }}>
                <span className="lcd__label">Próximo</span>
                <span>{formatShortDate(t.nextMatchAt)}</span>
              </p>
            ) : (
              t.winnerId && (
                <p className="lcd__row lcd__next" style={{ ['--l' as string]: 3 }}>
                  <span className="lcd__label">Campeón</span>
                  <span>{name(t.winnerId)}</span>
                </p>
              )
            )}
            <span className="lcd__cursor" aria-hidden="true" />
          </div>
        ) : (
          <p className="lcd lcd--boot">Cargando…</p>
        )}
      </div>
      <div className="handheld__controls" aria-hidden="true">
        <span className="handheld__dpad" />
        <span className="handheld__ab"><i /><i /></span>
      </div>
      {t && (
        <Link to={`/torneos/${t.id}`} className="handheld__link">
          Abrir el cuadro de la {t.name}
        </Link>
      )}
    </aside>
  );
}
