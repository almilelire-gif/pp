import { Fragment, type ReactNode } from 'react';
import { Link } from 'react-router';
import { PageHeader } from '../../components/layout/PageHeader';
import { Avatar } from '../../components/ui/Avatar';
import { Medal } from '../../components/ui/Medal';
import { Skeleton } from '../../components/ui/States';
import { medalFor } from '../../components/pixel/medals';
import { useLeague } from '../../data/LeagueProvider';
import { computeRecords, MIN_POKEMON_USES, MIN_RIVALRY, type Mark, type Rivalry } from '../../data/records';
import { formatPercent, ofTournament } from '../../lib/format';
import type { Player } from '../../data/types';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** «Andres», «Andres y Prego», «Andres, Prego y Mile», cada uno con enlace a su ficha. */
function Names({ ids, players }: { ids: string[]; players: Map<string, Player> }) {
  return (
    <>
      {ids.map((id, i) => (
        <Fragment key={id}>
          {i > 0 && (i === ids.length - 1 ? ' y ' : ', ')}
          <Link to={`/entrenadores/${id}`}>{players.get(id)?.name ?? '?'}</Link>
        </Fragment>
      ))}
    </>
  );
}

interface BoardRow {
  key: string;
  label: string;
  who: ReactNode;
  value: ReactNode;
  note: ReactNode;
  /** Marca sin dueño todavía: se enseña con rayas, como en las recreativas. */
  empty?: boolean;
}

const pending = (key: string, label: string, note: string): BoardRow => ({ key, label, who: '---', value: '--', note, empty: true });

/** Una marca de la tabla: quién la tiene, la cifra y qué significa. */
function markRow(key: string, label: string, mark: Mark | null, players: Map<string, Player>, note: (n: number) => ReactNode, empty?: string): BoardRow | null {
  if (!mark) return empty ? pending(key, label, empty) : null;
  return { key, label, who: <Names ids={mark.playerIds} players={players} />, value: mark.count, note: note(mark.count) };
}

function Duel({ r, players, children }: { r: Rivalry; players: Map<string, Player>; children: ReactNode }) {
  const a = players.get(r.winnerId);
  const b = players.get(r.loserId);
  return (
    <div className="duel">
      <div className="duel__faces" aria-hidden="true">
        <Avatar player={a} size="m" />
        <span className="duel__score">
          {r.wins}-{r.losses}
        </span>
        <Avatar player={b} size="m" />
      </div>
      <p className="duel__text">{children}</p>
    </div>
  );
}

