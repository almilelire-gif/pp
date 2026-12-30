/**
 * Carga datos en Firestore y, opcionalmente, da de alta al primer administrador.
 *
 * Dos juegos de datos:
 *   - De ejemplo (por defecto): seis entrenadores ficticios, cuatro ediciones y crónicas.
 *   - Reales (--real): los cinco de la pandilla, la Copa Fundadores tras la jornada 3
 *     y la Copa Plus Ultra.
 *
 * Datos reales en el proyecto de verdad (el uso normal):
 *   GOOGLE_APPLICATION_CREDENTIALS=./service-account.json npm run seed:real
 *   (añade --reset para borrar antes los datos de ejemplo, si los subiste)
 *
 * Contra los emuladores (no necesita credenciales):
 *   npm run seed:emu
 *
 * Contra el proyecto real (cuenta de servicio, nunca la subas al repositorio):
 *   GOOGLE_APPLICATION_CREDENTIALS=./service-account.json npm run seed
 *
 * Variables opcionales:
 *   ADMIN_UID=<uid>          crea members/{uid} con rol admin (el UID aparece en /entrar tras iniciar sesión)
 *   ADMIN_NAME="Marta"       nombre visible del administrador
 *   ADMIN_PLAYER=p-marta     jugador de la liga al que corresponde
 *
 * Opciones:
 *   --emulators              escribe en los emuladores locales (lo usa `npm run seed:emu`)
 *   --force                  escribe aunque la colección `matches` ya tenga datos
 *   --only-admin             no toca los datos; solo crea el administrador
 *   --real                   sube los datos reales en lugar de los de ejemplo; no pisa
 *                            documentos que ya existan salvo con --force
 *   --reset                  borra los documentos de ejemplo (solo esos ids; lo vuestro no se toca)
 *
 * Los documentos usan los mismos ids que la semilla, así que repetirlo sobrescribe
 * los datos de ejemplo sin duplicarlos y no toca lo que hayáis creado vosotros.
 */
import { existsSync } from 'node:fs';
import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { getFirestore, type WriteBatch } from 'firebase-admin/firestore';
import { COPA_FUNDADORES, FUNDADORES_FINAL, PLUS_ULTRA, REAL_PLAYERS } from '../src/data/fundadores';
import { buildSeed } from '../src/data/seed';

const args = new Set(process.argv.slice(2));

/** Cambios puntuales sobre datos reales ya subidos (ver --real). */
const FIXES: { col: string; id: string; when: Record<string, unknown>; set: Record<string, unknown> }[] = [
  { col: 'tournaments', id: 'plus-ultra', when: { name: 'Torneo Pokémon Plus Ultra' }, set: { name: 'Copa Plus Ultra' } },
  // Cierre de la Copa Fundadores: campeón Andres, con la tabla final como resumen.
  {
    col: 'tournaments',
    id: 'copa-fundadores',
    when: { status: 'live', 'carryOver.matchdays': 3 },
    set: {
      status: 'finished',
      winnerId: COPA_FUNDADORES.winnerId,
      endDate: COPA_FUNDADORES.endDate,
      nextMatchAt: null,
      nextMatchLabel: null,
      carryOver: FUNDADORES_FINAL,
    },
  },
];

if (args.has('--emulators')) {
  // Mismo proyecto local que usa `npm run dev:emu`; nunca toca la nube.
  process.env.FIRESTORE_EMULATOR_HOST ||= '127.0.0.1:8080';
  process.loadEnvFile('.env.emulators');
} else {
  for (const file of ['.env.local', '.env']) {
    if (existsSync(file)) process.loadEnvFile(file);
  }
}

const emulator = process.env.FIRESTORE_EMULATOR_HOST;
const projectId =
  process.env.GOOGLE_CLOUD_PROJECT || process.env.GCLOUD_PROJECT || process.env.VITE_FIREBASE_PROJECT_ID || (emulator ? 'demo-hierba-alta' : undefined);

if (!projectId) {
  fail('No sé a qué proyecto escribir. Define VITE_FIREBASE_PROJECT_ID en .env.local o GOOGLE_CLOUD_PROJECT.');
}
if (!emulator && !process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  fail(
    'Faltan credenciales. Usa los emuladores (FIRESTORE_EMULATOR_HOST=127.0.0.1:8080) o apunta ' +
      'GOOGLE_APPLICATION_CREDENTIALS a la clave JSON de una cuenta de servicio.',
  );
}

