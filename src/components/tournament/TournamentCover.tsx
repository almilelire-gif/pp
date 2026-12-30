import type { Tournament } from '../../data/types';
import { ofTournament } from '../../lib/format';
import { PixelScene } from '../pixel/PixelScene';
import { COVERS } from './covers';

const SEEDS: Record<string, number> = { meadow: 31, snow: 52, volcano: 73, coast: 94 };

/**
 * La portada de un torneo, como la caja de un juego. Si el torneo tiene una propia
 * (en `covers.ts`) se usa esa; si no, se monta con su paisaje y su nombre.
 */
export function TournamentCover({ tournament: t, eager = false }: { tournament: Tournament; eager?: boolean }) {
  const own = COVERS[t.id];
  if (own) {
    return (
      <span className="cover" style={{ aspectRatio: `${own.width} / ${own.height}` }}>
        <img
          className="cover__img"
          src={own.src}
          width={own.width}
          height={own.height}
          alt={`Portada ${ofTournament(t.name)}`}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
        />
      </span>
    );
  }
  return (
    <span className="cover cover--made" role="img" aria-label={`Portada ${ofTournament(t.name)}`}>
      <span className="cover__case">
        <span className="cover__art">
          <PixelScene biome={t.biome} seed={(SEEDS[t.biome] ?? 7) + t.edition} w={160} h={140} horizon={0.55} tree={t.biome === 'meadow' ? 'left' : false} still className="cover__scene" />
          <span className="cover__brand">Hierba Alta</span>
          <span className="cover__title">{t.name}</span>
          <span className="cover__edition">Edición {t.edition}</span>
        </span>
        <span className="cover__spine" aria-hidden="true">
          <span>Hierba Alta</span>
        </span>
      </span>
    </span>
  );
}
