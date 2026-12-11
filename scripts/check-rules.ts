/**
 * Comprueba firestore.rules contra los emuladores con el SDK web real, actuando como
 * visitante anónimo, como amigo sin permiso, como editor y como admin.
 *
 *   npm run emulators          (en otra terminal)
 *   npm run test:rules
 *
 * Solo escribe en el emulador (proyecto demo-*); nunca toca un proyecto real.
 */
import { deleteApp, initializeApp as initAdmin } from 'firebase-admin/app';
import { getFirestore as getAdminDb } from 'firebase-admin/firestore';
import { initializeApp, type FirebaseApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, GoogleAuthProvider, signInWithCredential } from 'firebase/auth';
import {
  addDoc,
  collection,
  connectFirestoreEmulator,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  setLogLevel,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';

const PROJECT = 'demo-hierba-alta';
const HOST = '127.0.0.1';
process.env.FIRESTORE_EMULATOR_HOST ??= `${HOST}:8080`;

// Las denegaciones esperadas no deben ensuciar la salida.
setLogLevel('silent');

let failures = 0;
async function expect(label: string, allowed: boolean, run: () => Promise<unknown>) {
  let ok = true;
  try {
    await run();
  } catch (e) {
    const code = (e as { code?: string }).code;
    if (code !== 'permission-denied') throw e;
    ok = false;
  }
  const pass = ok === allowed;
  if (!pass) failures++;
  console.log(`${pass ? '✓' : '✗'} ${allowed ? 'permite' : 'deniega'}: ${label}`);
}

let n = 0;
async function client(account?: string): Promise<{ app: FirebaseApp; db: Firestore; uid: string }> {
  const app = initializeApp({ projectId: PROJECT, apiKey: 'demo-key', authDomain: `${PROJECT}.firebaseapp.com` }, `c${n++}`);
  const db = getFirestore(app);
  connectFirestoreEmulator(db, HOST, 8080);
  if (!account) return { app, db, uid: '' };
  const auth = getAuth(app);
  connectAuthEmulator(auth, `http://${HOST}:9099`, { disableWarnings: true });
  // El emulador de Auth acepta credenciales de Google sin firmar y asigna su propio uid.
  const cred = await signInWithCredential(
    auth,
    GoogleAuthProvider.credential(JSON.stringify({ sub: account, email: `${account}@example.com`, email_verified: true })),
  );
  return { app, db, uid: cred.user.uid };
}

const post = (uid: string, extra: Record<string, unknown> = {}) => ({
  title: 'Crónica de prueba',
  excerpt: '',
  body: 'Texto de prueba.',
  category: 'cronica',
  status: 'published',
  pinned: false,
  tournamentId: null,
  matchId: null,
  authorUid: uid,
  authorName: 'Prueba',
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
  publishedAt: serverTimestamp(),
  ...extra,
});

const match = (uid: string, extra: Record<string, unknown> = {}) => ({
  tournamentId: 'rules-test',
  stage: 'grupo',
  round: 'Jornada 1',
  playedAt: Timestamp.now(),
  playerAId: 'p-a',
  playerBId: 'p-b',
  scoreA: 2,
  scoreB: 1,
  winnerId: 'p-a',
  format: 'Individual 6v6',
  teamA: [],
  teamB: [],
  notes: '',
  createdBy: uid,
  ...extra,
});

async function main() {
  const anon = await client();
  const stranger = await client('r-stranger');
  const editor = await client('r-editor');
  const boss = await client('r-admin');

  // Preparación con privilegios de admin (se salta las reglas).
  const admin = initAdmin({ projectId: PROJECT }, 'setup');
  const adb = getAdminDb(admin);
  await adb.doc(`members/${boss.uid}`).set({ displayName: 'Admin', playerId: null, role: 'admin' });
  await adb.doc(`members/${editor.uid}`).set({ displayName: 'Editor', playerId: null, role: 'editor' });
  const now = new Date();
  const base = { excerpt: '', body: 'x', category: 'cronica', pinned: false, authorName: 'Editor', createdAt: now, updatedAt: now };
  await adb.doc('posts/r-published').set({ ...base, title: 'Publicada', status: 'published', authorUid: editor.uid, publishedAt: now });
  await adb.doc('posts/r-draft').set({ ...base, title: 'Borrador', status: 'draft', authorUid: editor.uid, publishedAt: null });
  await adb.doc('posts/r-admins').set({ ...base, title: 'De la admin', status: 'published', authorUid: boss.uid, publishedAt: now });
  await adb.doc('tournaments/rules-test').set({ name: 'Al mejor de 3', scoring: 'victorias', gamesPerMatch: 3 });
  await adb.doc('tournaments/rules-liga').set({ name: 'Por partidas', scoring: 'partidas', gamesPerMatch: 3 });


  console.log('\nLectura');
  await expect('anónimo lee novedades publicadas (consulta de la web)', true, () =>
    getDocs(query(collection(anon.db, 'posts'), where('status', '==', 'published'), orderBy('publishedAt', 'desc'))),
  );
  await expect('anónimo lee un borrador', false, () => getDoc(doc(anon.db, 'posts/r-draft')));
  await expect('anónimo lista todas las novedades sin filtrar', false, () => getDocs(collection(anon.db, 'posts')));
  await expect('editor lista todas, borradores incluidos', true, () => getDocs(query(collection(editor.db, 'posts'), orderBy('createdAt', 'desc'))));
  await expect('anónimo lee combates, torneos y jugadores', true, () =>
    Promise.all(['matches', 'tournaments', 'players'].map((c) => getDocs(collection(anon.db, c)))),
  );
  await expect('alguien sin permiso lee su propia ficha de miembro', true, () => getDoc(doc(stranger.db, 'members', stranger.uid)));
  await expect('alguien sin permiso lee la lista de miembros', false, () => getDoc(doc(stranger.db, 'members', editor.uid)));

  console.log('\nNovedades');
  await expect('anónimo publica', false, () => addDoc(collection(anon.db, 'posts'), post('nadie')));
  await expect('con cuenta pero sin ser miembro publica', false, () => addDoc(collection(stranger.db, 'posts'), post(stranger.uid)));
  let created = '';
  await expect('editor publica', true, async () => {
    created = (await addDoc(collection(editor.db, 'posts'), post(editor.uid))).id;
  });
  await expect('editor publica en nombre de otro', false, () => addDoc(collection(editor.db, 'posts'), post(boss.uid)));
  await expect('editor falsea la fecha de creación', false, () =>
    addDoc(collection(editor.db, 'posts'), post(editor.uid, { createdAt: Timestamp.fromDate(new Date(2020, 0, 1)) })),
  );
  await expect('título demasiado corto', false, () => addDoc(collection(editor.db, 'posts'), post(editor.uid, { title: 'No' })));
  await expect('editor publica en la sección de prensa', true, () => addDoc(collection(editor.db, 'posts'), post(editor.uid, { category: 'prensa' })));
  await expect('categoría inventada', false, () => addDoc(collection(editor.db, 'posts'), post(editor.uid, { category: 'memes' })));
  await expect('editor archiva su novedad', true, () =>
    updateDoc(doc(editor.db, 'posts', created), { status: 'archived', updatedAt: serverTimestamp() }),
  );
  await expect('editor edita la novedad de la admin', false, () =>
    updateDoc(doc(editor.db, 'posts/r-admins'), { title: 'Cambiado por editor', updatedAt: serverTimestamp() }),
  );
  await expect('admin edita la novedad del editor', true, () =>
    updateDoc(doc(boss.db, 'posts', created), { title: 'Revisada por admin', updatedAt: serverTimestamp() }),
  );
  await expect('editor cambia el autor de su novedad', false, () =>
    updateDoc(doc(editor.db, 'posts', created), { authorUid: boss.uid, updatedAt: serverTimestamp() }),
  );
  await expect('editor borra la novedad de la admin', false, () => deleteDoc(doc(editor.db, 'posts/r-admins')));
  await expect('editor borra su novedad', true, () => deleteDoc(doc(editor.db, 'posts', created)));

  console.log('\nCombates');
  await expect('con cuenta pero sin ser miembro registra un combate', false, () => addDoc(collection(stranger.db, 'matches'), match(stranger.uid)));
  let matchId = '';
  await expect('editor registra un combate', true, async () => {
    matchId = (await addDoc(collection(editor.db, 'matches'), match(editor.uid))).id;
  });
  await expect('ganador que no cuadra con el marcador', false, () => addDoc(collection(editor.db, 'matches'), match(editor.uid, { winnerId: 'p-b' })));
  await expect('empate', false, () => addDoc(collection(editor.db, 'matches'), match(editor.uid, { scoreB: 2 })));
  await expect('un entrenador contra sí mismo', false, () =>
    addDoc(collection(editor.db, 'matches'), match(editor.uid, { playerBId: 'p-a' })),
  );
  await expect('combate de un torneo que no existe', false, () =>
    addDoc(collection(editor.db, 'matches'), match(editor.uid, { tournamentId: 'no-existe' })),
  );
  await expect('torneo por partidas: 2-1 con jornada', true, () =>
    addDoc(collection(editor.db, 'matches'), match(editor.uid, { tournamentId: 'rules-liga', matchday: 4 })),
  );
  await expect('torneo por partidas: 2-0 (falta una partida)', false, () =>
    addDoc(collection(editor.db, 'matches'), match(editor.uid, { tournamentId: 'rules-liga', scoreB: 0 })),
  );
  await expect('jornada que no es un número', false, () =>
    addDoc(collection(editor.db, 'matches'), match(editor.uid, { matchday: 'cuatro' })),
  );
  await expect('enlace de repetición que no es https', false, () =>
    addDoc(collection(editor.db, 'matches'), match(editor.uid, { replayUrl: 'javascript:alert(1)' })),
  );
  await expect('tres repeticiones, una por partida', true, () =>
    addDoc(collection(editor.db, 'matches'), match(editor.uid, { replayUrls: ['https://replay.pokemonshowdown.com/gen9ou-1', 'https://replay.pokemonshowdown.com/gen9ou-2', 'https://replay.pokemonshowdown.com/gen9ou-3'] })),
  );
  await expect('una de las repeticiones no es https', false, () =>
    addDoc(collection(editor.db, 'matches'), match(editor.uid, { replayUrls: ['https://replay.pokemonshowdown.com/gen9ou-1', 'javascript:alert(1)'] })),
  );
  await expect('más de 5 repeticiones', false, () =>
    addDoc(collection(editor.db, 'matches'), match(editor.uid, { replayUrls: Array.from({ length: 6 }, (_, i) => `https://replay.pokemonshowdown.com/gen9ou-${i}`) })),
  );
  await expect('editor guarda una jornada entera de golpe (10 combates)', true, async () => {
    const batch = writeBatch(editor.db);
    const ids = ['p-a', 'p-b', 'p-c', 'p-d', 'p-e'];
    for (let i = 0; i < ids.length; i++)
      for (let k = i + 1; k < ids.length; k++)
        batch.set(doc(collection(editor.db, 'matches')), match(editor.uid, { tournamentId: 'rules-liga', playerAId: ids[i], playerBId: ids[k], winnerId: ids[i], matchday: 5 }));
    await batch.commit();
  });
  await expect('editor corrige su combate', true, () =>
    updateDoc(doc(editor.db, 'matches', matchId), { scoreA: 1, scoreB: 2, winnerId: 'p-b' }),
  );
  let otherId = '';
  await expect('admin registra un combate', true, async () => {
    otherId = (await addDoc(collection(boss.db, 'matches'), match(boss.uid))).id;
  });
  await expect('editor borra el combate de otro', false, () => deleteDoc(doc(editor.db, 'matches', otherId)));
  await expect('editor borra su combate', true, () => deleteDoc(doc(editor.db, 'matches', matchId)));
  await expect('admin borra cualquier combate', true, () => deleteDoc(doc(boss.db, 'matches', otherId)));

  console.log('\nFichas de entrenador');
  await adb.doc('players/p-editor').set({ name: 'Editor', nickname: 'Ed', color: '#000000', favoritePokemon: '', motto: '' });
  await adb.doc('players/p-otro').set({ name: 'Otro', nickname: 'Otro', color: '#000000', favoritePokemon: '', motto: '' });
  await adb.doc(`members/${editor.uid}`).set({ displayName: 'Editor', playerId: 'p-editor', role: 'editor' });
  await expect('editor cambia su Pokémon favorito', true, () => updateDoc(doc(editor.db, 'players/p-editor'), { favoritePokemon: 'Slaking' }));
  await expect('editor cambia su propio color', false, () => updateDoc(doc(editor.db, 'players/p-editor'), { color: '#ffffff' }));
  await expect('editor cambia la ficha de otro', false, () => updateDoc(doc(editor.db, 'players/p-otro'), { favoritePokemon: 'Magikarp' }));
  await expect('admin cambia la ficha de otro', true, () => updateDoc(doc(boss.db, 'players/p-otro'), { color: '#ffffff' }));

  console.log('\nSolicitudes de acceso');
  const req = (extra: Record<string, unknown> = {}) => ({ displayName: 'Quiero entrar', playerId: null, message: 'Soy yo', createdAt: serverTimestamp(), ...extra });
  await expect('alguien sin permiso pide acceso', true, () => setDoc(doc(stranger.db, 'accessRequests', stranger.uid), req()));
  await expect('pide acceso en nombre de otra cuenta', false, () => setDoc(doc(stranger.db, 'accessRequests', 'otra-cuenta'), req()));
  await expect('mete campos de más (se hace admin)', false, () => setDoc(doc(stranger.db, 'accessRequests', stranger.uid), req({ role: 'admin' })));
  await expect('editor lee las solicitudes', false, () => getDocs(collection(editor.db, 'accessRequests')));
  await expect('admin lista las solicitudes', true, () => getDocs(query(collection(boss.db, 'accessRequests'), orderBy('createdAt', 'desc'))));
  await expect('admin aprueba: alta y borrado en lote', true, async () => {
    const batch = writeBatch(boss.db);
    batch.set(doc(boss.db, 'members', stranger.uid), { displayName: 'Nuevo', playerId: null, role: 'editor' });
    batch.delete(doc(boss.db, 'accessRequests', stranger.uid));
    await batch.commit();
  });
  await expect('ya miembro, vuelve a pedir acceso', false, () => setDoc(doc(stranger.db, 'accessRequests', stranger.uid), req()));
  await adb.doc(`members/${stranger.uid}`).delete();

  console.log('\nAdministración');
  await expect('editor se hace admin a sí mismo', false, () => updateDoc(doc(editor.db, 'members', editor.uid), { role: 'admin' }));
  await expect('editor crea un torneo', false, () => addDoc(collection(editor.db, 'tournaments'), { name: 'Pirata' }));
  await expect('admin da de alta a un miembro', true, () =>
    setDoc(doc(boss.db, 'members/r-new'), { displayName: 'Nuevo', playerId: null, role: 'editor' }),
  );

  // Limpieza.
  await Promise.all([`members/${boss.uid}`, `members/${editor.uid}`, 'members/r-new', 'posts/r-published', 'posts/r-draft', 'posts/r-admins', 'tournaments/rules-test', 'tournaments/rules-liga', 'players/p-editor', 'players/p-otro'].map((p) => adb.doc(p).delete()));
  await deleteApp(admin);

  console.log(failures ? `\n${failures} comprobaciones fallidas.` : '\nTodas las reglas se comportan como se espera.');
  process.exit(failures ? 1 : 0);
}

main().catch((e) => {
  console.error(`\nNo se han podido comprobar las reglas: ${(e as Error).message}\n¿Están los emuladores en marcha? (npm run emulators)`);
  process.exit(1);
});