initializeApp(emulator ? { projectId } : { projectId, credential: applicationDefault() });
const db = getFirestore();
db.settings({ ignoreUndefinedProperties: true });

/** Firestore admite 500 operaciones por lote; troceamos por debajo para ir sobrados. */
async function writeAll(collection: string, docs: { id: string }[]) {
  let batch: WriteBatch = db.batch();
  let ops = 0;
  for (const { id, ...data } of docs) {
    batch.set(db.collection(collection).doc(id), data);
    if (++ops === 400) {
      await batch.commit();
      batch = db.batch();
      ops = 0;
    }
  }
  if (ops) await batch.commit();
  console.log(`  ${collection.padEnd(12)} ${docs.length}`);
}

async function main() {
  console.log(`Proyecto: ${projectId}${emulator ? ` (emulador en ${emulator})` : ''}`);

  if (args.has('--reset')) {
    // Solo los ids exactos de la semilla de ejemplo: nunca borra lo creado a mano.
    const demo = buildSeed();
    const groups = { players: demo.players, tournaments: demo.tournaments, matches: demo.matches, posts: demo.posts };
    console.log('Borrando datos de ejemplo:');
    for (const [col, docs] of Object.entries(groups)) {
      for (let i = 0; i < docs.length; i += 400) {
        const batch = db.batch();
        docs.slice(i, i + 400).forEach((d) => batch.delete(db.collection(col).doc(d.id)));
        await batch.commit();
      }
      console.log(`  ${col.padEnd(12)} ${docs.length}`);
    }
  }

  if (args.has('--real')) {
    console.log('Datos reales:');
    const write = async (col: string, { id, ...data }: { id: string }) => {
      const ref = db.collection(col).doc(id);
      if ((await ref.get()).exists && !args.has('--force')) {
        console.log(`  ${col}/${id} ya existe: no lo toco (usa --force para reescribirlo)`);
        return;
      }
      await ref.set(data);
      console.log(`  ${col}/${id}`);
    };
    for (const p of REAL_PLAYERS) await write('players', p);
    // Correcciones de datos ya subidos: solo si el documento sigue tal y como se subió,
    // para no pisar lo que se haya cambiado después desde Administración.
    for (const fix of FIXES) {
      const ref = db.collection(fix.col).doc(fix.id);
      const snap = await ref.get();
      if (snap.exists && Object.entries(fix.when).every(([k, v]) => snap.get(k) === v)) {
        await ref.update(fix.set);
        console.log(`  ${fix.col}/${fix.id} corregido: ${Object.keys(fix.set).join(', ')}`);
      }
    }
    await write('tournaments', COPA_FUNDADORES);
    await write('tournaments', PLUS_ULTRA);
  } else if (!args.has('--only-admin') && !args.has('--reset')) {
    const existing = await db.collection('matches').limit(1).get();
    if (!existing.empty && !args.has('--force')) {
      fail('La colección `matches` ya tiene datos. Repite con --force si quieres sobrescribir los de ejemplo.');
    }
    // Las fechas (Date) se guardan como Timestamp automáticamente.
    const { players, tournaments, matches, posts } = buildSeed();
    console.log('Escribiendo:');
    await writeAll('players', players);
    await writeAll('tournaments', tournaments);
    await writeAll('matches', matches);
    await writeAll('posts', posts);
  }

  const uid = process.env.ADMIN_UID;
  if (uid) {
    await db.collection('members').doc(uid).set({
      displayName: process.env.ADMIN_NAME || 'Admin',
      playerId: process.env.ADMIN_PLAYER || null,
      role: 'admin',
    });
    console.log(`Administrador: members/${uid}`);
  } else if (args.has('--only-admin')) {
    fail('--only-admin necesita ADMIN_UID.');
  }

  console.log('Listo.');
}

function fail(message: string): never {
  console.error(`\n${message}\n`);
  process.exit(1);
}

main().catch((e) => fail(`No se ha podido sembrar: ${(e as Error).message}`));
