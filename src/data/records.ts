import type { Match, Tournament } from './types';

/**
 * Récords y curiosidades de la liga. Todo sale de los combates apuntados uno a uno:
 * las jornadas que un torneo arrastra como resumen no cuentan, porque no se sabe
 * quién ganó a quién.
 */

/** Uno o varios entrenadores empatados en una marca. */
export interface Mark {
  playerIds: string[];
  count: number;
}

export interface StreakMark extends Mark {
  /** Si quien la tiene sigue ganando: la racha aún puede crecer. */
  ongoing: boolean;
}

export interface MatchdayMark {
  playerId: string;
  tournamentId: string;
  matchday: number;
  gamesWon: number;
  games: number;
  matches: number;
  /** Ganó todos sus combates de la jornada. */
  perfect: boolean;
}

/** Un emparejamiento visto desde quien más gana. */
export interface Rivalry {
  winnerId: string;
  loserId: string;
  wins: number;
  losses: number;
  played: number;
}

export interface PokemonUse {
  name: string;
  /** Combates en los que salió en el equipo. */
  uses: number;
  /** De esos, los que ganó su entrenador. */
  wins: number;
}

export interface Champion {
  tournament: Tournament;
  winnerId: string;
}

export interface LeagueRecords {
  totals: { matches: number; games: number; pokemon: number };
  longestStreak: StreakMark | null;
  /** La racha más larga que sigue viva ahora mismo (de 2 o más). */
  currentStreak: Mark | null;
  /** Ganar un combate sin ceder ni una partida (3-0, 2-0…). */
  sweeps: Mark | null;
  bestMatchday: MatchdayMark | null;
  perfectMatchdays: Mark | null;
  titles: Mark | null;
  /** El emparejamiento más desigual: quién es la bestia negra de quién. */
  nemesis: Rivalry | null;
  /** El emparejamiento más igualado entre los que más se han enfrentado. */
  classic: Rivalry | null;
  pokemon: { mostUsed: PokemonUse[]; best: PokemonUse | null };
  champions: Champion[];
}

/** Mínimo de combates entre dos para hablar de rivalidad, y de usos para el Pokémon que más gana. */
export const MIN_RIVALRY = 3;
export const MIN_POKEMON_USES = 3;

const byDate = (a: Match, b: Match) => a.playedAt.getTime() - b.playedAt.getTime() || a.id.localeCompare(b.id);
const loserOf = (m: Match) => (m.winnerId === m.playerAId ? m.playerBId : m.playerAId);

/** Quién o quiénes tienen la cifra más alta (si es al menos `min`). */
function top(counts: Map<string, number>, min = 1): Mark | null {
  let best = 0;
  for (const n of counts.values()) best = Math.max(best, n);
  if (best < min) return null;
  return { playerIds: [...counts].filter(([, n]) => n === best).map(([id]) => id), count: best };
}

function bump(map: Map<string, number>, key: string, by = 1) {
  map.set(key, (map.get(key) ?? 0) + by);
}

function streaks(sorted: Match[]): { longest: StreakMark | null; current: Mark | null } {
  const run = new Map<string, number>();
  const best = new Map<string, number>();
  for (const m of sorted) {
    bump(run, m.winnerId);
    best.set(m.winnerId, Math.max(best.get(m.winnerId) ?? 0, run.get(m.winnerId)!));
    run.set(loserOf(m), 0);
  }
  const longest = top(best, 2);
  const current = top(run, 2);
  return {
    longest: longest && { ...longest, ongoing: longest.playerIds.some((id) => run.get(id) === longest.count) },
    current,
  };
}

function matchdays(matches: Match[]): { best: MatchdayMark | null; perfect: Mark | null } {
  const days = new Map<string, MatchdayMark>();
  for (const m of matches) {
    if (m.matchday == null) continue;
    for (const [id, gf, ga] of [
      [m.playerAId, m.scoreA, m.scoreB],
      [m.playerBId, m.scoreB, m.scoreA],
    ] as const) {
      const key = `${m.tournamentId}#${m.matchday}#${id}`;
      const d = days.get(key) ?? { playerId: id, tournamentId: m.tournamentId, matchday: m.matchday, gamesWon: 0, games: 0, matches: 0, perfect: true };
      d.gamesWon += gf;
      d.games += gf + ga;
      d.matches++;
      if (m.winnerId !== id) d.perfect = false;
      days.set(key, d);
    }
  }
  // Una jornada cuenta si jugó al menos dos combates en ella.
  const full = [...days.values()].filter((d) => d.matches >= 2);
  const share = (d: MatchdayMark) => d.gamesWon / Math.max(1, d.games);
  const best = full.sort((a, b) => share(b) - share(a) || b.gamesWon - a.gamesWon || a.tournamentId.localeCompare(b.tournamentId) || a.matchday - b.matchday)[0] ?? null;
  const perfect = new Map<string, number>();
  for (const d of full) if (d.perfect) bump(perfect, d.playerId);
  return { best, perfect: top(perfect) };
}

