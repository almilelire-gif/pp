import { lastMatchday } from './standings';
import type { Match, Tournament } from './types';

/**
 * Todos los emparejamientos de una jornada (todos contra todos), en orden de juego:
 * por rondas del método del círculo, para que nadie combata dos veces seguidas si se puede.
 */
export function pairings(ids: string[]): [string, string][] {
  const list: (string | null)[] = ids.length % 2 ? [...ids, null] : [...ids];
  const n = list.length;
  const out: [string, string][] = [];
  for (let r = 0; r < n - 1; r++) {
    for (let i = 0; i < n / 2; i++) {
      const a = list[i];
      const b = list[n - 1 - i];
      if (a && b) out.push(ids.indexOf(a) < ids.indexOf(b) ? [a, b] : [b, a]);
    }
    list.splice(1, 0, list.pop()!);
  }
  return out;
}

/**
 * Marcadores posibles de un combate según el torneo, del mejor al peor para A.
 * - Por partidas (3): 3-0, 2-1, 1-2, 0-3 (se juegan todas, no hay empate).
 * - Por victorias (al mejor de 3): 2-0, 2-1, 1-2, 0-2.
 */
export function scoreOptions(t: Pick<Tournament, 'scoring' | 'gamesPerMatch'>): [number, number][] {
  const n = Math.max(1, t.gamesPerMatch);
  const out: [number, number][] = [];
  if (t.scoring === 'partidas') {
    for (let a = n; a >= 0; a--) if (a !== n - a) out.push([a, n - a]);
  } else {
    const win = Math.ceil(n / 2);
    for (let b = 0; b < win; b++) out.push([win, b]);
    for (let a = win - 1; a >= 0; a--) out.push([a, win]);
  }
  return out;
}

/** `null` si el marcador vale para este torneo; si no, el motivo para enseñarlo tal cual. */
export function scoreProblem(t: Pick<Tournament, 'scoring' | 'gamesPerMatch'>, a: number, b: number): string | null {
  if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0 || a > 9 || b > 9) return 'El marcador debe ser un número entero entre 0 y 9.';
  if (a === b) return 'No hay empates: el marcador tiene que tener un ganador.';
  if (t.scoring === 'partidas' && a + b !== t.gamesPerMatch) {
    return `En este torneo se juegan siempre ${t.gamesPerMatch} partidas: ${scoreOptions(t).map(([x, y]) => `${x}-${y}`).join(', ')}.`;
  }
  return null;
}

/**
 * La jornada por registrar: la última si quedó a medias (faltan emparejamientos),
 * si no, la siguiente a la última con combates (o a la del resumen).
 */
export function nextMatchday(t: Tournament, matches: Match[]): number {
  const own = matches.filter((m) => m.tournamentId === t.id && m.stage === 'grupo');
  const last = lastMatchday(own);
  if (last != null && t.playerIds.length > 1) {
    const played = own.filter((m) => m.matchday === last).length;
    if (played < pairings(t.playerIds).length) return last;
  }
  return Math.max(last ?? 0, t.carryOver?.matchdays ?? 0) + 1;
}
