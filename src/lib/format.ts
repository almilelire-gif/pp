const dateLong = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
const dateShort = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' });
const dateShortYear = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: '2-digit' });
const time = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' });
const weekday = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
const rtf = new Intl.RelativeTimeFormat('es-ES', { numeric: 'auto' });

export const formatDate = (d: Date) => dateLong.format(d);
export const formatShortDate = (d: Date) => dateShort.format(d).replace('.', '');
export const formatTableDate = (d: Date) => dateShortYear.format(d).replace('.', '');
export const formatTime = (d: Date) => time.format(d);
export const formatWeekday = (d: Date) => weekday.format(d);

export function formatRelative(d: Date, now = new Date()) {
  const diff = (d.getTime() - now.getTime()) / 1000;
  const abs = Math.abs(diff);
  if (abs < 60) return 'ahora mismo';
  if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour');
  if (abs < 86400 * 30) return rtf.format(Math.round(diff / 86400), 'day');
  return formatDate(d);
}

export const formatPercent = (v: number) => `${Math.round(v * 100)}%`;

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');
}

/** Extracto automático si el autor no escribe uno: primer párrafo sin marcas. */
export function autoExcerpt(body: string, max = 180) {
  const first = body
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .find((b) => b && !b.startsWith('#') && !b.startsWith('-') && !b.startsWith('>')) ?? '';
  const plain = first.replace(/\*\*|\*|\[([^\]]+)\]\([^)]+\)/g, (_m, t) => t ?? '');
  return plain.length > max ? `${plain.slice(0, max).replace(/\s+\S*$/, '')}…` : plain;
}

export function readingMinutes(body: string) {
  return Math.max(1, Math.round(body.split(/\s+/).length / 200));
}

/** «de la Copa Fundadores», «del Torneo de las Nieves»: el artículo según la primera palabra del nombre. */
export function ofTournament(name: string): string {
  const feminine = /^(copa|liga|liguilla|serie|final|temporada|gran copa)\b/i.test(name.trim());
  return feminine ? `de la ${name}` : `del ${name}`;
}
