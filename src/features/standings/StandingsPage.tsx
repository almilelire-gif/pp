import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router';
import { PageHeader } from '../../components/layout/PageHeader';
import { Avatar } from '../../components/ui/Avatar';
import { FormDots } from '../../components/ui/Score';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/States';
import { Tabs } from '../../components/ui/Tabs';
import { LEAGUE } from '../../config/league';
import { useLeague } from '../../data/LeagueProvider';
import { computeStandings, tournamentStandings, type StandingRow } from '../../data/standings';
import { formatPercent } from '../../lib/format';
import { useParamsUpdater } from '../../lib/useParamsUpdater';

type Phase = 'todo' | 'grupo' | 'eliminatoria';

export default function StandingsPage() {
  const { matches, players, tournaments, playersById, ready, error } = useLeague();
  const [params] = useSearchParams();
  const updateParams = useParamsUpdater();
  const scope = params.get('torneo') ?? 'historico';
  const phase = (params.get('fase') as Phase) ?? 'todo';
  const tournament = tournaments.find((t) => t.id === scope) ?? null;

  const set = (key: string, value: string, fallback: string) =>
    updateParams((p) => {
      if (value === fallback) p.delete(key);
      else p.set(key, value);
    });

  const rows = useMemo(() => {
    // La tabla oficial de un torneo usa su propio sistema de puntos y el arrastre de jornadas previas.
    if (tournament && (phase === 'grupo' || (phase === 'todo' && !tournament.knockout))) {
      return tournamentStandings(tournament, matches, players);
    }
    const scoped = matches
      .filter((m) => !tournament || m.tournamentId === tournament.id)
      .filter((m) => phase === 'todo' || m.stage === phase);
    return computeStandings(scoped, players);
  }, [matches, players, tournament, phase]);

  const titles = useMemo(() => {
    const map = new Map<string, number>();
    tournaments.forEach((t) => t.winnerId && map.set(t.winnerId, (map.get(t.winnerId) ?? 0) + 1));
    return map;
  }, [tournaments]);

  const loading = !ready.matches || !ready.players || !ready.tournaments;

  return (
    <>
      <PageHeader
        title="Clasificación"
        lead={`${LEAGUE.pointsPerWin} puntos por victoria. Si hay empate a puntos, decide la diferencia de partidas y después el número de victorias.`}
        biome="snow"
        seed={71}
      />
      <section className="container section-pad">
        <div className="toolbar">
          <label className="field field--inline">
            <span className="field__label">Ámbito</span>
            <select className="field__control" value={scope} onChange={(e) => set('torneo', e.target.value, 'historico')}>
              <option value="historico">Histórico de todas las ediciones</option>
              {tournaments.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.season})</option>)}
            </select>
          </label>
          <Tabs
            label="Fase"
            size="s"
            value={phase}
            onChange={(v) => set('fase', v, 'todo')}
            items={[{ value: 'todo', label: 'Todo' }, { value: 'grupo', label: 'Liguilla' }, { value: 'eliminatoria', label: 'Eliminatoria' }]}
            panelId="standings"
          />
        </div>

        <div id="standings">
          {error ? (
            <ErrorState error={error} onRetry={() => location.reload()} />
          ) : loading ? (
            <div className="panel table-skeleton"><Skeleton lines={7} /></div>
          ) : rows.length === 0 ? (
            <EmptyState title="Aún no hay combates en este ámbito" action={<Link to="/combates" className="btn btn--ghost">Ver todos los combates</Link>}>
              La clasificación aparece en cuanto se registre el primer combate.
            </EmptyState>
          ) : (
            <>
              <Podium rows={rows.slice(0, 3)} />
              <div className="panel table-panel">
                <StandingsTable rows={rows} titles={scope === 'historico' ? titles : null} />
              </div>
              {tournament?.winnerId && (
                <p className="muted standings-note">
                  Campeón de la {tournament.name}: <strong>{playersById.get(tournament.winnerId)?.name}</strong>. La clasificación cuenta todos los combates; el título lo decide la final.
                </p>
              )}
            </>
          )}
        </div>
      </section>
    </>
  );
}

