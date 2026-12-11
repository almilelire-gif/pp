import { useId, useState } from 'react';
import type { Player } from '../../data/types';
import {
  badLinks,
  defaultMapping,
  fetchReplay,
  guessMapping,
  loadNameMemory,
  parseReplayLinks,
  rememberNames,
  replayId,
  swapMapping,
  teamsFrom,
  type Mapping,
  type Replay,
} from '../../lib/replay';

interface Props {
  value: string;
  onChange: (text: string) => void;
  a?: Player;
  b?: Player;
  /** Equipos ya escritos, para adivinar quién es quién si los nombres de Showdown no dicen nada. */
  teamA: string;
  teamB: string;
  onTeams: (teamA: string, teamB: string) => void;
}

type Read = { replays: Replay[]; failed: string[]; mapping: Mapping; sure: boolean };

/**
 * Enlaces a las repeticiones de Showdown, uno por partida. Con «Leer repeticiones» se
 * descargan, se rellenan los equipos solos y se dice quién ganó cada partida.
 */
export function ReplayField({ value, onChange, a, b, teamA, teamB, onTeams }: Props) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [read, setRead] = useState<Read | null>(null);
  const links = parseReplayLinks(value);
  const showdown = links.filter((l) => replayId(l));
  const bad = badLinks(links);
  const name = (who: 'A' | 'B') => (who === 'A' ? a?.name : b?.name) ?? '?';

  const fill = (replays: Replay[], mapping: Mapping) => {
    const t = teamsFrom(replays.map((r) => r.summary), mapping);
    onTeams(t.A.join(', '), t.B.join(', '));
  };

  const load = async () => {
    if (!a || !b) return;
    setBusy(true);
    const results = await Promise.allSettled(showdown.map((l) => fetchReplay(l)));
    const replays = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const failed = showdown.filter((_, i) => results[i].status === 'rejected');
    const toTeam = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);
    const guess = guessMapping(
      replays.map((r) => r.summary),
      { id: a.id, names: [a.name, a.nickname], team: toTeam(teamA) },
      { id: b.id, names: [b.name, b.nickname], team: toTeam(teamB) },
      loadNameMemory(),
    );
    const mapping = guess ?? defaultMapping(replays.map((r) => r.summary));
    if (guess) rememberNames(guess, a.id, b.id);
    if (replays.length) fill(replays, mapping);
    setRead({ replays, failed, mapping, sure: Boolean(guess) });
    setBusy(false);
  };

  const swap = () => {
    if (!read || !a || !b) return;
    const mapping = swapMapping(read.mapping);
    rememberNames(mapping, a.id, b.id);
    fill(read.replays, mapping);
    setRead({ ...read, mapping, sure: true });
  };

  const who = read ? Object.entries(read.mapping) : [];

  return (
    <div className="field replay-field">
      <label className="field__label" htmlFor={id}>Repeticiones de Showdown</label>
      <textarea
        id={id}
        className="field__control"
        rows={2}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setRead(null);
        }}
        placeholder="Pega el enlace de cada partida, uno por línea"
      />
      {bad.length > 0 ? (
        <span className="field__error">Esto no parece un enlace (tiene que empezar por https://): {bad.join(' ')}</span>
      ) : (
        <span className="field__hint">Hasta 5 enlaces. Al leerlos se rellenan los equipos solos y en la ficha del combate sale el resumen de cada partida.</span>
      )}
      {showdown.length > 0 && (
        <div className="replay-field__actions">
          <button type="button" className="btn btn--ghost btn--s" onClick={load} disabled={busy || !a || !b}>
            {busy ? 'Leyendo…' : showdown.length === 1 ? 'Leer la repetición' : `Leer las ${showdown.length} repeticiones`}
          </button>
          {(!a || !b) && <span className="field__hint">Elige antes a los dos entrenadores.</span>}
        </div>
      )}
      {read && (
        <div className="replay-field__result" role="status">
          {read.replays.length > 0 && (
            <>
              <ul className="replay-field__games">
                {read.replays.map((r, i) => {
                  const s = r.summary;
                  const winner = s.winner ? s.sides[s.winner].name : null;
                  return (
                    <li key={r.id}>
                      Partida {i + 1}: {winner ? `gana ${winner}` : 'sin ganador claro'}
                      {s.turns > 0 && ` en ${s.turns} turnos`}.
                    </li>
                  );
                })}
              </ul>
              <p className="replay-field__who">
                {who.map(([n, x], i) => (
                  <span key={n}>
                    {i > 0 && ', '}«{n}» es {name(x)}
                  </span>
                ))}
                .{' '}
                {!read.sure && 'No lo tengo claro por los nombres: si es al revés, cámbialo. '}
                <button type="button" className="link-btn" onClick={swap}>Es al revés</button>
              </p>
              <p className="field__hint">Equipos rellenados. Revísalos antes de guardar.</p>
            </>
          )}
          {read.failed.length > 0 && (
            <p className="field__error">
              {read.failed.length === 1 ? 'No se ha podido leer una repetición' : `No se han podido leer ${read.failed.length} repeticiones`}: puede que el enlace esté
              mal o que la partida sea privada. Los enlaces se guardan igual.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
