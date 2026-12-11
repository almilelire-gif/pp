import type { Post } from '../../data/types';
import { formatDate } from '../../lib/format';
import { renderMarkdown } from '../../lib/markdown';

export const NEWSPAPER_NAME = 'La Gaceta de Hierba Alta';

/** Un `## ` al principio del texto es el antetítulo; lo demás es el cuerpo de la noticia. */
export function splitKicker(body: string): { kicker: string | null; rest: string } {
  const m = /^\s*##\s+(.+?)\s*(?:\n|$)/.exec(body);
  return m ? { kicker: m[1], rest: body.slice(m[0].length).trimStart() } : { kicker: null, rest: body };
}

/**
 * Las noticias de la sección Prensa se maquetan como un periódico: fecha y número de
 * edición, antetítulo, titular, entradilla, firma y el texto a dos columnas.
 */
export function Newspaper({ post, edition, date }: { post: Post; edition: number; date: Date }) {
  const { kicker, rest } = splitKicker(post.body);
  return (
    <div className="paper">
      <p className="paper__dateline">
        <span>Año I, núm. {edition}</span>
        <time dateTime={date.toISOString()}>{formatDate(date)}</time>
        <span>Precio: 1 Poké Ball</span>
      </p>
      {kicker && <p className="paper__kicker">{kicker}</p>}
      <h2 className="paper__headline">{post.title}</h2>
      {post.excerpt && <p className="paper__lead">{post.excerpt}</p>}
      <p className="paper__byline">Redacción de {NEWSPAPER_NAME}</p>
      <div className="paper__body" lang="es">{renderMarkdown(rest)}</div>
      <p className="paper__credit">Subida a la web por {post.authorName}.</p>
    </div>
  );
}
