import { Link } from 'react-router';
import { useLeague } from '../../data/LeagueProvider';
import { categoryLabel, type Post } from '../../data/types';
import { formatDate, readingMinutes } from '../../lib/format';
import { Avatar } from '../../components/ui/Avatar';

export function PostCard({ post, featured = false }: { post: Post; featured?: boolean }) {
  const { tournamentsById, players } = useLeague();
  const author = players.find((p) => post.authorUid.endsWith(p.id)) ?? null;
  const t = post.tournamentId ? tournamentsById.get(post.tournamentId) : null;
  const date = post.publishedAt ?? post.createdAt;

  return (
    <article className={`post-card${featured ? ' post-card--featured' : ''}`} data-status={post.status}>
      <Link to={`/novedades/${post.id}`} className="post-card__link">
        <span className="post-card__meta">
          <span className={`cat cat--${post.category}`}>{categoryLabel(post.category)}</span>
          {post.pinned && <span className="tag tag--pin">Fijada</span>}
          {post.status === 'draft' && <span className="tag">Borrador</span>}
          {post.status === 'archived' && <span className="tag">Archivada</span>}
          {t && <span className="post-card__tournament">{t.name}</span>}
        </span>
        <h3 className="post-card__title">{post.title}</h3>
        {post.excerpt && <p className="post-card__excerpt">{post.excerpt}</p>}
        <span className="post-card__foot">
          {author ? <Avatar player={author} size="s" /> : null}
          <span>{post.authorName}</span>
          <time dateTime={date.toISOString()}>{formatDate(date)}</time>
          <span>{readingMinutes(post.body)} min de lectura</span>
        </span>
      </Link>
    </article>
  );
}
