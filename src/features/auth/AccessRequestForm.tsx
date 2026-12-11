import { useEffect, useState, type FormEvent } from 'react';
import { useToast } from '../../components/ui/Toast';
import { useLeague } from '../../data/LeagueProvider';
import type { AccessRequest, SessionUser } from '../../data/types';

/**
 * Para quien ha entrado con Google pero no está en la lista: pide acceso desde aquí y
 * un admin lo aprueba en Administración. Sin copiar identificadores a mano.
 */
export function AccessRequestForm({ user }: { user: SessionUser }) {
  const { repo, players } = useLeague();
  const toast = useToast();
  const [mine, setMine] = useState<AccessRequest | null | undefined>(undefined);
  const [displayName, setName] = useState(user.displayName.slice(0, 60));
  const [playerId, setPlayerId] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!repo) return;
    return repo.subscribeMyAccessRequest(user.uid, setMine, () => setMine(null));
  }, [repo, user.uid]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return setError('Pon tu nombre para que sepan quién eres.');
    setSaving(true);
    setError(null);
    try {
      await repo!.requestAccess({ uid: user.uid, displayName: displayName.trim(), playerId: playerId || null, message: message.trim().slice(0, 500) });
      toast('Solicitud enviada');
    } catch (err) {
      setError(`No se ha podido enviar: ${(err as Error).message}`);
    } finally {
      setSaving(false);
    }
  };

  if (mine === undefined) return null;
  if (mine) {
    return (
      <div className="request-sent">
        <p>
          <strong>Solicitud enviada.</strong> En cuanto alguien de la administración la apruebe, esta página se abrirá sola.
        </p>
        <button type="button" className="btn btn--ghost btn--s" onClick={() => repo!.rejectAccess(user.uid)}>
          Retirar la solicitud
        </button>
      </div>
    );
  }

  return (
    <form className="match-form" onSubmit={submit} noValidate>
      <label className="field">
        <span className="field__label">Tu nombre</span>
        <input className="field__control" value={displayName} onChange={(e) => setName(e.target.value)} maxLength={60} />
      </label>
      {players.length > 0 && (
        <label className="field">
          <span className="field__label">¿Qué entrenador eres?</span>
          <select className="field__control" value={playerId} onChange={(e) => setPlayerId(e.target.value)}>
            <option value="">Ninguno todavía</option>
            {players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
      )}
      <label className="field">
        <span className="field__label">Mensaje (opcional)</span>
        <input className="field__control" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Soy el de los Slaking" maxLength={500} />
      </label>
      {error && <p className="field__error" role="alert">{error}</p>}
      <div>
        <button type="submit" className="btn btn--primary" disabled={saving}>{saving ? 'Enviando…' : 'Pedir acceso'}</button>
      </div>
    </form>
  );
}
