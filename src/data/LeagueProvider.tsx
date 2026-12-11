import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { loadBackend } from './repo/loadBackend';
import type { AuthGateway, Backend, LeagueRepository } from './repo/types';
import type { Match, Player, Post, SessionUser, Tournament } from './types';

interface LeagueState {
  backend: Backend | null;
  repo: LeagueRepository | null;
  auth: AuthGateway | null;
  mode: 'firebase' | 'demo' | null;
  user: SessionUser | null;
  authReady: boolean;
  isMember: boolean;
  players: Player[];
  tournaments: Tournament[];
  matches: Match[];
  posts: Post[];
  playersById: Map<string, Player>;
  tournamentsById: Map<string, Tournament>;
  /** El torneo en juego o, si no hay, el último disputado. */
  currentTournament: Tournament | null;
  ready: { players: boolean; tournaments: boolean; matches: boolean; posts: boolean };
  error: Error | null;
}

export const LeagueContext = createContext<LeagueState | null>(null);

export function LeagueProvider({ children }: { children: ReactNode }) {
  const [backend, setBackend] = useState<Backend | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [players, setPlayers] = useState<Player[] | null>(null);
  const [tournaments, setTournaments] = useState<Tournament[] | null>(null);
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [posts, setPosts] = useState<Post[] | null>(null);

  useEffect(() => {
    let alive = true;
    loadBackend().then(
      (b) => alive && setBackend(b),
      (e: Error) => alive && setError(e),
    );
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!backend) return;
    return backend.auth.subscribe((u) => {
      setUser(u);
      setAuthReady(true);
    });
  }, [backend]);

  useEffect(() => {
    if (!backend) return;
    const { repo } = backend;
    const offs = [
      repo.subscribePlayers(setPlayers, setError),
      repo.subscribeTournaments((t) => setTournaments([...t].sort((a, b) => b.edition - a.edition)), setError),
      repo.subscribeMatches((m) => setMatches([...m].sort((a, b) => b.playedAt.getTime() - a.playedAt.getTime())), setError),
    ];
    return () => offs.forEach((off) => off());
  }, [backend]);

  const isMember = Boolean(user?.member);

  // Los miembros ven también borradores y archivadas; el resto, solo lo publicado.
  useEffect(() => {
    if (!backend || !authReady) return;
    setPosts(null);
    return backend.repo.subscribePosts(
      { includeUnpublished: isMember },
      (p) =>
        setPosts(
          [...p].sort((a, b) => (b.publishedAt ?? b.createdAt).getTime() - (a.publishedAt ?? a.createdAt).getTime()),
        ),
      setError,
    );
  }, [backend, authReady, isMember]);

  // Un torneo cuya final ya se ha jugado queda resuelto aunque nadie haya editado
  // aún su ficha: el campeón sale del propio resultado (fuente única: matches).
  const resolvedTournaments = useMemo(() => {
    if (!tournaments) return null;
    return tournaments.map((t) => {
      if (t.winnerId) return t;
      const final = matches?.find((m) => m.tournamentId === t.id && m.round === 'Final');
      return final ? { ...t, winnerId: final.winnerId, status: 'finished' as const, nextMatchAt: null, nextMatchLabel: null } : t;
    });
  }, [tournaments, matches]);

  const value = useMemo<LeagueState>(() => {
    const ts = resolvedTournaments ?? [];
    return {
      backend,
      repo: backend?.repo ?? null,
      auth: backend?.auth ?? null,
      mode: backend?.repo.mode ?? null,
      user,
      authReady,
      isMember,
      players: players ?? [],
      tournaments: ts,
      matches: matches ?? [],
      posts: posts ?? [],
      playersById: new Map((players ?? []).map((p) => [p.id, p])),
      tournamentsById: new Map(ts.map((t) => [t.id, t])),
      // El que está en juego; si no hay, el último terminado (uno solo anunciado aún no tiene nada que enseñar).
      currentTournament: ts.find((t) => t.status === 'live') ?? ts.find((t) => t.status === 'finished') ?? ts[0] ?? null,
      ready: { players: players !== null, tournaments: tournaments !== null, matches: matches !== null, posts: posts !== null },
      error,
    };
  }, [backend, user, authReady, isMember, players, tournaments, resolvedTournaments, matches, posts, error]);

  return <LeagueContext.Provider value={value}>{children}</LeagueContext.Provider>;
}

export function useLeague() {
  const ctx = useContext(LeagueContext);
  if (!ctx) throw new Error('useLeague debe usarse dentro de <LeagueProvider>');
  return ctx;
}

export function usePlayerName() {
  const { playersById } = useLeague();
  return (id: string) => playersById.get(id)?.name ?? 'Entrenador desconocido';
}
