import { useState, type FormEvent } from 'react';
import { Dialog } from '../../components/ui/Dialog';
import { useToast } from '../../components/ui/Toast';
import { useLeague } from '../../data/LeagueProvider';
import type { Player } from '../../data/types';

/** Cada entrenador retoca su ficha: apodo, Pokémon favorito y lema. */
export function ProfileEditor({ player, open, onClose }: { player: Player; open: boolean; onClose: () => void }) {
  const { repo } = useLeague();
  const toast = useToast();
  const [nickname, setNickname] = useState(player.nickname);
  const [favoritePokemon, setFav] = useState(player.favoritePokemon);
  const [motto, setMotto] = useState(player.motto ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (nickname.trim().length > 40 || favoritePokemon.trim().length > 40 || motto.trim().length > 120) {
      return setError('Apodo y Pokémon, 40 caracteres como mucho; el lema, 120.');
    }
    setSaving(true);
    try {
      await repo!.updatePlayer(player.id, { nickname: nickname.trim() || player.name, favoritePokemon: favoritePokemon.trim(), motto: motto.trim() });
      toast('Ficha actualizada');
      onClose();
    } catch (err) {
      setError(`No se ha podido guardar: ${(err as Error).message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={`La ficha de ${player.name}`}
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose}>Cancelar</button>
          <button type="submit" form="profile-form" className="btn btn--primary" disabled={saving}>{saving ? 'Guardando…' : 'Guardar ficha'}</button>
        </>
      }
    >
      <form id="profile-form" className="match-form" onSubmit={submit} noValidate>
        <label className="field">
          <span className="field__label">Pokémon favorito</span>
          <input className="field__control" value={favoritePokemon} onChange={(e) => setFav(e.target.value)} placeholder="Slaking" maxLength={40} />
          <span className="field__hint">Sale junto a ti en la consola de la portada cuando vas primero.</span>
        </label>
        <label className="field">
          <span className="field__label">Apodo</span>
          <input className="field__control" value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={40} />
        </label>
        <label className="field">
          <span className="field__label">Lema</span>
          <input className="field__control" value={motto} onChange={(e) => setMotto(e.target.value)} placeholder="Una frase que te defina en combate" maxLength={120} />
          <span className="field__hint">Es lo que dices en el bocadillo de tu ficha.</span>
        </label>
        {error && <p className="field__error" role="alert">{error}</p>}
      </form>
    </Dialog>
  );
}
