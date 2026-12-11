import { useState, type FormEvent } from 'react';
import { Avatar } from '../../components/ui/Avatar';
import { Dialog } from '../../components/ui/Dialog';
import { useToast } from '../../components/ui/Toast';
import { useLeague } from '../../data/LeagueProvider';
import type { Player } from '../../data/types';

const slug = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const EMPTY: Player = { id: '', name: '', nickname: '', color: '#4e9f48', favoritePokemon: '', motto: '' };

export function PlayersPanel() {
  const { players } = useLeague();
  const [editing, setEditing] = useState<Player | null>(null);
  return (
    <>
      <div className="admin__bar">
        <button type="button" className="btn btn--primary btn--s" onClick={() => setEditing(EMPTY)}>Añadir entrenador</button>
      </div>
      <ul className="admin-list">
        {players.map((p) => (
          <li key={p.id} className="admin-item admin-item--row panel">
            <span className="admin-item__who">
              <Avatar player={p} size="s" />
              <span>
                <span className="admin-item__title">{p.name}</span>
                <span className="muted"> {p.favoritePokemon || 'sin Pokémon favorito'}</span>
              </span>
            </span>
            <button type="button" className="btn btn--ghost btn--s" onClick={() => setEditing(p)}>Editar</button>
          </li>
        ))}
      </ul>
      {editing && <PlayerEditor key={editing.id || 'new'} initial={editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function PlayerEditor({ initial, onClose }: { initial: Player; onClose: () => void }) {
  const { repo, players } = useLeague();
  const toast = useToast();
  const [p, setP] = useState<Player>(initial);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const isNew = !initial.id;
  const set = (patch: Partial<Player>) => setP((x) => ({ ...x, ...patch }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const name = p.name.trim();
    if (!name) return setError('El nombre es obligatorio.');
    const id = isNew ? `p-${slug(name)}` : p.id;
    if (isNew && players.some((x) => x.id === id)) return setError(`Ya hay un entrenador con ese nombre (${id}).`);
    setSaving(true);
    try {
      await repo!.savePlayer({ ...p, id, name, nickname: p.nickname.trim() || name, favoritePokemon: p.favoritePokemon.trim(), motto: (p.motto ?? '').trim() });
      toast(isNew ? `${name} añadido` : 'Ficha guardada');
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
      title={isNew ? 'Nuevo entrenador' : `Editar a ${initial.name}`}
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose}>Cancelar</button>
          <button type="submit" form="player-form" className="btn btn--primary" disabled={saving}>{saving ? 'Guardando…' : 'Guardar'}</button>
        </>
      }
    >
      <form id="player-form" className="match-form" onSubmit={submit} noValidate>
        <div className="field-row">
          <label className="field">
            <span className="field__label">Nombre</span>
            <input className="field__control" value={p.name} onChange={(e) => set({ name: e.target.value })} maxLength={40} />
          </label>
          <label className="field">
            <span className="field__label">Color</span>
            <input type="color" className="field__control field__control--color" value={p.color} onChange={(e) => set({ color: e.target.value })} />
          </label>
        </div>
        <div className="field-row">
          <label className="field">
            <span className="field__label">Apodo</span>
            <input className="field__control" value={p.nickname} onChange={(e) => set({ nickname: e.target.value })} maxLength={40} />
          </label>
          <label className="field">
            <span className="field__label">Pokémon favorito</span>
            <input className="field__control" value={p.favoritePokemon} onChange={(e) => set({ favoritePokemon: e.target.value })} maxLength={40} />
          </label>
        </div>
        <label className="field">
          <span className="field__label">Lema</span>
          <input className="field__control" value={p.motto ?? ''} onChange={(e) => set({ motto: e.target.value })} maxLength={120} />
        </label>
        {error && <p className="field__error" role="alert">{error}</p>}
      </form>
    </Dialog>
  );
}
