/**
 * Datos de ejemplo de la liga. Se usan en el modo demo (sin credenciales de Firebase)
 * y en `npm run seed` para poblar Firestore la primera vez.
 *
 * Todo es determinista: la fase de grupos se simula con una semilla fija, las
 * eliminatorias salen del top 4 real del grupo y las crónicas se redactan a partir
 * de los resultados calculados, así que texto y tablas siempre cuadran.
 */
import { createRng } from '../lib/rng';
import { computeStandings } from './standings';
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

interface TournamentPlan {
  base: Omit<Tournament, 'winnerId' | 'endDate' | 'nextMatchAt' | 'nextMatchLabel'>;
  seed: number;
  teamSize: number;
  /** Si es true, la final aún no se ha jugado. */
  finalPending?: Date;
}

const PLANS: TournamentPlan[] = [
  {
    seed: 11,
    teamSize: 6,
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
    finalPending: utc(2026, 12, 20, 17),
    base: {
      id: 'copa-costa', edition: 4, name: 'Copa Costa', season: 'Otoño 2026',
      format: 'Dobles 4v4', status: 'live', startDate: utc(2026, 10, 17), biome: 'coast',
      description: 'Vuelven los dobles con una regla nueva sobre el sueño. Liguilla cerrada, semifinales jugadas y la final a la vuelta de la esquina.',
      rules: [
        { label: 'Dobles 4v4', detail: 'Muestras seis y eliges cuatro antes de cada partida.' },
        { label: 'Nivel 50', detail: 'Todos los Pokémon se ajustan a nivel 50.' },
        { label: 'Al mejor de 3', detail: 'Con lista abierta entre partidas.' },
        { label: 'Cláusula de sueño', detail: 'Solo un Pokémon rival dormido a la vez.' },
        { label: 'Objetos únicos', detail: 'No se repiten objetos en el equipo.' },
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
  (w: string, mon: string) => `Combate rápido. ${mon} barrió el campo en pocos turnos y ${w} sumó tres puntos.`,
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

function buildTournament(plan: TournamentPlan): { tournament: Tournament; matches: Match[] } {
  const rng = createRng(plan.seed);
  const t = plan.base;
  const teams: Record<string, string[]> = {};
  for (const p of SEED_PLAYERS) {
    const pool = rng.shuffle(POOLS[p.id].filter((m) => m !== p.favoritePokemon));
    // El favorito de cada entrenador siempre entra en el equipo.
    teams[p.id] = [p.favoritePokemon, ...pool.slice(0, plan.teamSize - 1)];
  }

  const play = (id: string, stage: Match['stage'], round: string, date: Date, a: string, b: string): Match => {
    const pA = SKILL[a] / (SKILL[a] + SKILL[b]);
    let sa = 0;
    let sb = 0;
    while (sa < 2 && sb < 2) {
      if (rng.next() < pA) sa++;
      else sb++;
    }
    const winner = sa > sb ? a : b;
    const winnerTeam = teams[winner];
    const withNote = stage === 'eliminatoria' || rng.next() < 0.55;
    return {
      id,
      tournamentId: t.id,
      stage,
      round,
      playedAt: date,
      playerAId: a,
      playerBId: b,
      scoreA: sa,
      scoreB: sb,
      winnerId: winner,
      format: t.format,
      teamA: rng.shuffle(teams[a]).slice(0, plan.teamSize),
      teamB: rng.shuffle(teams[b]).slice(0, plan.teamSize),
      notes: withNote ? rng.pick(NOTE_TEMPLATES)(playerName(winner), rng.pick(winnerTeam)) : '',
      createdBy: 'seed',
    };
  };

  const matches: Match[] = [];
  const ids = rng.shuffle(SEED_PLAYERS.map((p) => p.id));
  roundRobin(ids).forEach((pairs, r) => {
    const day = addDays(t.startDate, r * 7);
    pairs.forEach(([a, b], k) => {
      matches.push(play(`${t.id}-j${r + 1}-${k + 1}`, 'grupo', `Jornada ${r + 1}`, new Date(day.getTime() + k * 3_600_000), a, b));
    });
  });

  const group = computeStandings(matches, SEED_PLAYERS);
  const [s1, s2, s3, s4] = group.map((r) => r.playerId);
  const semisDay = addDays(t.startDate, 6 * 7);
  const sf1 = play(`${t.id}-sf1`, 'eliminatoria', 'Semifinal', semisDay, s1, s4);
  const sf2 = play(`${t.id}-sf2`, 'eliminatoria', 'Semifinal', new Date(semisDay.getTime() + 3_600_000), s2, s3);
  matches.push(sf1, sf2);

  let winnerId: string | null = null;
  let endDate: Date | null = null;
  if (!plan.finalPending) {
    const final = play(`${t.id}-final`, 'eliminatoria', 'Final', addDays(t.startDate, 7 * 7), sf1.winnerId, sf2.winnerId);
    matches.push(final);
    winnerId = final.winnerId;
    endDate = final.playedAt;
  }

  return {
    tournament: {
      ...t,
      winnerId,
      endDate,
      nextMatchAt: plan.finalPending ?? null,
      nextMatchLabel: plan.finalPending
        ? `Final: ${playerName(sf1.winnerId)} contra ${playerName(sf2.winnerId)}`
        : null,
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

  const costaSf1 = m('copa-costa-sf1');
  const costaSf2 = m('copa-costa-sf2');
  const volcanFinal = m('volcan-abierto-final');
  const nievesFinal = m('torneo-nieves-final');
  const rutaFinal = m('copa-ruta-1-final');
  const costaGroup = computeStandings(matches.filter((x) => x.tournamentId === 'copa-costa' && x.stage === 'grupo'), SEED_PLAYERS);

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
      id: 'final-copa-costa',
      title: `La final de la Copa Costa será el 20 de diciembre`,
      excerpt: `${name(costaSf1.winnerId)} y ${name(costaSf2.winnerId)} se juegan el título. Quedamos en casa de Álex a las seis.`,
      body: `Ya es oficial: la final de la **Copa Costa** se juega el sábado 20 de diciembre a las 18:00 en casa de Álex.\n\n## Quién llega\n\n- **${name(costaSf1.winnerId)}** ganó su semifinal ${score(costaSf1)} contra ${name(loser(costaSf1))}.\n- **${name(costaSf2.winnerId)}** ganó la suya ${score(costaSf2)} contra ${name(loser(costaSf2))}.\n\n## Qué hay que llevar\n\n- La lista de equipo enviada al grupo antes del viernes a las 22:00.\n- Mandos cargados. La última vez perdimos veinte minutos buscando un cable.\n\n> Quien pierda la final invita a las pizzas. Así lo votamos en la jornada 3 y no hay vuelta atrás.`,
      category: 'anuncio', status: 'published', pinned: true,
      authorUid: 'demo-p-alex', authorName: 'Álex', tournamentId: 'copa-costa', matchId: null,
      at: utc(2026, 11, 30, 11),
    }),
    post({
      id: 'cronica-semis-costa',
      title: 'Crónica de las semifinales: dos combates y un solo café',
      excerpt: `${name(costaSf1.winnerId)} y ${name(costaSf2.winnerId)} sacaron billete para la final en una tarde con más nervios que pociones.`,
      body: `Las semifinales de la Copa Costa dejaron exactamente lo que esperábamos: tensión, cálculos de daño hechos con el móvil y un par de gritos que los vecinos seguro escucharon.\n\n## ${name(costaSf1.playerAId)} contra ${name(costaSf1.playerBId)}\n\n${costaSf1.notes} El marcador final fue **${score(costaSf1)}** para ${name(costaSf1.winnerId)}.\n\n## ${name(costaSf2.playerAId)} contra ${name(costaSf2.playerBId)}\n\n${costaSf2.notes} Terminó **${score(costaSf2)}** y ${name(costaSf2.winnerId)} se fue a casa con la sonrisa puesta.\n\n> Dato para la final: ${name(costaGroup[0].playerId)} acabó primero de grupo con ${costaGroup[0].points} puntos. Veremos si eso pesa el día 20.`,
      category: 'cronica', status: 'published',
      authorUid: 'demo-p-lucia', authorName: 'Lucía', tournamentId: 'copa-costa', matchId: costaSf1.id,
      at: utc(2026, 11, 29, 21),
    }),
    post({
      id: 'clausula-sueno',
      title: 'Nueva regla para la Copa Costa: cláusula de sueño',
      excerpt: 'A partir de esta edición solo puede haber un Pokémon rival dormido a la vez. Os explicamos por qué.',
      body: `Después del debate eterno del Torneo de las Nieves, votamos y salió adelante: **cláusula de sueño** para la Copa Costa.\n\n## Cómo funciona\n\n- Solo puede haber **un Pokémon rival dormido** a la vez por equipo.\n- Si duermes a un segundo Pokémon, ese movimiento falla.\n- Los movimientos que se duermen a sí mismos (como Descanso) no cuentan.\n\n## Por qué\n\nEn dobles, dormir a los dos rivales en el primer turno decidía demasiadas partidas antes de empezar. Queremos combates más largos y más divertidos de ver.\n\nSi alguien quiere proponer cambios para la Edición 5, que lo diga en el grupo antes de enero.`,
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
