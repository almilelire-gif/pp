import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useBlocker, useNavigate, useSearchParams } from 'react-router';
import { PageHeader } from '../../components/layout/PageHeader';
import { Avatar } from '../../components/ui/Avatar';
import { Dialog } from '../../components/ui/Dialog';
import { EmptyState, Loading } from '../../components/ui/States';
import { useToast } from '../../components/ui/Toast';
import { nextMatchday, pairings, scoreOptions } from '../../data/jornada';
import { useLeague } from '../../data/LeagueProvider';
import { tournamentStandings } from '../../data/standings';
import type { Match, MatchInput, Tournament } from '../../data/types';
import { badLinks, parseReplayLinks } from '../../lib/replay';
import { parseTeam } from '../../lib/showdown';
import { ReplayField } from './ReplayField';

const toLocalInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
const pairKey = (a: string, b: string) => `${a}|${b}`;

interface Row {
  score: [number, number] | null;
  teamA: string;
  teamB: string;
  replayUrl: string;
  notes: string;
}
const EMPTY_ROW: Row = { score: null, teamA: '', teamB: '', replayUrl: '', notes: '' };

interface Draft {
  matchday: number;
  playedAt: string;
  absent: string[];
  rows: Record<string, Row>;
}

const draftKey = (tournamentId: string) => `hierba-alta-jornada-${tournamentId}`;

function loadDraft(t: Tournament, matches: Match[]): Draft {
  try {
    const raw = localStorage.getItem(draftKey(t.id));
    if (raw) return JSON.parse(raw) as Draft;
  } catch {
    /* borrador ilegible: se empieza de cero */
  }
  return { matchday: nextMatchday(t, matches), playedAt: toLocalInput(new Date()), absent: [], rows: {} };
}

/**
 * Registrar una jornada entera de una vez: todos los emparejamientos en una lista,
 * un toque por resultado y la tabla resultante a la vista antes de guardar.
 * Lo marcado se guarda en el navegador hasta que se envía, por si se cierra la pestaña.
 */
export default function MatchdayPage() {
  const { tournaments, players, playersById, matches, currentTournament, repo, user, ready } = useLeague();
  const [params, setParams] = useSearchParams();
  const open = tournaments.filter((t) => t.status !== 'finished');
  const t = open.find((x) => x.id === params.get('torneo')) ?? (currentTournament?.status !== 'finished' ? currentTournament : null) ?? open[0] ?? null;

  if (!ready.tournaments || !ready.matches || !ready.players) return <div className="page-loading"><Loading /></div>;
  if (!t) {
    return (
      <>
        <PageHeader title="Registrar jornada" seed={33} />
        <section className="container narrow section-pad">
          <EmptyState title="No hay ningún torneo en juego" action={<Link to="/torneos" className="btn btn--primary">Ver torneos</Link>}>
            Las jornadas se apuntan en un torneo abierto.
          </EmptyState>
        </section>
      </>
    );
  }
  return (
    <MatchdayForm
      key={t.id}
      tournament={t}
      tournaments={open}
      onTournament={(id) => setParams({ torneo: id }, { replace: true })}
      players={t.playerIds.length ? t.playerIds.map((id) => playersById.get(id)).filter((p) => !!p) : players}
      matches={matches}
      save={async (inputs) => repo!.createMatches(inputs, user!)}
    />
  );
}

