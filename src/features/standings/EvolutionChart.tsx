import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { useLeague } from '../../data/LeagueProvider';
import { lastMatchday, tournamentStandings } from '../../data/standings';
import type { Match, Tournament } from '../../data/types';

const H = 260;
const M = { top: 14, right: 92, bottom: 30, left: 34 };
const LABEL_GAP = 15;

function niceMax(v: number) {
  if (v <= 10) return 10;
  const step = v <= 50 ? 10 : v <= 120 ? 20 : 50;
  return Math.ceil(v / step) * step;
}

/** Ancho real del contenedor, para que el texto del SVG no se escale con el gráfico. */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(640);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

/**
 * Puntos acumulados jornada a jornada. Una línea por entrenador en su color, con el
 * nombre al final cuando cabe, leyenda siempre y una tabla con los mismos datos.
 * Pasar el dedo o el ratón muestra la jornada entera.
 */
export function EvolutionChart({ tournament: t, matches }: { tournament: Tournament; matches: Match[] }) {
  const { players, playersById } = useLeague();
  const [box, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);

  const data = useMemo(() => {
    const own = matches.filter((m) => m.tournamentId === t.id && m.stage === 'grupo');
    const last = lastMatchday(own) ?? t.carryOver?.matchdays ?? 0;
    const first = t.carryOver?.matchdays || 1;
    const days: number[] = [];
    for (let d = first; d <= last; d++) days.push(d);
    const tables = days.map((d) => tournamentStandings(t, matches, players, d));
    const final = tables.at(-1) ?? [];
    const series = final.map((row) => ({
      playerId: row.playerId,
      points: tables.map((tb) => tb.find((r) => r.playerId === row.playerId)?.points ?? 0),
    }));
    return { days, series, tables };
  }, [t, matches, players]);

  if (data.days.length < 2) {
    return (
      <p className="muted evo-empty">
        La evolución aparece en cuanto se registre la jornada {(data.days.at(-1) ?? 0) + 1}: hasta entonces solo hay un punto por entrenador.
      </p>
    );
  }

  const plotW = Math.max(120, width - M.left - M.right);
  const plotH = H - M.top - M.bottom;
  const max = niceMax(Math.max(...data.series.flatMap((s) => s.points)));
  const x = (i: number) => M.left + (data.days.length === 1 ? plotW / 2 : (i / (data.days.length - 1)) * plotW);
  const y = (v: number) => M.top + plotH - (v / max) * plotH;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(max * f));

  // Etiquetas al final de cada línea, de arriba abajo; la que chocaría con la anterior se omite
  // (la leyenda y el tooltip ya identifican esa línea).
  const ends = data.series
    .map((s) => ({ ...s, y: y(s.points.at(-1)!) }))
    .sort((a, b) => a.y - b.y);
  let lastY = -Infinity;
  const labeled = new Set<string>();
  for (const e of ends) {
    if (e.y - lastY >= LABEL_GAP) {
      labeled.add(e.playerId);
      lastY = e.y;
    }
  }

  const onMove = (e: PointerEvent<SVGRectElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const rel = (e.clientX - rect.left) / rect.width;
    setHover(Math.round(rel * (data.days.length - 1)));
  };

  const hoverTable = hover != null ? data.tables[hover] : null;
  const tipLeft = hover != null ? x(hover) : 0;

  return (
    <figure className="evo">
      <ul className="evo__legend" aria-label="Leyenda">
        {data.series.map((s) => {
          const p = playersById.get(s.playerId);
          return (
            <li key={s.playerId}>
              <span className="evo__key" style={{ background: p?.color }} aria-hidden="true" />
              {p?.name}
            </li>
          );
        })}
      </ul>
      <div className="evo__plot" ref={box}>
        <svg width={width} height={H} role="img" aria-label={`Puntos acumulados por jornada, de la ${data.days[0]} a la ${data.days.at(-1)}. Los datos están en la tabla de debajo.`}>
          {ticks.map((v) => (
            <g key={v}>
              <line className="evo__grid" x1={M.left} x2={M.left + plotW} y1={y(v)} y2={y(v)} />
              <text className="evo__tick" x={M.left - 8} y={y(v)} dy="0.32em" textAnchor="end">{v}</text>
            </g>
          ))}
          {data.days.map((d, i) => (
            <text key={d} className="evo__tick" x={x(i)} y={H - 8} textAnchor="middle">J{d}</text>
          ))}
          {hover != null && <line className="evo__cross" x1={x(hover)} x2={x(hover)} y1={M.top} y2={M.top + plotH} />}
          {data.series.map((s) => {
            const color = playersById.get(s.playerId)?.color ?? '#888';
            const d = s.points.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join(' ');
            const lx = x(s.points.length - 1);
            const ly = y(s.points.at(-1)!);
            return (
              <g key={s.playerId}>
                <path d={d} className="evo__line" stroke={color} />
                {hover != null && <circle cx={x(hover)} cy={y(s.points[hover])} r={4} fill={color} className="evo__dot" />}
                <circle cx={lx} cy={ly} r={4} fill={color} className="evo__dot" />
                {labeled.has(s.playerId) && (
                  <text className="evo__label" x={lx + 10} y={ly} dy="0.32em">
                    {playersById.get(s.playerId)?.name} {s.points.at(-1)}
                  </text>
                )}
              </g>
            );
          })}
          <rect
            className="evo__hit"
            x={M.left - 10}
            y={0}
            width={plotW + 20}
            height={H}
            onPointerMove={onMove}
            onPointerDown={onMove}
            onPointerLeave={() => setHover(null)}
          />
        </svg>
        {hoverTable && (
          <div
            className={`evo__tip${tipLeft > width / 2 ? ' is-left' : ''}`}
            style={{ left: tipLeft }}
            aria-hidden="true"
          >
            <p className="evo__tip-title">Tras la jornada {data.days[hover!]}</p>
            {hoverTable.map((r) => (
              <p key={r.playerId} className="evo__tip-row">
                <span className="evo__key" style={{ background: playersById.get(r.playerId)?.color }} />
                <span>{playersById.get(r.playerId)?.name}</span>
                <b>{r.points}</b>
              </p>
            ))}
          </div>
        )}
      </div>
      <details className="evo__table">
        <summary>Ver los puntos como tabla</summary>
        {/* Una fila por jornada y una columna por entrenador: cabe en el móvil por muchas jornadas que haya. */}
        <table>
          <caption className="sr-only">Puntos acumulados por jornada</caption>
          <thead>
            <tr>
              <th scope="col">Jornada</th>
              {data.series.map((s) => <th key={s.playerId} scope="col">{playersById.get(s.playerId)?.name}</th>)}
            </tr>
          </thead>
          <tbody>
            {data.days.map((d, i) => (
              <tr key={d}>
                <th scope="row">J{d}</th>
                {data.series.map((s) => <td key={s.playerId}>{s.points[i]}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
