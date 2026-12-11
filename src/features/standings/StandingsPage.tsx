import { ofTournament } from '../../lib/format';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { PageHeader } from '../../components/layout/PageHeader';
import { Avatar } from '../../components/ui/Avatar';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/States';
import { LEAGUE } from '../../config/league';
import { useLeague } from '../../data/LeagueProvider';
import { computeHistory, lastMatchday, tournamentStandings, type StandingRow } from '../../data/standings';
import type { Match, Tournament } from '../../data/types';
import { useParamsUpdater } from '../../lib/useParamsUpdater';
import { useToast } from '../../components/ui/Toast';
import { EvolutionChart } from './EvolutionChart';
import { matchdaySummary, shareOrDownload, standingsImage } from './share';
import { HeadToHead } from './HeadToHead';
import { HistoryTable, LeagueTable, LegendNote } from './LeagueTable';

const leadFor = (t: Tournament | null) =>
  !t
    ? 'Cada torneo puntúa a su manera, así que el histórico ordena por títulos y después por porcentaje de partidas ganadas.'
    : t.scoring === 'partidas'
      ? `Cada partida ganada es un punto. A igualdad de puntos decide la diferencia y después el cara a cara.`
      : `${LEAGUE.pointsPerWin} puntos por victoria. A igualdad de puntos decide la diferencia de partidas y después el cara a cara.`;

export default function StandingsPage() {
  const { tournaments, currentTournament, ready, error } = useLeague();
  const [params] = useSearchParams();
  const updateParams = useParamsUpdater();
  const defaultScope = currentTournament?.id ?? 'historico';
  const scope = params.get('torneo') ?? defaultScope;
  const tournament = tournaments.find((t) => t.id === scope) ?? null;

  const set = (key: string, value: string | null, fallback: string | null) =>
    updateParams((p) => {
      if (value == null || value === fallback) p.delete(key);
      else p.set(key, value);
      if (key === 'torneo') p.delete('jornada');
    });

  const loading = !ready.matches || !ready.players || !ready.tournaments;

  return (
    <>
      <PageHeader title="Clasificación" lead={leadFor(tournament)} biome="snow" seed={71} />
      <section className="container section-pad standings">
        <div className="toolbar">
          <label className="field field--inline">
            <span className="field__label">Torneo</span>
            <select className="field__control" value={scope} onChange={(e) => set('torneo', e.target.value, defaultScope)}>
              {tournaments.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.season})</option>)}
              <option value="historico">Histórico de todas las ediciones</option>
            </select>
          </label>
        </div>

        {error ? (
          <ErrorState error={error} onRetry={() => location.reload()} />
        ) : loading ? (
          <div className="panel table-skeleton"><Skeleton lines={7} /></div>
        ) : tournament ? (
          <TournamentStandings key={tournament.id} t={tournament} onMatchday={(d) => set('jornada', d == null ? null : String(d), null)} />
        ) : (
          <History />
        )}
      </section>
    </>
  );
}

function History() {
  const { tournaments, matches, players } = useLeague();
  const rows = computeHistory(tournaments, matches, players);
  if (!rows.length) return <EmptyState title="Aún no hay nada en el histórico">Aparece en cuanto se juegue el primer combate.</EmptyState>;
  return (
    <div className="panel table-panel">
      <HistoryTable rows={rows} />
      <p className="lt-legend">
        <span><b>TOR</b> torneos jugados</span>
        <span><b>G-P</b> partidas ganadas y perdidas</span>
        <span><b>%</b> partidas ganadas</span>
      </p>
    </div>
  );
}

