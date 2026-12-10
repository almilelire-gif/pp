import type { ReactNode } from 'react';

export function Skeleton({ lines = 3, className = '' }: { lines?: number; className?: string }) {
  return (
    <div className={`skeleton ${className}`} aria-hidden="true">
      {Array.from({ length: lines }, (_, i) => (
        <span key={i} className="skeleton__line" style={{ width: `${92 - ((i * 17) % 40)}%` }} />
      ))}
    </div>
  );
}

export function Loading({ label = 'Cargando…' }: { label?: string }) {
  return (
    <div className="loading" role="status">
      <span className="loading__ball" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

/** Estado vacío: siempre dice qué hacer a continuación. */
export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="empty">
      <svg className="empty__art" viewBox="0 0 24 16" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="0" y="12" width="24" height="4" fill="#6CB85A" />
        <rect x="3" y="8" width="1" height="4" fill="#3F8A3A" /><rect x="5" y="9" width="1" height="3" fill="#3F8A3A" />
        <rect x="4" y="7" width="1" height="5" fill="#2F6E33" /><rect x="17" y="8" width="1" height="4" fill="#3F8A3A" />
        <rect x="19" y="9" width="1" height="3" fill="#2F6E33" /><rect x="18" y="6" width="1" height="6" fill="#3F8A3A" />
        <rect x="10" y="9" width="4" height="1" fill="#16202B" /><rect x="9" y="10" width="6" height="2" fill="#E35A4A" />
      </svg>
      <p className="empty__title">{title}</p>
      {children && <div className="empty__body">{children}</div>}
      {action && <div className="empty__action">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: Error; onRetry?: () => void }) {
  const denied = /permission|insufficient/i.test(error.message);
  return (
    <div className="empty empty--error" role="alert">
      <p className="empty__title">{denied ? 'No tienes permiso para ver esto' : 'No se han podido cargar los datos'}</p>
      <div className="empty__body">
        {denied
          ? 'Revisa que las reglas de Firestore estén desplegadas y que tu cuenta esté en la lista de miembros.'
          : 'Comprueba tu conexión y vuelve a intentarlo.'}
        <code className="empty__code">{error.message}</code>
      </div>
      {onRetry && (
        <button type="button" className="btn btn--ghost" onClick={onRetry}>
          Reintentar
        </button>
      )}
    </div>
  );
}
