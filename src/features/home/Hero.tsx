import type { MouseEvent } from 'react';
import { LEAGUE } from '../../config/league';
import { useLeague } from '../../data/LeagueProvider';
import { PixelScene } from '../../components/pixel/PixelScene';
import { TerrainEdge } from '../../components/pixel/TerrainEdge';
import { prefersReducedMotion } from '../../motion/hooks';
import { Handheld } from './Handheld';
import { useLeagueSnapshot } from './useLeagueSnapshot';

/** Salta a un bloque de la portada dejando su título justo bajo la cabecera fija. */
function jumpTo(e: MouseEvent<HTMLAnchorElement>) {
  const id = e.currentTarget.hash.slice(1);
  const section = document.getElementById(id);
  // Se mide la cabecera del bloque, no el título: este aún puede estar desplazado por su animación de entrada.
  const head = section?.firstElementChild;
  const heading = section?.querySelector('h2');
  if (!head || !heading) return;
  e.preventDefault();
  const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 64;
  const top = head.getBoundingClientRect().top + window.scrollY - header - 24;
  window.scrollTo({ top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  history.replaceState(history.state, '', `#${id}`);
  // Para teclado y lectores de pantalla: el foco sigue al salto.
  heading.setAttribute('tabindex', '-1');
  heading.focus({ preventScroll: true });
}

export function Hero() {
  const { players, tournaments } = useLeague();
  const snap = useLeagueSnapshot();

  return (
    <section className="hero" aria-labelledby="hero-title">
      <PixelScene biome="meadow" seed={2026} w={320} h={180} horizon={0.6} tree="right" treeX={0.95} treeSize={0.2} landmark rays clearLeft parallax wild={{ zone: [0.03, 0.62], sky: [0.4, 0.62], legend: 1 / 8 }} className="hero__scene" />
      <div className="container hero__content">
        <h1 id="hero-title" className="hero__title">
          <span className="hero__line">Nuestra liga Pokémon,</span>
          <span className="hero__line">jornada a jornada</span>
        </h1>
        <p className="hero__lead">
          {players.length > 0
            ? `Resultados, crónicas y clasificación de la ${LEAGUE.name}. ${players.length} entrenadores, ${tournaments.length === 1 ? 'un torneo' : `${tournaments.length} torneos`} y ninguna excusa.`
            : LEAGUE.description}
        </p>
        <div className="hero__actions">
          {/* Los botones llevan a los bloques de esta misma página, en el orden en que aparecen. */}
          <a href="#torneo" className="btn btn--primary" onClick={jumpTo}>
            {snap?.tournament.status === 'live' ? `Cómo va la ${snap.tournament.name}` : 'Ver el último torneo'}
          </a>
          <a href="#novedades" className="btn btn--glass" onClick={jumpTo}>Leer las novedades</a>
        </div>
      </div>

      <Handheld snap={snap} />
      <TerrainEdge side="bottom" seed={4} />
    </section>
  );
}
