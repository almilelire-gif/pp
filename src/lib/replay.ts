/**
 * Lectura de repeticiones de Pokémon Showdown: se descarga el registro de la partida
 * (el mismo texto que usa el visor de repeticiones) y se saca de él lo que cuenta:
 * equipos, quién debilitó a quién, turnos, golpes críticos y quién ganó.
 */

export type SideId = 'p1' | 'p2';
const SIDES: SideId[] = ['p1', 'p2'];

export interface ReplaySide {
  /** Nombre de usuario en Showdown. */
  name: string;
  /** Pokémon del equipo, en el orden en que se conocen (vista previa o al salir). */
  team: string[];
  /** Pokémon que se llevó al combate (6 en individuales, 4 en VGC). */
  teamSize: number | null;
  /** Debilitados por cada Pokémon de este lado. */
  kos: Record<string, number>;
  /** Golpes críticos que dio este lado. */
  crits: number;
}

export interface Faint {
  side: SideId;
  species: string;
  turn: number;
  /** Quién lo debilitó, si fue un ataque o algo con autor (Casco Dentado…). */
  by: { side: SideId; species: string } | null;
}

export interface ReplaySummary {
  format: string;
  turns: number;
  sides: Record<SideId, ReplaySide>;
  winner: SideId | null;
  faints: Faint[];
  /** El que más debilitó (si alguien debilitó a alguno). */
  mvp: { side: SideId; species: string; kos: number } | null;
}

export interface Replay {
  url: string;
  id: string;
  log: string;
  summary: ReplaySummary;
}

const REPLAY_HOST = 'replay.pokemonshowdown.com';

