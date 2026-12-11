import { LEAGUE } from '../config/league';
import type { CarryOver, Match, Player, Scoring, Tournament } from './types';

export type Outcome = 'V' | 'D';

export interface StandingRow {
  playerId: string;
  rank: number;
  /** Posición antes de la última jornada (para la flecha de movimiento). `null` si no había tabla previa. */
  previousRank: number | null;
  /** Jornadas jugadas (JR), contando las del resumen arrastrado. */
  matchdays: number;
  /** Combates registrados (sin contar el resumen arrastrado). */
  played: number;
  wins: number;
  losses: number;
  /** Partidas ganadas y perdidas, incluido el resumen arrastrado. */
  gamesFor: number;
  gamesAgainst: number;
  diff: number;
  points: number;
  /** Porcentaje de partidas ganadas. */
  winRate: number;
  /** Últimos 5 combates, del más reciente al más antiguo. */
  form: Outcome[];
  streak: { type: Outcome; count: number } | null;
}

export interface StandingsOptions {
  scoring: Scoring;
  carryOver?: CarryOver | null;
  /** Participantes que deben salir aunque aún no hayan jugado. */
  playerIds?: string[];
}

type Tally = Omit<StandingRow, 'rank' | 'previousRank'>;

/** Clave de jornada: identifica una jornada concreta de un torneo concreto. */
const matchdayKey = (m: Match) => (m.matchday != null ? `${m.tournamentId}#${m.matchday}` : null);

function tally(matches: Match[], opts: StandingsOptions): Tally[] {
  const rows = new Map<string, Tally & { history: { at: number; o: Outcome }[]; days: Set<string> }>();
  const ensure = (id: string) => {
    if (!rows.has(id)) {
      rows.set(id, {
        playerId: id, matchdays: 0, played: 0, wins: 0, losses: 0, gamesFor: 0, gamesAgainst: 0,
        diff: 0, points: 0, winRate: 0, form: [], streak: null, history: [], days: new Set(),
      });
    }
    return rows.get(id)!;
  };

  for (const id of opts.playerIds ?? []) ensure(id);
  for (const r of opts.carryOver?.rows ?? []) {
    const row = ensure(r.playerId);
    row.gamesFor += r.gamesFor;
    row.gamesAgainst += r.gamesAgainst;
    row.matchdays += opts.carryOver!.matchdays;
  }

  for (const m of matches) {
    const a = ensure(m.playerAId);
    const b = ensure(m.playerBId);
    const aWon = m.winnerId === m.playerAId;
    a.played++; b.played++;
    a.gamesFor += m.scoreA; a.gamesAgainst += m.scoreB;
    b.gamesFor += m.scoreB; b.gamesAgainst += m.scoreA;
    if (aWon) { a.wins++; b.losses++; } else { b.wins++; a.losses++; }
    const key = matchdayKey(m);
    if (key) { a.days.add(key); b.days.add(key); }
    const at = m.playedAt.getTime();
    a.history.push({ at, o: aWon ? 'V' : 'D' });
    b.history.push({ at, o: aWon ? 'D' : 'V' });
  }

  return [...rows.values()].map(({ history, days, ...r }) => {
    history.sort((x, y) => y.at - x.at);
    let streak: StandingRow['streak'] = null;
    if (history.length) {
      let count = 0;
      for (const h of history) { if (h.o === history[0].o) count++; else break; }
      streak = { type: history[0].o, count };
    }
    const games = r.gamesFor + r.gamesAgainst;
    return {
      ...r,
      matchdays: r.matchdays + days.size,
      diff: r.gamesFor - r.gamesAgainst,
      points:
        opts.scoring === 'partidas'
          ? r.gamesFor
          : r.wins * LEAGUE.pointsPerWin + r.losses * LEAGUE.pointsPerLoss,
      winRate: games ? r.gamesFor / games : 0,
      form: history.slice(0, 5).map((h) => h.o),
      streak,
    };
  });
}

/**
 * Ordena por puntos y diferencia. Si sigue habiendo empate, decide el enfrentamiento
 * directo (partidas ganadas entre los empatados) y, en último caso, el nombre.
 */
function sortRows(rows: Tally[], matches: Match[], players: Player[], scoring: Scoring): Tally[] {
  const nameOf = (id: string) => players.find((p) => p.id === id)?.name ?? id;
  const primary = (x: Tally, y: Tally) =>
    y.points - x.points || y.diff - x.diff || (scoring === 'victorias' ? y.wins - x.wins : 0);

  const sorted = [...rows].sort(primary);
  const out: Tally[] = [];
  for (let i = 0; i < sorted.length; ) {
    let j = i + 1;
    while (j < sorted.length && primary(sorted[i], sorted[j]) === 0) j++;
    const tied = sorted.slice(i, j);
    if (tied.length > 1) {
      const ids = new Set(tied.map((r) => r.playerId));
      const h2h = new Map<string, number>();
      for (const m of matches) {
        if (!ids.has(m.playerAId) || !ids.has(m.playerBId)) continue;
        h2h.set(m.playerAId, (h2h.get(m.playerAId) ?? 0) + m.scoreA - m.scoreB);
        h2h.set(m.playerBId, (h2h.get(m.playerBId) ?? 0) + m.scoreB - m.scoreA);
      }
      tied.sort((x, y) => (h2h.get(y.playerId) ?? 0) - (h2h.get(x.playerId) ?? 0) || nameOf(x.playerId).localeCompare(nameOf(y.playerId), 'es'));
    }
    out.push(...tied);
    i = j;
  }
  return out;
}

