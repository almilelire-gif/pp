import type { ReactNode } from 'react';
import { PixelSprite } from '../components/pixel/PixelSprite';
import { POSE_SPRITES, TRAINER_SPRITES, pokemonSprite } from '../components/pixel/sprites';

/**
 * Markdown mínimo y seguro para las novedades: ## títulos, listas con "-", citas con ">",
 * **negrita**, *cursiva* y [enlaces](https://...). Genera elementos de React, nunca HTML
 * crudo, así que no hay riesgo de inyección aunque cualquiera pueda publicar.
 *
 * Dos extras para las noticias:
 * - `![Pie de foto](sprite:p-mile)` o `![Pie](pokemon:skarmory)`: una «foto» con el sprite.
 *   También vale una pose de `POSE_SPRITES`, como `sprite:prego-llorando`.
 * - Un bloque que empieza por `!!! Título` es un recuadro destacado con ese título.
 */
export function renderMarkdown(src: string): ReactNode[] {
  const blocks = src.replace(/\r\n/g, '\n').split(/\n{2,}/);
  return blocks.map((raw, i) => {
    const block = raw.trim();
    if (!block) return null;
    const photo = /^!\[([^\]]*)\]\((sprite|pokemon):([\w-]+)\)$/.exec(block);
    if (photo) {
      const [, caption, kind, id] = photo;
      const sprite = kind === 'sprite' ? (TRAINER_SPRITES[id] ?? POSE_SPRITES[id]) : pokemonSprite(id);
      if (!sprite) return <p key={i}>{inline(caption)}</p>;
      return (
        <figure key={i} className="md-photo">
          <span className="md-photo__frame" aria-hidden="true">
            <PixelSprite sprite={sprite} scale={kind === 'sprite' ? 5 : 4} />
          </span>
          {caption && <figcaption>{inline(caption)}</figcaption>}
        </figure>
      );
    }
    if (block.startsWith('!!! ')) {
      const [first, ...rest] = block.split('\n');
      return (
        <aside key={i} className="md-box">
          <p className="md-box__title">{inline(first.slice(4))}</p>
          {rest.length > 0 && <p>{inline(rest.join(' '))}</p>}
        </aside>
      );
    }
    if (block.startsWith('### ')) return <h4 key={i}>{inline(block.slice(4))}</h4>;
    if (block.startsWith('## ')) return <h3 key={i}>{inline(block.slice(3))}</h3>;
    if (block.startsWith('# ')) return <h3 key={i}>{inline(block.slice(2))}</h3>;
    const lines = block.split('\n');
    if (lines.every((l) => /^\s*[-*]\s+/.test(l))) {
      return <ul key={i}>{lines.map((l, j) => <li key={j}>{inline(l.replace(/^\s*[-*]\s+/, ''))}</li>)}</ul>;
    }
    if (lines.every((l) => /^\s*\d+[.)]\s+/.test(l))) {
      return <ol key={i}>{lines.map((l, j) => <li key={j}>{inline(l.replace(/^\s*\d+[.)]\s+/, ''))}</li>)}</ol>;
    }
    if (lines.every((l) => l.startsWith('>'))) {
      return <blockquote key={i}><p>{inline(lines.map((l) => l.replace(/^>\s?/, '')).join(' '))}</p></blockquote>;
    }
    return (
      <p key={i}>
        {lines.map((l, j) => (
          <span key={j}>
            {j > 0 && <br />}
            {inline(l)}
          </span>
        ))}
      </p>
    );
  });
}

const TOKEN = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|\[[^\]]+\]\([^)\s]+\))/g;

function inline(text: string): ReactNode[] {
  return text.split(TOKEN).map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) return <em key={i}>{part.slice(1, -1)}</em>;
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part);
    if (link) {
      const href = link[2];
      // Solo enlaces http(s) o rutas internas: nada de javascript: ni data:.
      if (/^https?:\/\//i.test(href)) return <a key={i} href={href} target="_blank" rel="noopener noreferrer">{link[1]}</a>;
      if (href.startsWith('/')) return <a key={i} href={href}>{link[1]}</a>;
      return link[1];
    }
    return part;
  });
}