/** «gen9ou-2077104458» (y la clave de las privadas) a partir del enlace; `null` si no es una repetición de Showdown. */
export function replayId(url: string): string | null {
  let u: URL;
  try {
    u = new URL(url.trim());
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' || u.hostname !== REPLAY_HOST) return null;
  const m = /^\/([a-z0-9]+-[a-z0-9-]+?)(?:\.(?:json|log))?\/?$/i.exec(u.pathname);
  return m ? m[1] : null;
}

/** Los enlaces de un texto pegado: uno por línea, separados por espacios o comas. */
export function parseReplayLinks(text: string, max = 5): string[] {
  const out: string[] = [];
  for (const part of text.split(/[\s,]+/)) {
    const s = part.trim();
    if (s && !out.includes(s)) out.push(s);
  }
  return out.slice(0, max);
}

/** Lo que no es una dirección https válida, para avisar antes de guardar. */
export const badLinks = (links: string[]) => links.filter((l) => !/^https:\/\/\S+$/.test(l));

interface Mon {
  side: SideId;
  nick: string;
}

/** «p1a: Chompy» → lado y mote. */
function mon(ref: string | undefined): Mon | null {
  const m = /^(p[12])[a-d]?: ?(.*)$/.exec(ref?.trim() ?? '');
  return m ? { side: m[1] as SideId, nick: m[2] } : null;
}

/** «Garchomp, L50, F» → «Garchomp». */
const speciesOf = (details: string) => details.split(',')[0].trim();

/** Lee el registro de una partida. Tolera registros raros: lo que no entiende lo ignora. */
export function summarizeLog(log: string): ReplaySummary {
  const sides: Record<SideId, ReplaySide> = {
    p1: { name: '', team: [], teamSize: null, kos: {}, crits: 0 },
    p2: { name: '', team: [], teamSize: null, kos: {}, crits: 0 },
  };
  const species = new Map<string, string>();
  const key = (m: Mon) => `${m.side}|${m.nick}`;
  const nameOf = (m: Mon) => species.get(key(m)) ?? m.nick;
  const addToTeam = (side: SideId, sp: string) => {
    const team = sides[side].team;
    if (team.includes(sp)) return;
    // «Urshifu-*» en la vista previa: se cambia por la forma real cuando sale.
    const wild = team.findIndex((t) => t.endsWith('-*') && sp.startsWith(t.slice(0, -1)));
    if (wild >= 0) team[wild] = sp;
    else team.push(sp);
  };

  let format = '';
  let turn = 0;
  let winner: SideId | null = null;
  let lastMove: Mon | null = null;
  const faints: Faint[] = [];
  const pendingBy = new Map<string, Faint['by']>();

  for (const line of log.split('\n')) {
    if (!line.startsWith('|')) continue;
    const [, cmd, ...args] = line.split('|');
    switch (cmd) {
      case 'player':
        if (args[1] && (args[0] === 'p1' || args[0] === 'p2')) sides[args[0]].name = args[1];
        break;
      case 'teamsize':
        if (args[0] === 'p1' || args[0] === 'p2') sides[args[0]].teamSize = Number(args[1]) || null;
        break;
      case 'tier':
        format = args[0] ?? '';
        break;
      case 'poke':
        if (args[0] === 'p1' || args[0] === 'p2') addToTeam(args[0], speciesOf(args[1] ?? ''));
        break;
      case 'switch':
      case 'drag':
      case 'replace': {
        const m = mon(args[0]);
        if (!m) break;
        const sp = speciesOf(args[1] ?? '');
        if (!species.has(key(m))) species.set(key(m), sp);
        addToTeam(m.side, species.get(key(m))!);
        break;
      }
      case 'turn':
        turn = Number(args[0]) || turn;
        break;
      case 'move':
        lastMove = mon(args[0]);
        break;
      case '-crit':
        if (lastMove) sides[lastMove.side].crits++;
        break;
      case '-damage': {
        const target = mon(args[0]);
        if (!target || !/^0( |$)/.test(args[1] ?? '')) break;
        const from = args.find((a) => a.startsWith('[from]'));
        const of = mon(args.find((a) => a.startsWith('[of]'))?.slice(4));
        // Un ataque directo es del último que atacó; un efecto (Casco Dentado…) es de quien lo lleva.
        const author = from ? of : lastMove;
        pendingBy.set(key(target), author && author.side !== target.side ? { side: author.side, species: nameOf(author) } : null);
        break;
      }
      case 'faint': {
        const m = mon(args[0]);
        if (!m) break;
        const by = pendingBy.get(key(m)) ?? null;
        pendingBy.delete(key(m));
        faints.push({ side: m.side, species: nameOf(m), turn, by });
        if (by) sides[by.side].kos[by.species] = (sides[by.side].kos[by.species] ?? 0) + 1;
        break;
      }
      case 'win':
        winner = SIDES.find((s) => sides[s].name === args[0]) ?? null;
        break;
    }
  }

  let mvp: ReplaySummary['mvp'] = null;
  for (const side of SIDES) {
    for (const [sp, n] of Object.entries(sides[side].kos)) {
      // En caso de empate, el del ganador.
      if (!mvp || n > mvp.kos || (n === mvp.kos && side === winner && mvp.side !== winner)) mvp = { side, species: sp, kos: n };
    }
  }
  return { format, turns: turn, sides, winner, faints, mvp };
}

/** Los Pokémon que le quedaban en pie a un lado al acabar. */
export function survivors(s: ReplaySummary, side: SideId): number | null {
  const size = s.sides[side].teamSize ?? s.sides[side].team.length;
  if (!size) return null;
  return Math.max(0, size - s.faints.filter((f) => f.side === side).length);
}

const cache = new Map<string, Promise<Replay>>();

/** Descarga y lee una repetición. Falla con un mensaje claro si el enlace no es de Showdown o no se puede leer. */
export function fetchReplay(url: string): Promise<Replay> {
  const id = replayId(url);
  if (!id) return Promise.reject(new Error('No es un enlace de repetición de Showdown.'));
  if (!cache.has(id)) {
    const p = (async () => {
      const base = `https://${REPLAY_HOST}/${id}`;
      let log: string | null = null;
      try {
        const res = await fetch(`${base}.json`);
        if (res.ok) log = ((await res.json()) as { log?: string }).log ?? null;
      } catch {
        /* se prueba con el registro en texto */
      }
      if (log == null) {
        const res = await fetch(`${base}.log`).catch(() => null);
        if (!res?.ok) throw new Error('No se ha podido leer la repetición: puede que el enlace esté mal o que sea privada.');
        log = await res.text();
      }
      return { url: url.trim(), id, log, summary: summarizeLog(log) };
    })();
    p.catch(() => cache.delete(id));
    cache.set(id, p);
  }
  return cache.get(id)!;
}

/** Lo que el registro tiene de charla o de interfaz: no hace falta para analizar la partida. */
const NOISE = /^\|(c|c:|chat|j|J|l|L|n|N|raw|html|uhtml|uhtmlchange|inactive|inactiveoff|t:|join|leave|name|badge|seed|message)\|/;

export function cleanLog(log: string): string {
  return log
    .split('\n')
    .filter((l) => l.trim() && !NOISE.test(l))
    .join('\n');
}

/** «Gana p1» visto desde la liga: qué nombre de Showdown corresponde a cada entrenador. */
export type Mapping = Record<string, 'A' | 'B'>;

export const normalizeName = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]/g, '');

