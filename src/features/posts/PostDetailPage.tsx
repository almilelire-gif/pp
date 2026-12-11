import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { PageHeader } from '../../components/layout/PageHeader';
import { TeamList } from '../../components/graph/LeagueGraph';
import { Avatar } from '../../components/ui/Avatar';
import { Dialog } from '../../components/ui/Dialog';
import { Score } from '../../components/ui/Score';
import { EmptyState, Loading } from '../../components/ui/States';
import { useToast } from '../../components/ui/Toast';
import { useLeague } from '../../data/LeagueProvider';
import { categoryLabel, type PostStatus } from '../../data/types';
import { formatDate, readingMinutes } from '../../lib/format';
import { renderMarkdown } from '../../lib/markdown';
import { NEWSPAPER_NAME, Newspaper } from './Newspaper';

const BIOME_BY_CATEGORY = { anuncio: 'meadow', cronica: 'coast', normativa: 'snow', resultado: 'volcano', prensa: 'meadow' } as const;

export default function PostDetailPage() {
  const { id } = useParams();
  const { posts, ready, players, playersById, tournamentsById, matches, user, repo } = useLeague();
  const navigate = useNavigate();
  const toast = useToast();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  const post = posts.find((p) => p.id === id);
  if (!ready.posts) return <div className="page-loading"><Loading label="Cargando novedad…" /></div>;
  if (!post) {
    return (
      <>
        <PageHeader title="Novedad no encontrada" seed={33} />
        <section className="container narrow section-pad">
          <EmptyState title="Esta novedad no existe o ya no está publicada" action={<Link to="/novedades" className="btn btn--primary">Ver todas las novedades</Link>} />
        </section>
      </>
    );
  }

  const author = players.find((p) => post.authorUid.endsWith(p.id)) ?? null;
  const t = post.tournamentId ? tournamentsById.get(post.tournamentId) : null;
  const match = post.matchId ? matches.find((m) => m.id === post.matchId) : null;
  const canEdit = !!user?.member && (user.member.role === 'admin' || user.uid === post.authorUid);
  const published = posts.filter((p) => p.status === 'published');
  const idx = published.findIndex((p) => p.id === post.id);
  const newer = idx > 0 ? published[idx - 1] : null;
  const older = idx >= 0 && idx < published.length - 1 ? published[idx + 1] : null;
  const name = (pid: string) => playersById.get(pid)?.name ?? '';
  const date = post.publishedAt ?? post.createdAt;
  const isPaper = post.category === 'prensa';
  // Número de edición: el orden de esta noticia entre las de Prensa publicadas.
  const edition = isPaper
    ? published.filter((p) => p.category === 'prensa').reverse().findIndex((p) => p.id === post.id) + 1 || 1
    : 0;

  const changeStatus = async (status: PostStatus, message: string) => {
    if (!repo) return;
    setBusy(true);
    try {
      await repo.setPostStatus(post, status);
      toast(message);
    } catch (e) {
      toast(`No se ha podido actualizar: ${(e as Error).message}`, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title={isPaper ? NEWSPAPER_NAME : post.title}
        lead={isPaper ? 'El periódico de la liga, desde la hierba alta' : undefined}
        biome={BIOME_BY_CATEGORY[post.category]}
        seed={post.title.length * 7}
        className={isPaper ? 'page-head--paper' : undefined}
      >
        <p className="page-head__meta">
          <span className={`cat cat--${post.category}`}>{categoryLabel(post.category)}</span>
          {post.status !== 'published' && <span className="tag">{post.status === 'draft' ? 'Borrador' : 'Archivada'}</span>}
        </p>
      </PageHeader>

      <article className="container article">
        <div className="article__main">
          {isPaper ? (
            <Newspaper post={post} edition={edition} date={date} />
          ) : (
            <>
              <div className="article__byline">
                {author && <Avatar player={author} size="m" />}
                <div>
                  <p className="article__author">{post.authorName}</p>
                  <p className="muted">
                    <time dateTime={date.toISOString()}>{formatDate(date)}</time>, {readingMinutes(post.body)} min de lectura
                  </p>
                </div>
              </div>
              {post.excerpt && <p className="article__lead">{post.excerpt}</p>}
              <div className="prose">{renderMarkdown(post.body)}</div>
            </>
          )}

          {canEdit && (
            <div className="article__admin">
              <Link to={`/novedades/${post.id}/editar`} className="btn btn--primary btn--s">Editar</Link>
              {post.status === 'published' && (
                <button type="button" className="btn btn--ghost btn--s" disabled={busy} onClick={() => changeStatus('archived', 'Novedad archivada')}>Archivar</button>
              )}
              {post.status !== 'published' && (
                <button type="button" className="btn btn--ghost btn--s" disabled={busy} onClick={() => changeStatus('published', 'Novedad publicada')}>Publicar</button>
              )}
              <button type="button" className="btn btn--danger btn--s" disabled={busy} onClick={() => setConfirmDelete(true)}>Eliminar</button>
            </div>
          )}

          <nav className="article__pager" aria-label="Más novedades">
            {older ? <Link to={`/novedades/${older.id}`} className="pager-link"><span>Anterior</span>{older.title}</Link> : <span />}
            {newer && <Link to={`/novedades/${newer.id}`} className="pager-link pager-link--next"><span>Siguiente</span>{newer.title}</Link>}
          </nav>
        </div>

        <aside className="article__aside">
          {t && (
            <Link to={`/torneos/${t.id}`} className="panel aside-card">
              <span className="aside-card__kicker">Torneo</span>
              <span className="aside-card__title">{t.name}</span>
              <span className="muted">{t.format}, {t.season}</span>
            </Link>
          )}
          {match && (
            <div className="panel aside-card">
              <span className="aside-card__kicker">Combate relacionado, {match.round.toLowerCase()}</span>
              <span className="aside-card__title detail__vs">
                {name(match.playerAId)} <Score match={match} /> {name(match.playerBId)}
              </span>
              <TeamList label={name(match.playerAId)} team={match.teamA} />
              <TeamList label={name(match.playerBId)} team={match.teamB} />
            </div>
          )}
          <Link to="/novedades" className="btn btn--ghost btn--s">Todas las novedades</Link>
        </aside>
      </article>

      <Dialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="¿Eliminar esta novedad?"
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => setConfirmDelete(false)}>Cancelar</button>
            {post.status === 'published' && (
              <button type="button" className="btn btn--ghost" onClick={() => { setConfirmDelete(false); changeStatus('archived', 'Novedad archivada'); }}>
                Archivar en su lugar
              </button>
            )}
            <button
              type="button"
              className="btn btn--danger"
              disabled={busy}
              onClick={async () => {
                if (!repo) return;
                setBusy(true);
                try {
                  await repo.deletePost(post.id);
                  toast('Novedad eliminada');
                  navigate('/novedades', { replace: true });
                } catch (e) {
                  toast(`No se ha podido eliminar: ${(e as Error).message}`, 'error');
                  setBusy(false);
                }
              }}
            >
              Eliminar para siempre
            </button>
          </>
        }
      >
        <p>«{post.title}» desaparecerá para todos y no se puede recuperar. Si solo quieres ocultarla, archívala.</p>
      </Dialog>
    </>
  );
}
