import { useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { useLeague } from '../../data/LeagueProvider';
import { PageHeader } from '../../components/layout/PageHeader';
import { Loading } from '../../components/ui/States';
import { AccessRequestForm } from './AccessRequestForm';

/** Solo deja pasar a miembros de la liga. Las reglas de Firestore aplican la misma condición en el servidor. */
export function RequireMember({ children }: { children: ReactNode }) {
  const { user, authReady, isMember, auth } = useLeague();
  const location = useLocation();
  const [copied, setCopied] = useState(false);

  if (!authReady) return <div className="page-loading"><Loading label="Comprobando tu sesión…" /></div>;
  if (!user) return <Navigate to="/entrar" replace state={{ from: location.pathname }} />;
  if (isMember) return <>{children}</>;

  return (
    <>
      <PageHeader title="Falta un paso" seed={9} />
      <section className="container narrow section-pad">
        <div className="panel notice">
          <p>
            Has entrado como <strong>{user.displayName}</strong>, pero tu cuenta aún no está en la lista de la liga.
            Pide acceso y en cuanto lo aprueben podrás apuntar jornadas y publicar.
          </p>
          <AccessRequestForm user={user} />
          <details className="notice__more">
            <summary>Si la administración te pide tu identificador</summary>
            <div className="notice__uid">
              <code>{user.uid}</code>
              <button
                type="button"
                className="btn btn--ghost btn--s"
                onClick={async () => {
                  await navigator.clipboard.writeText(user.uid);
                  setCopied(true);
                }}
              >
                {copied ? 'Copiado' : 'Copiar'}
              </button>
            </div>
          </details>
          <p className="muted">Mientras tanto puedes consultar combates, clasificación y novedades sin restricciones.</p>
          <button type="button" className="btn btn--ghost" onClick={() => auth?.signOut()}>
            Entrar con otra cuenta
          </button>
        </div>
      </section>
    </>
  );
}
