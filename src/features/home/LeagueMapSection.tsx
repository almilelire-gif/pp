import { Link } from 'react-router';
import { LeagueGraph } from '../../components/graph/LeagueGraph';
import { Skeleton } from '../../components/ui/States';
import { useLeague } from '../../data/LeagueProvider';
import { Reveal, stagger } from '../../motion/Reveal';

export function LeagueMapSection() {
  const { currentTournament: t, ready } = useLeague();
  const loading = !ready.matches || !ready.tournaments || !ready.players;

  return (
    <section className="section map-section" aria-labelledby="map-title">
      <Reveal className="container section__head section__head--center">
        <h2 id="map-title" className="section__title ri" style={stagger(0)}>
          {t ? `Así está la ${t.name}` : 'Así está la liga'}
          <span className="section__title-soft">el torneo entero, en un mapa</span>
        </h2>
      </Reveal>
      <Reveal className="container">
        <div className="ri" style={stagger(1)}>
          {loading || !t ? <div className="panel graph graph--loading"><Skeleton lines={6} /></div> : <LeagueGraph tournament={t} />}
        </div>
        <div className="map-notes">
          <div className="map-notes__item ri" style={stagger(2)}>
            <p><strong>Liguilla a una vuelta.</strong> Todos contra todos, tres puntos por victoria. Los cuatro primeros pasan a semifinales.</p>
          </div>
          <div className="map-notes__item ri" style={stagger(3)}>
            <p><strong>Eliminatoria al mejor de tres.</strong> Primero contra cuarto, segundo contra tercero, y la final decide el título.</p>
          </div>
          <div className="map-notes__item map-notes__item--cta ri" style={stagger(4)}>
            <p>Cada combate que se registra actualiza el cuadro y la clasificación al momento.</p>
            <Link to="/combates" className="btn btn--primary btn--s">Ver todos los combates</Link>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