/** Última jornada registrada en estos combates, o `null` si no hay jornadas numeradas. */
export function lastMatchday(matches: Match[]): number | null {
  let max: number | null = null;
  for (const m of matches) if (m.matchday != null && (max == null || m.matchday > max)) max = m.matchday;
  return max;
}

/**
 * Clasificación calculada a partir de los combates (y del resumen arrastrado, si lo hay).
 * La posición previa es la de antes de la última jornada; sin jornadas numeradas, la de
 * antes del último día con combates.
 */
export function computeStandings(matches: Match[], players: Player[], opts: StandingsOptions = { scoring: 'victorias' }): StandingRow[] {
  const current = sortRows(tally(matches, opts), matches, players, opts.scoring);

  const last = lastMatchday(matches);
  let before: Match[];
  if (last != null) {
    before = matches.filter((m) => m.matchday != null && m.matchday < last);
  } else {
    const lastDay = matches.reduce((max, m) => Math.max(max, dayKey(m.playedAt)), 0);
    before = matches.filter((m) => dayKey(m.playedAt) < lastDay);
  }
  const hasPrevious = before.length > 0 || (matches.length > 0 && (opts.carryOver?.rows.length ?? 0) > 0);
  const previous = hasPrevious ? sortRows(tally(before, opts), before, players, opts.scoring) : [];
  const prevRank = new Map(previous.map((r, i) => [r.playerId, i + 1]));

  return current.map((r, i) => ({ ...r, rank: i + 1, previousRank: prevRank.get(r.playerId) ?? null }));
}

/**
 * Clasificación de la liguilla de un torneo con su propio sistema de puntos.
 * `upToMatchday` da la tabla tal y como estaba al acabar esa jornada.
 */
export function tournamentStandings(t: Tournament, allMatches: Match[], players: Player[], upToMatchday?: number): StandingRow[] {
  const matches = allMatches.filter(
    (m) => m.tournamentId === t.id && m.stage === 'grupo' && (upToMatchday == null || (m.matchday ?? 0) <= upToMatchday),
  );
  return computeStandings(matches, players, { scoring: t.scoring, carryOver: t.carryOver, playerIds: t.playerIds });
}

/**
 * Lo que cubre el resumen arrastrado y no está registrado combate a combate. En una liga
 * de todos contra todos cada jornada tiene n·(n-1)/2 combates.
 */
export function carryOverTotals(t: Tournament): { matches: number; games: number } {
  const c = t.carryOver;
  if (!c || c.rows.length < 2) return { matches: 0, games: 0 };
  const n = c.rows.length;
  return { matches: (c.matchdays * n * (n - 1)) / 2, games: c.rows.reduce((sum, r) => sum + r.gamesFor, 0) };
}

export interface HistoryRow {
  playerId: string;
  rank: number;
  tournaments: number;
  titles: number;
  wins: number;
  losses: number;
  gamesFor: number;
  gamesAgainst: number;
  winRate: number;
}

/**
 * Tabla histórica. Cada torneo puede puntuar distinto, así que no se suman puntos:
 * manda el número de títulos y después el porcentaje de partidas ganadas.
 */
export function computeHistory(tournaments: Tournament[], matches: Match[], players: Player[]): HistoryRow[] {
  const rows = new Map<string, Omit<HistoryRow, 'rank'> & { in: Set<string> }>();
  const ensure = (id: string) => {
    if (!rows.has(id)) rows.set(id, { playerId: id, tournaments: 0, titles: 0, wins: 0, losses: 0, gamesFor: 0, gamesAgainst: 0, winRate: 0, in: new Set() });
    return rows.get(id)!;
  };
  for (const t of tournaments) {
    for (const id of t.playerIds) ensure(id).in.add(t.id);
    for (const r of t.carryOver?.rows ?? []) {
      const row = ensure(r.playerId);
      row.in.add(t.id);
      row.gamesFor += r.gamesFor;
      row.gamesAgainst += r.gamesAgainst;
    }
    if (t.winnerId) ensure(t.winnerId).titles++;
  }
  for (const m of matches) {
    const a = ensure(m.playerAId);
    const b = ensure(m.playerBId);
    a.in.add(m.tournamentId); b.in.add(m.tournamentId);
    a.gamesFor += m.scoreA; a.gamesAgainst += m.scoreB;
    b.gamesFor += m.scoreB; b.gamesAgainst += m.scoreA;
    if (m.winnerId === m.playerAId) { a.wins++; b.losses++; } else { b.wins++; a.losses++; }
  }
  const nameOf = (id: string) => players.find((p) => p.id === id)?.name ?? id;
  return [...rows.values()]
    .map(({ in: set, ...r }) => {
      const games = r.gamesFor + r.gamesAgainst;
      return { ...r, tournaments: set.size, winRate: games ? r.gamesFor / games : 0 };
    })
    .sort((x, y) => y.titles - x.titles || y.winRate - x.winRate || y.gamesFor - x.gamesFor || nameOf(x.playerId).localeCompare(nameOf(y.playerId), 'es'))
    .map((r, i) => ({ ...r, rank: i + 1 }));
}

function dayKey(d: Date) {
  return Math.floor(d.getTime() / 86_400_000);
}
