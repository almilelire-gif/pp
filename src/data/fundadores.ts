import type { CarryOver, Player, Tournament } from './types';

/**
 * Datos reales de la pandilla: los cinco entrenadores, la Copa Fundadores ya cerrada
 * (apuntada a mano jornada a jornada, por eso va como resumen; ganó Andres)
 * y la Copa Plus Ultra, que empieza de cero y se apunta desde la web.
 *
 * `npm run seed:real` sube esto a Firestore. Si falta un dato (un Pokémon favorito,
 * un lema) se deja vacío y cada uno lo completa después. La fecha de inicio es
 * aproximada: se corrige desde Administración.
 */

export const REAL_PLAYERS: Player[] = [
  { id: 'p-andres', name: 'Andres', nickname: 'Andres', color: '#c2673a', favoritePokemon: 'Hydreigon' },
  { id: 'p-prego', name: 'Prego', nickname: 'Prego', color: '#3f7fb0', favoritePokemon: 'Slaking' },
  { id: 'p-frodo', name: 'Frodo', nickname: 'Frodo', color: '#5a8f3c', favoritePokemon: 'Forretress' },
  { id: 'p-isma', name: 'Isma', nickname: 'Isma', color: '#8a5bb0', favoritePokemon: 'Pikachu' },
  { id: 'p-mile', name: 'Mile', nickname: 'Mile', color: '#c9a227', favoritePokemon: 'Skarmory' },
];

/** Cómo iba la Copa Fundadores al terminar la jornada 3. */
export const FUNDADORES_J3: CarryOver = {
  label: 'Jornadas 1 a 3 (resumen)',
  matchdays: 3,
  rows: [
    { playerId: 'p-andres', gamesFor: 27, gamesAgainst: 9 },
    { playerId: 'p-prego', gamesFor: 20, gamesAgainst: 16 },
    { playerId: 'p-frodo', gamesFor: 18, gamesAgainst: 18 },
    { playerId: 'p-isma', gamesFor: 16, gamesAgainst: 20 },
    { playerId: 'p-mile', gamesFor: 9, gamesAgainst: 27 },
  ],
};

/**
 * Tabla final de la Copa Fundadores, tras la jornada 5. Las jornadas 4 y 5 no se
 * apuntaron combate a combate: el resumen es aproximado, con Andres de campeón.
 */
export const FUNDADORES_FINAL: CarryOver = {
  label: 'Jornadas 1 a 5 (resumen)',
  matchdays: 5,
  rows: [
    { playerId: 'p-andres', gamesFor: 45, gamesAgainst: 15 },
    { playerId: 'p-prego', gamesFor: 32, gamesAgainst: 28 },
    { playerId: 'p-frodo', gamesFor: 29, gamesAgainst: 31 },
    { playerId: 'p-isma', gamesFor: 25, gamesAgainst: 35 },
    { playerId: 'p-mile', gamesFor: 19, gamesAgainst: 41 },
  ],
};

export const COPA_FUNDADORES: Tournament = {
  id: 'copa-fundadores',
  edition: 1,
  name: 'Copa Fundadores',
  season: '2026',
  format: 'Individual, 3 partidas por combate',
  status: 'finished',
  startDate: new Date(Date.UTC(2026, 9, 1)),
  endDate: new Date(Date.UTC(2026, 11, 30)),
  biome: 'meadow',
  description:
    'El primer torneo de la pandilla. Cada jornada todos combaten contra todos, tres partidas por combate. Cada partida ganada es un punto.',
  rules: [
    { label: 'Jornadas', detail: 'Todos contra todos: diez combates por jornada.' },
    { label: 'Combates', detail: 'Tres partidas por combate y se juegan todas: 3-0, 2-1, 1-2 o 0-3.' },
    { label: 'Puntos', detail: 'Cada partida ganada suma un punto (PTS). Cada partida perdida cuenta en contra (PC).' },
    { label: 'Desempate', detail: 'Primero la diferencia (DIF) y después el enfrentamiento directo entre los empatados.' },
    { label: 'Final', detail: 'Sin número fijo de jornadas: el torneo se cierra cuando lo decida la administración.' },
  ],
  winnerId: 'p-andres',
  nextMatchAt: null,
  nextMatchLabel: null,
  scoring: 'partidas',
  gamesPerMatch: 3,
  knockout: false,
  playerIds: REAL_PLAYERS.map((p) => p.id),
  carryOver: FUNDADORES_FINAL,
};


/**
 * Segundo torneo de la pandilla. Mismo formato que la Copa Fundadores para empezar;
 * se cambia desde Administración. Los resultados se apuntan desde la web («Apuntar jornada»).
 */
export const PLUS_ULTRA: Tournament = {
  id: 'plus-ultra',
  edition: 2,
  name: 'Copa Plus Ultra',
  season: '2026-27',
  format: 'Individual, 3 partidas por combate',
  status: 'live',
  startDate: new Date(Date.UTC(2026, 11, 30)),
  endDate: null,
  biome: 'volcano',
  description:
    'El segundo torneo de la pandilla, más allá de todo límite. Cada jornada todos combaten contra todos, tres partidas por combate. Cada partida ganada es un punto.',
  rules: [
    { label: 'Jornadas', detail: 'Todos contra todos: diez combates por jornada.' },
    { label: 'Combates', detail: 'Tres partidas por combate y se juegan todas: 3-0, 2-1, 1-2 o 0-3.' },
    { label: 'Puntos', detail: 'Cada partida ganada suma un punto (PTS). Cada partida perdida cuenta en contra (PC).' },
    { label: 'Desempate', detail: 'Primero la diferencia (DIF) y después el enfrentamiento directo entre los empatados.' },
    { label: 'Resultados', detail: 'Los apunta cualquiera de la pandilla desde la web, en «Apuntar jornada».' },
  ],
  winnerId: null,
  nextMatchAt: null,
  nextMatchLabel: 'Jornada 1',
  scoring: 'partidas',
  gamesPerMatch: 3,
  knockout: false,
  playerIds: REAL_PLAYERS.map((p) => p.id),
  carryOver: null,
};
