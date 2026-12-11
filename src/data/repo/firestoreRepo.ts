import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  connectAuthEmulator,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import {
  Timestamp,
  addDoc,
  collection,
  connectFirestoreEmulator,
  deleteDoc,
  doc,
  initializeFirestore,
  onSnapshot,
  orderBy,
  persistentLocalCache,
  persistentMultipleTabManager,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type Query,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { firebaseConfig, useEmulators } from '../../lib/firebase';
import { matchdayFromRound, replaysOf, type AccessRequest, type Match, type MatchInput, type Member, type Player, type Post, type PostInput, type SessionUser, type Tournament } from '../types';
import type { AuthGateway, Backend, LeagueRepository, OnError } from './types';

/*
 * Colecciones en Firestore:
 *   players/{playerId}         Player (sin id)
 *   tournaments/{tournamentId} Tournament (fechas como Timestamp)
 *   matches/{matchId}          Match (playedAt como Timestamp)
 *   posts/{postId}             Post (createdAt/updatedAt/publishedAt como Timestamp)
 *   members/{uid}              Member: quién puede publicar y con qué rol
 */

const toDate = (v: unknown): Date | null => (v instanceof Timestamp ? v.toDate() : v instanceof Date ? v : null);

// `estimate` evita fechas nulas en el instante entre escribir y que el servidor confirme.
const read = (s: QueryDocumentSnapshot<DocumentData>) => ({ id: s.id, ...s.data({ serverTimestamps: 'estimate' }) });

const toPlayer = (s: QueryDocumentSnapshot<DocumentData>): Player => {
  const d = read(s) as Player;
  return { ...d, motto: d.motto ?? '' };
};

const toTournament = (s: QueryDocumentSnapshot<DocumentData>): Tournament => {
  const d = read(s) as Record<string, unknown>;
  return {
    ...(d as unknown as Tournament),
    startDate: toDate(d.startDate) ?? new Date(0),
    endDate: toDate(d.endDate),
    nextMatchAt: toDate(d.nextMatchAt),
    nextMatchLabel: (d.nextMatchLabel as string) ?? null,
    winnerId: (d.winnerId as string) ?? null,
    rules: (d.rules as Tournament['rules']) ?? [],
    // Torneos guardados antes de que existiera el formato flexible: eliminatoria clásica.
    scoring: d.scoring === 'partidas' ? 'partidas' : 'victorias',
    gamesPerMatch: typeof d.gamesPerMatch === 'number' ? d.gamesPerMatch : 3,
    knockout: typeof d.knockout === 'boolean' ? d.knockout : true,
    playerIds: Array.isArray(d.playerIds) ? (d.playerIds as string[]) : [],
    carryOver: (d.carryOver as Tournament['carryOver']) ?? null,
  };
};

const toMatch = (s: QueryDocumentSnapshot<DocumentData>): Match => {
  const d = read(s) as Record<string, unknown>;
  return {
    ...(d as unknown as Match),
    playedAt: toDate(d.playedAt) ?? new Date(0),
    teamA: (d.teamA as string[]) ?? [],
    teamB: (d.teamB as string[]) ?? [],
    notes: (d.notes as string) ?? '',
    replayUrls: replaysOf({
      replayUrls: Array.isArray(d.replayUrls) ? (d.replayUrls as unknown[]).filter((x): x is string => typeof x === 'string') : undefined,
      replayUrl: (d.replayUrl as string) || null,
    }),
    matchday: typeof d.matchday === 'number' ? d.matchday : matchdayFromRound(d.stage as Match['stage'], d.round as string),
  };
};

const toPost = (s: QueryDocumentSnapshot<DocumentData>): Post => {
  const d = read(s) as Record<string, unknown>;
  return {
    ...(d as unknown as Post),
    pinned: Boolean(d.pinned),
    excerpt: (d.excerpt as string) ?? '',
    tournamentId: (d.tournamentId as string) ?? null,
    matchId: (d.matchId as string) ?? null,
    createdAt: toDate(d.createdAt) ?? new Date(),
    updatedAt: toDate(d.updatedAt) ?? new Date(),
    publishedAt: toDate(d.publishedAt),
  };
};

function listen<T>(q: Query<DocumentData>, map: (s: QueryDocumentSnapshot<DocumentData>) => T, cb: (v: T[]) => void, onError: OnError) {
  return onSnapshot(q, (snap) => cb(snap.docs.map(map)), (e) => onError(e));
}

export function createFirestoreBackend(): Backend {
  const app = initializeApp(firebaseConfig);
  const db = initializeFirestore(app, {
    // Caché local persistente: las tablas cargan al instante en visitas repetidas.
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  });
  const firebaseAuth = getAuth(app);
  firebaseAuth.languageCode = 'es';

  if (useEmulators) {
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
    connectAuthEmulator(firebaseAuth, 'http://127.0.0.1:9099', { disableWarnings: true });
  }

  const postData = (input: PostInput) => ({
    title: input.title.trim(),
    excerpt: input.excerpt.trim(),
    body: input.body.trim(),
    category: input.category,
    status: input.status,
    pinned: input.pinned,
    tournamentId: input.tournamentId || null,
    matchId: input.matchId || null,
    updatedAt: serverTimestamp(),
  });

  const matchData = (input: MatchInput) => ({
    tournamentId: input.tournamentId,
    stage: input.stage,
    round: input.round,
    matchday: input.matchday,
    playedAt: Timestamp.fromDate(input.playedAt),
    playerAId: input.playerAId,
    playerBId: input.playerBId,
    scoreA: Math.trunc(input.scoreA),
    scoreB: Math.trunc(input.scoreB),
    winnerId: input.scoreA > input.scoreB ? input.playerAId : input.playerBId,
    format: input.format,
    teamA: input.teamA,
    teamB: input.teamB,
    notes: input.notes,
    // `replayUrl` se sigue guardando con el primer enlace, por si alguien tiene abierta una versión antigua de la web.
    replayUrls: input.replayUrls ?? [],
    replayUrl: input.replayUrls?.[0] ?? null,
  });

  const toRequest = (s: QueryDocumentSnapshot<DocumentData>): AccessRequest => {
    const d = read(s) as Record<string, unknown>;
    return {
      uid: s.id,
      displayName: (d.displayName as string) ?? 'Sin nombre',
      playerId: (d.playerId as string) || null,
      message: (d.message as string) ?? '',
      createdAt: toDate(d.createdAt) ?? new Date(),
    };
  };

  const repo: LeagueRepository = {
    mode: 'firebase',
    subscribeMembers: (cb, onError) =>
      listen(query(collection(db, 'members')), (s) => ({ uid: s.id, playerId: null, ...s.data() }) as Member, cb, onError),
    async saveMember({ uid, ...data }) {
      await setDoc(doc(db, 'members', uid), { displayName: data.displayName, playerId: data.playerId || null, role: data.role });
    },
    async removeMember(uid) {
      await deleteDoc(doc(db, 'members', uid));
    },
    subscribeAccessRequests: (cb, onError) =>
      listen(query(collection(db, 'accessRequests'), orderBy('createdAt', 'desc')), toRequest, cb, onError),
    subscribeMyAccessRequest: (uid, cb, onError) =>
      onSnapshot(
        doc(db, 'accessRequests', uid),
        (s) => cb(s.exists() ? toRequest(s as QueryDocumentSnapshot<DocumentData>) : null),
        (e) => onError(e),
      ),
    async requestAccess({ uid, displayName, playerId, message }) {
      await setDoc(doc(db, 'accessRequests', uid), { displayName, playerId: playerId || null, message, createdAt: serverTimestamp() });
    },
    async approveAccess(request, { uid, displayName, playerId, role }) {
      const batch = writeBatch(db);
      batch.set(doc(db, 'members', uid), { displayName, playerId: playerId || null, role });
      batch.delete(doc(db, 'accessRequests', request.uid));
      await batch.commit();
    },
    async rejectAccess(uid) {
      await deleteDoc(doc(db, 'accessRequests', uid));
    },
    subscribePlayers: (cb, onError) => listen(query(collection(db, 'players'), orderBy('name')), toPlayer, cb, onError),
    subscribeTournaments: (cb, onError) =>
      listen(query(collection(db, 'tournaments'), orderBy('edition', 'desc')), toTournament, cb, onError),
    // El volumen de una liga de amigos (cientos de combates) cabe sin problema en una suscripción.
    subscribeMatches: (cb, onError) => listen(query(collection(db, 'matches'), orderBy('playedAt', 'desc')), toMatch, cb, onError),
    subscribePosts: ({ includeUnpublished }, cb, onError) => {
      const posts = collection(db, 'posts');
      const q = includeUnpublished
        ? query(posts, orderBy('createdAt', 'desc'))
        : query(posts, where('status', '==', 'published'), orderBy('publishedAt', 'desc'));
      return listen(q, toPost, cb, onError);
    },

    async createPost(input, author) {
      const ref = await addDoc(collection(db, 'posts'), {
        ...postData(input),
        authorUid: author.uid,
        authorName: author.member?.displayName || author.displayName,
        createdAt: serverTimestamp(),
        publishedAt: input.status === 'published' ? serverTimestamp() : null,
      });
      return ref.id;
    },
    async updatePost(id, input, previous) {
      await updateDoc(doc(db, 'posts', id), {
        ...postData(input),
        // La fecha de publicación se fija la primera vez que sale a la luz y no cambia después.
        ...(previous.publishedAt == null && input.status === 'published' ? { publishedAt: serverTimestamp() } : {}),
      });
    },
    async setPostStatus(post, status) {
      const { title, excerpt, body, category, pinned, tournamentId, matchId } = post;
      await repo.updatePost(post.id, { title, excerpt, body, category, pinned, tournamentId, matchId, status }, post);
    },
    async deletePost(id) {
      await deleteDoc(doc(db, 'posts', id));
    },
    async createMatch(input, author) {
      const [id] = await repo.createMatches([input], author);
      return id;
    },
    async createMatches(inputs, author) {
      const batch = writeBatch(db);
      const ids = inputs.map((input) => {
        const ref = doc(collection(db, 'matches'));
        batch.set(ref, { ...matchData(input), createdBy: author.uid });
        return ref.id;
      });
      await batch.commit();
      return ids;
    },
    async updateMatch(id, input) {
      await updateDoc(doc(db, 'matches', id), matchData(input));
    },
    async deleteMatch(id) {
      await deleteDoc(doc(db, 'matches', id));
    },
    async updatePlayer(id, patch) {
      await updateDoc(doc(db, 'players', id), patch);
    },
    async savePlayer({ id, ...data }) {
      await setDoc(doc(db, 'players', id), { ...data, motto: data.motto ?? '' });
    },
    async saveTournament({ id, ...data }) {
      await setDoc(doc(db, 'tournaments', id), {
        ...data,
        startDate: Timestamp.fromDate(data.startDate),
        endDate: data.endDate ? Timestamp.fromDate(data.endDate) : null,
        nextMatchAt: data.nextMatchAt ? Timestamp.fromDate(data.nextMatchAt) : null,
      });
    },
  };

  const auth: AuthGateway = {
    mode: 'firebase',
    subscribe(cb) {
      let offMember: (() => void) | null = null;
      const offAuth = onAuthStateChanged(firebaseAuth, (user) => {
        offMember?.();
        offMember = null;
        if (!user) {
          cb(null);
          return;
        }
        const base = { uid: user.uid, displayName: user.displayName ?? user.email ?? 'Entrenador', photoURL: user.photoURL };
        offMember = onSnapshot(
          doc(db, 'members', user.uid),
          (snap) => {
            const member = snap.exists() ? ({ uid: user.uid, playerId: null, ...snap.data() } as Member) : null;
            cb({ ...base, member } satisfies SessionUser);
          },
          () => cb({ ...base, member: null }),
        );
      });
      return () => {
        offMember?.();
        offAuth();
      };
    },
    async signInWithGoogle() {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      try {
        await signInWithPopup(firebaseAuth, provider);
      } catch (e) {
        const code = (e as { code?: string }).code;
        // En móviles y navegadores que bloquean ventanas emergentes, usamos redirección.
        if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
          await signInWithRedirect(firebaseAuth, provider);
          return;
        }
        if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return;
        throw e;
      }
    },
    signOut: () => signOut(firebaseAuth),
  };

  return { repo, auth };
}