function TournamentStandings({ t, onMatchday }: { t: Tournament; onMatchday: (d: number | null) => void }) {
  const { matches, players, playersById } = useLeague();
  const [params] = useSearchParams();
  const own = useMemo(() => matches.filter((m) => m.tournamentId === t.id), [matches, t.id]);
  const last = lastMatchday(own.filter((m) => m.stage === 'grupo')) ?? t.carryOver?.matchdays ?? null;
  const first = t.carryOver?.matchdays || 1;
  const asked = Number(params.get('jornada'));
  const day = last != null && asked >= first && asked < last ? asked : last;

  const rows = useMemo(() => tournamentStandings(t, matches, players, day ?? undefined), [t, matches, players, day]);
  const days: number[] = [];
  if (last != null) for (let d = first; d <= last; d++) days.push(d);

  if (!rows.length || rows.every((r) => r.matchdays === 0 && r.played === 0)) {
    return (
      <EmptyState title="Este torneo aún no ha empezado" action={<Link to="/jornada" className="btn btn--ghost">Apuntar la primera jornada</Link>}>
        La tabla aparece en cuanto se registre la primera jornada.
      </EmptyState>
    );
  }

  const leader = rows[0];
  const leaderGap = rows[1] ? leader.points - rows[1].points : 0;
  const registered = own.filter((m) => m.stage === 'grupo' && (day == null || (m.matchday ?? 0) <= day));

  return (
    <div className="standings__body">
      <div className="standings__head">
        <h2 className="standings__title">
          {day != null ? `Tabla tras la jornada ${day}` : 'Tabla'}
        </h2>
        {days.length > 1 && (
          <label className="field field--inline">
            <span className="field__label">Ver tras la jornada</span>
            <select className="field__control" value={day ?? ''} onChange={(e) => onMatchday(Number(e.target.value) === last ? null : Number(e.target.value))}>
              {days.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </label>
        )}
      </div>

      <Leader row={leader} gap={leaderGap} name={playersById.get(leader.playerId)?.name ?? '?'} t={t} />
      <ShareBar t={t} day={day} rows={rows} dayMatches={own.filter((m) => m.stage === 'grupo' && m.matchday === day)} />

      <div className="panel table-panel">
        <LeagueTable rows={rows} scoring={t.scoring} tournament={t} caption={`Clasificación ${ofTournament(t.name)}${day ? ` tras la jornada ${day}` : ''}`} />
        <LegendNote scoring={t.scoring} carryLabel={t.carryOver?.label} />
      </div>

      {t.winnerId && (
        <p className="muted standings-note">
          Campeón de la {t.name}: <strong>{playersById.get(t.winnerId)?.name}</strong>.
          {t.knockout && ' La tabla es la de la liguilla; el título lo decidió la final.'}
        </p>
      )}

      <section className="standings__block" aria-labelledby="evo-title">
        <h2 id="evo-title" className="standings__subtitle">Cómo ha ido cambiando</h2>
        <EvolutionChart tournament={t} matches={matches} />
      </section>

      <section className="standings__block" aria-labelledby="h2h-title">
        <h2 id="h2h-title" className="standings__subtitle">Cara a cara</h2>
        <p className="muted">
          Partidas ganadas por cada entrenador (fila) a cada rival (columna)
          {t.carryOver ? `, desde la jornada ${t.carryOver.matchdays + 1}. ${t.carryOver.label} no tiene este detalle.` : '.'}
        </p>
        {registered.length ? (
          <HeadToHead playerIds={rows.map((r) => r.playerId)} matches={registered} />
        ) : (
          <p className="muted evo-empty">Se rellena con los combates que se registren a partir de ahora.</p>
        )}
      </section>
    </div>
  );
}

/** Una frase con lo importante, para quien solo mira de pasada. */
function Leader({ row, gap, name, t }: { row: StandingRow; gap: number; name: string; t: Tournament }) {
  const { playersById } = useLeague();
  const p = playersById.get(row.playerId);
  return (
    <p className="standings__leader">
      <Avatar player={p} size="m" />
      <span>
        <strong>{name}</strong>{' '}
        {t.status === 'finished' ? 'acabó primero' : gap > 0 ? 'va primero' : 'comparte el primer puesto'} con {row.points}{' '}
        {row.points === 1 ? 'punto' : 'puntos'}
        {gap > 0 && `, ${gap} más que el segundo`}.
      </span>
    </p>
  );
}

/** Para llevar la tabla al grupo: imagen lista para compartir y resumen en texto. */
function ShareBar({ t, day, rows, dayMatches }: { t: Tournament; day: number | null; rows: StandingRow[]; dayMatches: Match[] }) {
  const { playersById } = useLeague();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const shareImage = async () => {
    setBusy(true);
    try {
      const blob = await standingsImage(t, day, rows, playersById);
      const slug = `${t.id}${day ? `-jornada-${day}` : ''}.png`;
      const how = await shareOrDownload(blob, slug, `${t.name}${day ? `, jornada ${day}` : ''}`);
      if (how === 'downloaded') toast('Imagen descargada');
    } catch (e) {
      toast(`No se ha podido crear la imagen: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    const text = matchdaySummary(t, day, rows, dayMatches, playersById);
    try {
      await navigator.clipboard.writeText(text);
      toast('Resumen copiado: pégalo en el grupo');
    } catch {
      toast('No se ha podido copiar. Prueba desde otro navegador.');
    }
  };

  return (
    <div className="share-bar">
      <button type="button" className="btn btn--primary btn--s" onClick={shareImage} disabled={busy}>
        {busy ? 'Preparando…' : 'Compartir la tabla como imagen'}
      </button>
      <button type="button" className="btn btn--ghost btn--s" onClick={copy}>
        Copiar resumen para el grupo
      </button>
    </div>
  );
}
