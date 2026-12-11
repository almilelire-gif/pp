import { Link } from 'react-router';
import { Avatar } from '../../components/ui/Avatar';
import { Medal } from '../../components/ui/Medal';
import { hasMedal, medalFor } from '../../components/pixel/medals';
import { FormDots } from '../../components/ui/Score';
import { useLeague } from '../../data/LeagueProvider';
import type { HistoryRow, StandingRow } from '../../data/standings';
import type { Scoring, Tournament } from '../../data/types';
import { formatPercent } from '../../lib/format';

const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

export function Movement({ row }: { row: StandingRow }) {
  if (row.previousRank == null) return null;
  const delta = row.previousRank - row.rank;
  if (delta === 0) return <span className="move move--same" role="img" aria-label="Sin cambios">=</span>;
  return (
    <span className={`move move--${delta > 0 ? 'up' : 'down'}`} role="img" aria-label={delta > 0 ? `Sube ${delta}` : `Baja ${-delta}`}>
      <span aria-hidden="true">{delta > 0 ? '▲' : '▼'}{Math.abs(delta)}</span>
    </span>
  );
}

/**
 * La tabla de un torneo con las columnas de siempre de la pandilla: JR, PTS, PC y DIF.
 * Cabe en un móvil sin scroll horizontal: en pantallas estrechas solo se esconde la forma.
 */
export function LeagueTable({ rows, scoring, caption, tournament }: { rows: StandingRow[]; scoring: Scoring; caption: string; tournament?: Tournament }) {
  // Con el torneo terminado, quien lo ha ganado luce la medalla junto a su nombre.
  const champion = tournament && hasMedal(tournament) ? tournament.winnerId : null;
  const { playersById } = useLeague();
  const showForm = rows.some((r) => r.form.length > 0);
  return (
    <table className="league-table">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr>
          <th scope="col" className="lt-rank"><abbr title="Posición">Pos</abbr></th>
          <th scope="col" className="lt-player">Entrenador</th>
          <th scope="col" className="lt-num"><abbr title="Jornadas jugadas">JR</abbr></th>
          {scoring === 'victorias' && <th scope="col" className="lt-num lt-wd"><abbr title="Victorias y derrotas">V-D</abbr></th>}
          <th scope="col" className="lt-num lt-pts"><abbr title="Puntos">PTS</abbr></th>
          <th scope="col" className="lt-num"><abbr title={scoring === 'partidas' ? 'Partidas en contra' : 'Partidas perdidas'}>PC</abbr></th>
          <th scope="col" className="lt-num"><abbr title="Diferencia">DIF</abbr></th>
          {showForm && <th scope="col" className="lt-form">Forma</th>}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => {
          const p = playersById.get(r.playerId);
          return (
            <tr key={r.playerId} className={`lt-row${r.rank <= 3 ? ` lt-row--top${r.rank}` : ''}`} style={{ viewTransitionName: `st-${r.playerId}` }}>
              <td className="lt-rank">
                <span className="rank">{r.rank}</span>
                <Movement row={r} />
              </td>
              <th scope="row" className="lt-player">
                <Link to={`/entrenadores/${r.playerId}`} className="player-cell">
                  <Avatar player={p} size="s" />
                  <span className="cell-main">{p?.name ?? '?'}</span>
                  {champion === r.playerId && <Medal tournament={tournament!} size="s" label={medalFor(tournament!).name} />}
                </Link>
              </th>
              <td className="lt-num">{r.matchdays}</td>
              {scoring === 'victorias' && <td className="lt-num lt-wd">{r.wins}-{r.losses}</td>}
              <td className="lt-num lt-pts"><span className="pts">{r.points}</span></td>
              <td className="lt-num">{r.gamesAgainst}</td>
              <td className={`lt-num lt-dif${r.diff > 0 ? ' is-pos' : r.diff < 0 ? ' is-neg' : ''}`}>{signed(r.diff)}</td>
              {showForm && <td className="lt-form"><FormDots form={r.form} /></td>}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function LegendNote({ scoring, carryLabel }: { scoring: Scoring; carryLabel?: string | null }) {
  return (
    <p className="lt-legend">
      <span><b>JR</b> jornadas</span>
      <span><b>PTS</b> {scoring === 'partidas' ? 'partidas ganadas' : 'puntos'}</span>
      <span><b>PC</b> partidas en contra</span>
      <span><b>DIF</b> diferencia</span>
      {carryLabel && <span>Incluye {carryLabel.toLowerCase()}</span>}
    </p>
  );
}

/** Histórico de todas las ediciones: títulos primero, después el porcentaje de partidas ganadas. */
export function HistoryTable({ rows }: { rows: HistoryRow[] }) {
  const { playersById } = useLeague();
  return (
    <table className="league-table league-table--history">
      <caption className="sr-only">Histórico de la liga, ordenado por títulos y porcentaje de partidas ganadas</caption>
      <thead>
        <tr>
          <th scope="col" className="lt-rank"><abbr title="Posición">Pos</abbr></th>
          <th scope="col" className="lt-player">Entrenador</th>
          <th scope="col" className="lt-num"><abbr title="Torneos jugados">TOR</abbr></th>
          <th scope="col" className="lt-num lt-pts">Títulos</th>
          <th scope="col" className="lt-num lt-wide"><abbr title="Partidas ganadas y perdidas">G-P</abbr></th>
          <th scope="col" className="lt-num">%</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => {
          const p = playersById.get(r.playerId);
          return (
            <tr key={r.playerId} className={`lt-row${r.rank <= 3 ? ` lt-row--top${r.rank}` : ''}`} style={{ viewTransitionName: `st-${r.playerId}` }}>
              <td className="lt-rank"><span className="rank">{r.rank}</span></td>
              <th scope="row" className="lt-player">
                <Link to={`/entrenadores/${r.playerId}`} className="player-cell">
                  <Avatar player={p} size="s" />
                  <span className="cell-main">{p?.name ?? '?'}</span>
                </Link>
              </th>
              <td className="lt-num">{r.tournaments}</td>
              <td className="lt-num lt-pts"><span className="pts">{r.titles}</span></td>
              <td className="lt-num lt-wide">{r.gamesFor}-{r.gamesAgainst}</td>
              <td className="lt-num">{formatPercent(r.winRate)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
