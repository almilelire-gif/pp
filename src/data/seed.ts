/**
 * Datos de ejemplo de la liga. Se usan en el modo demo (sin credenciales de Firebase)
 * y en `npm run seed` para poblar Firestore la primera vez.
 *
 * Todo es determinista: los combates se simulan con una semilla fija, las
 * eliminatorias salen del top 4 real del grupo y las crónicas se redactan a partir
 * de los resultados calculados, así que texto y tablas siempre cuadran.
 */
import { createRng } from '../lib/rng';
import { computeStandings, tournamentStandings } from './standings';
import type { Match, Player, Post, Tournament } from './types';

export const SEED_PLAYERS: Player[] = [
  { id: 'p-marta', name: 'Marta', nickname: 'La Estratega', color: '#4F63D9', favoritePokemon: 'Gardevoir', motto: 'Cada turno es una partida de ajedrez.' },
  { id: 'p-lucia', name: 'Lucía', nickname: 'Niebla', color: '#8A55C4', favoritePokemon: 'Gengar', motto: 'Si no me ves venir, ya es tarde.' },
  { id: 'p-alex', name: 'Álex', nickname: 'El Muro', color: '#D9533A', favoritePokemon: 'Ferrothorn', motto: 'Aquí no pasa nadie.' },
  { id: 'p-sara', name: 'Sara', nickname: 'Rayo', color: '#2690BF', favoritePokemon: 'Rotom', motto: 'Primero ataco, luego pregunto.' },
  { id: 'p-dani', name: 'Dani', nickname: 'Turbo', color: '#E39A26', favoritePokemon: 'Talonflame', motto: 'Velocidad o nada.' },
  { id: 'p-javi', name: 'Javi', nickname: 'Casi Campeón', color: '#2F9A6E', favoritePokemon: 'Garchomp', motto: 'La próxima es la mía.' },
];

/** Probabilidad relativa de ganar cada partida (solo para simular los datos demo). */
const SKILL: Record<string, number> = {
  'p-marta': 0.7, 'p-lucia': 0.66, 'p-alex': 0.6, 'p-sara': 0.62, 'p-dani': 0.54, 'p-javi': 0.55,
};

const POOLS: Record<string, string[]> = {
  'p-marta': ['Gardevoir', 'Kingambit', 'Amoonguss', 'Dragonite', 'Primarina', 'Tinkaton', 'Corviknight', 'Arcanine', 'Hatterene', 'Rillaboom'],
  'p-lucia': ['Gengar', 'Dragapult', 'Mimikyu', 'Ceruledge', 'Umbreon', 'Sylveon', 'Hydreigon', 'Toxapex', 'Gholdengo', 'Annihilape'],
  'p-alex': ['Ferrothorn', 'Corviknight', 'Toxapex', 'Blissey', 'Skeledirge', 'Clefable', 'Glimmora', 'Snorlax', 'Ting-Lu', 'Dondozo'],
  'p-sara': ['Rotom', 'Raichu', 'Jolteon', 'Pelipper', 'Archaludon', 'Iron Hands', 'Zapdos', 'Electivire', 'Bellibolt', 'Pawmot'],
  'p-dani': ['Talonflame', 'Weavile', 'Meowscarada', 'Dragapult', 'Excadrill', 'Iron Bundle', 'Quaquaval', 'Cinderace', 'Barraskewda', 'Lycanroc'],
  'p-javi': ['Garchomp', 'Tyranitar', 'Salamence', 'Baxcalibur', 'Haxorus', 'Gyarados', 'Volcarona', 'Lucario', 'Metagross', 'Hippowdon'],
};

const utc = (y: number, m: number, d: number, h = 18) => new Date(Date.UTC(y, m - 1, d, h));
const addDays = (date: Date, days: number) => new Date(date.getTime() + days * 86_400_000);

type PlanBase = Omit<Tournament, 'winnerId' | 'endDate' | 'nextMatchAt' | 'nextMatchLabel' | 'playerIds' | 'carryOver' | 'scoring' | 'gamesPerMatch' | 'knockout'>;

