import { Link } from 'react-router';
import { LEAGUE } from '../../config/league';
import { useLeague } from '../../data/LeagueProvider';
import { formatWeekday } from '../../lib/format';
import { PixelScene } from '../pixel/PixelScene';
import { TerrainEdge } from '../pixel/TerrainEdge';
import { NAV } from './Header';

/** Cierre de todas las páginas: enlaces a la izquierda y la escena de girasoles a la derecha. */
export function Footer() {
  const { currentTournament, mode } = useLeague();
  const next = currentTournament?.status === 'live' ? currentTournament : null;

  return (
    <footer className="site-footer">
      <div className="container site-footer__grid">
        <div className="site-footer__main">
          <h2 className="site-footer__title">
            Cada combate cuenta.
            <span>Y aquí queda apuntado.</span>
          </h2>
          <div className="site-footer__cols">
            <ul className="site-footer__links">
              <li><Link to="/">Inicio</Link></li>
              {NAV.map((n) => (
                <li key={n.to}><Link to={n.to}>{n.label}</Link></li>
              ))}
            </ul>
            <ul className="site-footer__links">
              <li><Link to="/publicar">Publicar una novedad</Link></li>
              <li><Link to="/combates">Buscar un combate</Link></li>
              <li><Link to="/entrar">Acceso de miembros</Link></li>
            </ul>
          </div>
          <p className="site-footer__meta">
            {LEAGUE.name}. Web hecha por y para la pandilla. Pokémon y sus nombres son marcas de sus respectivos propietarios; esto es un proyecto de fans sin ánimo de lucro.
          </p>
          {mode === 'demo' && <DemoNote />}
        </div>

        <Link to={next ? `/torneos/${next.id}` : '/torneos'} className="footer-card">
          <PixelScene biome="meadow" seed={77} w={84} h={105} horizon={0.55} sunflowers tufts={false} className="footer-card__scene" />
          <span className="footer-card__body">
            <span className="footer-card__title">{next ? (next.nextMatchLabel ?? next.name) : 'Todas las ediciones'}</span>
            {next?.nextMatchAt && <span className="footer-card__date">{formatWeekday(next.nextMatchAt)}</span>}
            <span className="btn btn--primary btn--s">{next ? 'Ver el cuadro' : 'Ver torneos'}</span>
          </span>
        </Link>
      </div>
      <div className="site-footer__ground" aria-hidden="true">
        <TerrainEdge side="top" seed={19} color="var(--paper)" />
      </div>
    </footer>
  );
}

function DemoNote() {
  return (
    <p className="demo-note">
      Estás en modo demo: los datos son de ejemplo y lo que publiques se guarda solo en este navegador.{' '}
      <button
        type="button"
        className="link-btn"
        onClick={async () => {
          const { resetDemoData } = await import('../../data/repo/demoRepo');
          resetDemoData();
        }}
      >
        Restablecer datos de ejemplo
      </button>
    </p>
  );
}
