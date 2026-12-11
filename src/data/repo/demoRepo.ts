import { buildSeed, type SeedData } from '../seed';
import { matchdayFromRound, type AccessRequest, type Match, type Member, type Player, type Post, type SessionUser, type Tournament } from '../types';
import type { AuthGateway, Backend, DemoAccount, LeagueRepository } from './types';

/**
 * Modo demo: los datos de ejemplo viven en memoria y lo que publiques se guarda en
 * localStorage, así puedes probar todo el flujo sin crear un proyecto de Firebase.
 */
// v2: los combates llevan jornada y los torneos su formato de puntuación.
const STORAGE_KEY = 'hierba-alta-demo-v2';
const SESSION_KEY = 'hierba-alta-demo-session';
const LATENCY = 260;

type Stored = { posts: Post[]; matches: Match[]; players?: Player[]; tournaments?: Tournament[] };

function revive(stored: Stored): Partial<SeedData> {
  const d = (v: unknown) => (v ? new Date(v as string) : null);
  const out: Partial<SeedData> = {
    posts: stored.posts.map((p) => ({ ...p, createdAt: d(p.createdAt)!, updatedAt: d(p.updatedAt)!, publishedAt: d(p.publishedAt) })),
    matches: stored.matches.map((m) => ({ ...m, playedAt: d(m.playedAt)!, matchday: m.matchday ?? matchdayFromRound(m.stage, m.round) })),
  };
  if (stored.players) out.players = stored.players;
  if (stored.tournaments) {
    out.tournaments = stored.tournaments.map((t) => ({
      ...t,
      startDate: d(t.startDate)!,
      endDate: d(t.endDate),
      nextMatchAt: d(t.nextMatchAt),
    }));
  }
  return out;
}

function load(): SeedData {
  const seed = buildSeed();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...seed, ...revive(JSON.parse(raw)) };
  } catch {
    /* datos corruptos: volvemos a la semilla */
  }
  return seed;
}

const wait = (ms = LATENCY) => new Promise((r) => setTimeout(r, ms));

function createStore() {
  let state = load();
  const listeners = new Set<() => void>();
  return {
    get: () => state,
    set(patch: Partial<SeedData>) {
      state = { ...state, ...patch };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ posts: state.posts, matches: state.matches, players: state.players, tournaments: state.tournaments } satisfies Stored));
      } catch {
        /* sin espacio o modo privado: seguimos en memoria */
      }
      listeners.forEach((l) => l());
    },
    listen(l: () => void) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}

export function resetDemoData() {
  localStorage.removeItem(STORAGE_KEY);
  location.reload();
}