interface TournamentPlan {
  base: PlanBase;
  seed: number;
  teamSize: number;
  /**
   * `eliminatoria`: liguilla a una vuelta al mejor de 3 (3 puntos por victoria) y luego semifinales y final.
   * `liga`: en cada jornada todos contra todos, 3 partidas por combate y 1 punto por partida (como la liga real).
   */
  kind: 'eliminatoria' | 'liga';
  /** Solo `liga`: jornadas ya jugadas y fecha de la siguiente. */
  playedMatchdays?: number;
  nextMatchday?: Date;
}

const PLANS: TournamentPlan[] = [
  {
    seed: 11,
    teamSize: 6,
    kind: 'eliminatoria',
    base: {
      id: 'copa-ruta-1', edition: 1, name: 'Copa Ruta 1', season: 'Primavera 2025',
      format: 'Individual 6v6', status: 'finished', startDate: utc(2025, 3, 8), biome: 'meadow',
      description: 'La primera edición. Seis amigos, un salón y demasiadas pociones. Liguilla a una vuelta y eliminatoria para los cuatro mejores.',
      rules: [
        { label: 'Individual 6v6', detail: 'Equipos completos, sin selección previa.' },
        { label: 'Nivel 50', detail: 'Todos los Pokémon se ajustan a nivel 50.' },
        { label: 'Al mejor de 3', detail: 'Gana quien se lleve dos partidas.' },
        { label: 'Cláusula de especie', detail: 'Nada de repetir especie en un mismo equipo.' },
        { label: 'Sin legendarios', detail: 'Ni legendarios ni singulares.' },
      ],
    },
  },
  {
    seed: 23,
    teamSize: 6,
    kind: 'eliminatoria',
    base: {
      id: 'torneo-nieves', edition: 2, name: 'Torneo de las Nieves', season: 'Invierno 2025',
      format: 'Dobles 4v4', status: 'finished', startDate: utc(2025, 11, 8), biome: 'snow',
      description: 'Primer torneo a dobles. Granizo, Protección en cada turno y una final que acabó a las tantas.',
      rules: [
        { label: 'Dobles 4v4', detail: 'Muestras seis y eliges cuatro antes de cada partida.' },
        { label: 'Nivel 50', detail: 'Todos los Pokémon se ajustan a nivel 50.' },
        { label: 'Al mejor de 3', detail: 'Con lista abierta entre partidas.' },
        { label: 'Objetos únicos', detail: 'No se repiten objetos en el equipo.' },
      ],
    },
  },
  {
    seed: 37,
    teamSize: 6,
    kind: 'eliminatoria',
    base: {
      id: 'volcan-abierto', edition: 3, name: 'Volcán Abierto', season: 'Primavera 2026',
      format: 'Individual 3v3', status: 'finished', startDate: utc(2026, 4, 11), biome: 'volcano',
      description: 'Formato rápido de tres contra tres. Partidas cortas, decisiones duras y cero margen para errores.',
      rules: [
        { label: 'Individual 3v3', detail: 'Muestras seis y eliges tres.' },
        { label: 'Nivel 50', detail: 'Todos los Pokémon se ajustan a nivel 50.' },
        { label: 'Al mejor de 3', detail: 'Gana quien se lleve dos partidas.' },
        { label: 'Reloj de 20 minutos', detail: 'Si se acaba, gana quien tenga más Pokémon en pie.' },
      ],
    },
  },
  {
    seed: 41,
    teamSize: 6,
    kind: 'liga',
    playedMatchdays: 3,
    nextMatchday: utc(2026, 12, 20, 17),
    base: {
      id: 'copa-costa', edition: 4, name: 'Copa Costa', season: 'Otoño 2026',
      format: 'Dobles 4v4', status: 'live', startDate: utc(2026, 11, 8), biome: 'coast',
      description: 'Estrenamos formato: en cada jornada todos contra todos, tres partidas por combate y un punto por cada partida ganada. Gana quien más sume al final.',
      rules: [
        { label: 'Todos contra todos', detail: 'En cada jornada cada entrenador se enfrenta a todos los demás.' },
        { label: '3 partidas por combate', detail: 'Se juegan siempre las tres: 3-0, 2-1, 1-2 o 0-3.' },
        { label: '1 punto por partida', detail: 'PTS son las partidas ganadas y PC las perdidas.' },
        { label: 'Desempate', detail: 'Diferencia de partidas y después el enfrentamiento directo.' },
        { label: 'Cláusula de sueño', detail: 'Solo un Pokémon rival dormido a la vez.' },
      ],
    },
  },
];

