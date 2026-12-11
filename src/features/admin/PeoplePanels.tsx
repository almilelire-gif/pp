import { useState } from 'react';
import { Avatar } from '../../components/ui/Avatar';
import { Dialog } from '../../components/ui/Dialog';
import { EmptyState, Skeleton } from '../../components/ui/States';
import { useToast } from '../../components/ui/Toast';
import { useLeague } from '../../data/LeagueProvider';
import type { AccessRequest, Member, MemberRole } from '../../data/types';
import { formatRelative } from '../../lib/format';

function useRun() {
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const run = async (key: string, fn: () => Promise<void>, done: string) => {
    setBusy(key);
    try {
      await fn();
      toast(done);
    } catch (e) {
      toast(`No se ha podido: ${(e as Error).message}`);
    } finally {
      setBusy(null);
    }
  };
  return { busy, run };
}

export function RequestsPanel({ requests }: { requests: AccessRequest[] | null }) {
  const { repo, players, playersById } = useLeague();
  const { busy, run } = useRun();
  const [choice, setChoice] = useState<Record<string, { playerId: string; role: MemberRole }>>({});

  if (!requests) return <Skeleton lines={3} />;
  if (!requests.length) {
    return <EmptyState title="No hay solicitudes pendientes">Cuando alguien entre con Google y pida acceso, aparecerá aquí.</EmptyState>;
  }
  return (
    <ul className="admin-list">
      {requests.map((r) => {
        const c = choice[r.uid] ?? { playerId: r.playerId ?? '', role: 'editor' as MemberRole };
        const set = (patch: Partial<typeof c>) => setChoice((x) => ({ ...x, [r.uid]: { ...c, ...patch } }));
        return (
          <li key={r.uid} className="admin-item panel">
            <div className="admin-item__main">
              <p className="admin-item__title">{r.displayName}</p>
              <p className="muted">
                Lo pidió {formatRelative(r.createdAt)}
                {r.playerId && `, dice ser ${playersById.get(r.playerId)?.name ?? r.playerId}`}.
              </p>
              {r.message && <blockquote className="admin-item__msg">{r.message}</blockquote>}
            </div>
            <div className="admin-item__controls">
              <label className="field">
                <span className="field__label">Entrenador</span>
                <select className="field__control" value={c.playerId} onChange={(e) => set({ playerId: e.target.value })}>
                  <option value="">Ninguno</option>
                  {players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </label>
              <label className="field">
                <span className="field__label">Permiso</span>
                <select className="field__control" value={c.role} onChange={(e) => set({ role: e.target.value as MemberRole })}>
                  <option value="editor">Miembro: apunta y publica</option>
                  <option value="admin">Admin: además gestiona todo</option>
                </select>
              </label>
              <div className="admin-item__buttons">
                <button
                  type="button"
                  className="btn btn--primary btn--s"
                  disabled={!!busy}
                  onClick={() =>
                    run(r.uid, () => repo!.approveAccess(r, { uid: r.uid, displayName: r.displayName, playerId: c.playerId || null, role: c.role }), `${r.displayName} ya puede entrar`)
                  }
                >
                  {busy === r.uid ? 'Aprobando…' : 'Aprobar'}
                </button>
                <button type="button" className="btn btn--ghost btn--s" disabled={!!busy} onClick={() => run(`x-${r.uid}`, () => repo!.rejectAccess(r.uid), 'Solicitud rechazada')}>
                  Rechazar
                </button>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function MembersPanel({ members }: { members: Member[] | null }) {
  const { repo, players, playersById, user } = useLeague();
  const { busy, run } = useRun();
  const [removing, setRemoving] = useState<Member | null>(null);

  if (!members) return <Skeleton lines={4} />;
  const sorted = [...members].sort((a, b) => a.displayName.localeCompare(b.displayName, 'es'));
  const admins = members.filter((m) => m.role === 'admin').length;

  return (
    <>
      <ul className="admin-list">
        {sorted.map((m) => {
          const me = m.uid === user?.uid;
          // Nunca dejar la liga sin admin.
          const lastAdmin = m.role === 'admin' && admins <= 1;
          return (
            <li key={m.uid} className="admin-item admin-item--row panel">
              <span className="admin-item__who">
                <Avatar player={m.playerId ? playersById.get(m.playerId) : null} size="s" />
                <span>
                  <span className="admin-item__title">{m.displayName}{me && ' (tú)'}</span>
                </span>
              </span>
              <select
                className="field__control"
                aria-label={`Entrenador de ${m.displayName}`}
                value={m.playerId ?? ''}
                disabled={!!busy}
                onChange={(e) => run(m.uid, () => repo!.saveMember({ ...m, playerId: e.target.value || null }), 'Miembro actualizado')}
              >
                <option value="">Sin entrenador</option>
                {players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <select
                className="field__control"
                aria-label={`Permiso de ${m.displayName}`}
                value={m.role}
                disabled={!!busy || lastAdmin}
                title={lastAdmin ? 'Es el único admin: la liga no puede quedarse sin ninguno' : undefined}
                onChange={(e) => run(m.uid, () => repo!.saveMember({ ...m, role: e.target.value as MemberRole }), 'Permiso cambiado')}
              >
                <option value="editor">Miembro</option>
                <option value="admin">Admin</option>
              </select>
              <button type="button" className="btn btn--ghost btn--s" disabled={!!busy || lastAdmin || me} onClick={() => setRemoving(m)}>
                Quitar
              </button>
            </li>
          );
        })}
      </ul>
      <Dialog
        open={!!removing}
        onClose={() => setRemoving(null)}
        title={`¿Quitar a ${removing?.displayName ?? ''}?`}
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={() => setRemoving(null)}>Cancelar</button>
            <button
              type="button"
              className="btn btn--danger"
              onClick={() => removing && run(removing.uid, async () => { await repo!.removeMember(removing.uid); setRemoving(null); }, 'Miembro quitado')}
            >
              Quitar
            </button>
          </>
        }
      >
        <p>Ya no podrá apuntar jornadas ni publicar. Lo que haya registrado se queda. Puede volver a pedir acceso cuando quiera.</p>
      </Dialog>
    </>
  );
}
