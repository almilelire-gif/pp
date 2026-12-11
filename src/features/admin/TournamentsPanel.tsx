import { useState, type FormEvent } from 'react';
import { Dialog } from '../../components/ui/Dialog';
import { useToast } from '../../components/ui/Toast';
import { useLeague } from '../../data/LeagueProvider';
import { tournamentStandings } from '../../data/standings';
import type { Biome, Scoring, Tournament, TournamentStatus } from '../../data/types';
import { formatDate } from '../../lib/format';

const STATUS: Record<TournamentStatus, string> = { upcoming: 'Próximamente', live: 'En juego', finished: 'Terminado' };
const BIOMES: Record<Biome, string> = { meadow: 'Pradera', snow: 'Nieve', volcano: 'Volcán', coast: 'Costa' };

const slug = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const toDateInput = (d: Date | null) => (d ? new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10) : '');
const toLocalInput = (d: Date | null) => (d ? new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '');

/** Reglas por defecto de un torneo nuevo, según cómo puntúa. */
function defaultRules(scoring: Scoring, games: number, knockout: boolean): Tournament['rules'] {
  const rules: Tournament['rules'] =
    scoring === 'partidas'
      ? [
          { label: 'Jornadas', detail: 'Todos contra todos en cada jornada.' },
          { label: 'Combates', detail: `${games} partidas por combate y se juegan todas.` },
          { label: 'Puntos', detail: 'Cada partida ganada suma un punto.' },
          { label: 'Desempate', detail: 'Diferencia y, si sigue igual, el cara a cara.' },
        ]
      : [
          { label: 'Combates', detail: `Al mejor de ${games} partidas.` },
          { label: 'Puntos', detail: 'La victoria suma 3 puntos.' },
          { label: 'Desempate', detail: 'Diferencia de partidas y, si sigue igual, el cara a cara.' },
        ];
  if (knockout) rules.push({ label: 'Eliminatoria', detail: 'Los cuatro primeros juegan semifinales y final.' });
  return rules;
}