const NOTE_TEMPLATES = [
  (w: string, mon: string) => `${mon} hizo de las suyas y ${w} cerró el combate sin sustos.`,
  (w: string, mon: string) => `Partida muy táctica. ${w} leyó bien los cambios y ${mon} rompió el empate.`,
  (w: string, mon: string) => `Un crítico en el peor momento decidió la segunda partida. ${w} lo aprovechó con ${mon}.`,
  (w: string, mon: string) => `${w} llegó con un ${mon} sorpresa que nadie había visto venir.`,
  (w: string, mon: string) => `Remontada épica: ${w} se quedó con ${mon} solo en pie y aun así ganó.`,
  (w: string, mon: string) => `Combate rápido. ${mon} barrió el campo en pocos turnos y ${w} se llevó el combate.`,
];

function playerName(id: string) {
  return SEED_PLAYERS.find((p) => p.id === id)?.name ?? id;
}

/** Calendario de liguilla a una vuelta (método del círculo). */
function roundRobin(ids: string[]): [string, string][][] {
  const list = ids.slice();
  const rounds: [string, string][][] = [];
  for (let r = 0; r < list.length - 1; r++) {
    const pairs: [string, string][] = [];
    for (let i = 0; i < list.length / 2; i++) {
      const a = list[i];
      const b = list[list.length - 1 - i];
      pairs.push(r % 2 === 0 ? [a, b] : [b, a]);
    }
    rounds.push(pairs);
    list.splice(1, 0, list.pop()!);
  }
  return rounds;
}

/** Todas las parejas posibles, ordenadas por rondas para que nadie juegue dos combates seguidos. */
function allPairs(ids: string[]): [string, string][] {
  return roundRobin(ids.length % 2 ? [...ids, ''] : ids)
    .flat()
    .filter(([a, b]) => a && b);
}

