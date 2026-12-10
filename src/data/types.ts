/** Modelo de dominio de la liga. Las fechas ya llegan como `Date` desde los repositorios. */

export type Biome = 'meadow' | 'snow' | 'volcano' | 'coast';

export interface Player {
  id: string;
  name: string;
  nickname: string;
  /** Color de entrenador, usado en avatares y gráficos. */
  color: string;
  favoritePokemon: string;
  motto?: string;
}

export type TournamentStatus = 'upcoming' | 'live' | 'finished';

export interface TournamentRule {
  label: string;
  detail: string;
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
}

export type Stage = 'grupo' | 'eliminatoria';

/** Orden de las rondas de eliminatoria, de primera a última. */
export const KNOCKOUT_ROUNDS = ['Cuartos', 'Semifinal', 'Final'] as const;

export interface Match {
  id: string;
  tournamentId: string;
  stage: Stage;
  round: string;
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
  createdBy: string;
}

export type MatchInput = Omit<Match, 'id' | 'winnerId' | 'createdBy'>;

export type PostCategory = 'anuncio' | 'cronica' | 'normativa' | 'resultado';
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
];

export function categoryLabel(c: PostCategory): string {
  return POST_CATEGORIES.find((x) => x.value === c)?.label ?? c;
}
