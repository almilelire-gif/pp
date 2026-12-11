import type { ReactNode } from 'react';
import { createRng, type Rng } from '../../lib/rng';
import type { Biome } from '../../data/types';
import type { Terrain } from './wild/types';
import { asciiToRuns, canopyGrid, cloudGrid, gridToRuns, ridge, ridgePath, type Run } from './raster';

/**
 * Generador de paisajes pixel art. Cada escena se compone de capas apiladas: las que
 * se animan van en su propio <svg> para que el repintado afecte solo a esa capa.
 */

export type LayerAnim = 'drift-slow' | 'drift' | 'sway' | 'snow' | 'smoke' | 'shimmer' | 'rays';

export interface SceneLayer {
  key: string;
  /** Profundidad para el parallax: 0 = fijo, 1 = se mueve con el scroll al máximo. */
  depth: number;
  content: ReactNode;
}

export interface SceneOptions {
  biome: Biome;
  seed: number;
  w: number;
  h: number;
  /** Altura del horizonte, de 0 (arriba) a 1 (abajo). */
  horizon?: number;
  tree?: 'left' | 'right' | false;
  landmark?: boolean;
  sunflowers?: boolean;
  rays?: boolean;
  tufts?: boolean;
  /** Deja libre de nubes la mitad izquierda del cielo, donde va el texto. */
  clearLeft?: boolean;
  /** Franja horizontal (0-1) donde pueden aparecer nubes. Tiene prioridad sobre clearLeft. */
  cloudZone?: [number, number];
  /** Posición horizontal del árbol (0-1) y tamaño relativo al ancho. */
  treeX?: number;
  treeSize?: number;
  /** Prefijo único para los ids de <pattern>. */
  idPrefix: string;
}

interface Palette {
  sky: string[];
  cloud: [string, string];
  far: [string, string];
  mid: [string, string];
  near: [string, string];
  fore: [string, string];
  tufts: string[];
  flowers: string[];
  canopy: [string, string, string];
  trunk: string;
}

export const PALETTES: Record<Biome, Palette> = {
  meadow: {
    sky: ['#2558B8', '#2D64C8', '#3B78D6', '#5590E2', '#78AEEC', '#A4CCF3'],
    cloud: ['#FFFFFF', '#D3E5F8'],
    far: ['#A3C3E6', '#86AEDB'],
    mid: ['#9AD27A', '#79BC5F'],
    near: ['#6CB85A', '#4E9F48'],
    fore: ['#4E9F48', '#357A37'],
    tufts: ['#2F6E33', '#3F8A3A', '#5DAA4C'],
    flowers: ['#F5C33B', '#FFFFFF', '#F08A6E'],
    canopy: ['#8BCB63', '#4E9F48', '#2C6233'],
    trunk: '#6B4A2F',
  },
  snow: {
    sky: ['#3A5C9C', '#4669AB', '#587EBB', '#7495CB', '#9CB6DF', '#C6D7EE'],
    cloud: ['#FFFFFF', '#D8E2F0'],
    far: ['#F2F6FB', '#7389B8'],
    mid: ['#FFFFFF', '#D7E2F0'],
    near: ['#FFFFFF', '#E6EEF7'],
    fore: ['#F3F7FC', '#C9D7E9'],
    tufts: ['#2E5B4C', '#3D7560', '#FFFFFF'],
    flowers: ['#FFFFFF', '#BFD3EC', '#9FB9DC'],
    canopy: ['#4C8A6E', '#2E5B4C', '#1F4238'],
    trunk: '#5B4636',
  },
  volcano: {
    sky: ['#4B2236', '#6C2E3F', '#93403F', '#BD5A3E', '#DD8448', '#F2B064'],
    cloud: ['#B9878A', '#946567'],
    far: ['#7A4446', '#5B3236'],
    mid: ['#62383D', '#4A2D33'],
    near: ['#4A2F36', '#36232A'],
    fore: ['#36232A', '#261920'],
    tufts: ['#5E3A33', '#7A4A3A', '#FF8A3D'],
    flowers: ['#FF8A3D', '#FFC15E', '#FF5E3A'],
    canopy: ['#7A4A3A', '#5E3A33', '#3F262A'],
    trunk: '#2A1A1E',
  },
  coast: {
    sky: ['#2260B8', '#2B6FC7', '#3B83D5', '#5A9CE1', '#83B8EC', '#B1D4F4'],
    cloud: ['#FFFFFF', '#D3E5F8'],
    far: ['#2C86C2', '#1F6FA8'],
    mid: ['#F5E4B5', '#E5CD8E'],
    near: ['#8CC26A', '#6CA94F'],
    fore: ['#6CA94F', '#4F8B3C'],
    tufts: ['#3F7F3C', '#5DAA4C', '#8CC26A'],
    flowers: ['#FFFFFF', '#F5C33B', '#F08A6E'],
    canopy: ['#8BCB63', '#4E9F48', '#2C6233'],
    trunk: '#7A5536',
  },
};

