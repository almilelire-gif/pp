import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { PageHeader } from '../../components/layout/PageHeader';
import { Dialog } from '../../components/ui/Dialog';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/States';
import { useLeague } from '../../data/LeagueProvider';
import { useToast } from '../../components/ui/Toast';
import {
  DEFAULT_FILTERS,
  filterMatches,
  filtersFromParams,
  filtersToParams,
  type MatchFilters,
  type ResultFilter,
  type SortKey,
} from '../../data/matchFilters';
import type { Match } from '../../data/types';
import { formatPercent } from '../../lib/format';
import { withViewTransition } from '../../motion/viewTransition';
import { MatchDetail } from './MatchDetail';
import { MatchForm } from './MatchForm';
import { MatchTable } from './MatchTable';

const PAGE = 25;

const RESULT_OPTIONS: { value: ResultFilter; label: string; needsPlayer?: boolean }[] = [
  { value: 'todos', label: 'Todos' },
  { value: 'ajustados', label: 'Ajustados' },
  { value: 'barridas', label: 'Barridas' },
  { value: 'victorias', label: 'Sus victorias', needsPlayer: true },
  { value: 'derrotas', label: 'Sus derrotas', needsPlayer: true },
];

const SORT_LABELS: Record<SortKey, { desc: string; asc: string }> = {
  fecha: { desc: 'Más recientes primero', asc: 'Más antiguos primero' },
  torneo: { desc: 'Última edición primero', asc: 'Primera edición primero' },
  ronda: { desc: 'Finales primero', asc: 'Jornadas primero' },
  margen: { desc: 'Barridas primero', asc: 'Ajustados primero' },
};