/** Si un nombre de Showdown parece el de un entrenador («xAndres99» → Andres). */
function looksLike(showdown: string, names: string[]): boolean {
  const s = normalizeName(showdown);
  return names.some((n) => {
    const p = normalizeName(n);
    return p.length >= 3 && (s.includes(p) || (s.length >= 3 && p.includes(s)));
  });
}

/**
 * Decide qué nombre de Showdown es cada entrenador: primero por lo que se recuerda de
 * otras veces, luego por parecido de nombre y, si no, por los equipos ya apuntados.
 * Devuelve `null` si no hay forma de saberlo.
 */
export function guessMapping(
  replays: ReplaySummary[],
  a: { id: string; names: string[]; team?: string[] },
  b: { id: string; names: string[]; team?: string[] },
  memory: Record<string, string> = {},
): Mapping | null {
  const names = [...new Set(replays.flatMap((r) => SIDES.map((s) => r.sides[s].name)).filter(Boolean))];
  if (!names.length) return null;
  const mapping: Mapping = {};
  for (const n of names) {
    const remembered = memory[normalizeName(n)];
    if (remembered === a.id) mapping[n] = 'A';
    else if (remembered === b.id) mapping[n] = 'B';
    else if (looksLike(n, a.names) && !looksLike(n, b.names)) mapping[n] = 'A';
    else if (looksLike(n, b.names) && !looksLike(n, a.names)) mapping[n] = 'B';
  }
  // Por los equipos: el nombre cuyos Pokémon coinciden más con el equipo apuntado de A.
  if (Object.keys(mapping).length < names.length && (a.team?.length || b.team?.length)) {
    const low = (t: string[] = []) => new Set(t.map((x) => x.toLowerCase()));
    const ta = low(a.team);
    const tb = low(b.team);
    for (const n of names) {
      if (mapping[n]) continue;
      const mons = replays.flatMap((r) => SIDES.filter((s) => r.sides[s].name === n).flatMap((s) => r.sides[s].team.map((x) => x.toLowerCase())));
      const sa = mons.filter((x) => ta.has(x)).length;
      const sb = mons.filter((x) => tb.has(x)).length;
      if (sa !== sb) mapping[n] = sa > sb ? 'A' : 'B';
    }
  }
  // Con dos nombres, sabiendo uno se sabe el otro.
  if (names.length === 2) {
    const [x, y] = names;
    if (mapping[x] && !mapping[y]) mapping[y] = mapping[x] === 'A' ? 'B' : 'A';
    if (mapping[y] && !mapping[x]) mapping[x] = mapping[y] === 'A' ? 'B' : 'A';
    if (mapping[x] && mapping[x] === mapping[y]) return null;
  }
  return names.every((n) => mapping[n]) ? mapping : null;
}

