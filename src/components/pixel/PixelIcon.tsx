import { asciiToRuns } from './raster';

const ICONS = {
  news: {
    map: [
      '.wwwwwwwww..',
      '.wkkkkkkkw..',
      '.wwwwwwwwwbb',
      '.wkkkwkkkwbb',
      '.wkkkwwwwwbb',
      '.wkkkwkkkwbb',
      '.wwwwwwwwwbb',
      '.wkkkkkkkwbb',
      '.wwwwwwwwwbb',
      '..bbbbbbbbbb',
    ],
    pal: { w: '#FFFFFF', k: '#9FB3C8', b: '#5C9CE8' },
  },
  trophy: {
    map: [
      '.yyyyyyyyyy.',
      'yyYYYYYYYYyy',
      'y.YYYYYYYY.y',
      'y.YYYYYYYY.y',
      '.yyYYYYYYyy.',
      '...YYYYYY...',
      '....YYYY....',
      '.....YY.....',
      '.....YY.....',
      '...bbbbbb...',
      '...bbbbbb...',
    ],
    pal: { y: '#F5C33B', Y: '#E0A21F', b: '#6B4A2F' },
  },
  ball: {
    map: [
      '....kkkk....',
      '..kkrrrrkk..',
      '.krrrrrrwrk.',
      '.krrrrrrrrk.',
      'kkkkkwwkkkkk',
      'kkkkwkkwkkkk',
      '.kwwwwwwwwk.',
      '.kwwwwwwwwk.',
      '..kkwwwwkk..',
      '....kkkk....',
    ],
    pal: { k: '#16202B', r: '#E35A4A', w: '#FFFFFF' },
  },
  folder: {
    map: [
      'bbbb........',
      'bBBBbbbbbbb.',
      'bBBBBBBBBBb.',
      'bbbbbbbbbbbb',
      'bLLLLLLLLLLb',
      'bLLLLLLLLLLb',
      'bLLLLLLLLLLb',
      'bLLLLLLLLLLb',
      'bbbbbbbbbbbb',
    ],
    pal: { b: '#3B78D6', B: '#5C9CE8', L: '#8DBDF2' },
  },
} as const;

export type PixelIconName = keyof typeof ICONS;

export function PixelIcon({ name, size = 36 }: { name: PixelIconName; size?: number }) {
  const { map, pal } = ICONS[name];
  const runs = asciiToRuns([...map], pal as Record<string, string>);
  const w = map[0].length;
  const h = map.length;
  return (
    <svg className="pixel-icon" width={size} height={(size * h) / w} viewBox={`0 0 ${w} ${h}`} shapeRendering="crispEdges" aria-hidden="true">
      {runs.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={1} fill={r.fill} />
      ))}
    </svg>
  );
}
