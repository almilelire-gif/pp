import { createElement, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { renderMarkdown } from './markdown';
import { splitKicker } from '../features/posts/Newspaper';

const html = (src: string) => renderToStaticMarkup(createElement(Fragment, null, ...renderMarkdown(src)));

describe('markdown de las novedades', () => {
  it('pinta una «foto» con el sprite de un entrenador o de un Pokémon', () => {
    const out = html('![Mile, en una imagen de archivo.](sprite:p-mile)\n\n![Pie](pokemon:skarmory)');
    expect(out.match(/<figure class="md-photo">/g)).toHaveLength(2);
    expect(out).toContain('<figcaption>Mile, en una imagen de archivo.</figcaption>');
    expect(out).toContain('<svg');
  });

  it('si el sprite no existe deja solo el pie de foto', () => {
    expect(html('![Nadie](sprite:p-nadie)')).toBe('<p>Nadie</p>');
  });

  it('un bloque que empieza por !!! es un recuadro con título', () => {
    const out = html('!!! Última hora\nSe decide **mañana**.');
    expect(out).toBe('<aside class="md-box"><p class="md-box__title">Última hora</p><p>Se decide <strong>mañana</strong>.</p></aside>');
  });

  it('no deja pasar HTML ni enlaces peligrosos', () => {
    const out = html('<img src=x onerror=alert(1)> [x](javascript:alert(1))');
    expect(out).not.toContain('<img');
    expect(out).not.toContain('href="javascript');
  });

  it('en Prensa, un ## inicial es el antetítulo', () => {
    expect(splitKicker('## Escándalo\n\nTexto')).toEqual({ kicker: 'Escándalo', rest: 'Texto' });
    expect(splitKicker('Texto sin antetítulo')).toEqual({ kicker: null, rest: 'Texto sin antetítulo' });
  });
});
