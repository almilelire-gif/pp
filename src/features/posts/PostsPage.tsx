import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router';
import { PageHeader } from '../../components/layout/PageHeader';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/States';
import { Tabs } from '../../components/ui/Tabs';
import { useLeague } from '../../data/LeagueProvider';
import { normalize } from '../../data/matchFilters';
import { POST_CATEGORIES, type PostCategory, type PostStatus } from '../../data/types';
import { useParamsUpdater } from '../../lib/useParamsUpdater';
import { PostCard } from './PostCard';

type CatFilter = 'todas' | PostCategory;

export default function PostsPage() {
  const { posts, ready, error, isMember, tournaments } = useLeague();
  const [params] = useSearchParams();
  const updateParams = useParamsUpdater();
  const cat = (params.get('categoria') as CatFilter) ?? 'todas';
  const status = (isMember ? params.get('estado') : null) as PostStatus | null ?? 'published';
  const q = params.get('q') ?? '';
  const tournament = params.get('torneo') ?? '';

  const update = (key: string, value: string, fallback = '', animate = true) =>
    updateParams((p) => {
      if (value && value !== fallback) p.set(key, value);
      else p.delete(key);
    }, { animate });

  const counts = useMemo(() => ({
    published: posts.filter((p) => p.status === 'published').length,
    draft: posts.filter((p) => p.status === 'draft').length,
    archived: posts.filter((p) => p.status === 'archived').length,
  }), [posts]);

  const list = useMemo(() => {
    const terms = normalize(q).split(/\s+/).filter(Boolean);
    return posts
      .filter((p) => p.status === status)
      .filter((p) => cat === 'todas' || p.category === cat)
      .filter((p) => !tournament || p.tournamentId === tournament)
      .filter((p) => !terms.length || terms.every((t) => normalize(`${p.title} ${p.excerpt} ${p.body} ${p.authorName}`).includes(t)))
      .sort((a, b) => Number(b.pinned) - Number(a.pinned));
  }, [posts, status, cat, q, tournament]);

  const [featured, ...rest] = list;

  return (
    <>
      <PageHeader title="Novedades" lead="Anuncios, crónicas, normas, resultados y la prensa de la liga, escritos por la pandilla." seed={21}>
        {isMember && <Link to="/publicar" className="btn btn--primary">Nueva novedad</Link>}
      </PageHeader>

      <section className="container section-pad">
        <div className="toolbar">
          <Tabs
            label="Categoría"
            value={cat}
            onChange={(v) => update('categoria', v, 'todas')}
            items={[{ value: 'todas' as CatFilter, label: 'Todas' }, ...POST_CATEGORIES.map((c) => ({ value: c.value as CatFilter, label: c.plural }))]}
            panelId="posts-list"
          />
          <div className="toolbar__right">
            <select className="field__control field__control--s" aria-label="Torneo" value={tournament} onChange={(e) => update('torneo', e.target.value)}>
              <option value="">Todos los torneos</option>
              {tournaments.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <input
              type="search"
              className="field__control field__control--s"
              placeholder="Buscar en novedades"
              aria-label="Buscar en novedades"
              value={q}
              onChange={(e) => update('q', e.target.value, '', false)}
            />
          </div>
        </div>

        {isMember && (
          <div className="status-switch" role="group" aria-label="Estado">
            {([['published', 'Publicadas'], ['draft', 'Borradores'], ['archived', 'Archivadas']] as const).map(([value, label]) => (
              <button key={value} type="button" className="chip" aria-pressed={status === value} onClick={() => update('estado', value, 'published')}>
                {label} <span className="chip__count">{counts[value]}</span>
              </button>
            ))}
          </div>
        )}

        <div id="posts-list" className="posts-grid">
          {error ? (
            <ErrorState error={error} onRetry={() => location.reload()} />
          ) : !ready.posts ? (
            Array.from({ length: 4 }, (_, i) => <div key={i} className="post-card post-card--ghost"><Skeleton lines={4} /></div>)
          ) : !featured ? (
            <EmptyState
              title={q || cat !== 'todas' || tournament ? 'Ninguna novedad coincide con estos filtros' : status === 'draft' ? 'No tienes borradores' : 'Todavía no hay novedades'}
              action={
                q || cat !== 'todas' || tournament ? (
                  <button type="button" className="btn btn--ghost" onClick={() => updateParams((p) => ['categoria', 'q', 'torneo'].forEach((k) => p.delete(k)))}>Quitar filtros</button>
                ) : isMember ? (
                  <Link to="/publicar" className="btn btn--primary">Escribir la primera</Link>
                ) : null
              }
            >
              {status === 'published' && !q && cat === 'todas' && 'Cuando alguien publique un anuncio o una crónica, aparecerá aquí.'}
            </EmptyState>
          ) : (
            <>
              <div className="vt-item" style={{ viewTransitionName: `post-${featured.id}` }}>
                <PostCard post={featured} featured />
              </div>
              {rest.map((p) => (
                <div key={p.id} className="vt-item" style={{ viewTransitionName: `post-${p.id}` }}>
                  <PostCard post={p} />
                </div>
              ))}
            </>
          )}
        </div>
      </section>
    </>
  );
}
