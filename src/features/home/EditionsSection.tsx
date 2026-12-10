import { Link } from 'react-router';
import { useLeague } from '../../data/LeagueProvider';
import { Reveal, stagger } from '../../motion/Reveal';
import { EditionCard } from '../tournaments/EditionCard';

export function EditionsSection() {
  const { tournaments, ready } = useLeague();
  const list = [...tournaments].sort((a, b) => a.edition - b.edition);
  return (
    <section className="section editions-section" aria-labelledby="editions-title">
      <Reveal className="container section__head section__head--center">
        <h2 id="editions-title" className="section__title ri" style={stagger(0)}>Todas las ediciones</h2>
        <p className="section__lead ri" style={stagger(1)}>
          Cada torneo tiene su formato, su paisaje y su campeón. Abre una edición para ver el cuadro, las reglas y todos sus combates.
        </p>
        <div className="ri" style={stagger(2)}>
          <Link to="/clasificacion" className="btn btn--primary btn--s">Ver la clasificación histórica</Link>
        </div>
      </Reveal>
      <Reveal className="container editions-grid">
        {ready.tournaments
          ? list.map((t, i) => (
              <div key={t.id} className="ri" style={stagger(i)}>
                <EditionCard tournament={t} />
              </div>
            ))
          : Array.from({ length: 4 }, (_, i) => <div key={i} className="edition__card edition__card--ghost" />)}
      </Reveal>
    </section>
  );
}