const Rects = ({ runs }: { runs: Run[] }) => (
  <>
    {runs.map((r, i) => (
      <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h ?? 1} fill={r.fill} />
    ))}
  </>
);

function Sky({ p, w, h, horizonY, id }: { p: Palette; w: number; h: number; horizonY: number; id: string }) {
  const n = p.sky.length;
  const bandH = (horizonY + 6) / n;
  return (
    <>
      <defs>
        {p.sky.slice(1).map((c, i) => (
          <pattern key={c} id={`${id}-d${i}`} width="2" height="2" patternUnits="userSpaceOnUse">
            <rect width="1" height="1" fill={c} />
            <rect x="1" y="1" width="1" height="1" fill={c} />
          </pattern>
        ))}
      </defs>
      {p.sky.map((c, i) => {
        const y = Math.round(i * bandH);
        const height = i === n - 1 ? h - y : Math.round((i + 1) * bandH) - y;
        return <rect key={c} x="0" y={y} width={w} height={height} fill={c} />;
      })}
      {/* Franjas tramadas entre bandas: el degradado se lee como pixel art y no como un gradiente CSS. */}
      {p.sky.slice(1).map((c, i) => (
        <rect key={`d${c}`} x="0" y={Math.round((i + 1) * bandH) - 2} width={w} height="2" fill={`url(#${id}-d${i})`} />
      ))}
    </>
  );
}

function clouds(rng: Rng, p: Palette, w: number, count: number, yMin: number, yMax: number, size: [number, number], xMin = 0, xMax = 1) {
  const runs: Run[] = [];
  for (let i = 0; i < count; i++) {
    const cw = rng.int(size[0], size[1]);
    const ch = Math.max(5, Math.round(cw * rng.range(0.3, 0.42)));
    const slot = (i + rng.range(0.1, 0.9)) / count;
    const x = Math.round(w * (xMin + (xMax - xMin) * slot) - cw / 2);
    const y = Math.round(rng.range(yMin, yMax));
    runs.push(...gridToRuns(cloudGrid(rng, cw, ch, p.cloud[0], p.cloud[1]), x, y));
  }
  return runs;
}