/** Récords y curiosidades: lo mejor (y lo peor) de la liga, calculado de los combates apuntados. */
export default function RecordsPage() {
  const { matches, tournaments, playersById: players, ready, isMember } = useLeague();
  const rec = computeRecords(matches, tournaments);
  const ofT = (id: string) => { const t = tournaments.find((x) => x.id === id); return t ? ofTournament(t.name) : 'de un torneo'; };
  const summarized = tournaments.filter((t) => t.carryOver);

  const streakNote = rec.longestStreak?.ongoing ? 'victorias seguidas, y sigue ganando' : 'victorias seguidas';
  // La racha en curso solo se cuenta aparte si no es la misma que la más larga.
  const current = rec.currentStreak && !(rec.longestStreak?.ongoing && rec.currentStreak.count === rec.longestStreak.count) ? rec.currentStreak : null;
  const day = rec.bestMatchday;

  const rows = [
    markRow('streak', 'Racha más larga', rec.longestStreak, players, () => streakNote, 'ganar al menos 2 combates seguidos'),
    markRow('current', 'Racha en curso', current, players, () => 'victorias seguidas ahora mismo'),
    markRow('sweeps', 'Más barridas', rec.sweeps, players, (n) => `${n === 1 ? 'combate ganado' : 'combates ganados'} sin ceder ni una partida`, 'ganar un combate sin ceder ni una partida'),
    day ? {
      key: 'day',
      label: 'Mejor jornada',
      who: <Names ids={[day.playerId]} players={players} />,
      value: `${day.gamesWon}/${day.games}`,
      note: `partidas ganadas en la jornada ${day.matchday} ${ofT(day.tournamentId)}${day.perfect ? ', sin perder ni un combate' : ''}`,
    } : pending('day', 'Mejor jornada', 'más partidas ganadas en una misma jornada'),
    markRow('perfect', 'Jornadas perfectas', rec.perfectMatchdays, players, (n) => `${n === 1 ? 'jornada' : 'jornadas'} ganando todos sus combates`, 'ganar todos sus combates de una jornada'),
    markRow('titles', 'Más títulos', rec.titles, players, (n) => (n === 1 ? 'torneo ganado' : 'torneos ganados'), 'ganar un torneo'),
  ].filter((r): r is BoardRow => r !== null && r !== undefined);

  const mons = rec.pokemon;
  const maxUses = mons.mostUsed[0]?.uses ?? 1;
  const wall = [...tournaments].sort((a, b) => (b.endDate ?? b.startDate).getTime() - (a.endDate ?? a.startDate).getTime());

  return (
    <>
      <PageHeader
        title="Récords"
        lead="Las mejores marcas de la liga, sus rivalidades y sus Pokémon. Se actualizan solos con cada combate apuntado."
        biome="volcano"
        seed={41}
      />
      <section className="container section-pad records">
        {!ready.matches || !ready.tournaments ? (
          <div className="panel table-skeleton"><Skeleton lines={6} /></div>
        ) : (
          <>
            <div className="records__top">
              <section className="record-board" aria-labelledby="board-title">
                <div className="lcd record-board__lcd">
                  <h2 id="board-title" className="lcd__head record-board__head">
                    <span>Mejores marcas</span>
                    {rec.totals.matches > 0 && <span className="lcd__label">{plural(rec.totals.matches, 'combate', 'combates')}</span>}
                  </h2>
                  {rows.length ? (
                    <ol className="record-board__rows">
                      {rows.map((r) => (
                        <li key={r.key} className={`record-row${r.empty ? ' record-row--empty' : ''}`}>
                          <span className="record-row__label">{r.label}</span>
                          <span className="record-row__dots" aria-hidden="true" />
                          <span className="record-row__who">{r.who}</span>
                          <span className="record-row__value">
                            {r.empty ? <span aria-label="sin dueño">{r.value}</span> : r.value}
                          </span>
                          <span className="record-row__note">{r.note}</span>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p className="record-board__empty">Aún no hay marcas.</p>
                  )}
                </div>
              </section>

              <div className="records__intro">
                {rec.totals.matches > 0 ? (
                  <p className="records__totals">
                    Hasta hoy, {plural(rec.totals.matches, 'combate', 'combates')} y {plural(rec.totals.games, 'partida', 'partidas')}
                    {rec.totals.pokemon > 0 && <>, con {plural(rec.totals.pokemon, 'Pokémon distinto', 'Pokémon distintos')}</>}.
                  </p>
                ) : (
                  <p className="records__totals">Todavía no hay combates apuntados uno a uno.</p>
                )}
                <p className="muted">
                  Las marcas salen de los combates apuntados uno a uno.
                  {summarized.length > 0 && (
                    <>
                      {' '}
                      {summarized.map((t) => `Las ${t.carryOver!.label.toLowerCase().replace(/\s*\(resumen\)/, '')} ${ofTournament(t.name)}`).join(' y ')} se
                      apuntaron como resumen, así que no cuentan aquí: no se sabe quién ganó a quién.
                    </>
                  )}
                </p>
                {isMember && <Link to="/jornada" className="link">Apuntar una jornada</Link>}
              </div>
            </div>

            <div className="records__grid">
              <section className="panel records__panel" aria-labelledby="rivals-title">
                <h2 id="rivals-title" className="records__h">Rivalidades</h2>
                {rec.nemesis || rec.classic ? (
                  <div className="records__duels">
                    {rec.nemesis && (
                      <div>
                        <h3 className="records__h3">Bestia negra</h3>
                        <Duel r={rec.nemesis} players={players}>
                          <Names ids={[rec.nemesis.winnerId]} players={players} /> le ha ganado {rec.nemesis.wins} de {plural(rec.nemesis.played, 'combate', 'combates')} a{' '}
                          <Names ids={[rec.nemesis.loserId]} players={players} />.
                        </Duel>
                      </div>
                    )}
                    {rec.classic && (
                      <div>
                        <h3 className="records__h3">El clásico</h3>
                        <Duel r={rec.classic} players={players}>
                          <Names ids={[rec.classic.winnerId, rec.classic.loserId]} players={players} />:{' '}
                          {rec.classic.wins === rec.classic.losses ? 'empate a' : `${rec.classic.wins}-${rec.classic.losses} en`} {plural(rec.classic.played, 'combate', 'combates')}
                          {rec.classic.wins === rec.classic.losses && ` (${rec.classic.wins}-${rec.classic.losses})`}. El duelo más igualado de la liga.
                        </Duel>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="muted">Sale en cuanto dos entrenadores se hayan enfrentado {MIN_RIVALRY} veces.</p>
                )}
              </section>

              <section className="panel records__panel" aria-labelledby="mons-title">
                <h2 id="mons-title" className="records__h">Pokémon</h2>
                {mons.mostUsed.length ? (
                  <>
                    <h3 className="records__h3">Los más usados</h3>
                    <ol className="mon-bars">
                      {mons.mostUsed.map((m) => (
                        <li key={m.name} className="mon-bars__row">
                          <span className="mon-bars__name">{m.name}</span>
                          <span className="mon-bars__bar" aria-hidden="true">
                            <span style={{ width: formatPercent(m.uses / maxUses) }} />
                          </span>
                          <span className="mon-bars__num">{plural(m.uses, 'combate', 'combates')}</span>
                        </li>
                      ))}
                    </ol>
                    {mons.best ? (
                      <p className="records__best">
                        El que más gana: <strong>{mons.best.name}</strong>, con {mons.best.wins} de {plural(mons.best.uses, 'combate', 'combates')} ganados (
                        {formatPercent(mons.best.wins / mons.best.uses)}).
                      </p>
                    ) : (
                      <p className="muted">El que más gana sale cuando uno haya combatido al menos {MIN_POKEMON_USES} veces.</p>
                    )}
                  </>
                ) : (
                  <p className="muted">Nadie ha apuntado equipos todavía. Se añaden al apuntar cada combate, pegando el equipo de Showdown o los nombres separados por comas.</p>
                )}
              </section>
            </div>

            <section className="champions" aria-labelledby="champions-title">
              <h2 id="champions-title" className="records__h">Muro de campeones</h2>
              {wall.length ? (
                <ul className="champions__list">
                  {wall.map((t) => {
                    const owner = t.status === 'finished' && t.winnerId ? players.get(t.winnerId) : null;
                    return (
                      <li key={t.id} className={`champions__item${owner ? '' : ' champions__item--open'}`}>
                        <Medal tournament={t} size="l" />
                        <span className="champions__text">
                          <Link to={`/torneos/${t.id}`} className="champions__name">{t.name}</Link>
                          <span className="champions__medal">{medalFor(t).name}</span>
                          {owner ? (
                            <span>
                              Campeón: <Link to={`/entrenadores/${owner.id}`}>{owner.name}</Link>
                            </span>
                          ) : (
                            <span className="muted">{t.status === 'upcoming' ? 'Aún no ha empezado.' : 'En juego: la medalla aún no tiene dueño.'}</span>
                          )}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="muted">Aún no hay torneos.</p>
              )}
            </section>
          </>
        )}
      </section>
    </>
  );
}
