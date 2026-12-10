import type { Match } from '../../data/types';
import type { MatchFilters, SortKey } from '../../data/matchFilters';
import { useLeague } from '../../data/LeagueProvider';
import { formatTableDate } from '../../lib/format';
import { Avatar } from '../../components/ui/Avatar';
import { Score } from '../../components/ui/Score';

interface MatchTableProps {
  matches: Match[];
  filters: MatchFilters;
  onSort: (key: SortKey) => void;
  onOpen: (match: Match) => void;
  highlightId?: string | null;
}

const COLUMNS: { key: SortKey | null; label: string; className: string }[] = [
  { key: 'fecha', label: 'Fecha', className: 'col-date' },
  { key: 'torneo', label: 'Torneo y ronda', className: 'col-tournament' },
  { key: null, label: 'Combate', className: 'col-match' },
  { key: 'margen', label: 'Resultado', className: 'col-result' },
];

/**
 * Tabla semántica en escritorio; en móvil cada fila se reorganiza como una ficha
 * (CSS grid) sin scroll horizontal. Los roles ARIA explícitos mantienen la
 * semántica de tabla aunque cambie el `display`.
 */
export function MatchTable({ matches, filters, onSort, onOpen, highlightId }: MatchTableProps) {
  const { playersById, tournamentsById } = useLeague();
  const focusPlayer = filters.player;

  return (
    <table className="data-table match-table" role="table">
      <caption className="sr-only">Historial de combates. Pulsa en un encabezado para ordenar.</caption>
      <thead role="rowgroup">
        <tr role="row">
          {COLUMNS.map((c) => {
            const active = c.key === filters.sort;
            return (
              <th
                key={c.label}
                role="columnheader"
                scope="col"
                className={c.className}
                aria-sort={active ? (filters.dir === 'asc' ? 'ascending' : 'descending') : undefined}
              >
                {c.key ? (
                  <button type="button" className="sort-btn" onClick={() => onSort(c.key!)} data-active={active ? '' : undefined}>
                    {c.label}
                    <span className="sort-btn__arrow" data-dir={active ? filters.dir : undefined} aria-hidden="true" />
                  </button>
                ) : (
                  c.label
                )}
              </th>
            );
          })}
          <th role="columnheader" scope="col" className="col-open"><span className="sr-only">Detalle</span></th>
        </tr>
      </thead>
      <tbody role="rowgroup">
        {matches.map((m, i) => {
          const a = playersById.get(m.playerAId);
          const b = playersById.get(m.playerBId);
          const t = tournamentsById.get(m.tournamentId);
          const margin = Math.abs(m.scoreA - m.scoreB);
          const outcome = focusPlayer ? (m.winnerId === focusPlayer ? 'win' : 'loss') : null;
          return (
            <tr
              key={m.id}
              role="row"
              className={`match-row${m.id === highlightId ? ' is-new' : ''}`}
              style={{ viewTransitionName: i < 40 ? `m-${m.id}` : undefined }}
              onClick={() => onOpen(m)}
            >
              <td role="cell" className="col-date" data-label="Fecha">
                <time dateTime={m.playedAt.toISOString()}>{formatTableDate(m.playedAt)}</time>
              </td>
              <td role="cell" className="col-tournament" data-label="Torneo">
                <span className="cell-main">{t?.name ?? 'Torneo'}</span>
                <span className="cell-sub">{m.round}</span>
              </td>
              <td role="cell" className="col-match" data-label="Combate">
                <span className="versus">
                  <span className={`versus__side${m.winnerId === m.playerAId ? ' is-winner' : ''}`}>
                    <Avatar player={a} size="s" />
                    <span className="versus__name">{a?.name ?? '?'}</span>
                  </span>
                  <Score match={m} size="s" />
                  <span className={`versus__side versus__side--b${m.winnerId === m.playerBId ? ' is-winner' : ''}`}>
                    <span className="versus__name">{b?.name ?? '?'}</span>
                    <Avatar player={b} size="s" />
                  </span>
                </span>
              </td>
              <td role="cell" className="col-result" data-label="Resultado">
                {outcome ? (
                  <span className={`badge badge--${outcome}`}>{outcome === 'win' ? 'Victoria' : 'Derrota'}</span>
                ) : (
                  <span className={`badge${margin === 1 ? ' badge--close' : ''}`}>{margin === 1 ? 'Ajustado' : 'Barrida'}</span>
                )}
                <span className="cell-sub col-result__format">{m.format}</span>
              </td>
              <td role="cell" className="col-open">
                <button
                  type="button"
                  className="row-open"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpen(m);
                  }}
                  aria-label={`Ver detalle: ${a?.name} contra ${b?.name}, ${m.round}`}
                >
                  <svg viewBox="0 0 6 10" width="7" height="12" shapeRendering="crispEdges" aria-hidden="true">
                    <path d="M0 0h2v2h2v2h2v2H4v2H2v2H0V8h2V6h2V4H2V2H0z" fill="currentColor" />
                  </svg>
                </button>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