/** Torre lejana de la Liga y edificios: la "ciudad" del horizonte. */
function skyline(rng: Rng, w: number, baseY: number, colors: [string, string]): Run[] {
  const runs: Run[] = [];
  let x = Math.round(w * 0.06);
  const end = Math.round(w * 0.42);
  while (x < end) {
    const bw = rng.int(4, 9);
    const bh = rng.int(6, 18);
    runs.push({ x, y: baseY - bh, w: bw, h: bh, fill: colors[1] });
    for (let wy = baseY - bh + 2; wy < baseY - 2; wy += 3) {
      for (let wx = x + 1; wx < x + bw - 1; wx += 2) if (rng.next() < 0.45) runs.push({ x: wx, y: wy, w: 1, fill: colors[0] });
    }
    x += bw + rng.int(0, 2);
  }
  // Torre principal con antena: el estadio de la Liga visto de lejos.
  const tx = Math.round(w * 0.27);
  runs.push({ x: tx, y: baseY - 30, w: 6, h: 30, fill: colors[1] });
  runs.push({ x: tx + 1, y: baseY - 34, w: 4, h: 4, fill: colors[1] });
  runs.push({ x: tx + 2, y: baseY - 40, w: 2, h: 6, fill: colors[1] });
  runs.push({ x: tx + 2, y: baseY - 27, w: 2, h: 2, fill: '#F5C33B' });
  return runs;
}

function pine(x: number, baseY: number, size: number, dark: string, light: string, snow: string): Run[] {
  const runs: Run[] = [];
  const tiers = 3;
  const tierH = Math.max(3, Math.ceil(size / tiers));
  const top = baseY - 2 - tiers * (tierH - 1) - 1;
  for (let t = 0; t < tiers; t++) {
    for (let r = 0; r < tierH; r++) {
      const half = Math.floor(r * 0.8) + t;
      runs.push({ x: x - half, y: top + t * (tierH - 1) + r, w: half * 2 + 1, fill: r === 0 ? snow : r % 2 ? dark : light });
    }
  }
  runs.push({ x, y: baseY - 2, w: 1, h: 3, fill: '#5B4636' });
  return runs;
}

function lighthouse(x: number, baseY: number): Run[] {
  return asciiToRuns(
    [
      '..yyy..',
      '.ddddd.',
      '..www..',
      '..rrr..',
      '..rrr..',
      '..www..',
      '..www..',
      '.rrrrr.',
      '.rrrrr.',
      '.wwwww.',
      '.wwwww.',
      'rrrrrrr',
      'rrrrrrr',
    ],
    { y: '#FFE07A', d: '#3A3F55', w: '#FFFFFF', r: '#E35A4A' },
    x - 3,
    baseY - 13,
  );
}

const SUNFLOWER = [
  '...y.y.y...',
  '..yYyYyYy..',
  '.yYybbbyYy.',
  'yYybBbBbyYy',
  '.yybbBbbyy.',
  'yYybBbBbyYy',
  '.yYybbbyYy.',
  '..yYyYyYy..',
  '...y.y.y...',
  '.....g.....',
  '..lg.g.....',
  '...lgg..gl.',
  '.....g.gl..',
  '.....gg....',
  '.....g.....',
  '.....g.....',
];

function sunflower(x: number, baseY: number): Run[] {
  const runs = asciiToRuns(
    SUNFLOWER,
    { y: '#F5C33B', Y: '#E0A21F', b: '#7A4A26', B: '#5A3418', g: '#3F8A3A', l: '#6CB85A' },
    x - 5,
    baseY - SUNFLOWER.length,
  );
  return runs;
}

function tuft(x: number, y: number, rng: Rng, colors: string[]): Run[] {
  const c = rng.pick(colors);
  const tall = rng.int(3, 6);
  return [
    { x, y: y - tall, w: 1, h: tall, fill: c },
    { x: x - 1, y: y - tall + 2, w: 1, h: tall - 2, fill: c },
    { x: x + 1, y: y - tall + 1, w: 1, h: tall - 1, fill: c },
    { x: x + 2, y: y - Math.max(2, tall - 2), w: 1, h: Math.max(2, tall - 2), fill: c },
  ];
}

