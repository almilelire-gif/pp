import { Link } from 'react-router';
import { PageHeader } from '../../components/layout/PageHeader';
import { Avatar } from '../../components/ui/Avatar';
import { Medal } from '../../components/ui/Medal';
import { EmptyState } from '../../components/ui/States';
import { hasMedal, medalFor } from '../../components/pixel/medals';
import { useLeague } from '../../data/LeagueProvider';
import { Reveal, stagger } from '../../motion/Reveal';
import { EditionCard } from './EditionCard';

export default function TournamentsPage() {
  const { tournaments, playersById, ready, user } = useLeague();
  const isAdmin = user?.member?.role === 'admin';
  const list = [...tournaments].sort((a, b) => a.edition - b.edition);
  const champions = list.filter((t) => t.winnerId);

  return (
    <>
      <PageHeader title="Torneos" lead="Todas las ediciones de la liga, con su formato, sus reglas y su campeón." biome="volcano" seed={88} />
      <section className="container section-pad">
        {ready.tournaments && list.length === 0 ? (
          <EmptyState
            title="Todavía no hay torneos"
            action={isAdmin ? <Link to="/admin?seccion=torneos" className="btn btn--primary">Crear el primer torneo</Link> : undefined}
          >
            Quien administra la liga puede crearlos desde Administración.
          </EmptyState>
        ) : (
          <Reveal className="editions-grid">
            {list.map((t, i) => (
              <div key={t.id} className="ri" style={stagger(i)}>
                <EditionCard tournament={t} />
              </div>
            ))}
          </Reveal>
        )}

        {champions.length > 0 && (
          <div className="palmares">
            <h2 className="section__title section__title--s">Palmarés</h2>
            <ol className="palmares__list">
              {champions.map((t) => {
                const p = playersById.get(t.winnerId!);
                return (
                  <li key={t.id} className="palmares__item">
                    <span className="palmares__ed">Edición {t.edition}</span>
                    <span className="palmares__name">{t.name}</span>
                    <span className="palmares__winner">
                      <Avatar player={p} size="s" /> {p?.name}
                      {hasMedal(t) && <Medal tournament={t} size="s" label={medalFor(t).name} />}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        )}
      </section>
    </>
  );
}
