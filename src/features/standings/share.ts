import { LEAGUE } from '../../config/league';
import type { StandingRow } from '../../data/standings';
import type { Match, Player, Tournament } from '../../data/types';
import { headCrop } from '../../components/pixel/PixelSprite';
import { TRAINER_SPRITES, type Sprite } from '../../components/pixel/sprites';

const GB = { w: '#e3ecbd', l: '#8fa36b', d: '#4f6a3a', k: '#23331b' } as const;

/** Cabeza del sprite de un entrenador, píxel a píxel, sobre la pantalla de la Game Boy. */
function drawHead(g: CanvasRenderingContext2D, sprite: Sprite, x: number, y: number, size: number) {
  const c = headCrop(sprite);
  const px = Math.floor(size / c.w);
  const ox = x + Math.floor((size - c.w * px) / 2);
  const oy = y + size - c.h * px;
  for (let row = 0; row < c.h; row++) {
    const line = sprite.rows[c.y + row] ?? '';
    for (let col = 0; col < c.w; col++) {
      const shade = line[c.x + col] as keyof typeof GB | '.';
      if (shade === '.' || !shade) continue;
      g.fillStyle = GB[shade];
      g.fillRect(ox + col * px, oy + row * px, px, px);
    }
  }
}

const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `-${-n}` : '0');

/**
 * Texto para pegar en el grupo de WhatsApp: resultados de la jornada y tabla.
 * Los asteriscos son negrita en WhatsApp y se leen bien en cualquier otro sitio.
 */
export function matchdaySummary(t: Tournament, day: number | null, rows: StandingRow[], dayMatches: Match[], players: Map<string, Player>): string {
  const name = (id: string) => players.get(id)?.name ?? '?';
  const out: string[] = [`*${t.name}${day ? `, jornada ${day}` : ''}*`];
  if (dayMatches.length) {
    out.push('', '*Resultados*');
    for (const m of [...dayMatches].sort((a, b) => a.playedAt.getTime() - b.playedAt.getTime())) {
      out.push(`${name(m.playerAId)} ${m.scoreA}-${m.scoreB} ${name(m.playerBId)}`);
    }
  }
  out.push('', `*Tabla${day ? ` tras la jornada ${day}` : ''}*`);
  for (const r of rows) {
    const move = r.previousRank == null || r.previousRank === r.rank ? '' : r.previousRank > r.rank ? ` ↑${r.previousRank - r.rank}` : ` ↓${r.rank - r.previousRank}`;
    out.push(`${r.rank}. ${name(r.playerId)}: ${r.points} pts (${signed(r.diff)})${move}`);
  }
  out.push('', `${location.origin}/clasificacion?torneo=${t.id}`);
  return out.join('\n');
}

/**
 * Dibuja la tabla en un PNG vertical (1080×1350, lo que mejor se ve en un chat):
 * cielo y hierba en píxeles, y la tabla con las mismas columnas que la web.
 */
