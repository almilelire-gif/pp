import type { Match, MatchInput, Player, Post, PostInput, PostStatus, SessionUser, Tournament } from '../types';

export type Unsubscribe = () => void;
export type OnError = (error: Error) => void;

/**
 * Contrato único de datos de la app. La UI solo habla con esta interfaz, así que
 * Firestore y el modo demo son intercambiables sin tocar componentes.
 */
export interface LeagueRepository {
  readonly mode: 'firebase' | 'demo';
  subscribePlayers(cb: (players: Player[]) => void, onError: OnError): Unsubscribe;
  subscribeTournaments(cb: (tournaments: Tournament[]) => void, onError: OnError): Unsubscribe;
  subscribeMatches(cb: (matches: Match[]) => void, onError: OnError): Unsubscribe;
  /** `includeUnpublished` solo funciona para miembros (las reglas lo imponen en Firestore). */
  subscribePosts(opts: { includeUnpublished: boolean }, cb: (posts: Post[]) => void, onError: OnError): Unsubscribe;
  createPost(input: PostInput, author: SessionUser): Promise<string>;
  updatePost(id: string, input: PostInput, previous: Post): Promise<void>;
  setPostStatus(post: Post, status: PostStatus): Promise<void>;
  deletePost(id: string): Promise<void>;
  createMatch(input: MatchInput, author: SessionUser): Promise<string>;
  /** Guarda varios combates de golpe (una jornada entera): o se guardan todos o ninguno. */
  createMatches(inputs: MatchInput[], author: SessionUser): Promise<string[]>;
  updateMatch(id: string, input: MatchInput): Promise<void>;
  deleteMatch(id: string): Promise<void>;
  /** Cambios en la ficha de un entrenador (el propio entrenador solo puede tocar apodo, favorito y lema). */
  updatePlayer(id: string, patch: Partial<Omit<Player, 'id'>>): Promise<void>;
  /** Alta o edición completa (solo admin). */
  savePlayer(player: Player): Promise<void>;
  /** Alta o edición de un torneo (solo admin). */
  saveTournament(t: Tournament): Promise<void>;
}

export interface DemoAccount {
  uid: string;
  displayName: string;
  playerId: string;
}

export interface AuthGateway {
  readonly mode: 'firebase' | 'demo';
  subscribe(cb: (user: SessionUser | null) => void): Unsubscribe;
  signInWithGoogle(): Promise<void>;
  /** Solo en modo demo: entrar como uno de los entrenadores de ejemplo. */
  signInAsDemo?(account: DemoAccount): Promise<void>;
  demoAccounts?: DemoAccount[];
  signOut(): Promise<void>;
}

export interface Backend {
  repo: LeagueRepository;
  auth: AuthGateway;
}
