import { Link } from 'react-router';
import { EmptyState, Skeleton } from '../../components/ui/States';
import { useLeague } from '../../data/LeagueProvider';
import { Reveal, stagger } from '../../motion/Reveal';
import { PostCard } from '../posts/PostCard';

/** Bloque 3 de la portada: la novedad destacada y las dos siguientes, con las mismas tarjetas que /novedades. */
export function NewsSection() {
  const { posts, ready, isMember } = useLeague();
  const published = posts.filter((p) => p.status === 'published');
  const featured = published.find((p) => p.pinned) ?? published[0];
  const rest = published.filter((p) => p !== featured).slice(0, 2);

  return (
    <section id="novedades" className="section news-home" aria-labelledby="news-title">
      <Reveal className="container now__head">
        <h2 id="news-title" className="section__title ri" style={stagger(0)}>
          Novedades
          <span className="section__title-soft">anuncios, crónicas y normas de la pandilla</span>
        </h2>
        <Link to="/novedades" className="btn btn--ghost btn--s ri" style={stagger(1)}>
          Todas las novedades
        </Link>
      </Reveal>

      <Reveal className="container">
        {!ready.posts ? (
          <div className="news-home__grid">
            <div className="panel news-home__ghost"><Skeleton lines={5} /></div>
            <div className="panel news-home__ghost"><Skeleton lines={3} /></div>
          </div>
        ) : !featured ? (
          <EmptyState
            title="Todavía no hay novedades"
            action={
              <Link to={isMember ? '/publicar' : '/entrar'} className="btn btn--primary">
                {isMember ? 'Escribir la primera' : 'Entrar para publicar'}
              </Link>
            }
          >
            La primera crónica de la liga está por escribir.
          </EmptyState>
        ) : (
          <div className="news-home__grid">
            <div className="ri" style={stagger(1)}>
              <PostCard post={featured} featured />
            </div>
            {rest.length > 0 && (
              <div className="news-home__side">
                {rest.map((p, i) => (
                  <div key={p.id} className="ri" style={stagger(2 + i)}>
                    <PostCard post={p} />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Reveal>
    </section>
  );
}