function buildTournament(plan: TournamentPlan): { tournament: Tournament; matches: Match[] } {
  const rng = createRng(plan.seed);
  const t = plan.base;
  const liga = plan.kind === 'liga';
  const gamesPerMatch = 3;
  const teams: Record<string, string[]> = {};
  for (const p of SEED_PLAYERS) {
    const pool = rng.shuffle(POOLS[p.id].filter((m) => m !== p.favoritePokemon));
    // El favorito de cada entrenador siempre entra en el equipo.
    teams[p.id] = [p.favoritePokemon, ...pool.slice(0, plan.teamSize - 1)];
  }

  const play = (id: string, stage: Match['stage'], round: string, matchday: number | null, date: Date, a: string, b: string): Match => {
    const pA = SKILL[a] / (SKILL[a] + SKILL[b]);
    let sa = 0;
    let sb = 0;
    if (liga) {
      // Se juegan siempre las tres partidas.
      for (let g = 0; g < gamesPerMatch; g++) if (rng.next() < pA) sa++; else sb++;
    } else {
      while (sa < 2 && sb < 2) if (rng.next() < pA) sa++; else sb++;
    }
    const winner = sa > sb ? a : b;
    const withNote = stage === 'eliminatoria' || rng.next() < (liga ? 0.3 : 0.55);
    return {
      id,
      tournamentId: t.id,
      stage,
      round,
      matchday,
      playedAt: date,
      playerAId: a,
      playerBId: b,
      scoreA: sa,
      scoreB: sb,
      winnerId: winner,
      format: t.format,
      teamA: rng.shuffle(teams[a]).slice(0, plan.teamSize),
      teamB: rng.shuffle(teams[b]).slice(0, plan.teamSize),
      notes: withNote ? rng.pick(NOTE_TEMPLATES)(playerName(winner), rng.pick(teams[winner])) : '',
      createdBy: 'seed',
    };
  };

  const ids = rng.shuffle(SEED_PLAYERS.map((p) => p.id));
  const matches: Match[] = [];
  const common = { playerIds: ids, carryOver: null, gamesPerMatch };

  if (liga) {
    const pairs = allPairs(ids);
    for (let r = 1; r <= (plan.playedMatchdays ?? 0); r++) {
      const day = addDays(t.startDate, (r - 1) * 14);
      pairs.forEach(([a, b], k) => {
        matches.push(play(`${t.id}-j${r}-${k + 1}`, 'grupo', `Jornada ${r}`, r, new Date(day.getTime() + k * 1_200_000), a, b));
      });
    }
    const next = (plan.playedMatchdays ?? 0) + 1;
    return {
      tournament: {
        ...t, ...common, scoring: 'partidas', knockout: false,
        winnerId: null, endDate: null,
        nextMatchAt: plan.nextMatchday ?? null,
        nextMatchLabel: plan.nextMatchday ? `Jornada ${next}` : null,
      },
      matches,
    };
  }

  roundRobin(ids).forEach((pairs, r) => {
    const day = addDays(t.startDate, r * 7);
    pairs.forEach(([a, b], k) => {
      matches.push(play(`${t.id}-j${r + 1}-${k + 1}`, 'grupo', `Jornada ${r + 1}`, r + 1, new Date(day.getTime() + k * 3_600_000), a, b));
    });
  });

  const group = computeStandings(matches, SEED_PLAYERS);
  const [s1, s2, s3, s4] = group.map((r) => r.playerId);
  const semisDay = addDays(t.startDate, 6 * 7);
  const sf1 = play(`${t.id}-sf1`, 'eliminatoria', 'Semifinal', null, semisDay, s1, s4);
  const sf2 = play(`${t.id}-sf2`, 'eliminatoria', 'Semifinal', null, new Date(semisDay.getTime() + 3_600_000), s2, s3);
  const final = play(`${t.id}-final`, 'eliminatoria', 'Final', null, addDays(t.startDate, 7 * 7), sf1.winnerId, sf2.winnerId);
  matches.push(sf1, sf2, final);

  return {
    tournament: {
      ...t, ...common, scoring: 'victorias', knockout: true,
      winnerId: final.winnerId, endDate: final.playedAt, nextMatchAt: null, nextMatchLabel: null,
    },
    matches,
  };
}

export interface SeedData {
  players: Player[];
  tournaments: Tournament[];
  matches: Match[];
  posts: Post[];
}

