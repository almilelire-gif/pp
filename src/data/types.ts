/** Modelo de dominio de la liga. Las fechas ya llegan como `Date` desde los repositorios. */

export type Biome = 'meadow' | 'snow' | 'volcano' | 'coast';

export interface Player {
  id: string;
  name: string;
  nickname: string;
  /** Color de entrenador, usado en avatares y gráficos. */
  color: string;
  /** Puede estar vacío si aún no lo ha elegido. */
  favoritePokemon: string;
  motto?: string;
}

export type TournamentStatus = 'upcoming' | 'live' | 'finished';

export interface TournamentRule {
  label: string;
  detail: string;
}

/**
 * Cómo se puntúa un torneo.
 * - `partidas`: cada partida ganada vale 1 punto (PTS) y cada perdida suma en contra (PC).
 *   Un combate son siempre `gamesPerMatch` partidas, todas se juegan: 3-0, 2-1, 1-2 o 0-3.
 * - `victorias`: el combate ganado vale `LEAGUE.pointsPerWin`; se juega al mejor de `gamesPerMatch`.
 */
export type Scoring = 'partidas' | 'victorias';

/** Puntos que un torneo arrastra de antes de registrar cada combate (p. ej. jornadas apuntadas en papel). */
export interface CarryOverRow {
  playerId: string;
  gamesFor: number;
  gamesAgainst: number;
}

export interface CarryOver {
  /** Texto visible, p. ej. "Jornadas 1 a 3 (resumen)". */
  label: string;
  /** Cuántas jornadas cubre: la siguiente que se registre será la `matchdays + 1`. */
  matchdays: number;
  rows: CarryOverRow[];
}

export interface Tournament {
  id: string;
  edition: number;
  name: string;
  season: string;
  format: string;
  status: TournamentStatus;
  startDate: Date;
  endDate: Date | null;
  biome: Biome;
  description: string;
  rules: TournamentRule[];
  winnerId: string | null;
  /** Fecha prevista del próximo combate (p. ej. la final) si el torneo sigue en juego. */
  nextMatchAt: Date | null;
  nextMatchLabel: string | null;
  scoring: Scoring;
  /** Partidas por combate: las que se juegan siempre (`partidas`) o el "al mejor de" (`victorias`). */
  gamesPerMatch: number;
  /** Si después de la liguilla hay eliminatoria (semifinales y final). */
  knockout: boolean;
  /** Participantes. Vacío = cualquiera de la liga. */
  playerIds: string[];
  carryOver: CarryOver | null;
}

export type Stage = 'grupo' | 'eliminatoria';

/** Orden de las rondas de eliminatoria, de primera a última. */
export const KNOCKOUT_ROUNDS = ['Cuartos', 'Semifinal', 'Final'] as const;

export interface Match {
  id: string;
  tournamentId: string;
  stage: Stage;
  round: string;
  /** Número de jornada en la liguilla; `null` en eliminatoria. */
  matchday: number | null;
  playedAt: Date;
  playerAId: string;
  playerBId: string;
  scoreA: number;
  scoreB: number;
  winnerId: string;
  format: string;
  teamA: string[];
  teamB: string[];
  notes: string;
  /** Enlaces a las repeticiones (p. ej. de Showdown), una por partida, si alguien las guardó. */
  replayUrls?: string[];
  createdBy: string;
}

export type MatchInput = Omit<Match, 'id' | 'winnerId' | 'createdBy'>;

export type PostCategory = 'anuncio' | 'cronica' | 'normativa' | 'resultado' | 'prensa';
export type PostStatus = 'published' | 'draft' | 'archived';

export interface Post {
  id: string;
  title: string;
  excerpt: string;
  body: string;
  category: PostCategory;
  status: PostStatus;
  pinned: boolean;
  authorUid: string;
  authorName: string;
  tournamentId: string | null;
  matchId: string | null;
  createdAt: Date;
  updatedAt: Date;
  publishedAt: Date | null;
}

export type PostInput = Pick<
  Post,
  'title' | 'excerpt' | 'body' | 'category' | 'status' | 'pinned' | 'tournamentId' | 'matchId'
>;

export type MemberRole = 'admin' | 'editor';

export interface Member {
  uid: string;
  displayName: string;
  playerId: string | null;
  role: MemberRole;
}

/** Alguien con cuenta que pide entrar en la lista de la liga. El id es su uid. */
export interface AccessRequest {
  uid: string;
  displayName: string;
  /** Entrenador que dice ser, si lo eligió. */
  playerId: string | null;
  message: string;
  createdAt: Date;
}

export interface SessionUser {
  uid: string;
  displayName: string;
  photoURL: string | null;
  /** `null` si la cuenta existe pero no está en la lista de miembros de la liga. */
  member: Member | null;
}

export const POST_CATEGORIES: { value: PostCategory; label: string; plural: string }[] = [
  { value: 'anuncio', label: 'Anuncio', plural: 'Anuncios' },
  { value: 'cronica', label: 'Crónica', plural: 'Crónicas' },
  { value: 'normativa', label: 'Normativa', plural: 'Normativa' },
  { value: 'resultado', label: 'Resultado', plural: 'Resultados' },
  // Noticias en broma: se ven como la portada de un periódico.
  { value: 'prensa', label: 'Prensa', plural: 'Prensa' },
];

export function categoryLabel(c: PostCategory): string {
  return POST_CATEGORIES.find((x) => x.value === c)?.label ?? c;
}

/** "Jornada 4" → 4. Los combates de eliminatoria no pertenecen a ninguna jornada. */
export function matchdayFromRound(stage: Match['stage'], round: string): number | null {
  if (stage !== 'grupo') return null;
  const m = /(\d+)/.exec(round ?? '');
  return m ? Number(m[1]) : null;
}

/** Las repeticiones de un combate. Los combates antiguos guardaban un solo enlace en `replayUrl`. */
export function replaysOf(m: Pick<Match, 'replayUrls'> & { replayUrl?: string | null }): string[] {
  if (m.replayUrls?.length) return m.replayUrls;
  return m.replayUrl ? [m.replayUrl] : [];
}
