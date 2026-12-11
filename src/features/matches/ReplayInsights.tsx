import { useEffect, useState } from 'react';
import { useToast } from '../../components/ui/Toast';
import { replaysOf, type Match, type Player } from '../../data/types';
import { aiPrompt, fetchReplay, guessMapping, loadNameMemory, replayId, survivors, type Mapping, type Replay, type ReplaySummary, type SideId } from '../../lib/replay';

type State = { status: 'loading' } | { status: 'ok'; replay: Replay } | { status: 'error' } | { status: 'external' };

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Navegadores sin permiso de portapapeles: el método antiguo.
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  }
}

/**
 * Lo que cuentan las repeticiones de un combate: quién ganó cada partida, el Pokémon
 * más valioso, quién debilitó a quién… y un botón para pedirle el análisis a una IA.
 */
export function ReplayInsights({ match: m, a, b }: { match: Match; a?: Player; b?: Player }) {
  const urls = replaysOf(m);
  const toast = useToast();
  const [states, setStates] = useState<State[]>(() => urls.map((u) => (replayId(u) ? { status: 'loading' } : { status: 'external' })));
  const key = urls.join(' ');

  useEffect(() => {
    let alive = true;
    setStates(urls.map((u) => (replayId(u) ? { status: 'loading' } : { status: 'external' })));
    urls.forEach((u, i) => {
      if (!replayId(u)) return;
      fetchReplay(u).then(
        (replay) => alive && setStates((s) => s.map((x, k) => (k === i ? { status: 'ok', replay } : x))),
        () => alive && setStates((s) => s.map((x, k) => (k === i ? { status: 'error' } : x))),
      );
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (!urls.length) return null;

  const loaded = states.flatMap((s) => (s.status === 'ok' ? [s.replay] : []));
  const mapping: Mapping | null =
    a && b && loaded.length
      ? guessMapping(
          loaded.map((r) => r.summary),
          { id: a.id, names: [a.name, a.nickname], team: m.teamA },
          { id: b.id, names: [b.name, b.nickname], team: m.teamB },
          loadNameMemory(),
        )
      : null;
  /** El nombre de la liga si se sabe quién es; si no, el de Showdown. */
  const who = (s: ReplaySummary, side: SideId) => {
    const n = s.sides[side].name;
    const x = mapping?.[n];
    return x ? ((x === 'A' ? a?.name : b?.name) ?? n) : n || (side === 'p1' ? 'Jugador 1' : 'Jugador 2');
  };
  const waiting = states.some((s) => s.status === 'loading');

  const copy = async () => {
    const games = urls.map((url, i) => {
      const s = states[i];
      if (s?.status !== 'ok') return { url };
      const names = [s.replay.summary.sides.p1.name, s.replay.summary.sides.p2.name];
      const own = mapping ? Object.fromEntries(Object.entries(mapping).filter(([n]) => names.includes(n))) : undefined;
      return { url, log: s.replay.log, mapping: own };
    });
    const text = aiPrompt({ a: a?.name ?? 'A', b: b?.name ?? 'B', score: `${m.scoreA}-${m.scoreB}`, format: m.format, games });
    if (await copyText(text)) toast('Copiado. Ábrelo en Claude o ChatGPT y pégalo: te analiza las partidas.', 'success');
    else toast('No se ha podido copiar. Prueba desde otro navegador.', 'error');
  };

  return (
    <section className="replays" aria-labelledby={`replays-${m.id}`}>
      <p id={`replays-${m.id}`} className="h2h__title">
        {urls.length === 1 ? 'La repetición' : `Las ${urls.length} repeticiones`}
      </p>
      <ol className="replays__list">
        {urls.map((url, i) => {
          const s = states[i];
          const r = s?.status === 'ok' ? s.replay.summary : null;
          return (
            <li key={url} className="replay-card">
              <div className="replay-card__head">
                <span className="replay-card__title">Partida {i + 1}</span>
                <a className="link" href={url} target="_blank" rel="noopener noreferrer">Ver la repetición</a>
              </div>
              {s?.status === 'loading' && <p className="muted replay-card__line">Leyendo la partida…</p>}
              {s?.status === 'error' && <p className="muted replay-card__line">No se ha podido leer: puede que sea privada o que el enlace esté mal.</p>}
              {r && (
                <>
                  <p className="replay-card__line">
                    {r.winner ? (
                      <>
                        Gana <strong>{who(r, r.winner)}</strong>
                      </>
                    ) : (
                      'Sin ganador claro'
                    )}
                    {r.turns > 0 && ` en ${r.turns} turnos`}
                    {r.winner && survivors(r, r.winner) != null && `, con ${survivors(r, r.winner)} Pokémon en pie`}.
                  </p>
                  <dl className="replay-card__facts">
                    {r.mvp && (
                      <div>
                        <dt>El más valioso</dt>
                        <dd>
                          {r.mvp.species} de {who(r, r.mvp.side)}, {r.mvp.kos} {r.mvp.kos === 1 ? 'debilitado' : 'debilitados'}
                        </dd>
                      </div>
                    )}
                    {r.faints[0] && (
                      <div>
                        <dt>El primero en caer</dt>
                        <dd>
                          {r.faints[0].species} de {who(r, r.faints[0].side)}, en el turno {r.faints[0].turn}
                        </dd>
                      </div>
                    )}
                    <div>
                      <dt>Golpes críticos</dt>
                      <dd>
                        {who(r, 'p1')} {r.sides.p1.crits}, {who(r, 'p2')} {r.sides.p2.crits}
                      </dd>
                    </div>
                  </dl>
                  {r.faints.length > 0 && (
                    <details className="replay-card__more">
                      <summary>Quién debilitó a quién</summary>
                      <ol>
                        {r.faints.map((f, k) => (
                          <li key={k}>
                            <span className="replay-card__turn">Turno {f.turn}</span>{' '}
                            {f.by ? `${f.by.species} (${who(r, f.by.side)}) debilita a ${f.species} (${who(r, f.side)})` : `${f.species} (${who(r, f.side)}) cae por veneno, trampas u otro efecto`}
                          </li>
                        ))}
                      </ol>
                    </details>
                  )}
                </>
              )}
            </li>
          );
        })}
      </ol>
      {!mapping && loaded.length > 0 && (
        <p className="field__hint">Salen los nombres de Showdown porque no sé quién es cada uno. Se aprende al leer las repeticiones al apuntar el combate.</p>
      )}
      <div className="replays__ai">
        <button type="button" className="btn btn--primary btn--s" onClick={copy} disabled={waiting}>
          {waiting ? 'Leyendo partidas…' : 'Copiar para analizar con IA'}
        </button>
        <p className="field__hint">
          Copia las partidas con unas instrucciones. Pégalo en Claude o ChatGPT y te dirá qué decidió cada partida, los errores de cada uno y hasta una crónica para
          publicar.
        </p>
      </div>
    </section>
  );
}
