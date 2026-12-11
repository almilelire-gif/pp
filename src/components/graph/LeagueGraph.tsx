import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useLeague } from '../../data/LeagueProvider';
import type { Tournament } from '../../data/types';
import { formatDate, formatPercent, formatShortDate, formatWeekday } from '../../lib/format';
import { useMediaQuery } from '../../lib/useMediaQuery';
import { Avatar } from '../ui/Avatar';
import { FormDots, Score } from '../ui/Score';
import { Tabs } from '../ui/Tabs';
import { buildGraph, edgePath, type GraphNode, type GraphView } from './leagueGraph';

const views = (knockout: boolean): { value: GraphView; label: string }[] => [
  { value: 'cuadro', label: knockout ? 'Cuadro' : 'Jornadas' },
  { value: 'formato', label: 'Formato' },
  { value: 'temporada', label: 'Temporada' },
];

const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

/**
 * Mapa interactivo del estado de un torneo: jornadas (o cuadro de eliminatoria), reglas
 * o la línea de ediciones. Seleccionar un nodo muestra su ficha en el panel lateral.
 */
export function LeagueGraph({ tournament, initialView = 'cuadro' }: { tournament: Tournament; initialView?: GraphView }) {
  const { tournaments, matches, players, playersById, isMember } = useLeague();
  const vertical = useMediaQuery('(max-width: 640px)');
  const [view, setView] = useState<GraphView>(initialView);
  const graph = useMemo(
    () => buildGraph(view, tournament, tournaments, matches, players, vertical),
    [view, tournament, tournaments, matches, players, vertical],
  );
  const [selectedId, setSelectedId] = useState(graph.defaultId);
  useEffect(() => setSelectedId(graph.defaultId), [graph.defaultId, view]);

  const planeRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = planeRef.current;
    if (!el) return;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [view, vertical]);
  // Las aristas se dibujan en píxeles reales para que el trazo no se deforme.
  const px = (n: { x: number; y: number }) => ({ x: (n.x / 100) * size.w, y: (n.y / 100) * size.h });

  const byId = new Map(graph.nodes.map((n) => [n.id, n]));
  const selected = byId.get(selectedId) ?? graph.nodes[0];
  const name = (id: string | null | undefined) => (id ? playersById.get(id)?.name ?? '?' : '?');

  return (
    <div className="graph panel">
      <div className="graph__bar">
        <Tabs items={views(tournament.knockout)} value={view} onChange={setView} label="Vista del mapa de la liga" size="s" panelId="graph-canvas" />
        <span className="graph__hint">Toca un nodo para ver su ficha</span>
      </div>
      <div className="graph__body">
        {/* key={view} reinicia las animaciones de trazado al cambiar de vista. */}
        <div id="graph-canvas" role="tabpanel" className={`graph__canvas graph__canvas--${view}${view === 'cuadro' && !tournament.knockout ? ' graph__canvas--chain' : ''}${vertical ? ' is-vertical' : ''}`} key={view + String(vertical)}>
          <div className="graph__plane" ref={planeRef}>
          <svg className="graph__edges" viewBox={`0 0 ${size.w || 1} ${size.h || 1}`} aria-hidden="true">
            {graph.edges.map((e, i) => {
              const a = byId.get(e.from);
              const b = byId.get(e.to);
              if (!a || !b || !size.w) return null;
              const active = selected && (e.from === selected.id || e.to === selected.id);
              return (
                <path
                  key={`${e.from}-${e.to}`}
                  d={edgePath(px(a), px(b), e.shape, vertical)}
                  pathLength={1}
                  className={`graph__edge${active ? ' is-active' : ''}`}
                  style={{ ['--i' as string]: i }}
                />
              );
            })}
          </svg>
          {graph.nodes.map((n, i) => (
            <button
              key={n.id}
              type="button"
              className={`gnode gnode--${n.kind}`}
              style={{ left: `${n.x}%`, top: `${n.y}%`, ['--i' as string]: i }}
              aria-pressed={selected?.id === n.id}
              onClick={() => setSelectedId(n.id)}
            >
              {nodeFace(n)}
            </button>
          ))}
          </div>
        </div>
        <aside className="graph__side" aria-live="polite">
          {selected && <div key={selected.id} className="graph__detail">{nodeDetail(selected)}</div>}
        </aside>
      </div>
    </div>
  );

  function nodeFace(node: GraphNode) {
    switch (node.kind) {
      case 'seed':
        return (
          <>
            <Avatar player={playersById.get(node.playerId)} size="s" />
            <span className="gnode__text">
              <span className="gnode__label">{name(node.playerId)}</span>
              <span className="gnode__sub">{node.seed}º de grupo</span>
            </span>
          </>
        );
      case 'match':
        return (
          <span className="gnode__text">
            <span className="gnode__sub">{node.label}</span>
            <span className="gnode__label gnode__vs">
              {name(node.match.playerAId)} <Score match={node.match} size="s" /> {name(node.match.playerBId)}
            </span>
          </span>
        );
      case 'pending':
        return (
          <span className="gnode__text">
            <span className="gnode__sub">{node.label}</span>
            <span className="gnode__label">{node.playerIds.length === 2 ? `${name(node.playerIds[0])} contra ${name(node.playerIds[1])}` : 'Por jugar'}</span>
          </span>
        );
      case 'matchday': {
        const lead = node.table[0];
        return (
          <>
            <Avatar player={playersById.get(lead?.playerId ?? '')} size="s" />
            <span className="gnode__text">
              <span className="gnode__sub">{node.label}</span>
              <span className="gnode__label">{lead ? `${name(lead.playerId)}, ${lead.points}` : 'Sin datos'}</span>
            </span>
          </>
        );
      }
      case 'next':
        return (
          <span className="gnode__text">
            <span className="gnode__sub">Jornada {node.matchday}</span>
            <span className="gnode__label">{node.date ? formatShortDate(node.date) : 'Por jugar'}</span>
          </span>
        );
      case 'champion':
        return (
          <>
            <span className="gnode__crown" aria-hidden="true" />
            <span className="gnode__text">
              <span className="gnode__sub">Campeón</span>
              <span className="gnode__label">{node.playerId ? name(node.playerId) : 'Por decidir'}</span>
            </span>
          </>
        );
      case 'hub':
        return <span className="gnode__label">{node.tournament.format}</span>;
      case 'rule':
        return <span className="gnode__label">{node.rule.label}</span>;
      case 'edition':
        return (
          <span className="gnode__text">
            <span className="gnode__sub">Edición {node.tournament.edition}</span>
            <span className="gnode__label">{node.tournament.name}</span>
          </span>
        );
    }
  }

  function nodeDetail(node: GraphNode) {
    switch (node.kind) {
      case 'seed': {
        const r = node.row;
        const player = playersById.get(node.playerId);
        return (
          <div className="detail">
            <div className="detail__head">
              <Avatar player={player} size="l" />
              <div>
                <p className="detail__title">{player?.name}</p>
                <p className="detail__sub">{player?.nickname}</p>
              </div>
            </div>
            <dl className="detail__stats">
              <div><dt>Puesto de grupo</dt><dd>{node.seed}º</dd></div>
              <div><dt>Puntos</dt><dd>{r.points}</dd></div>
              <div><dt>Victorias</dt><dd>{r.wins} de {r.played}</dd></div>
              <div><dt>Acierto</dt><dd>{formatPercent(r.winRate)}</dd></div>
            </dl>
            <FormDots form={r.form} />
            <Link className="btn btn--ghost btn--s" to={`/combates?jugador=${node.playerId}&torneo=${tournament.id}`}>
              Ver sus combates
            </Link>
          </div>
        );
      }
      case 'match': {
        const m = node.match;
        return (
          <div className="detail">
            <p className="detail__kicker">{node.label}, {formatDate(m.playedAt)}</p>
            <p className="detail__title detail__vs">
              {name(m.playerAId)} <Score match={m} size="m" /> {name(m.playerBId)}
            </p>
            {m.notes && <p className="detail__text">{m.notes}</p>}
            <div className="detail__teams">
              <TeamList label={name(m.playerAId)} team={m.teamA} />
              <TeamList label={name(m.playerBId)} team={m.teamB} />
            </div>
            <Link className="btn btn--ghost btn--s" to={`/combates?torneo=${m.tournamentId}&q=${encodeURIComponent(m.round)}`}>
              Ver en el historial
            </Link>
          </div>
        );
      }
      case 'pending':
        return (
          <div className="detail">
            <p className="detail__kicker">{node.label}</p>
            <p className="detail__title">
              {node.playerIds.length === 2 ? `${name(node.playerIds[0])} contra ${name(node.playerIds[1])}` : 'Por decidir'}
            </p>
            <p className="detail__text">{node.date ? `Se juega el ${formatWeekday(node.date)}.` : 'Todavía sin fecha.'}</p>
          </div>
        );
      case 'matchday': {
        const top = node.table;
        const incomplete = !node.carry && node.played < node.expected;
        return (
          <div className="detail">
            <p className="detail__kicker">
              {node.carry ? `${node.label}, en resumen` : node.label}
              {incomplete ? `: ${node.played} de ${node.expected} combates` : `: ${node.played} combates`}
            </p>
            <p className="detail__title">Así quedó la tabla</p>
            <ol className="detail__table">
              {top.map((r) => (
                <li key={r.playerId}>
                  <span className="detail__table-rank">{r.rank}</span>
                  <span className="detail__table-name">{name(r.playerId)}</span>
                  <span className="detail__table-pts">{r.points}<span className="sr-only"> puntos</span></span>
                  <span className="detail__table-dif">{signed(r.diff)}<span className="sr-only"> de diferencia</span></span>
                </li>
              ))}
            </ol>
            {node.carry && <p className="detail__text">De estas jornadas solo hay el resumen de la tabla, no los combates uno a uno.</p>}
            <Link className="btn btn--ghost btn--s" to={`/clasificacion?torneo=${tournament.id}&jornada=${node.upTo}`}>
              Ver la clasificación completa
            </Link>
          </div>
        );
      }
      case 'next':
        return (
          <div className="detail">
            <p className="detail__kicker">Lo siguiente</p>
            <p className="detail__title">Jornada {node.matchday}</p>
            <p className="detail__text">
              {node.date ? `Se juega el ${formatWeekday(node.date)}.` : 'Todavía sin fecha.'} Todos contra todos:{' '}
              {node.expected} combates.
            </p>
            {isMember && (
              <Link className="btn btn--primary btn--s" to="/jornada">Apuntar la jornada</Link>
            )}
          </div>
        );
      case 'champion':
        return (
          <div className="detail">
            <p className="detail__kicker">Campeón de la {node.tournament.name}</p>
            {node.playerId ? (
              <>
                <div className="detail__head">
                  <Avatar player={playersById.get(node.playerId)} size="l" />
                  <p className="detail__title">{name(node.playerId)}</p>
                </div>
                <p className="detail__text">{playersById.get(node.playerId)?.motto}</p>
              </>
            ) : (
              <p className="detail__text">
                {node.tournament.knockout
                  ? 'El título se decide en la final. Hasta entonces, todo es posible.'
                  : 'Gana quien más partidas sume cuando se cierre la liga. Hasta entonces, todo es posible.'}
              </p>
            )}
          </div>
        );
      case 'hub':
        return (
          <div className="detail">
            <p className="detail__kicker">{node.tournament.name}</p>
            <p className="detail__title">{node.tournament.format}</p>
            <p className="detail__text">{node.tournament.description}</p>
          </div>
        );
      case 'rule':
        return (
          <div className="detail">
            <p className="detail__kicker">Regla de la {tournament.name}</p>
            <p className="detail__title">{node.rule.label}</p>
            <p className="detail__text">{node.rule.detail}</p>
          </div>
        );
      case 'edition': {
        const t = node.tournament;
        return (
          <div className="detail">
            <p className="detail__kicker">Edición {t.edition}, {t.season}</p>
            <p className="detail__title">{t.name}</p>
            <p className="detail__text">{t.description}</p>
            <p className="detail__text">
              {t.winnerId ? <>Campeón: <strong>{name(t.winnerId)}</strong></> : 'En juego'}
            </p>
            <Link className="btn btn--ghost btn--s" to={`/torneos/${t.id}`}>Abrir la edición</Link>
          </div>
        );
      }
    }
  }
}

export function TeamList({ label, team }: { label: string; team: string[] }) {
  return (
    <div className="team">
      <p className="team__label">Equipo de {label}</p>
      <ul className="team__list">
        {team.map((mon) => (
          <li key={mon} className="mon-chip">{mon}</li>
        ))}
      </ul>
    </div>
  );
}