/** Cuando no se sabe, se supone que el jugador 1 de la primera partida es A. */
export function defaultMapping(replays: ReplaySummary[]): Mapping {
  const first = replays[0];
  if (!first) return {};
  const mapping: Mapping = {};
  if (first.sides.p1.name) mapping[first.sides.p1.name] = 'A';
  if (first.sides.p2.name) mapping[first.sides.p2.name] = 'B';
  for (const r of replays) for (const s of SIDES) if (r.sides[s].name && !mapping[r.sides[s].name]) mapping[r.sides[s].name] = s === 'p1' ? 'A' : 'B';
  return mapping;
}

export const swapMapping = (m: Mapping): Mapping => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, v === 'A' ? 'B' : 'A']));

/** Qué lado de una partida es A y cuál B. */
export function sideOf(r: ReplaySummary, mapping: Mapping, who: 'A' | 'B'): SideId {
  const p1 = mapping[r.sides.p1.name];
  if (p1) return p1 === who ? 'p1' : 'p2';
  const p2 = mapping[r.sides.p2.name];
  if (p2) return p2 === who ? 'p2' : 'p1';
  return who === 'A' ? 'p1' : 'p2';
}

/** Los equipos de A y de B juntando todas las partidas (como mucho 6 cada uno). */
export function teamsFrom(replays: ReplaySummary[], mapping: Mapping): { A: string[]; B: string[] } {
  const out = { A: [] as string[], B: [] as string[] };
  for (const who of ['A', 'B'] as const) {
    for (const r of replays) {
      for (const sp of r.sides[sideOf(r, mapping, who)].team) {
        if (!sp.endsWith('-*') && !out[who].includes(sp)) out[who].push(sp);
      }
    }
    out[who] = out[who].slice(0, 6);
  }
  return out;
}

const MEMORY_KEY = 'hierba-alta-showdown';

/** Qué nombre de Showdown es de quién, recordado en este navegador. */
export function loadNameMemory(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(MEMORY_KEY) ?? '{}') as Record<string, string>;
  } catch {
    return {};
  }
}

export function rememberNames(mapping: Mapping, a: string, b: string) {
  try {
    const mem = loadNameMemory();
    for (const [n, who] of Object.entries(mapping)) mem[normalizeName(n)] = who === 'A' ? a : b;
    localStorage.setItem(MEMORY_KEY, JSON.stringify(mem));
  } catch {
    /* sin almacenamiento: se adivinará la próxima vez */
  }
}

/** El texto para pegar en Claude o ChatGPT y que analice el combate. */
export function aiPrompt(opts: {
  a: string;
  b: string;
  score: string;
  format: string;
  games: { url: string; log?: string; mapping?: Mapping }[];
}): string {
  const { a, b, score, format, games } = opts;
  const intro = [
    'Eres un entrenador experto en Pokémon competitivo. Analiza este combate de nuestra liga entre amigos, jugado en Pokémon Showdown.',
    `Combate: ${a} contra ${b}. Resultado: ${score}. Formato: ${format}.`,
    '',
    'Para cada partida, dime en español y sin rodeos:',
    '1. Un resumen de cómo fue, con los turnos clave.',
    '2. Los errores de cada jugador y qué habría sido mejor.',
    '3. Qué Pokémon decidió la partida y por qué.',
    `4. Un consejo concreto para ${a} y otro para ${b} de cara al próximo combate.`,
    'Termina con una crónica corta y con gracia, como de periódico deportivo, para publicarla en la web de la liga.',
  ];
  const body = games.map((g, i) => {
    const who = g.mapping ? Object.entries(g.mapping).map(([n, x]) => `«${n}» es ${x === 'A' ? a : b}`).join(', ') : '';
    const head = `--- Partida ${i + 1}: ${g.url}${who ? ` (${who})` : ''}`;
    return g.log ? `${head}\nRegistro de la partida:\n${cleanLog(g.log)}` : `${head}\n(No se pudo descargar el registro: abre el enlace para verla.)`;
  });
  return [...intro, '', ...body].join('\n');
}