function MatchdayForm({
  tournament: t,
  tournaments,
  onTournament,
  players,
  matches,
  save,
}: {
  tournament: Tournament;
  tournaments: Tournament[];
  onTournament: (id: string) => void;
  players: { id: string; name: string; color: string }[];
  matches: Match[];
  save: (inputs: MatchInput[]) => Promise<string[]>;
}) {
  const { playersById, players: allPlayers } = useLeague();
  const navigate = useNavigate();
  const toast = useToast();
  const [draft, setDraft] = useState<Draft>(() => loadDraft(t, matches));
  const [openRow, setOpenRow] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmPartial, setConfirmPartial] = useState(false);

  const options = scoreOptions(t);
  const ids = players.map((p) => p.id).filter((id) => !draft.absent.includes(id));
  const pairs = useMemo(() => pairings(ids), [ids.join(',')]);
  const name = (id: string) => playersById.get(id)?.name ?? '?';

  // Combates de esta jornada que ya están guardados: se enseñan, pero no se duplican.
  const existing = useMemo(() => {
    const map = new Map<string, Match>();
    for (const m of matches) {
      if (m.tournamentId !== t.id || m.matchday !== draft.matchday) continue;
      map.set(pairKey(m.playerAId, m.playerBId), m);
      map.set(pairKey(m.playerBId, m.playerAId), m);
    }
    return map;
  }, [matches, t.id, draft.matchday]);

  const row = (k: string) => draft.rows[k] ?? EMPTY_ROW;
  const pending = pairs.filter(([a, b]) => !existing.has(pairKey(a, b)));
  const marked = pending.filter(([a, b]) => row(pairKey(a, b)).score);
  const dirty = marked.length > 0;

  useEffect(() => {
    try {
      if (dirty) localStorage.setItem(draftKey(t.id), JSON.stringify(draft));
      else localStorage.removeItem(draftKey(t.id));
    } catch {
      /* sin almacenamiento: el borrador vive solo en memoria */
    }
  }, [draft, dirty, t.id]);

  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && !saving && currentLocation.pathname !== nextLocation.pathname);

  const setRow = (k: string, patch: Partial<Row>) =>
    setDraft((d) => ({ ...d, rows: { ...d.rows, [k]: { ...(d.rows[k] ?? EMPTY_ROW), ...patch } } }));

  const inputs: MatchInput[] = marked.map(([a, b]) => {
    const r = row(pairKey(a, b));
    return {
      tournamentId: t.id,
      stage: 'grupo',
      round: `Jornada ${draft.matchday}`,
      matchday: draft.matchday,
      playedAt: new Date(draft.playedAt),
      playerAId: a,
      playerBId: b,
      scoreA: r.score![0],
      scoreB: r.score![1],
      format: t.format,
      teamA: parseTeam(r.teamA),
      teamB: parseTeam(r.teamB),
      notes: r.notes.trim(),
      replayUrls: parseReplayLinks(r.replayUrl),
    };
  });

  // Vista previa: la tabla con lo ya guardado más lo marcado ahora.
  const preview = useMemo(() => {
    const tentative: Match[] = inputs.map((m, i) => ({ ...m, id: `tmp-${i}`, winnerId: m.scoreA > m.scoreB ? m.playerAId : m.playerBId, createdBy: '' }));
    const before = tournamentStandings(t, matches, allPlayers, draft.matchday - 1);
    const after = tournamentStandings(t, [...matches, ...tentative], allPlayers, draft.matchday);
    const prev = new Map(before.map((r) => [r.playerId, r]));
    return after.map((r) => ({ ...r, gained: r.points - (prev.get(r.playerId)?.points ?? 0), was: prev.get(r.playerId)?.rank ?? null }));
  }, [JSON.stringify(inputs), matches, allPlayers, t, draft.matchday]);

  const badReplay = inputs.find((m) => badLinks(m.replayUrls ?? []).length > 0);

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    setError(null);
    if (!marked.length) return setError('Marca al menos un resultado.');
    if (!Number.isInteger(draft.matchday) || draft.matchday < 1) return setError('La jornada tiene que ser un número a partir de 1.');
    if (Number.isNaN(new Date(draft.playedAt).getTime())) return setError('Pon la fecha en la que se jugó.');
    if (badReplay) return setError(`Los enlaces de las repeticiones de ${name(badReplay.playerAId)} contra ${name(badReplay.playerBId)} tienen que empezar por https://.`);
    if (marked.length < pending.length && !confirmPartial) return setConfirmPartial(true);
    setConfirmPartial(false);
    setSaving(true);
    try {
      await save(inputs);
      localStorage.removeItem(draftKey(t.id));
      toast(`Jornada ${draft.matchday} guardada: ${inputs.length} ${inputs.length === 1 ? 'combate' : 'combates'}`);
      navigate(`/clasificacion?torneo=${t.id}`);
    } catch (err) {
      setError(`No se ha podido guardar: ${(err as Error).message}`);
      setSaving(false);
    }
  };

  const discard = () => {
    setDraft({ ...draft, rows: {} });
    localStorage.removeItem(draftKey(t.id));
  };

  return (
    <>
      <PageHeader
        title={`Registrar la jornada ${draft.matchday}`}
        lead="Marca el resultado de cada combate. Lo que marques se queda guardado en este navegador hasta que lo envíes."
        seed={33}
      />
      <form className="container section-pad mday" onSubmit={submit} noValidate aria-busy={saving}>
        <div className="mday__setup panel">
          {tournaments.length > 1 && (
            <label className="field">
              <span className="field__label">Torneo</span>
              <select className="field__control" value={t.id} onChange={(e) => onTournament(e.target.value)} disabled={dirty}>
                {tournaments.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </select>
            </label>
          )}
          <label className="field">
            <span className="field__label">Jornada</span>
            <input
              type="number"
              min={1}
              inputMode="numeric"
              className="field__control field__control--score"
              value={draft.matchday}
              onChange={(e) => setDraft({ ...draft, matchday: Number(e.target.value) })}
            />
          </label>
          <label className="field">
            <span className="field__label">Fecha y hora</span>
            <input type="datetime-local" className="field__control" value={draft.playedAt} onChange={(e) => setDraft({ ...draft, playedAt: e.target.value })} />
          </label>
          <fieldset className="field mday__who">
            <legend className="field__label">Quién juega</legend>
            <div className="chips">
              {players.map((p) => {
                const playing = !draft.absent.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    className="chip"
                    aria-pressed={playing}
                    onClick={() =>
                      setDraft({ ...draft, absent: playing ? [...draft.absent, p.id] : draft.absent.filter((x) => x !== p.id) })
                    }
                  >
                    {p.name}
                  </button>
                );
              })}
            </div>
          </fieldset>
        </div>

        <div className="mday__layout">
          <ol className="mday__list">
            {pairs.map(([a, b], i) => {
              const k = pairKey(a, b);
              const saved = existing.get(k);
              const r = row(k);
              const winner = saved ? saved.winnerId : r.score ? (r.score[0] > r.score[1] ? a : b) : null;
              const pa = playersById.get(a);
              const pb = playersById.get(b);
              return (
                <li key={k} className={`mday__pair${saved ? ' is-saved' : ''}${r.score ? ' is-marked' : ''}`}>
                  <span className="mday__num" aria-hidden="true">{i + 1}</span>
                  <span className={`mday__side${winner === a ? ' is-winner' : ''}`}>
                    <Avatar player={pa} size="s" /> {pa?.name}
                  </span>
                  {saved ? (
                    <span className="mday__saved">
                      <Link to={`/combates?jugador=${a}&q=${encodeURIComponent(pb?.name ?? '')}`} className="link">
                        {saved.playerAId === a ? `${saved.scoreA}-${saved.scoreB}` : `${saved.scoreB}-${saved.scoreA}`}
                      </Link>
                      <span className="muted">ya guardado</span>
                    </span>
                  ) : (
                    <fieldset className="mday__scores">
                      <legend className="sr-only">{pa?.name} contra {pb?.name}</legend>
                      {options.map(([x, y]) => {
                        const id = `${k}-${x}-${y}`;
                        const checked = r.score?.[0] === x && r.score?.[1] === y;
                        return (
                          <label key={id} className="mday__score">
                            <input
                              type="radio"
                              name={k}
                              checked={checked}
                              onChange={() => setRow(k, { score: [x, y] })}
                              onClick={() => checked && setRow(k, { score: null })}
                            />
                            <span aria-label={`${pa?.name} ${x}, ${pb?.name} ${y}`}>{x}-{y}</span>
                          </label>
                        );
                      })}
                    </fieldset>
                  )}
                  <span className={`mday__side mday__side--b${winner === b ? ' is-winner' : ''}`}>
                    {pb?.name} <Avatar player={pb} size="s" />
                  </span>
                  {!saved && (
                    <button
                      type="button"
                      className="mday__more"
                      aria-expanded={openRow === k}
                      aria-controls={`more-${i}`}
                      onClick={() => setOpenRow(openRow === k ? null : k)}
                    >
                      {r.teamA || r.teamB || r.replayUrl || r.notes ? 'Detalles añadidos' : 'Añadir repeticiones, equipos o notas'}
                    </button>
                  )}
                  {openRow === k && !saved && (
                    <div className="mday__details" id={`more-${i}`}>
                      <ReplayField
                        value={r.replayUrl}
                        onChange={(v) => setRow(k, { replayUrl: v })}
                        a={pa}
                        b={pb}
                        teamA={r.teamA}
                        teamB={r.teamB}
                        onTeams={(x, y) => setRow(k, { teamA: x, teamB: y })}
                      />
                      <label className="field">
                        <span className="field__label">Equipo de {pa?.name}</span>
                        <textarea className="field__control" rows={3} value={r.teamA} onChange={(e) => setRow(k, { teamA: e.target.value })} placeholder="Pega el export de Showdown o escribe: Garchomp, Rotom" />
                        {r.teamA && <span className="field__hint">{parseTeam(r.teamA).join(', ') || 'No se reconoce ningún Pokémon'}</span>}
                      </label>
                      <label className="field">
                        <span className="field__label">Equipo de {pb?.name}</span>
                        <textarea className="field__control" rows={3} value={r.teamB} onChange={(e) => setRow(k, { teamB: e.target.value })} placeholder="Pega el export de Showdown o escribe: Gengar, Pikachu" />
                        {r.teamB && <span className="field__hint">{parseTeam(r.teamB).join(', ') || 'No se reconoce ningún Pokémon'}</span>}
                      </label>
                      <label className="field">
                        <span className="field__label">Notas</span>
                        <input className="field__control" value={r.notes} onChange={(e) => setRow(k, { notes: e.target.value })} placeholder="Qué decidió el combate" />
                      </label>
                    </div>
                  )}
                </li>
              );
            })}
          </ol>

          <aside className="mday__aside">
            <div className="panel mday__preview">
              <p className="mday__preview-title">Tabla tras la jornada {draft.matchday}</p>
              <table className="mday__table">
                <thead>
                  <tr>
                    <th scope="col"><abbr title="Posición">#</abbr></th>
                    <th scope="col">Entrenador</th>
                    <th scope="col"><abbr title="Puntos">PTS</abbr></th>
                    <th scope="col"><abbr title="Diferencia">DIF</abbr></th>
                  </tr>
                </thead>
                <tbody>
                  {preview.map((r) => (
                    <tr key={r.playerId}>
                      <td>{r.rank}</td>
                      <td>{name(r.playerId)}</td>
                      <td>
                        {r.points}
                        {r.gained > 0 && <span className="mday__gain"> +{r.gained}</span>}
                      </td>
                      <td>{r.diff > 0 ? `+${r.diff}` : r.diff}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mday__submit">
              <p className="mday__progress" aria-live="polite">
                {marked.length} de {pending.length} {pending.length === 1 ? 'combate marcado' : 'combates marcados'}
                {existing.size > 0 && `, ${existing.size / 2} ya guardados`}
              </p>
              {error && <p className="field__error" role="alert">{error}</p>}
              <button type="submit" className="btn btn--primary btn--block" disabled={saving || !marked.length}>
                {saving ? 'Guardando…' : `Guardar ${marked.length || ''} ${marked.length === 1 ? 'combate' : 'combates'}`}
              </button>
              {dirty && (
                <button type="button" className="btn btn--ghost btn--block" onClick={discard}>Borrar lo marcado</button>
              )}
            </div>
          </aside>
        </div>
      </form>

      <Dialog
        open={confirmPartial}
        onClose={() => setConfirmPartial(false)}
        title="Faltan combates por marcar"
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => setConfirmPartial(false)}>Seguir marcando</button>
            <button type="button" className="btn btn--primary" onClick={() => submit()}>Guardar {marked.length}</button>
          </>
        }
      >
        <p>
          Has marcado {marked.length} de {pending.length}. Los que faltan se pueden añadir más tarde desde esta misma pantalla.
        </p>
      </Dialog>

      <Dialog
        open={blocker.state === 'blocked'}
        onClose={() => blocker.reset?.()}
        title="¿Salir sin guardar la jornada?"
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => blocker.reset?.()}>Quedarme</button>
            <button type="button" className="btn btn--primary" onClick={() => blocker.proceed?.()}>Salir</button>
          </>
        }
      >
        <p>Lo marcado sigue guardado en este navegador: lo encontrarás al volver.</p>
      </Dialog>
    </>
  );
}
