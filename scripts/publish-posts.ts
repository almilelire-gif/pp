/**
 * Publica en la web las novedades escritas como archivos en `content/novedades/`.
 *
 * Cada archivo es Markdown con una cabecera:
 *
 *   ---
 *   title: El título
 *   excerpt: El resumen (opcional)
 *   category: anuncio | cronica | normativa | resultado | prensa
 *   pinned: true | false
 *   tournament: copa-fundadores        (opcional)
 *   author: p-mile                     (entrenador del miembro que la firma)
 *   version: 2                         (opcional; súbelo para corregir una ya publicada)
 *   ---
 *   El texto, igual que en el editor de la web.
 *
 * El nombre del archivo (sin `.md`) es el id de la novedad. Si ya existe en la web
 * no se toca (lo que se edite desde la web manda), salvo que el archivo tenga una
 * `version` mayor que la publicada: entonces se cambian título, resumen, texto,
 * categoría, fijada y torneo, y se conservan autor y fechas de publicación.
 *
 * Lo ejecuta el flujo «Publicar novedades» de GitHub con la clave de la cuenta de
 * servicio. Contra los emuladores: `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 npx tsx scripts/publish-posts.ts`.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';

const DIR = 'content/novedades';
const CATEGORIES = ['anuncio', 'cronica', 'normativa', 'resultado', 'prensa'];

const emulator = process.env.FIRESTORE_EMULATOR_HOST;
const projectId = process.env.PROJECT_ID || process.env.GOOGLE_CLOUD_PROJECT || (emulator ? 'demo-hierba-alta' : undefined);
if (!projectId) fail('Falta PROJECT_ID.');
if (!emulator && !process.env.GOOGLE_APPLICATION_CREDENTIALS) fail('Faltan credenciales (GOOGLE_APPLICATION_CREDENTIALS).');

initializeApp(emulator ? { projectId } : { projectId, credential: applicationDefault() });
const db = getFirestore();

interface Draft {
  id: string;
  title: string;
  excerpt: string;
  body: string;
  category: string;
  pinned: boolean;
  tournamentId: string | null;
  author: string;
  version: number;
}

export function parse(id: string, text: string): Draft {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(text);
  if (!m) throw new Error(`${id}: falta la cabecera entre líneas ---`);
  const head: Record<string, string> = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^(\w+):\s*(.*)$/.exec(line.trim());
    if (!kv) continue;
    let v = kv[2].trim();
    if (/^".*"$/.test(v)) v = v.slice(1, -1);
    head[kv[1]] = v;
  }
  const d: Draft = {
    id,
    title: (head.title ?? '').trim(),
    excerpt: (head.excerpt ?? '').trim(),
    body: m[2].trim(),
    category: head.category ?? '',
    pinned: head.pinned === 'true',
    tournamentId: head.tournament || null,
    author: head.author ?? '',
    version: Number(head.version ?? 1),
  };
  // Las mismas comprobaciones que las reglas de Firestore.
  if (d.title.length < 3 || d.title.length > 140) throw new Error(`${id}: el título debe tener entre 3 y 140 caracteres`);
  if (d.excerpt.length > 280) throw new Error(`${id}: el resumen no puede pasar de 280 caracteres`);
  if (!d.body || d.body.length > 20000) throw new Error(`${id}: falta el texto o es demasiado largo`);
  if (!CATEGORIES.includes(d.category)) throw new Error(`${id}: categoría desconocida «${d.category}»`);
  if (!Number.isInteger(d.version) || d.version < 1) throw new Error(`${id}: version debe ser un número entero desde 1`);
  if (!d.author) throw new Error(`${id}: falta author (el entrenador del miembro que la firma)`);
  return d;
}

async function main() {
  const files = readdirSync(DIR).filter((f) => f.endsWith('.md')).sort();
  const drafts = files.map((f) => parse(f.replace(/\.md$/, ''), readFileSync(join(DIR, f), 'utf8')));

  const members = await db.collection('members').get();
  const byPlayer = new Map<string, { uid: string; displayName: string }>();
  const admins: { uid: string; displayName: string }[] = [];
  for (const doc of members.docs) {
    const m = doc.data();
    if (m.role === 'admin') admins.push({ uid: doc.id, displayName: m.displayName });
    if (m.playerId && (!byPlayer.has(m.playerId) || m.role === 'admin')) {
      byPlayer.set(m.playerId, { uid: doc.id, displayName: m.displayName });
    }
  }

  let created = 0;
  let updated = 0;
  for (const d of drafts) {
    const ref = db.collection('posts').doc(d.id);
    const current = await ref.get();
    if (current.exists) {
      const published = Number(current.get('sourceVersion') ?? 1);
      if (d.version <= published) {
        console.log(`· ${d.id}: ya está publicada, no se toca.`);
        continue;
      }
      await ref.update({
        title: d.title,
        excerpt: d.excerpt,
        body: d.body,
        category: d.category,
        pinned: d.pinned,
        tournamentId: d.tournamentId,
        sourceVersion: d.version,
        updatedAt: FieldValue.serverTimestamp(),
      });
      updated++;
      console.log(`✓ ${d.id}: actualizada a la versión ${d.version}.`);
      continue;
    }
    // Si nadie tiene ese entrenador asociado pero hay un solo admin, firma el admin.
    const author = byPlayer.get(d.author) ?? (admins.length === 1 ? admins[0] : undefined);
    if (!author) fail(`${d.id}: no hay ningún miembro con el entrenador ${d.author}.`);
    if (d.tournamentId && !(await db.collection('tournaments').doc(d.tournamentId).get()).exists) {
      fail(`${d.id}: no existe el torneo ${d.tournamentId}.`);
    }
    const now = FieldValue.serverTimestamp();
    await ref.create({
      title: d.title,
      excerpt: d.excerpt,
      body: d.body,
      category: d.category,
      status: 'published',
      pinned: d.pinned,
      tournamentId: d.tournamentId,
      matchId: null,
      authorUid: author.uid,
      authorName: author.displayName,
      sourceVersion: d.version,
      createdAt: now,
      updatedAt: now,
      publishedAt: now,
    });
    created++;
    console.log(`✓ ${d.id}: publicada, firmada por ${author.displayName}.`);
  }
  console.log(created || updated ? `Listo: ${created} nueva(s), ${updated} actualizada(s).` : 'Nada nuevo que publicar.');
}

function fail(msg: string): never {
  console.error(`✗ ${msg}`);
  process.exit(1);
}

if (process.argv[1]?.endsWith('publish-posts.ts')) {
  main().catch((e) => fail(e instanceof Error ? e.message : String(e)));
}
