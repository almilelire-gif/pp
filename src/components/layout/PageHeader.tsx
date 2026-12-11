import type { ReactNode } from 'react';
import type { Biome } from '../../data/types';
import { PixelScene } from '../pixel/PixelScene';
import { TerrainEdge } from '../pixel/TerrainEdge';

interface PageHeaderProps {
  title: string;
  lead?: ReactNode;
  biome?: Biome;
  seed?: number;
  children?: ReactNode;
  className?: string;
}

/** Cabecera de sección: una franja de paisaje corta con el título encima. */
export function PageHeader({ title, lead, biome = 'meadow', seed = 5, children, className }: PageHeaderProps) {
  return (
    <header className={`page-head page-head--${biome}${className ? ` ${className}` : ''}`}>
      <PixelScene biome={biome} seed={seed} w={320} h={96} horizon={0.7} clearLeft wild className="page-head__scene" />
      <div className="container page-head__content">
        <h1 className="page-head__title">{title}</h1>
        {lead && <p className="page-head__lead">{lead}</p>}
        {children}
      </div>
      <TerrainEdge side="bottom" seed={seed + 2} />
    </header>
  );
}
