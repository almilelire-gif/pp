import { useEffect, useState, type CSSProperties } from 'react';
import { useToast } from '../../ui/Toast';
import { colorRuns } from '../colorSprite';
import { wildSize } from './place';
import { shinyPalette } from './shiny';
import type { WildPlacement, WildSpecies } from './types';

type Palette = Readonly<Record<string, string>>;

function Frame({ species, palette, frame, alt }: { species: WildSpecies; palette: Palette; frame: string; alt?: boolean }) {
  return (
    <g className={`px-anim wild-fr wild-fr--${frame}${alt ? ' wild-alt' : ''}`}>
      {colorRuns(species.frames[frame], palette).map((r) => (
        <rect key={`${r.x}-${r.y}`} x={r.x} y={r.y} width={r.w} height={1} fill={r.fill} />
      ))}
    </g>
  );
}

/** Todos los fotogramas apilados; el CSS de cada comportamiento decide cuál se ve en cada momento. */
function Frames({ species, palette, only }: { species: WildSpecies; palette: Palette; only?: string[] }) {
  const names = only ?? Object.keys(species.frames);
  return (
    <>
      {names.map((f, i) => (
        <Frame key={f} species={species} palette={palette} frame={f} alt={i > 0} />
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
/** El «!» de cuando te ve. */
const BANG = ['kkkk', 'kwwk', 'kwwk', 'kwwk', 'kwwk', 'kkkk', 'kwwk', 'kkkk'];
/** El destello de los variocolor. */
const SPARKLE = ['...y...', '...y...', '..yWy..', 'yyWWWyy', '..yWy..', '...y...', '...y...'];
const SPARKLE_PALETTE = { y: '#ffe066', W: '#ffffff' };

/** Lo que tarda en volver a lo suyo después de que lo toquen. */
const REACTION_MS = 1100;
/** Los que asoman solo la cabeza se esconden; los que duermen ni se enteran. */
const DUCKS = new Set(['hide', 'lurk']);

/** El mensaje, como en los juegos. */
export function wildMessage(p: Pick<WildPlacement, 'species' | 'behavior' | 'shiny'>): string {
  const { name } = p.species;
  if (p.behavior === 'legend') return `¡Es ${name}! Dicen que trae suerte a quien lo ve pasar.`;
  if (p.behavior === 'sleep') return `${name} sigue durmiendo como un tronco.`;
  return p.shiny ? `¡Un ${name} salvaje apareció! ¡Y es variocolor!` : `¡Un ${name} salvaje apareció!`;
}

function Pixels({ rows, palette }: { rows: readonly string[]; palette: Readonly<Record<string, string>> }) {
  return (
    <>
      {colorRuns(rows, palette).map((r) => (
        <rect key={`${r.x}-${r.y}`} x={r.x} y={r.y} width={r.w} height={1} fill={r.fill} />
      ))}
    </>
  );
}

function Wild({ p, clipId, onTap }: { p: WildPlacement; clipId: string; onTap: (p: WildPlacement) => void }) {
  const { w, h } = wildSize(p.species);
  const palette = p.shiny ? shinyPalette(p.species) : p.species.palette;
  // Cada toque cuenta como una reacción nueva, para que la animación vuelva a empezar.
  const [reaction, setReaction] = useState(0);
  const [reacting, setReacting] = useState(false);
  useEffect(() => {
    if (!reacting) return;
    const t = window.setTimeout(() => setReacting(false), REACTION_MS);
    return () => window.clearTimeout(t);
  }, [reacting, reaction]);
  const tap = () => {
    if (reacting) return;
    setReaction((n) => n + 1);
    setReacting(true);
    onTap(p);
  };
  // Ho-Oh va a lo suyo y los dormidos no se inmutan: solo sale el mensaje.
  const calm = p.behavior === 'sleep' || p.behavior === 'legend';
  const reactCls = reacting && !calm ? (DUCKS.has(p.behavior) ? ' wild-react--duck' : ' wild-react--hop') : '';
  const style = {
    animationDuration: `${p.dur}s`,
    animationDelay: `${p.delay}s`,
    '--wild-delay': `${p.delay}s`,
    '--from': `${p.from ?? 0}px`,
    '--to': `${p.to ?? 0}px`,
    '--rise': `${-(p.rise ?? 0)}px`,
    '--dir': p.flip ? -1 : 1,
    '--wild-dur': `${p.dur}s`,
    '--duck': `${(p.visible ?? h) + 1}px`,
  } as CSSProperties;
  const place = p.behavior === 'climb' ? `translate(${p.x} ${p.y}) rotate(-90)` : `translate(${p.x} ${p.y})`;
  // Mirar a la izquierda es dar la vuelta al sprite sobre su propio ancho.
  const face = p.flip ? `translate(${w} 0) scale(-1 1)` : undefined;
  const cls = `px-anim wild wild--${p.behavior} wild--${p.species.id}`;
  // Los escondidos y Magikarp se recortan a ras de suelo o de agua: lo de abajo no se ve.
  const clipBottom = p.behavior === 'leap' ? 0 : p.visible;
  const clip = clipBottom !== undefined ? `url(#${clipId})` : undefined;

  let body = <Frames species={p.species} palette={palette} />;
  if (p.behavior === 'perch') {
    body = (
      <>
        <g className="px-anim wild-rest" style={style}>
          <Frames species={p.species} palette={palette} only={['sit', 'peck']} />
        </g>
        <g className="px-anim wild-air" style={style}>
          <Frames species={p.species} palette={palette} only={['fly1', 'fly2']} />
        </g>
      </>
    );
  } else if (p.behavior === 'roll') {
    // Rueda en cuartos de vuelta: así el pixel art nunca se emborrona.
    body = (
      <g className="px-anim wild-spin">
        <Frames species={p.species} palette={palette} />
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
            <g key={reaction} className={`px-anim wild-react${reactCls}`}>
              {body}
            </g>
            {p.shiny && (
              <>
                <g className="px-anim wild-sparkle" transform={`translate(-3 -3)`}>
                  <Pixels rows={SPARKLE} palette={SPARKLE_PALETTE} />
                </g>
                <g className="px-anim wild-sparkle wild-sparkle--late" transform={`translate(${w - 4} ${Math.round(h / 2) - 4})`}>
                  <Pixels rows={SPARKLE} palette={SPARKLE_PALETTE} />
                </g>
              </>
            )}
            {reacting && !calm && !DUCKS.has(p.behavior) && (
              <g className="wild-bang" transform={`translate(${Math.round(w / 2) - 2} -11)`}>
                <Pixels rows={BANG} palette={{ k: '#1d1d24', w: '#ffffff' }} />
              </g>
            )}
            {/* Zona para tocarlo, algo más grande que el dibujo. Sin foco de teclado: es un guiño, no una función. */}
            <rect className="wild-hit" x={-3} y={-3} width={w + 6} height={h + 6} fill="transparent" onClick={tap} />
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
  const toast = useToast();
  const onTap = (p: WildPlacement) => toast(wildMessage(p), 'info');
  return (
    <>
      {placements.map((p, i) => (
        <Wild key={`${p.species.id}-${i}`} p={p} clipId={`${idPrefix}-wild-${i}`} onTap={onTap} />
      ))}
    </>
  );
}