export default function MatchesPage() {
  const { matches, players, tournaments, playersById, tournamentsById, ready, error, isMember } = useLeague();
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => filtersFromParams(params), [params]);
  const [limit, setLimit] = useState(PAGE);
  const [open, setOpen] = useState<Match | null>(null);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Match | null>(null);
  const [deleting, setDeleting] = useState<Match | null>(null);
  const [busy, setBusy] = useState(false);
  const { repo } = useLeague();
  const toast = useToast();

  const remove = async () => {
    if (!deleting || !repo) return;
    setBusy(true);
    try {
      await repo.deleteMatch(deleting.id);
      toast('Combate borrado');
      setDeleting(null);
      setOpen(null);
    } catch (err) {
      toast(`No se ha podido borrar: ${(err as Error).message}`);
    } finally {
      setBusy(false);
    }
  };
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [query, setQuery] = useState(filters.q);

  // La búsqueda escribe en la URL con un pequeño retardo para no reordenar en cada tecla.
  useEffect(() => {
    if (query === filters.q) return;
    const t = setTimeout(() => apply({ q: query }, false), 220);
    return () => clearTimeout(t);
  }, [query]);
  useEffect(() => setQuery(filters.q), [filters.q]);

  // La View Transition aplica el cambio de forma asíncrona: si llegan dos cambios
  // seguidos, el segundo parte del primero (no de la URL aún sin actualizar).
  const latest = useRef(filters);
  useEffect(() => {
    latest.current = filters;
  }, [filters]);

  function apply(patch: Partial<MatchFilters>, animate = true) {
    const next = { ...latest.current, ...patch };
    // "Victorias/derrotas" solo tienen sentido con un entrenador elegido.
    if (!next.player && (next.result === 'victorias' || next.result === 'derrotas')) next.result = 'todos';
    latest.current = next;
    const run = () => {
      setParams(filtersToParams(next), { replace: true });
      setLimit(PAGE);
    };
    if (animate) withViewTransition(run);
    else run();
  }

  const onSort = (key: SortKey) => {
    const { sort, dir } = latest.current;
    apply({ sort: key, dir: sort === key ? (dir === 'asc' ? 'desc' : 'asc') : key === 'fecha' || key === 'margen' ? 'desc' : 'asc' });
  };

  const result = useMemo(() => filterMatches(matches, filters, playersById, tournamentsById), [matches, filters, playersById, tournamentsById]);
  const formats = useMemo(() => [...new Set(matches.map((m) => m.format))].sort(), [matches]);
  const visible = result.slice(0, limit);
  const activeCount = (['q', 'player', 'tournament', 'format'] as const).filter((k) => filters[k]).length + (filters.result !== 'todos' ? 1 : 0);

  const focus = filters.player ? playersById.get(filters.player) : null;
  const focusStats = useMemo(() => {
    if (!focus) return null;
    const wins = result.filter((m) => m.winnerId === focus.id).length;
    return { wins, losses: result.length - wins, rate: result.length ? wins / result.length : 0 };
  }, [focus, result]);

  const chips: { label: string; clear: Partial<MatchFilters> }[] = [
    ...(filters.q ? [{ label: `"${filters.q}"`, clear: { q: '' } }] : []),
    ...(focus ? [{ label: focus.name, clear: { player: '' } }] : []),
    ...(filters.tournament ? [{ label: tournamentsById.get(filters.tournament)?.name ?? filters.tournament, clear: { tournament: '' } }] : []),
    ...(filters.format ? [{ label: filters.format, clear: { format: '' } }] : []),
    ...(filters.result !== 'todos' ? [{ label: RESULT_OPTIONS.find((r) => r.value === filters.result)!.label, clear: { result: 'todos' as const } }] : []),
  ];

  return (
    <>
      <PageHeader title="Historial de combates" lead="Cada combate de la liga, desde la primera jornada. Busca, filtra y abre cualquiera para ver los equipos." biome="coast" seed={64}>
        {isMember && (
          <div className="page-header__actions">
            <Link to="/jornada" className="btn btn--primary">Apuntar jornada</Link>
            <button type="button" className="btn btn--glass" onClick={() => setCreating(true)}>
              Registrar un combate suelto
            </button>
          </div>
        )}
      </PageHeader>

      <section className="container section-pad">
        <div className="filters panel" role="search">
          <label className="field filters__search">
            <span className="field__label">Buscar</span>
            <input
              type="search"
              className="field__control"
              placeholder="Entrenador, Pokémon, ronda o nota"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <label className="field">
            <span className="field__label">Entrenador</span>
            <select className="field__control" value={filters.player} onChange={(e) => apply({ player: e.target.value })}>
              <option value="">Todos</option>
              {players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
          <label className="field">
            <span className="field__label">Torneo</span>
            <select className="field__control" value={filters.tournament} onChange={(e) => apply({ tournament: e.target.value })}>
              <option value="">Todos</option>
              {tournaments.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </label>
          <label className="field">
            <span className="field__label">Formato</span>
            <select className="field__control" value={filters.format} onChange={(e) => apply({ format: e.target.value })}>
              <option value="">Todos</option>
              {formats.map((f) => <option key={f} value={f}>{f}</option>)}
            </select>
          </label>
          <label className="field">
            <span className="field__label">Resultado</span>
            <select className="field__control" value={filters.result} onChange={(e) => apply({ result: e.target.value as ResultFilter })}>
              {RESULT_OPTIONS.map((r) => (
                <option key={r.value} value={r.value} disabled={r.needsPlayer && !filters.player}>{r.label}</option>
              ))}
            </select>
          </label>
          <label className="field filters__sort">
            <span className="field__label">Ordenar por</span>
            <select
              className="field__control"
              value={`${filters.sort}:${filters.dir}`}
              onChange={(e) => {
                const [sort, dir] = e.target.value.split(':') as [SortKey, 'asc' | 'desc'];
                apply({ sort, dir });
              }}
            >
              {(Object.keys(SORT_LABELS) as SortKey[]).flatMap((k) => [
                <option key={`${k}d`} value={`${k}:desc`}>{SORT_LABELS[k].desc}</option>,
                <option key={`${k}a`} value={`${k}:asc`}>{SORT_LABELS[k].asc}</option>,
              ])}
            </select>
          </label>
        </div>

        <div className="results-bar" aria-live="polite">
          <p className="results-bar__count">
            {ready.matches ? (
              <>
                <strong>{result.length}</strong> {result.length === 1 ? 'combate' : 'combates'}
                {focus && focusStats && result.length > 0 && (
                  <span className="results-bar__stats">
                    {focus.name}: {focusStats.wins} victorias, {focusStats.losses} derrotas ({formatPercent(focusStats.rate)})
                  </span>
                )}
              </>
            ) : (
              'Cargando combates…'
            )}
          </p>
          {chips.length > 0 && (
            <ul className="chips" aria-label="Filtros activos">
              {chips.map((c) => (
                <li key={c.label}>
                  <button type="button" className="chip chip--removable" onClick={() => apply(c.clear)} aria-label={`Quitar filtro ${c.label}`}>
                    {c.label}
                    <span aria-hidden="true">×</span>
                  </button>
                </li>
              ))}
              {activeCount > 1 && (
                <li>
                  <button type="button" className="link-btn" onClick={() => apply({ ...DEFAULT_FILTERS, sort: filters.sort, dir: filters.dir })}>
                    Quitar todos
                  </button>
                </li>
              )}
            </ul>
          )}
        </div>

        {error ? (
          <ErrorState error={error} onRetry={() => location.reload()} />
        ) : !ready.matches || !ready.players ? (
          <div className="panel table-skeleton"><Skeleton lines={8} /></div>
        ) : result.length === 0 ? (
          <EmptyState
            title={matches.length ? 'Ningún combate coincide con estos filtros' : 'Todavía no hay combates registrados'}
            action={
              matches.length ? (
                <button type="button" className="btn btn--ghost" onClick={() => apply(DEFAULT_FILTERS)}>Quitar filtros</button>
              ) : isMember ? (
                <button type="button" className="btn btn--primary" onClick={() => setCreating(true)}>Registrar el primero</button>
              ) : null
            }
          >
            {matches.length ? 'Prueba con otro entrenador o quita algún filtro.' : 'Cuando alguien registre un combate, aparecerá aquí.'}
          </EmptyState>
        ) : (
          <>
            <div className="panel table-panel">
              <MatchTable matches={visible} filters={filters} onSort={onSort} onOpen={setOpen} highlightId={highlightId} />
            </div>
            {result.length > visible.length && (
              <div className="load-more">
                <button type="button" className="btn btn--ghost" onClick={() => setLimit((l) => l + PAGE)}>
                  Mostrar {Math.min(PAGE, result.length - visible.length)} más
                </button>
                <span className="muted">Viendo {visible.length} de {result.length}</span>
              </div>
            )}
          </>
        )}
      </section>

      <Dialog open={!!open} onClose={() => setOpen(null)} title="Detalle del combate" variant="drawer">
        {open && (
          <MatchDetail
            match={matches.find((m) => m.id === open.id) ?? open}
            onEdit={() => setEditing(matches.find((m) => m.id === open.id) ?? open)}
            onDelete={() => setDeleting(open)}
          />
        )}
      </Dialog>

      <Dialog
        open={creating}
        onClose={() => setCreating(false)}
        title="Registrar combate"
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => setCreating(false)}>Cancelar</button>
            <button type="submit" form="match-form" className="btn btn--primary">Guardar combate</button>
          </>
        }
      >
        <MatchForm
          formId="match-form"
          onDone={(id) => {
            setCreating(false);
            setHighlightId(id);
            apply({ ...DEFAULT_FILTERS });
          }}
        />
      </Dialog>

      <Dialog
        open={!!editing}
        onClose={() => setEditing(null)}
        title="Corregir combate"
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => setEditing(null)}>Cancelar</button>
            <button type="submit" form="match-edit-form" className="btn btn--primary">Guardar cambios</button>
          </>
        }
      >
        {editing && <MatchForm key={editing.id} formId="match-edit-form" initial={editing} onDone={() => setEditing(null)} />}
      </Dialog>

      <Dialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="¿Borrar este combate?"
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => setDeleting(null)}>Cancelar</button>
            <button type="button" className="btn btn--danger" onClick={remove} disabled={busy}>
              {busy ? 'Borrando…' : 'Borrar combate'}
            </button>
          </>
        }
      >
        {deleting && (
          <p>
            {playersById.get(deleting.playerAId)?.name} {deleting.scoreA}-{deleting.scoreB} {playersById.get(deleting.playerBId)?.name}, {deleting.round.toLowerCase()}.
            La clasificación se recalcula al momento. No se puede deshacer.
          </p>
        )}
      </Dialog>
    </>
  );
}