export function createDemoBackend(): Backend {
  const store = createStore();
  const watch = <T,>(select: (s: SeedData) => T, cb: (v: T) => void) => {
    // Simula la primera carga de red para que los estados de carga se vean y se prueben.
    const t = setTimeout(() => cb(select(store.get())), LATENCY);
    const off = store.listen(() => cb(select(store.get())));
    return () => { clearTimeout(t); off(); };
  };
  const uid = () => `demo-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

  // Administración en el modo demo: miembros = cuentas de ejemplo, y una solicitud
  // pendiente para que se pueda probar la aprobación.
  let members: Member[] = [];
  let requests: AccessRequest[] = [
    { uid: 'demo-solicitud', displayName: 'Entrenador nuevo', playerId: null, message: 'Vengo de parte de Javi, ¿me dejáis apuntar combates?', createdAt: new Date() },
  ];
  const adminListeners = new Set<() => void>();
  const emitAdmin = () => adminListeners.forEach((l) => l());
  const watchAdmin = <T,>(select: () => T, cb: (v: T) => void) => {
    const t = setTimeout(() => cb(select()), LATENCY);
    const l = () => cb(select());
    adminListeners.add(l);
    return () => { clearTimeout(t); adminListeners.delete(l); };
  };

  const repo: LeagueRepository = {
    mode: 'demo',
    subscribeMembers: (cb) => watchAdmin(() => members, cb),
    async saveMember(member) {
      await wait();
      members = members.some((m) => m.uid === member.uid) ? members.map((m) => (m.uid === member.uid ? member : m)) : [...members, member];
      emitAdmin();
    },
    async removeMember(uid) {
      await wait();
      members = members.filter((m) => m.uid !== uid);
      emitAdmin();
    },
    subscribeAccessRequests: (cb) => watchAdmin(() => requests, cb),
    subscribeMyAccessRequest: (uid, cb) => watchAdmin(() => requests.find((r) => r.uid === uid) ?? null, cb),
    async requestAccess(input) {
      await wait();
      requests = [...requests.filter((r) => r.uid !== input.uid), { ...input, createdAt: new Date() }];
      emitAdmin();
    },
    async approveAccess(request, member) {
      await wait();
      requests = requests.filter((r) => r.uid !== request.uid);
      members = [...members.filter((m) => m.uid !== member.uid), member];
      emitAdmin();
    },
    async rejectAccess(uid) {
      await wait();
      requests = requests.filter((r) => r.uid !== uid);
      emitAdmin();
    },
    subscribePlayers: (cb) => watch((s) => s.players, cb),
    subscribeTournaments: (cb) => watch((s) => s.tournaments, cb),
    subscribeMatches: (cb) => watch((s) => s.matches, cb),
    subscribePosts: ({ includeUnpublished }, cb) =>
      watch((s) => (includeUnpublished ? s.posts : s.posts.filter((p) => p.status === 'published')), cb),

    async createPost(input, author: SessionUser) {
      await wait();
      const now = new Date();
      const post: Post = {
        ...input,
        id: uid(),
        authorUid: author.uid,
        authorName: author.displayName,
        createdAt: now,
        updatedAt: now,
        publishedAt: input.status === 'published' ? now : null,
      };
      store.set({ posts: [post, ...store.get().posts] });
      return post.id;
    },
    async updatePost(id, input, previous) {
      await wait();
      const now = new Date();
      store.set({
        posts: store.get().posts.map((p) =>
          p.id === id
            ? { ...p, ...input, updatedAt: now, publishedAt: previous.publishedAt ?? (input.status === 'published' ? now : null) }
            : p,
        ),
      });
    },
    async setPostStatus(post, status) {
      await wait();
      const { id, title, excerpt, body, category, pinned, tournamentId, matchId } = post;
      await repo.updatePost(id, { title, excerpt, body, category, pinned, tournamentId, matchId, status }, post);
    },
    async deletePost(id) {
      await wait();
      store.set({ posts: store.get().posts.filter((p) => p.id !== id) });
    },
    async createMatch(input, author) {
      const [id] = await repo.createMatches([input], author);
      return id;
    },
    async createMatches(inputs, author) {
      await wait();
      const created: Match[] = inputs.map((input) => ({
        ...input,
        id: uid(),
        winnerId: input.scoreA > input.scoreB ? input.playerAId : input.playerBId,
        createdBy: author.uid,
      }));
      store.set({ matches: [...created, ...store.get().matches] });
      return created.map((m) => m.id);
    },
    async updateMatch(id, input) {
      await wait();
      store.set({
        matches: store.get().matches.map((m) =>
          m.id === id ? { ...m, ...input, winnerId: input.scoreA > input.scoreB ? input.playerAId : input.playerBId } : m,
        ),
      });
    },
    async deleteMatch(id) {
      await wait();
      store.set({ matches: store.get().matches.filter((m) => m.id !== id) });
    },
    async updatePlayer(id, patch) {
      await wait();
      store.set({ players: store.get().players.map((p) => (p.id === id ? { ...p, ...patch } : p)) });
    },
    async savePlayer(player) {
      await wait();
      const list = store.get().players;
      store.set({ players: list.some((p) => p.id === player.id) ? list.map((p) => (p.id === player.id ? player : p)) : [...list, player] });
    },
    async saveTournament(t) {
      await wait();
      const list = store.get().tournaments;
      store.set({
        tournaments: (list.some((x) => x.id === t.id) ? list.map((x) => (x.id === t.id ? t : x)) : [t, ...list]).sort((a, b) => b.edition - a.edition),
      });
    },
  };

  const accounts: DemoAccount[] = store.get().players.map((p) => ({ uid: `demo-${p.id}`, displayName: p.name, playerId: p.id }));
  members = accounts.map((a) => ({ uid: a.uid, displayName: a.displayName, playerId: a.playerId, role: 'admin' }));
  const sessionListeners = new Set<(u: SessionUser | null) => void>();
  const toSession = (a: DemoAccount | null): SessionUser | null =>
    a && { uid: a.uid, displayName: a.displayName, photoURL: null, member: { uid: a.uid, displayName: a.displayName, playerId: a.playerId, role: 'admin' } };
  const readSession = () => {
    const id = localStorage.getItem(SESSION_KEY);
    return accounts.find((a) => a.uid === id) ?? null;
  };
  const emit = () => sessionListeners.forEach((l) => l(toSession(readSession())));

  const auth: AuthGateway = {
    mode: 'demo',
    demoAccounts: accounts,
    subscribe(cb) {
      sessionListeners.add(cb);
      cb(toSession(readSession()));
      return () => sessionListeners.delete(cb);
    },
    async signInWithGoogle() {
      throw new Error('El acceso con Google necesita configurar Firebase. En modo demo, entra como uno de los entrenadores.');
    },
    async signInAsDemo(account) {
      await wait(180);
      localStorage.setItem(SESSION_KEY, account.uid);
      emit();
    },
    async signOut() {
      localStorage.removeItem(SESSION_KEY);
      emit();
    },
  };

  return { repo, auth };
}
