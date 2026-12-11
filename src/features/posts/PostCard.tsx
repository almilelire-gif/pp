import { Link } from 'react-router';
import { useLeague } from '../../data/LeagueProvider';
import { categoryLabel, type Post } from '../../data/types';
import { formatDate, readingMinutes } from '../../lib/format';
import { Avatar } from '../../components/ui/Avatar';
import { PixelSprite, headCrop } from '../../components/pixel/PixelSprite';
import { TRAINER_SPRITES, pokemonSprite } from '../../components/pixel/sprites';
import { NEWSPAPER_NAME, splitKicker } from './Newspaper';

export function PostCard({ post, featured = false }: { post: Post; featured?: boolean }) {
  const { tournamentsById, players } = useLeague();
  const author = players.find((p) => post.authorUid.endsWith(p.id)) ?? null;
  const t = post.tournamentId ? tournamentsById.get(post.tournamentId) : null;
  const date = post.publishedAt ?? post.createdAt;

  if (post.category === 'prensa') return <PaperClipping post={post} date={date} />;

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

/**
 * Las noticias de Prensa salen en las listas como un recorte de periódico pequeño:
 * cabecera, fecha, antetítulo, titular, entradilla corta y la foto en miniatura.
 */
function PaperClipping({ post, date }: { post: Post; date: Date }) {
  const { posts } = useLeague();
  const { kicker } = splitKicker(post.body);
  const edition =
    posts
      .filter((p) => p.category === 'prensa' && p.status === 'published')
      .sort((a, b) => +(a.publishedAt ?? a.createdAt) - +(b.publishedAt ?? b.createdAt))
      .findIndex((p) => p.id === post.id) + 1 || 1;
  const photo = /!\[[^\]]*\]\((sprite|pokemon):([\w-]+)\)/.exec(post.body);
  const sprite = photo ? (photo[1] === 'sprite' ? TRAINER_SPRITES[photo[2]] : pokemonSprite(photo[2])) : null;

  return (
    <article className="clip" data-status={post.status}>
      <Link to={`/novedades/${post.id}`} className="clip__link">
        <span className="clip__flag" aria-hidden="true">{NEWSPAPER_NAME}</span>
        <span className="clip__dateline">
          <span>Núm. {edition}</span>
          <time dateTime={date.toISOString()}>{formatDate(date)}</time>
          <span>1 Poké Ball</span>
        </span>
        <span className="clip__main">
          {sprite && (
            <span className="clip__photo" aria-hidden="true">
              <PixelSprite sprite={sprite} scale={photo![1] === 'sprite' ? 3 : 2} crop={photo![1] === 'sprite' ? headCrop(sprite) : undefined} />
            </span>
          )}
          {kicker && <span className="clip__kicker">{kicker}</span>}
          <h3 className="clip__title">{post.title}</h3>
          {post.excerpt && <p className="clip__excerpt">{post.excerpt}</p>}
        </span>
        <span className="clip__foot">
          <span className="cat cat--prensa">Prensa</span>
          {post.pinned && <span className="tag tag--pin">Fijada</span>}
          {post.status === 'draft' && <span className="tag">Borrador</span>}
          {post.status === 'archived' && <span className="tag">Archivada</span>}
          <span>Leer la noticia</span>
        </span>
      </Link>
    </article>
  );
}