export function buildSeed(): SeedData {
  const built = PLANS.map(buildTournament);
  const tournaments = built.map((b) => b.tournament);
  const matches = built.flatMap((b) => b.matches);
  const name = playerName;
  const m = (id: string) => matches.find((x) => x.id === id)!;
  const score = (x: Match) => `${Math.max(x.scoreA, x.scoreB)}-${Math.min(x.scoreA, x.scoreB)}`;
  const loser = (x: Match) => (x.winnerId === x.playerAId ? x.playerBId : x.playerAId);

  const volcanFinal = m('volcan-abierto-final');
  const nievesFinal = m('torneo-nieves-final');
  const rutaFinal = m('copa-ruta-1-final');
  const costa = tournaments.find((t) => t.id === 'copa-costa')!;
  const costaTable = tournamentStandings(costa, matches, SEED_PLAYERS);
  const [leader, second] = costaTable;
  const j3 = matches.filter((x) => x.tournamentId === 'copa-costa' && x.matchday === 3);
  // La crónica de la jornada se centra en un combate que terminó 3-0, si lo hubo.
  const sweep = j3.find((x) => x.scoreA === 3 || x.scoreB === 3) ?? j3[0];
  const close = j3.filter((x) => x !== sweep && Math.abs(x.scoreA - x.scoreB) === 1).slice(0, 2);

  const post = (p: Omit<Post, 'updatedAt' | 'createdAt' | 'publishedAt' | 'pinned' | 'excerpt'> & { at: Date; pinned?: boolean; excerpt?: string }): Post => ({
    excerpt: '',
    pinned: false,
    ...p,
    createdAt: p.at,
    updatedAt: p.at,
    publishedAt: p.status === 'published' || p.status === 'archived' ? p.at : null,
  });

  const posts: Post[] = [
    post({
      id: 'jornada-4-costa',
      title: 'La jornada 4 de la Copa Costa, el 20 de diciembre',
      excerpt: `${name(leader.playerId)} llega líder con ${leader.points} puntos y ${name(second.playerId)} a ${leader.points - second.points}. Quedamos en casa de Álex a las seis.`,
      body: `Ya hay fecha: la **jornada 4** de la Copa Costa se juega el domingo 20 de diciembre a las 18:00 en casa de Álex.\n\n## Cómo llegamos\n\n${costaTable.map((r) => `- **${name(r.playerId)}**: ${r.points} puntos (${r.gamesFor}-${r.gamesAgainst}).`).join('\n')}\n\n## Qué hay que llevar\n\n- El equipo exportado de Showdown, enviado al grupo antes del viernes.\n- Mandos cargados. La última vez perdimos veinte minutos buscando un cable.\n\n> Quien acabe la jornada último invita a las pizzas. Así lo votamos y no hay vuelta atrás.`,
      category: 'anuncio', status: 'published', pinned: true,
      authorUid: 'demo-p-alex', authorName: 'Álex', tournamentId: 'copa-costa', matchId: null,
      at: utc(2026, 12, 7, 11),
    }),
    post({
      id: 'cronica-jornada-3-costa',
      title: 'Crónica de la jornada 3: quince combates y un solo café',
      excerpt: `${name(sweep.winnerId)} firmó un ${score(sweep)} y ${name(leader.playerId)} sigue mandando en la tabla.`,
      body: `La jornada 3 de la Copa Costa dejó exactamente lo que esperábamos: tensión, cálculos de daño hechos con el móvil y un par de gritos que los vecinos seguro escucharon.\n\n## El combate de la tarde\n\n${name(sweep.playerAId)} contra ${name(sweep.playerBId)}. ${sweep.notes || 'Sin historia: uno salió a por todas y el otro no encontró respuesta.'} Terminó **${score(sweep)}** para ${name(sweep.winnerId)}.\n\n## Los más ajustados\n\n${close.map((x) => `- ${name(x.playerAId)} ${x.scoreA}-${x.scoreB} ${name(x.playerBId)}.`).join('\n')}\n\n> Tras tres jornadas, ${name(leader.playerId)} manda con ${leader.points} puntos.`,
      category: 'cronica', status: 'published',
      authorUid: 'demo-p-lucia', authorName: 'Lucía', tournamentId: 'copa-costa', matchId: sweep.id,
      at: addDays(sweep.playedAt, 1),
    }),
    post({
      id: 'clausula-sueno',
      title: 'Nueva regla para la Copa Costa: cláusula de sueño',
      excerpt: 'A partir de esta edición solo puede haber un Pokémon rival dormido a la vez. Os explicamos por qué.',
      body: `Después del debate eterno del Torneo de las Nieves, votamos y salió adelante: **cláusula de sueño** para la Copa Costa, junto con el nuevo formato de todos contra todos en cada jornada.\n\n## Cómo funciona\n\n- Solo puede haber **un Pokémon rival dormido** a la vez por equipo.\n- Si duermes a un segundo Pokémon, ese movimiento falla.\n- Los movimientos que se duermen a sí mismos (como Descanso) no cuentan.\n\n## Por qué\n\nEn dobles, dormir a los dos rivales en el primer turno decidía demasiadas partidas antes de empezar. Queremos combates más largos y más divertidos de ver.\n\nSi alguien quiere proponer cambios para la Edición 5, que lo diga en el grupo antes de enero.`,
      category: 'normativa', status: 'published',
      authorUid: 'demo-p-marta', authorName: 'Marta', tournamentId: 'copa-costa', matchId: null,
      at: utc(2026, 10, 10, 19),
    }),
    post({
      id: 'final-volcan',
      title: `${name(volcanFinal.winnerId)} se corona en el Volcán Abierto`,
      excerpt: `Final ${score(volcanFinal)} contra ${name(loser(volcanFinal))} en el formato más rápido que hemos jugado.`,
      body: `El 3v3 prometía partidas rápidas y cumplió. La final entre **${name(volcanFinal.playerAId)}** y **${name(volcanFinal.playerBId)}** se resolvió ${score(volcanFinal)}.\n\n${volcanFinal.notes}\n\n## Lo que nos llevamos\n\n- El reloj de 20 minutos no hizo falta ni una vez. Nadie juega tan lento como creíamos.\n- Elegir tres de seis es mucho más difícil de lo que parece.\n\nEnhorabuena, ${name(volcanFinal.winnerId)}. El trofeo de cartón ya está en tu estantería.`,
      category: 'resultado', status: 'published',
      authorUid: 'demo-p-sara', authorName: 'Sara', tournamentId: 'volcan-abierto', matchId: volcanFinal.id,
      at: addDays(volcanFinal.playedAt, 1),
    }),
    post({
      id: 'cronica-nieves',
      title: 'Torneo de las Nieves: la final que acabó a las dos de la mañana',
      excerpt: `${name(nievesFinal.winnerId)} ganó el primer torneo a dobles de la liga tras una final ${score(nievesFinal)}.`,
      body: `Nadie esperaba que el primer torneo a dobles fuese tan largo. La final entre ${name(nievesFinal.playerAId)} y ${name(nievesFinal.playerBId)} empezó con pizza y terminó con churros.\n\n${nievesFinal.notes}\n\nResultado: **${score(nievesFinal)}** para ${name(nievesFinal.winnerId)}.`,
      category: 'cronica', status: 'published',
      authorUid: 'demo-p-javi', authorName: 'Javi', tournamentId: 'torneo-nieves', matchId: nievesFinal.id,
      at: addDays(nievesFinal.playedAt, 2),
    }),
    post({
      id: 'primera-copa',
      title: `Así empezó todo: ${name(rutaFinal.winnerId)} gana la Copa Ruta 1`,
      excerpt: 'La primera edición de la liga terminó con una final que todavía comentamos.',
      body: `Seis amigos, una tele y la idea de apuntar los resultados en una libreta. Así nació la liga.\n\nLa final la ganó **${name(rutaFinal.winnerId)}** ${score(rutaFinal)} contra ${name(loser(rutaFinal))}. ${rutaFinal.notes}`,
      category: 'resultado', status: 'published',
      authorUid: 'demo-p-dani', authorName: 'Dani', tournamentId: 'copa-ruta-1', matchId: rutaFinal.id,
      at: addDays(rutaFinal.playedAt, 1),
    }),
    post({
      id: 'borrador-edicion-5',
      title: 'Ideas para la Edición 5',
      excerpt: '',
      body: `Lluvia de ideas para la próxima edición:\n\n- ¿Monotipo?\n- ¿Torneo por parejas?\n- ¿Draft de Pokémon en directo?`,
      category: 'anuncio', status: 'draft',
      authorUid: 'demo-p-marta', authorName: 'Marta', tournamentId: null, matchId: null,
      at: utc(2026, 12, 5, 20),
    }),
  ];

  return { players: SEED_PLAYERS, tournaments, matches, posts };
}
