import { nextMatchday, pairings } from '../../data/jornada';
import { carryOverTotals, tournamentStandings, type StandingRow } from '../../data/standings';
import type { Match, Player, Tournament, TournamentRule } from '../../data/types';

export type GraphView = 'cuadro' | 'formato' | 'temporada';

export type GraphNode =
  | { id: string; x: number; y: number; kind: 'seed'; seed: number; playerId: string; row: StandingRow }
  | { id: string; x: number; y: number; kind: 'match'; match: Match; label: string }
  | { id: string; x: number; y: number; kind: 'pending'; label: string; date: Date | null; playerIds: string[] }
  | {
      id: string; x: number; y: number; kind: 'matchday';
      /** Jornada hasta la que llega la tabla de este nodo. */
      upTo: number; label: string; carry: boolean;
      played: number; expected: number; table: StandingRow[];
    }
  | { id: string; x: number; y: number; kind: 'next'; matchday: number; date: Date | null; played: number; expected: number }
  | { id: string; x: number; y: number; kind: 'champion'; playerId: string | null; tournament: Tournament }
  | { id: string; x: number; y: number; kind: 'hub'; tournament: Tournament }
  | { id: string; x: number; y: number; kind: 'rule'; rule: TournamentRule }
  | { id: string; x: number; y: number; kind: 'edition'; tournament: Tournament };

export interface GraphEdge {
  from: string;
  to: string;
  shape: 'elbow' | 'straight';
}

export interface Graph {
  nodes: GraphNode[];
  edges: GraphEdge[];
  defaultId: string;
}

/** En móvil el diagrama se gira 90°: las columnas pasan a ser filas. */
const place = (x: number, y: number, vertical: boolean) => (vertical ? { x: y, y: x } : { x, y });

export function buildGraph(
  view: GraphView,
  tournament: Tournament,
  allTournaments: Tournament[],
  matches: Match[],
  players: Player[],
  vertical: boolean,
): Graph {
  if (view === 'formato') return formatGraph(tournament, vertical);
  if (view === 'temporada') return seasonGraph(tournament, allTournaments, vertical);
  return tournament.knockout ? bracketGraph(tournament, matches, players, vertical) : matchdayGraph(tournament, matches, players, vertical);
}

/** Cuántas jornadas caben en el mapa; las más antiguas se leen en la clasificación. */
const MAX_STEPS = 5;

/**
 * Liga sin eliminatoria: una cadena de jornadas (con el resumen arrastrado como primer
 * eslabón), la siguiente por jugar y el campeón al final.
 */
function matchdayGraph(t: Tournament, all: Match[], players: Player[], vertical: boolean): Graph {
  const own = all.filter((m) => m.tournamentId === t.id && m.stage === 'grupo' && m.matchday != null);
  const expected = pairings(t.playerIds).length;
  const carry = t.carryOver;
  const steps: GraphNode[] = [];
  if (carry && carry.rows.length) {
    steps.push({
      id: 'md-carry', kind: 'matchday', upTo: carry.matchdays, carry: true,
      label: carry.matchdays > 1 ? `Jornadas 1 a ${carry.matchdays}` : 'Jornada 1',
      played: carryOverTotals(t).matches, expected: expected * carry.matchdays,
      table: tournamentStandings(t, all, players, carry.matchdays), x: 0, y: 0,
    });
  }
  const days = [...new Set(own.map((m) => m.matchday!))].filter((d) => d > (carry?.matchdays ?? 0)).sort((a, b) => a - b);
  for (const d of days) {
    steps.push({
      id: `md-${d}`, kind: 'matchday', upTo: d, carry: false, label: `Jornada ${d}`,
      played: own.filter((m) => m.matchday === d).length, expected,
      table: tournamentStandings(t, all, players, d), x: 0, y: 0,
    });
  }
  const shown = steps.slice(-MAX_STEPS);
  const nodes: GraphNode[] = [...shown];
  if (t.status !== 'finished') {
    const next = nextMatchday(t, all);
    const partial = steps.find((n) => n.kind === 'matchday' && !n.carry && n.upTo === next);
    // Una jornada a medias ya está en la cadena: no se repite como "siguiente".
    if (!partial) nodes.push({ id: 'next', kind: 'next', matchday: next, date: t.nextMatchAt, played: 0, expected, x: 0, y: 0 });
  }
  nodes.push({ id: 'champion', kind: 'champion', playerId: t.winnerId, tournament: t, x: 0, y: 0 });

  const k = nodes.length;
  const zigzag = k > 4;
  nodes.forEach((n, i) => {
    const along = k === 1 ? 50 : 8 + (i / (k - 1)) * 84;
    const across = zigzag ? (i % 2 === 0 ? 30 : 70) : 50;
    Object.assign(n, place(along, across, vertical));
  });
  const edges: GraphEdge[] = nodes.slice(1).map((n, i) => ({ from: nodes[i].id, to: n.id, shape: 'elbow' }));
  const lastPlayed = shown[shown.length - 1];
  return { nodes, edges, defaultId: lastPlayed?.id ?? nodes[0].id };
}