export function buildScene(o: SceneOptions): { layers: SceneLayer[]; terrain: Terrain } {
  const { w, h, biome } = o;
  const p = PALETTES[biome];
  const rng = createRng(o.seed);
  const horizonY = Math.round(h * (o.horizon ?? 0.6));
  const ground = h - horizonY;
  const layers: SceneLayer[] = [];
  const zone: [number, number] = o.cloudZone ?? (o.clearLeft ? [0.55, 1] : [0, 1]);

  layers.push({
    key: 'sky',
    depth: 0,
    content: (
      <>
        <Sky p={p} w={w} h={h} horizonY={horizonY} id={o.idPrefix} />
        {o.rays && (
          <g className="px-anim px-rays" fill="#FFFFFF">
            <polygon points={`${w * 0.78},0 ${w * 0.86},0 ${w * 0.62},${h} ${w * 0.5},${h}`} opacity="0.07" />
            <polygon points={`${w * 0.9},0 ${w * 0.94},0 ${w * 0.76},${h} ${w * 0.7},${h}`} opacity="0.06" />
            <polygon points={`${w * 0.97},0 ${w},0 ${w * 0.86},${h} ${w * 0.82},${h}`} opacity="0.05" />
          </g>
        )}
      </>
    ),
  });

  // Nubes lejanas, pequeñas y cerca del horizonte.
  layers.push({
    key: 'clouds-far',
    depth: 0.05,
    content: (
      <g className="px-anim px-drift-slow">
        <Rects runs={clouds(rng, p, w, Math.max(2, Math.round(w / 90)), horizonY * 0.5, horizonY * 0.72, [Math.round(w * 0.05), Math.round(w * 0.09)], zone[0], zone[1])} />
      </g>
    ),
  });

  // ---------- Fondo lejano según bioma ----------
  const farRidge = ridge(rng, w, horizonY - h * 0.04, h * 0.035, Math.max(8, Math.round(w / 12)), 1);
  const far: ReactNode[] = [];
  if (biome === 'meadow') {
    if (o.landmark) far.push(<Rects key="city" runs={skyline(rng, w, horizonY + 2, ['#C6DBF2', '#93B6DF'])} />);
    far.push(<path key="r1" d={ridgePath(farRidge, h)} fill={p.far[0]} />, <path key="r2" d={ridgePath(farRidge, h, 3)} fill={p.far[1]} />);
  } else if (biome === 'snow') {
    const peaks = ridge(rng, w, horizonY - horizonY * 0.16, horizonY * 0.12, Math.max(6, Math.round(w / 18)));
    far.push(<path key="cap" d={ridgePath(peaks, h)} fill={p.far[0]} />, <path key="body" d={ridgePath(peaks, h, 4)} fill={p.far[1]} />);
  } else if (biome === 'volcano') {
    const cx = Math.round(w * 0.64);
    const coneH = h * 0.36;
    const crater = w * 0.035;
    const cone = farRidge.map((v, x) => {
      const d = Math.abs(x - cx);
      const y = d < crater ? horizonY - coneH + 2 : horizonY - coneH + (d - crater) * (coneH / (w * 0.22));
      return Math.round(Math.min(v, y));
    });
    far.push(
      <path key="cone" d={ridgePath(cone, h)} fill={p.far[0]} />,
      <path key="cone2" d={ridgePath(cone, h, 3)} fill={p.far[1]} />,
      <rect key="lava" x={Math.round(cx - w * 0.03)} y={Math.round(horizonY - coneH + 1)} width={Math.round(w * 0.06)} height="2" fill="#FFC15E" />,
      <rect key="lava2" x={Math.round(cx - w * 0.008)} y={Math.round(horizonY - coneH + 3)} width="2" height={Math.round(coneH * 0.5)} fill="#FF8A3D" />,
    );
  } else if (biome === 'coast') {
    const seaTop = horizonY - Math.round(h * 0.02);
    far.push(<rect key="sea" x="0" y={seaTop} width={w} height={h - seaTop} fill={p.far[0]} />);
    far.push(<rect key="sea2" x="0" y={seaTop + Math.round(ground * 0.16)} width={w} height={h} fill={p.far[1]} />);
  }
  layers.push({ key: 'far', depth: 0.18, content: <>{far}</> });

  // Efectos del fondo: humo del volcán, brillo del mar.
  if (biome === 'volcano') {
    const cx = Math.round(w * 0.64);
    const topY = Math.round(horizonY - h * 0.36);
    layers.push({
      key: 'smoke',
      depth: 0.18,
      content: (
        <>
          {[0, 1, 2].map((i) => (
            <g key={i} className="px-anim px-smoke" style={{ animationDelay: `${i * -2.6}s` }}>
              <Rects runs={gridToRuns(cloudGrid(createRng(o.seed + i), Math.round(w * 0.07), Math.round(w * 0.035), '#8C6D6D', '#6E5254'), cx - Math.round(w * 0.035), topY - Math.round(w * 0.04))} />
            </g>
          ))}
        </>
      ),
    });
  }
  if (biome === 'coast') {
    const seaTop = horizonY - Math.round(h * 0.02);
    const waves: Run[] = [];
    for (let y = seaTop + 2; y < seaTop + ground * 0.32; y += 3) {
      for (let x = rng.int(0, 8); x < w; x += rng.int(10, 22)) waves.push({ x, y, w: rng.int(2, 5), fill: y < seaTop + ground * 0.14 ? '#7CC3EA' : '#4FA6D8' });
    }
    layers.push({ key: 'sea', depth: 0.18, content: <g className="px-anim px-shimmer"><Rects runs={waves} /></g> });
  }

  // Nubes cercanas, más grandes, lejos de la zona del titular.
  layers.push({
    key: 'clouds-near',
    depth: 0.1,
    content: (
      <g className="px-anim px-drift">
        <Rects runs={clouds(rng, p, w, Math.max(2, Math.round(w / 110)), h * 0.06, horizonY * 0.4, [Math.round(w * 0.09), Math.round(w * 0.15)], Math.max(zone[0], o.clearLeft || o.cloudZone ? zone[0] : 0.5), zone[1])} />
      </g>
    ),
  });

  // ---------- Plano medio ----------
  // Los planos se reparten en función del espacio bajo el horizonte, así funcionan
  // igual en escenas altas (portada) que en franjas bajas (cabeceras).
  const midBase = horizonY + ground * (biome === 'coast' ? 0.3 : 0.13);
  const midRidge = ridge(rng, w, midBase, Math.min(h * 0.05, ground * 0.14), Math.max(10, Math.round(w / 7)), 1);
  const mid: ReactNode[] = [
    <path key="m1" d={ridgePath(midRidge, h)} fill={p.mid[0]} />,
    <path key="m2" d={ridgePath(midRidge, h, 2)} fill={p.mid[1]} />,
  ];
  if (biome === 'snow' || biome === 'meadow') {
    const trees: Run[] = [];
    const n = Math.round(w / (biome === 'snow' ? 16 : 30));
    for (let i = 0; i < n; i++) {
      const x = rng.int(4, w - 4);
      if (biome === 'snow') trees.push(...pine(x, midRidge[x] + 3, rng.int(7, 12), p.canopy[1], p.canopy[0], '#FFFFFF'));
      else trees.push({ x, y: midRidge[x] - 2, w: 3, h: 3, fill: p.near[1] }, { x: x + 1, y: midRidge[x] - 3, w: 1, fill: p.near[1] });
    }
    mid.push(<Rects key="trees" runs={trees} />);
  }
  if (biome === 'coast' && o.landmark !== false) {
    const lx = Math.round(w * 0.16);
    mid.push(<Rects key="lh" runs={lighthouse(lx, midRidge[lx] + 1)} />);
  }
  layers.push({ key: 'mid', depth: 0.08, content: <>{mid}</> });

  // ---------- Primer plano ----------
  const nearRidge = ridge(rng, w, horizonY + ground * 0.62, Math.min(h * 0.05, ground * 0.12), Math.max(12, Math.round(w / 5)), 1);
  const near: ReactNode[] = [
    <path key="n1" d={ridgePath(nearRidge, h)} fill={p.near[0]} />,
    <path key="n2" d={ridgePath(nearRidge, h, 2)} fill={p.near[1]} />,
  ];
  let treeInfo: Terrain['tree'];
  if (o.tree) {
    const tw = Math.max(18, Math.round(w * (o.treeSize ?? 0.13)));
    const th = Math.round(tw * 0.9);
    const tx = Math.round(w * (o.treeX ?? (o.tree === 'right' ? 0.84 : 0.12)));
    const ground = nearRidge[Math.min(w - 1, tx)];
    const trunkH = Math.round(th * 0.75);
    const trunk: Run[] = [
      { x: tx - 2, y: ground - trunkH, w: 4, h: trunkH + 2, fill: p.trunk },
      { x: tx - 2, y: ground - trunkH, w: 1, h: trunkH + 2, fill: '#8A6544' },
      { x: tx - 4, y: ground, w: 8, h: 1, fill: p.trunk },
    ];
    const canopy = canopyGrid(rng, tw, th, p.canopy);
    const canopyY = ground - trunkH - Math.round(th * 0.7);
    // Lo más alto de la copa justo encima del tronco: ahí se posan los pájaros.
    const top = Math.max(0, canopy.findIndex((row) => row[Math.round(tw / 2)]));
    treeInfo = { x: tx, ground, trunkTop: ground - trunkH, canopyTop: canopyY + top };
    near.push(
      <Rects key="trunk" runs={trunk} />,
      <Rects key="canopy" runs={gridToRuns(canopy, tx - Math.round(tw / 2), canopyY)} />,
    );
  }
  const flowers: Run[] = [];
  for (let i = 0; i < Math.round(w / 9); i++) {
    const x = rng.int(0, w - 1);
    const y = nearRidge[x] + rng.int(3, Math.max(4, h - nearRidge[x] - 2));
    flowers.push({ x, y, w: 1, fill: rng.pick(p.flowers) });
  }
  near.push(<Rects key="flowers" runs={flowers} />);
  if (o.sunflowers) {
    const sf: Run[] = [];
    [0.58, 0.72, 0.86, 0.66, 0.8].forEach((fx, i) => {
      const x = Math.round(w * fx);
      sf.push(...sunflower(x, nearRidge[x] + (i > 2 ? 6 : 2)));
    });
    near.push(<Rects key="sunflowers" runs={sf} />);
  }
  layers.push({ key: 'near', depth: 0, content: <>{near}</> });

  if (o.tufts !== false) {
    const tufts: ReactNode[] = [];
    const n = Math.round(w / 11);
    for (let i = 0; i < n; i++) {
      const x = Math.round(((i + rng.range(0.1, 0.9)) / n) * w);
      const y = nearRidge[Math.min(w - 1, x)] + rng.int(2, 6);
      tufts.push(
        <g key={i} className="px-anim px-sway" style={{ animationDelay: `${-rng.range(0, 4).toFixed(2)}s` }}>
          <Rects runs={tuft(x, y, rng, p.tufts)} />
        </g>,
      );
    }
    layers.push({ key: 'tufts', depth: 0, content: <>{tufts}</> });
  }

  if (biome === 'snow') {
    const flakes: Run[] = [];
    for (let i = 0; i < Math.round(w / 4); i++) {
      const x = rng.int(0, w);
      const y = rng.int(0, h);
      flakes.push({ x, y, w: 1, fill: '#FFFFFF' }, { x, y: y - h, w: 1, fill: '#FFFFFF' });
    }
    layers.push({ key: 'snowfall', depth: 0, content: <g className="px-anim px-snow" style={{ ['--px-h' as string]: `${h}px` }}><Rects runs={flakes} /></g> });
  }

  const sea = biome === 'coast' ? horizonY - Math.round(h * 0.02) : undefined;
  return { layers, terrain: { w, h, ground: nearRidge, mid: midRidge, horizon: horizonY, sea, tree: treeInfo } };
}
