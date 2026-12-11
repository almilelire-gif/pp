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

/** Lo que echan los que duermen (zetas) y los que humean (bocanadas). */
const TRAILS = {
  sleep: { rows: ['kkkk', '..k.', '.k..', 'kkkk'], palette: { k: '#ffffff' } },
  puff: { rows: ['.ll.', 'lddl', 'ldll', '.ll.'], palette: { l: '#b9b6c2', d: '#8e8a98' } },
};
const SPLASH = ['w...w', '.w.w.'];

function Pixels({ rows, palette }: { rows: readonly string[]; palette: Readonly<Record<string, string>> }) {
  return (
    <>
      {colorRuns(rows, palette).map((r) => (
        <rect key={`${r.x}-${r.y}`} x={r.x} y={r.y} width={r.w} height={1} fill={r.fill} />
      ))}
    </>
  );
}

function Wild({ p, clipId }: { p: WildPlacement; clipId: string }) {
  const { w, h } = wildSize(p.species);
  const style = {
    animationDuration: `${p.dur}s`,
    animationDelay: `${p.delay}s`,
    '--wild-delay': `${p.delay}s`,
    '--from': `${p.from ?? 0}px`,
    '--to': `${p.to ?? 0}px`,
    '--rise': `${-(p.rise ?? 0)}px`,
    '--dir': p.flip ? -1 : 1,
    '--wild-dur': `${p.dur}s`,
  } as CSSProperties;
  const place = p.behavior === 'climb' ? `translate(${p.x} ${p.y}) rotate(-90)` : `translate(${p.x} ${p.y})`;
  // Mirar a la izquierda es dar la vuelta al sprite sobre su propio ancho.
  const face = p.flip ? `translate(${w} 0) scale(-1 1)` : undefined;
  const cls = `px-anim wild wild--${p.behavior} wild--${p.species.id}`;
  // Los escondidos y Magikarp se recortan a ras de suelo o de agua: lo de abajo no se ve.
  const clipBottom = p.behavior === 'leap' ? 0 : p.visible;
  const clip = clipBottom !== undefined ? `url(#${clipId})` : undefined;

  let body = <Frames species={p.species} />;
  if (p.behavior === 'perch') {
    body = (
      <>
        <g className="px-anim wild-rest" style={style}>
          <Frames species={p.species} only={['sit', 'peck']} />
        </g>
        <g className="px-anim wild-air" style={style}>
          <Frames species={p.species} only={['fly1', 'fly2']} />
        </g>
      </>
    );
  } else if (p.behavior === 'roll') {
    // Rueda en cuartos de vuelta: así el pixel art nunca se emborrona.
    body = (
      <g className="px-anim wild-spin">
        <Frames species={p.species} />
      </g>
    );
  }

  const trail = p.behavior === 'sleep' || p.behavior === 'puff' ? TRAILS[p.behavior] : null;
  return (
    <g transform={place}>
      {clip && (
        <clipPath id={clipId}>
          <rect x={-24} y={-h - 30} width={w + 48} height={h + 30 + (clipBottom ?? 0)} />
        </clipPath>
      )}
      <g clipPath={clip}>
        <g transform={face}>
          <g className={cls} style={style}>
            {body}
          </g>
        </g>
      </g>
      {p.pool && (
        <g>
          <rect x={1} y={p.visible! - 1} width={w - 2} height={1} fill={p.pool[0]} />
          <rect x={-1} y={p.visible!} width={w + 2} height={1} fill={p.pool[1]} />
        </g>
      )}
      {p.behavior === 'leap' && (
        <g transform={`translate(${Math.round(w / 2) - 2} -2)`}>
          <g className="px-anim wild-splash" style={style}>
            <Pixels rows={SPLASH} palette={{ w: '#ffffff' }} />
          </g>
        </g>
      )}
      {trail && (
        <g transform={`translate(${p.behavior === 'puff' ? Math.round(w / 2) - 3 : p.flip ? 1 : w - 5} -3)`}>
          {[0, 1].map((i) => (
            <g key={i} className={`px-anim wild-trail wild-trail--${p.behavior}`} style={{ animationDelay: `${p.delay - i * 1.6}s` }}>
              <Pixels rows={trail.rows} palette={trail.palette} />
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