export function TournamentsPanel() {
  const { tournaments } = useLeague();
  const [editing, setEditing] = useState<Tournament | 'new' | null>(null);
  const [closing, setClosing] = useState<Tournament | null>(null);

  return (
    <>
      <div className="admin__bar">
        <button type="button" className="btn btn--primary btn--s" onClick={() => setEditing('new')}>Nuevo torneo</button>
      </div>
      <ul className="admin-list">
        {tournaments.map((t) => (
          <li key={t.id} className="admin-item admin-item--row panel">
            <span>
              <span className="admin-item__title">{t.name}</span>
              <span className="muted"> {t.season}, {STATUS[t.status].toLowerCase()}, {t.scoring === 'partidas' ? 'por partidas' : 'por victorias'}</span>
            </span>
            <span className="admin-item__buttons">
              {t.status === 'live' && (
                <button type="button" className="btn btn--ghost btn--s" onClick={() => setClosing(t)}>Cerrar torneo</button>
              )}
              <button type="button" className="btn btn--ghost btn--s" onClick={() => setEditing(t)}>Editar</button>
            </span>
          </li>
        ))}
      </ul>
      {editing && <TournamentEditor key={editing === 'new' ? 'new' : editing.id} initial={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
      {closing && <CloseTournament t={closing} onClose={() => setClosing(null)} />}
    </>
  );
}

function CloseTournament({ t, onClose }: { t: Tournament; onClose: () => void }) {
  const { repo, matches, players, playersById } = useLeague();
  const toast = useToast();
  const rows = tournamentStandings(t, matches, players);
  const [winnerId, setWinner] = useState(rows[0]?.playerId ?? '');
  const [saving, setSaving] = useState(false);

  const close = async () => {
    setSaving(true);
    try {
      await repo!.saveTournament({ ...t, status: 'finished', winnerId: winnerId || null, endDate: new Date(), nextMatchAt: null, nextMatchLabel: null });
      toast(`${t.name} cerrada${winnerId ? `: campeón ${playersById.get(winnerId)?.name}` : ''}`);
      onClose();
    } catch (e) {
      toast(`No se ha podido cerrar: ${(e as Error).message}`);
      setSaving(false);
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title={`Cerrar la ${t.name}`}
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose}>Cancelar</button>
          <button type="button" className="btn btn--primary" onClick={close} disabled={saving}>{saving ? 'Cerrando…' : 'Cerrar torneo'}</button>
        </>
      }
    >
      <p>El torneo pasa a terminado, se guarda la fecha de hoy y el campeón aparece en el palmarés. Se puede volver a abrir desde Editar.</p>
      <label className="field">
        <span className="field__label">Campeón</span>
        <select className="field__control" value={winnerId} onChange={(e) => setWinner(e.target.value)}>
          {rows.map((r) => (
            <option key={r.playerId} value={r.playerId}>
              {r.rank}º {playersById.get(r.playerId)?.name} ({r.points} pts)
            </option>
          ))}
          <option value="">Sin campeón</option>
        </select>
      </label>
    </Dialog>
  );
}

function TournamentEditor({ initial, onClose }: { initial: Tournament | null; onClose: () => void }) {
  const { repo, tournaments, players } = useLeague();
  const toast = useToast();
  const isNew = !initial;
  const [t, setT] = useState<Tournament>(
    initial ?? {
      id: '',
      edition: Math.max(0, ...tournaments.map((x) => x.edition)) + 1,
      name: '',
      season: String(new Date().getFullYear()),
      format: 'Individual, 3 partidas por combate',
      status: 'upcoming',
      startDate: new Date(),
      endDate: null,
      biome: 'meadow',
      description: '',
      rules: [],
      winnerId: null,
      nextMatchAt: null,
      nextMatchLabel: 'Jornada 1',
      scoring: 'partidas',
      gamesPerMatch: 3,
      knockout: false,
      playerIds: players.map((p) => p.id),
      carryOver: null,
    },
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = (patch: Partial<Tournament>) => setT((x) => ({ ...x, ...patch }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const name = t.name.trim();
    if (name.length < 3) return setError('Ponle un nombre de al menos 3 letras.');
    if (!Number.isInteger(t.gamesPerMatch) || t.gamesPerMatch < 1 || t.gamesPerMatch > 9) return setError('Las partidas por combate van de 1 a 9.');
    if (t.playerIds.length < 2) return setError('Hacen falta al menos dos participantes.');
    if (t.status === 'live' && tournaments.some((x) => x.status === 'live' && x.id !== t.id)) {
      return setError('Ya hay otro torneo en juego. Ciérralo antes de abrir este.');
    }
    const id = isNew ? slug(name) : t.id;
    if (isNew && tournaments.some((x) => x.id === id)) return setError(`Ya existe un torneo con ese nombre (${id}).`);
    setSaving(true);
    try {
      await repo!.saveTournament({
        ...t,
        id,
        name,
        rules: isNew || !t.rules.length ? defaultRules(t.scoring, t.gamesPerMatch, t.knockout) : t.rules,
        winnerId: t.status === 'finished' ? t.winnerId : null,
        endDate: t.status === 'finished' ? t.endDate ?? new Date() : null,
      });
      toast(isNew ? `${name} creada` : 'Torneo guardado');
      onClose();
    } catch (err) {
      setError(`No se ha podido guardar: ${(err as Error).message}`);
      setSaving(false);
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title={isNew ? 'Nuevo torneo' : `Editar la ${initial!.name}`}
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose}>Cancelar</button>
          <button type="submit" form="tournament-form" className="btn btn--primary" disabled={saving}>{saving ? 'Guardando…' : 'Guardar torneo'}</button>
        </>
      }
    >
      <form id="tournament-form" className="match-form" onSubmit={submit} noValidate>
        <div className="field-row">
          <label className="field">
            <span className="field__label">Nombre</span>
            <input className="field__control" value={t.name} onChange={(e) => set({ name: e.target.value })} placeholder="Copa de Primavera" maxLength={60} />
          </label>
          <label className="field">
            <span className="field__label">Temporada</span>
            <input className="field__control" value={t.season} onChange={(e) => set({ season: e.target.value })} maxLength={40} />
          </label>
        </div>
        <div className="field-row">
          <label className="field">
            <span className="field__label">Estado</span>
            <select className="field__control" value={t.status} onChange={(e) => set({ status: e.target.value as TournamentStatus })}>
              {Object.entries(STATUS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
          <label className="field">
            <span className="field__label">Empieza</span>
            <input type="date" className="field__control" value={toDateInput(t.startDate)} onChange={(e) => e.target.value && set({ startDate: new Date(e.target.value) })} />
          </label>
        </div>
        {t.status === 'finished' && (
          <label className="field">
            <span className="field__label">Campeón</span>
            <select className="field__control" value={t.winnerId ?? ''} onChange={(e) => set({ winnerId: e.target.value || null })}>
              <option value="">Sin campeón</option>
              {players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
        )}
        <fieldset className="field admin-fieldset">
          <legend className="field__label">Puntuación</legend>
          <div className="field-row">
            <label className="field">
              <span className="field__label">Cómo se puntúa</span>
              <select className="field__control" value={t.scoring} onChange={(e) => set({ scoring: e.target.value as Scoring })} disabled={!isNew && !!initial?.carryOver}>
                <option value="partidas">Un punto por partida ganada</option>
                <option value="victorias">3 puntos por combate ganado</option>
              </select>
            </label>
            <label className="field">
              <span className="field__label">{t.scoring === 'partidas' ? 'Partidas por combate' : 'Al mejor de'}</span>
              <input type="number" min={1} max={9} className="field__control field__control--score" value={t.gamesPerMatch} onChange={(e) => set({ gamesPerMatch: Number(e.target.value) })} />
            </label>
          </div>
          <label className="field field--check">
            <input type="checkbox" checked={t.knockout} onChange={(e) => set({ knockout: e.target.checked })} />
            <span>Con eliminatoria al final (semifinales y final)</span>
          </label>
        </fieldset>
        <fieldset className="field admin-fieldset">
          <legend className="field__label">Participantes</legend>
          <div className="chips">
            {players.map((p) => {
              const on = t.playerIds.includes(p.id);
              return (
                <button key={p.id} type="button" className="chip" aria-pressed={on} onClick={() => set({ playerIds: on ? t.playerIds.filter((x) => x !== p.id) : [...t.playerIds, p.id] })}>
                  {p.name}
                </button>
              );
            })}
          </div>
        </fieldset>
        <div className="field-row">
          <label className="field">
            <span className="field__label">Próxima cita</span>
            <input className="field__control" value={t.nextMatchLabel ?? ''} onChange={(e) => set({ nextMatchLabel: e.target.value || null })} placeholder="Jornada 5" maxLength={40} />
          </label>
          <label className="field">
            <span className="field__label">Fecha de la próxima cita</span>
            <input type="datetime-local" className="field__control" value={toLocalInput(t.nextMatchAt)} onChange={(e) => set({ nextMatchAt: e.target.value ? new Date(e.target.value) : null })} />
          </label>
        </div>
        <div className="field-row">
          <label className="field">
            <span className="field__label">Formato (texto)</span>
            <input className="field__control" value={t.format} onChange={(e) => set({ format: e.target.value })} maxLength={60} />
          </label>
          <label className="field">
            <span className="field__label">Paisaje</span>
            <select className="field__control" value={t.biome} onChange={(e) => set({ biome: e.target.value as Biome })}>
              {Object.entries(BIOMES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
        </div>
        <label className="field">
          <span className="field__label">Descripción</span>
          <textarea className="field__control" rows={3} value={t.description} onChange={(e) => set({ description: e.target.value })} maxLength={600} />
        </label>
        {initial?.carryOver && (
          <p className="muted">
            Este torneo arrastra un resumen ({initial.carryOver.label}). Se mantiene tal cual.
            {initial.endDate && ` Terminó el ${formatDate(initial.endDate)}.`}
          </p>
        )}
        {error && <p className="field__error" role="alert">{error}</p>}
      </form>
    </Dialog>
  );
}