function rivalries(matches: Match[]): { nemesis: Rivalry | null; classic: Rivalry | null } {
  const pairs = new Map<string, Rivalry>();
  for (const m of matches) {
    const [a, b] = [m.playerAId, m.playerBId].sort();
    const key = `${a}|${b}`;
    const r = pairs.get(key) ?? { winnerId: a, loserId: b, wins: 0, losses: 0, played: 0 };
    r.played++;
    if (m.winnerId === a) r.wins++;
    else r.losses++;
    pairs.set(key, r);
  }
  // Cada emparejamiento, contado desde quien va por delante.
  const list = [...pairs.values()]
    .filter((r) => r.played >= MIN_RIVALRY)
    .map((r) => (r.losses > r.wins ? { winnerId: r.loserId, loserId: r.winnerId, wins: r.losses, losses: r.wins, played: r.played } : r));
  const share = (r: Rivalry) => r.wins / r.played;
  const nemesis = [...list].filter((r) => r.wins > r.losses).sort((a, b) => share(b) - share(a) || b.played - a.played)[0] ?? null;
  const gap = (r: Rivalry) => (r.wins - r.losses) / r.played;
  const classic = [...list].sort((a, b) => gap(a) - gap(b) || b.played - a.played)[0] ?? null;
  // Si solo hay un emparejamiento, no puede ser a la vez el más desigual y el más igualado.
  return { nemesis, classic: classic && nemesis && classic === nemesis ? null : classic };
}

function pokemon(matches: Match[]): LeagueRecords['pokemon'] & { distinct: number } {
  const uses = new Map<string, PokemonUse>();
  for (const m of matches) {
    for (const [team, id] of [
      [m.teamA, m.playerAId],
      [m.teamB, m.playerBId],
    ] as const) {
      // Un mismo Pokémon repetido en el equipo cuenta una vez.
      const seen = new Set<string>();
      for (const raw of team ?? []) {
        const name = raw.trim();
        const key = name.toLowerCase();
        if (!name || seen.has(key)) continue;
        seen.add(key);
        const u = uses.get(key) ?? { name, uses: 0, wins: 0 };
        u.uses++;
        if (m.winnerId === id) u.wins++;
        uses.set(key, u);
      }
    }
  }
  const all = [...uses.values()];
  const mostUsed = [...all].sort((a, b) => b.uses - a.uses || b.wins - a.wins || a.name.localeCompare(b.name, 'es')).slice(0, 5);
  const rate = (u: PokemonUse) => u.wins / u.uses;
  const best = all.filter((u) => u.uses >= MIN_POKEMON_USES).sort((a, b) => rate(b) - rate(a) || b.uses - a.uses || a.name.localeCompare(b.name, 'es'))[0] ?? null;
  return { mostUsed, best, distinct: all.length };
}

export function computeRecords(matches: Match[], tournaments: Tournament[]): LeagueRecords {
  const sorted = [...matches].sort(byDate);
  const { longest, current } = streaks(sorted);
  const { best, perfect } = matchdays(sorted);
  const { nemesis, classic } = rivalries(sorted);
  const { distinct, ...mons } = pokemon(sorted);

  const sweeps = new Map<string, number>();
  for (const m of sorted) if (Math.min(m.scoreA, m.scoreB) === 0) bump(sweeps, m.winnerId);

  const champions = tournaments
    .filter((t) => t.status === 'finished' && t.winnerId)
    .sort((a, b) => (b.endDate ?? b.startDate).getTime() - (a.endDate ?? a.startDate).getTime())
    .map((tournament) => ({ tournament, winnerId: tournament.winnerId! }));
  const titles = new Map<string, number>();
  for (const c of champions) bump(titles, c.winnerId);

  return {
    totals: { matches: sorted.length, games: sorted.reduce((n, m) => n + m.scoreA + m.scoreB, 0), pokemon: distinct },
    longestStreak: longest,
    currentStreak: current,
    sweeps: top(sweeps),
    bestMatchday: best,
    perfectMatchdays: perfect,
    titles: top(titles),
    nemesis,
    classic,
    pokemon: mons,
    champions,
  };
}
