import type { CSSProperties } from 'react';
import { colorRuns } from '../colorSprite';
import { wildSize } from './place';
import type { WildPlacement, WildSpecies } from './types';

function Frame({ species, frame, alt }: { species: WildSpecies; frame: string; alt?: boolean }) {
  return (
    <g className={`px-anim wild-fr wild-fr--${frame}${alt ? ' wild-alt' : ''}`}>
      {colorRuns(species.frames[frame], species.palette).map((r) => (
        <rect key={`${r.x}-${r.y}`} x={r.x} y={r.y} width={r.w} height={1} fill={r.fill} />
      ))}
    </g>
  );
}

/** Todos los fotogramas apilados; el CSS de cada comportamiento decide cuál se ve en cada momento. */
function Frames({ species, only }: { species: WildSpecies; only?: string[] }) {
  const names = only ?? Object.keys(species.frames);
  return (
    <>
      {names.map((f, i) => (
        <Frame key={f} species={species} frame={f} alt={i > 0} />
      ))}
    </>
  );
}

const Z = ['kkkk', '..k.', '.k..', 'kkkk'];

function Wild({ p, clipId }: { p: WildPlacement; clipId: string }) {
  const { w, h } = wildSize(p.species);
  const style = {
    animationDuration: `${p.dur}s`,
    animationDelay: `${p.delay}s`,
    '--wild-dur': `${p.dur}s`,
    '--wild-delay': `${p.delay}s`,
    '--from': `${p.from ?? 0}px`,
    '--to': `${p.to ?? 0}px`,
  } as CSSProperties;
  // Mirar a la izquierda es dar la vuelta al sprite sobre su propio ancho.
  const place = p.behavior === 'climb' ? `translate(${p.x} ${p.y}) rotate(-90)` : `translate(${p.x} ${p.y})`;
  const face = p.flip ? `translate(${w} 0) scale(-1 1)` : undefined;
  const cls = `px-anim wild wild--${p.behavior} wild--${p.species.id}`;

  if (p.behavior === 'perch') {
    return (
      <g transform={place}>
        <g transform={face}>
          <g className={cls} style={style}>
            <g className="px-anim wild-rest" style={style}>
              <Frames species={p.species} only={['sit', 'peck']} />
            </g>
            <g className="px-anim wild-air" style={style}>
              <Frames species={p.species} only={['fly1', 'fly2']} />
            </g>
          </g>
        </g>
      </g>
    );
  }
  if (p.behavior === 'hide') {
    // Recortado a ras de suelo: en reposo solo asoman las hojas.
    return (
      <g transform={place} clipPath={`url(#${clipId})`}>
        <clipPath id={clipId}>
          <rect x={-2} y={-h - 4} width={w + 4} height={h + 9} />
        </clipPath>
        <g transform={face}>
          <g className={cls} style={style}>
            <Frames species={p.species} />
          </g>
        </g>
      </g>
    );
  }
  return (
    <g transform={place}>
      <g transform={face}>
        <g className={cls} style={style}>
          <Frames species={p.species} />
        </g>
      </g>
      {p.behavior === 'sleep' && (
        <g transform={`translate(${p.flip ? 1 : w - 5} -3)`}>
          {[0, 1].map((i) => (
            <g key={i} className="px-anim wild-z" style={{ animationDelay: `${p.delay - i * 1.6}s` }}>
              {colorRuns(Z, { k: '#ffffff' }).map((r) => (
                <rect key={`${r.x}-${r.y}`} x={r.x} y={r.y} width={r.w} height={1} fill={r.fill} />
              ))}
            </g>
          ))}
        </g>
      )}
    </g>
  );
}

/** Capa de Pokémon salvajes de una escena. Es decoración: la escena entera ya va oculta a los lectores de pantalla. */
export function WildLayer({ placements, idPrefix }: { placements: WildPlacement[]; idPrefix: string }) {
  return (
    <>
      {placements.map((p, i) => (
        <Wild key={`${p.species.id}-${i}`} p={p} clipId={`${idPrefix}-wild-${i}`} />
      ))}
    </>
  );
}