function Podium({ rows }: { rows: StandingRow[] }) {
  const { playersById } = useLeague();
  // Orden visual clásico: 2º, 1º, 3º.
  const order = [rows[1], rows[0], rows[2]].filter(Boolean);
  return (
    <ol className="podium" aria-label="Podio">
      {order.map((r) => {
        const p = playersById.get(r.playerId);
        return (
          <li key={r.playerId} className={`podium__step podium__step--${r.rank}`} style={{ viewTransitionName: `podium-${r.rank}` }}>
            <Avatar player={p} size="l" />
            <span className="podium__name">{p?.name}</span>
            <span className="podium__pts">{r.points} pts</span>
            <span className="podium__block" aria-hidden="true">{r.rank}</span>
            <span className="sr-only">Puesto {r.rank}</span>
          </li>
        );
      })}
    </ol>
  );
}

function Movement({ row }: { row: StandingRow }) {
  if (row.previousRank == null) return <span className="move move--new" title="Nuevo en la tabla">nuevo</span>;
  const delta = row.previousRank - row.rank;
  if (delta === 0) return <span className="move move--same" aria-label="Sin cambios">=</span>;
  return (
    <span className={`move move--${delta > 0 ? 'up' : 'down'}`} aria-label={delta > 0 ? `Sube ${delta}` : `Baja ${-delta}`}>
      {delta > 0 ? '▲' : '▼'}
      {Math.abs(delta)}
    </span>
  );
}

function StandingsTable({ rows, titles }: { rows: StandingRow[]; titles: Map<string, number> | null }) {
  const { playersById } = useLeague();
  return (
    <table className="data-table standings-table" role="table">
      <caption className="sr-only">Clasificación ordenada por puntos</caption>
      <thead role="rowgroup">
        <tr role="row">
          <th role="columnheader" scope="col" className="col-rank">Pos.</th>
          <th role="columnheader" scope="col" className="col-player">Entrenador</th>
          <th role="columnheader" scope="col" className="col-num"><abbr title="Combates jugados">PJ</abbr></th>
          <th role="columnheader" scope="col" className="col-num"><abbr title="Victorias">V</abbr></th>
          <th role="columnheader" scope="col" className="col-num"><abbr title="Derrotas">D</abbr></th>
          <th role="columnheader" scope="col" className="col-num"><abbr title="Diferencia de partidas">Dif.</abbr></th>
          <th role="columnheader" scope="col" className="col-rate">Victorias</th>
          <th role="columnheader" scope="col" className="col-form">Forma</th>
          {titles && <th role="columnheader" scope="col" className="col-num">Títulos</th>}
          <th role="columnheader" scope="col" className="col-pts">Pts.</th>
        </tr>
      </thead>
      <tbody role="rowgroup">
        {rows.map((r) => {
          const p = playersById.get(r.playerId);
          return (
            <tr key={r.playerId} role="row" className={`standing-row standing-row--${r.rank <= 3 ? `top${r.rank}` : 'rest'}`} style={{ viewTransitionName: `st-${r.playerId}` }}>
              <td role="cell" className="col-rank">
                <span className="rank">{r.rank}</span>
                <Movement row={r} />
              </td>
              <td role="cell" className="col-player">
                <Link to={`/combates?jugador=${r.playerId}`} className="player-cell">
                  <Avatar player={p} size="m" />
                  <span>
                    <span className="cell-main">{p?.name}</span>
                    <span className="cell-sub">{p?.nickname}</span>
                  </span>
                </Link>
              </td>
              <td role="cell" className="col-num" data-label="PJ">{r.played}</td>
              <td role="cell" className="col-num" data-label="V">{r.wins}</td>
              <td role="cell" className="col-num" data-label="D">{r.losses}</td>
              <td role="cell" className="col-num" data-label="Dif.">{r.diff > 0 ? `+${r.diff}` : r.diff}</td>
              <td role="cell" className="col-rate" data-label="Victorias">
                <span className="rate">
                  <span className="rate__bar" aria-hidden="true"><span style={{ width: formatPercent(r.winRate) }} /></span>
                  {formatPercent(r.winRate)}
                </span>
              </td>
              <td role="cell" className="col-form" data-label="Forma">
                <FormDots form={r.form} />
                {r.streak && r.streak.count >= 3 && (
                  <span className={`streak streak--${r.streak.type === 'V' ? 'win' : 'loss'}`}>
                    {r.streak.count} {r.streak.type === 'V' ? 'victorias' : 'derrotas'} seguidas
                  </span>
                )}
              </td>
              {titles && <td role="cell" className="col-num" data-label="Títulos">{titles.get(r.playerId) ?? 0}</td>}
              <td role="cell" className="col-pts">
                <span className="pts">{r.points}</span>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