export async function standingsImage(t: Tournament, day: number | null, rows: StandingRow[], players: Map<string, Player>): Promise<Blob> {
  const W = 1080;
  const H = 1350;
  const SANS = '"Bricolage Grotesque", system-ui, sans-serif';
  const PIXEL = '"Pixelify Sans", monospace';
  await Promise.all([
    document.fonts.load(`700 64px ${SANS}`),
    document.fonts.load(`600 40px ${PIXEL}`),
  ]).catch(() => undefined);

  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;

  // Cielo por bandas, como en la web.
  const sky = ['#1b4596', '#2558b8', '#3b78d6', '#78aeec'];
  sky.forEach((col, i) => {
    g.fillStyle = col;
    g.fillRect(0, i * 70, W, 70);
  });
  // Nubes de píxeles.
  g.fillStyle = '#ffffff';
  for (const [x, y, w] of [[760, 60, 180], [820, 40, 90], [120, 210, 120], [880, 200, 140]] as const) {
    g.fillRect(x, y, w, 24);
    g.fillRect(x + 24, y - 16, w - 60, 16);
  }
  // Pradera con borde dentado.
  g.fillStyle = '#6cb85a';
  g.fillRect(0, 280, W, 40);
  g.fillStyle = '#4e9f48';
  for (let x = 0; x < W; x += 24) g.fillRect(x, 268 + ((x / 24) % 3) * 6, 24, 20);
  g.fillStyle = '#f3f6f1';
  g.fillRect(0, 320, W, H - 320);
  for (let x = 0; x < W; x += 24) g.fillRect(x, 312 + ((x / 24) % 2) * 6, 24, 12);

  g.fillStyle = '#ffffff';
  g.font = `700 76px ${SANS}`;
  g.fillText(t.name, 64, 130);
  g.font = `500 38px ${SANS}`;
  g.fillStyle = '#dceafb';
  g.fillText(day ? `Tabla tras la jornada ${day}` : 'Clasificación', 64, 190);

  // Cabecera de columnas.
  const cols = [
    { label: 'JR', x: 640 },
    { label: 'PTS', x: 760 },
    { label: 'PC', x: 870 },
    { label: 'DIF', x: 980 },
  ];
  const top = 400;
  g.font = `700 26px ${SANS}`;
  g.fillStyle = '#5b6875';
  g.textAlign = 'center';
  cols.forEach((col) => g.fillText(col.label, col.x, top));
  g.textAlign = 'left';

  const rowH = Math.min(150, (H - top - 140) / Math.max(rows.length, 1));
  rows.forEach((r, i) => {
    const y = top + 30 + i * rowH;
    const mid = y + rowH / 2;
    const p = players.get(r.playerId);
    g.fillStyle = i % 2 ? '#f3f6f1' : '#ffffff';
    g.fillRect(40, y, W - 80, rowH - 8);

    // Puesto con medalla para el podio.
    const medal = ['#f5c33b', '#d5dde8', '#ecc7a6'][r.rank - 1];
    if (medal) {
      g.fillStyle = medal;
      g.fillRect(64, mid - 30, 60, 60);
    }
    g.fillStyle = '#16202b';
    g.font = `800 40px ${SANS}`;
    g.textAlign = 'center';
    g.fillText(String(r.rank), 94, mid + 14);

    // Movimiento respecto a la jornada anterior.
    if (r.previousRank != null && r.previousRank !== r.rank) {
      const up = r.previousRank > r.rank;
      g.fillStyle = up ? '#1f7a45' : '#b63a29';
      g.font = `600 24px ${PIXEL}`;
      g.fillText(`${up ? '▲' : '▼'}${Math.abs(r.previousRank - r.rank)}`, 160, mid + 9);
    }

    // Avatar: su cabeza en pixel art (o la inicial sobre su color, si aún no tiene sprite).
    const sprite = p ? TRAINER_SPRITES[p.id] : undefined;
    if (sprite) {
      g.fillStyle = '#c5d69a';
      g.fillRect(196, mid - 32, 64, 64);
      drawHead(g, sprite, 198, mid - 32, 60);
      g.fillStyle = p?.color ?? '#8a96a3';
      g.fillRect(196, mid + 28, 64, 4);
    } else {
      g.fillStyle = p?.color ?? '#8a96a3';
      g.fillRect(200, mid - 28, 56, 56);
      g.fillStyle = '#ffffff';
      g.font = `700 28px ${SANS}`;
      g.fillText((p?.name ?? '?').charAt(0).toUpperCase(), 228, mid + 10);
    }

    g.textAlign = 'left';
    g.fillStyle = '#16202b';
    g.font = `700 42px ${SANS}`;
    g.fillText(p?.name ?? '?', 280, mid + 15, 300);

    g.textAlign = 'center';
    g.font = `500 38px ${SANS}`;
    g.fillStyle = '#3a4653';
    g.fillText(String(r.matchdays), cols[0].x, mid + 13);
    g.font = `800 48px ${SANS}`;
    g.fillStyle = '#16202b';
    g.fillText(String(r.points), cols[1].x, mid + 17);
    g.font = `500 38px ${SANS}`;
    g.fillStyle = '#3a4653';
    g.fillText(String(r.gamesAgainst), cols[2].x, mid + 13);
    g.fillStyle = r.diff > 0 ? '#1f7a45' : r.diff < 0 ? '#b63a29' : '#3a4653';
    g.fillText(signed(r.diff), cols[3].x, mid + 13);
    g.textAlign = 'left';
  });

  g.fillStyle = '#5b6875';
  g.font = `500 26px ${SANS}`;
  g.fillText(`${LEAGUE.name}. JR jornadas, PTS ${t.scoring === 'partidas' ? 'partidas ganadas' : 'puntos'}, PC en contra, DIF diferencia.`, 64, H - 60, W - 128);

  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('No se pudo crear la imagen'))), 'image/png'));
}

/** Comparte con el menú del sistema si se puede (móvil); si no, descarga el archivo. */
export async function shareOrDownload(blob: Blob, filename: string, title: string): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const file = new File([blob], filename, { type: blob.type });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
      return 'shared';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'cancelled';
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return 'downloaded';
}