function bracketGraph(t: Tournament, all: Match[], players: Player[], vertical: boolean): Graph {
  const matches = all.filter((m) => m.tournamentId === t.id);
  const group = tournamentStandings(t, all, players);
  const semis = matches.filter((m) => m.round === 'Semifinal').sort((a, b) => a.playedAt.getTime() - b.playedAt.getTime());
  const final = matches.find((m) => m.round === 'Final') ?? null;

  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];
  // Orden visual: 1º y 4º juntos (semifinal 1), 2º y 3º juntos (semifinal 2).
  const seedOrder = [0, 3, 1, 2];
  const seedY = [14, 38, 62, 86];
  seedOrder.forEach((idx, k) => {
    const row = group[idx];
    if (!row) return;
    nodes.push({ id: `seed-${idx + 1}`, kind: 'seed', seed: idx + 1, playerId: row.playerId, row, ...place(11, seedY[k], vertical) });
  });

  const semiIds = ['sf-1', 'sf-2'];
  [26, 74].forEach((y, k) => {
    const m = semis[k];
    const pos = place(40, y, vertical);
    const seeds = k === 0 ? ['seed-1', 'seed-4'] : ['seed-2', 'seed-3'];
    if (m) nodes.push({ id: semiIds[k], kind: 'match', match: m, label: `Semifinal ${k + 1}`, ...pos });
    else nodes.push({ id: semiIds[k], kind: 'pending', label: `Semifinal ${k + 1}`, date: null, playerIds: [], ...pos });
    seeds.forEach((s) => nodes.some((n) => n.id === s) && edges.push({ from: s, to: semiIds[k], shape: 'elbow' }));
  });

  const finalPos = place(67, 50, vertical);
  if (final) nodes.push({ id: 'final', kind: 'match', match: final, label: 'Final', ...finalPos });
  else nodes.push({ id: 'final', kind: 'pending', label: 'Final', date: t.nextMatchAt, playerIds: semis.map((s) => s.winnerId), ...finalPos });
  edges.push({ from: 'sf-1', to: 'final', shape: 'elbow' }, { from: 'sf-2', to: 'final', shape: 'elbow' });

  nodes.push({ id: 'champion', kind: 'champion', playerId: t.winnerId, tournament: t, ...place(90, 50, vertical) });
  edges.push({ from: 'final', to: 'champion', shape: 'elbow' });

  return { nodes, edges, defaultId: 'final' };
}

function formatGraph(t: Tournament, vertical: boolean): Graph {
  const nodes: GraphNode[] = [{ id: 'hub', kind: 'hub', tournament: t, x: 50, y: 50 }];
  const edges: GraphEdge[] = [];
  const n = t.rules.length;
  t.rules.forEach((rule, i) => {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
    const rx = vertical ? 30 : 36;
    const ry = vertical ? 38 : 36;
    nodes.push({ id: `rule-${i}`, kind: 'rule', rule, x: 50 + Math.cos(a) * rx, y: 50 + Math.sin(a) * ry });
    edges.push({ from: 'hub', to: `rule-${i}`, shape: 'straight' });
  });
  return { nodes, edges, defaultId: 'hub' };
}

function seasonGraph(current: Tournament, all: Tournament[], vertical: boolean): Graph {
  const list = [...all].sort((a, b) => a.edition - b.edition);
  const nodes: GraphNode[] = list.map((t, i) => {
    const along = list.length === 1 ? 50 : 12 + (i / (list.length - 1)) * 76;
    const across = i % 2 === 0 ? 34 : 66;
    return { id: `ed-${t.id}`, kind: 'edition', tournament: t, ...place(along, across, vertical) };
  });
  const edges: GraphEdge[] = nodes.slice(1).map((n, i) => ({ from: nodes[i].id, to: n.id, shape: 'elbow' }));
  return { nodes, edges, defaultId: `ed-${current.id}` };
}

/** Path ortogonal (codo) o recto entre dos nodos, en coordenadas 0-100. */
export function edgePath(a: { x: number; y: number }, b: { x: number; y: number }, shape: GraphEdge['shape'], vertical: boolean) {
  if (shape === 'straight') return `M${a.x} ${a.y}L${b.x} ${b.y}`;
  if (vertical) {
    const midY = (a.y + b.y) / 2;
    return `M${a.x} ${a.y}V${midY}H${b.x}V${b.y}`;
  }
  const midX = (a.x + b.x) / 2;
  return `M${a.x} ${a.y}H${midX}V${b.y}H${b.x}`;
}
