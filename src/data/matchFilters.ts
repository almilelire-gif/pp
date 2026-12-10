import type { Match, Player, Tournament } from './types';

export type ResultFilter = 'todos' | 'victorias' | 'derrotas' | 'ajustados' | 'barridas';
export type SortKey = 'fecha' | 'torneo' | 'ronda' | 'margen';
export type SortDir = 'asc' | 'desc';

export interface MatchFilters {
  q: string;
  player: string;
  tournament: string;
  format: string;
  result: ResultFilter;
  sort: SortKey;
  dir: SortDir;
}

export const DEFAULT_FILTERS: MatchFilters = {
  q: '', player: '', tournament: '', format: '', result: 'todos', sort: 'fecha', dir: 'desc',
};

const ROUND_ORDER = (round: string) => {
  if (round === 'Final') return 100;
  if (round === 'Semifinal') return 90;
  if (round === 'Cuartos') return 80;
  const n = Number(round.replace(/\D/g, ''));
  return Number.isFinite(n) ? n : 0;
};

export function normalize(s: string) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

export function filterMatches(
  matches: Match[],
  f: MatchFilters,
  players: Map<string, Player>,
  tournaments: Map<string, Tournament>,
): Match[] {
  const terms = normalize(f.q).split(/\s+/).filter(Boolean);
  const out = matches.filter((m) => {
    if (f.tournament && m.tournamentId !== f.tournament) return false;
    if (f.format && m.format !== f.format) return false;
    if (f.player && m.playerAId !== f.player && m.playerBId !== f.player) return false;
    const margin = Math.abs(m.scoreA - m.scoreB);
    if (f.result === 'ajustados' && margin !== 1) return false;
    if (f.result === 'barridas' && margin < 2) return false;
    if (f.result === 'victorias' && (!f.player || m.winnerId !== f.player)) return false;
    if (f.result === 'derrotas' && (!f.player || m.winnerId === f.player)) return false;
    if (terms.length) {
      const a = players.get(m.playerAId);
      const b = players.get(m.playerBId);
      const haystack = normalize(
        [a?.name, a?.nickname, b?.name, b?.nickname, tournaments.get(m.tournamentId)?.name, m.round, m.format, m.notes, ...m.teamA, ...m.teamB].join(' '),
      );
      if (!terms.every((t) => haystack.includes(t))) return false;
    }
    return true;
  });

  const dir = f.dir === 'asc' ? 1 : -1;
  const tEdition = (m: Match) => tournaments.get(m.tournamentId)?.edition ?? 0;
  out.sort((x, y) => {
    let c = 0;
    switch (f.sort) {
      case 'torneo': c = tEdition(x) - tEdition(y) || ROUND_ORDER(x.round) - ROUND_ORDER(y.round); break;
      case 'ronda': c = ROUND_ORDER(x.round) - ROUND_ORDER(y.round); break;
      case 'margen': c = Math.abs(x.scoreA - x.scoreB) - Math.abs(y.scoreA - y.scoreB); break;
      default: c = 0;
    }
    return (c || x.playedAt.getTime() - y.playedAt.getTime()) * dir;
  });
  return out;
}

/** Lee y escribe los filtros en la URL para que una búsqueda se pueda compartir por el grupo. */
export function filtersFromParams(p: URLSearchParams): MatchFilters {
  const pick = <T extends string>(key: string, allowed: readonly T[], fallback: T): T => {
    const v = p.get(key) as T | null;
    return v && allowed.includes(v) ? v : fallback;
  };
  return {
    q: p.get('q') ?? '',
    player: p.get('jugador') ?? '',
    tournament: p.get('torneo') ?? '',
    format: p.get('formato') ?? '',
    result: pick('resultado', ['todos', 'victorias', 'derrotas', 'ajustados', 'barridas'] as const, 'todos'),
    sort: pick('orden', ['fecha', 'torneo', 'ronda', 'margen'] as const, 'fecha'),
    dir: pick('dir', ['asc', 'desc'] as const, 'desc'),
  };
}

export function filtersToParams(f: MatchFilters): URLSearchParams {
  const p = new URLSearchParams();
  if (f.q) p.set('q', f.q);
  if (f.player) p.set('jugador', f.player);
  if (f.tournament) p.set('torneo', f.tournament);
  if (f.format) p.set('formato', f.format);
  if (f.result !== 'todos') p.set('resultado', f.result);
  if (f.sort !== 'fecha') p.set('orden', f.sort);
  if (f.dir !== 'desc') p.set('dir', f.dir);
  return p;
}
