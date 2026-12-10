import { useEffect, useRef, useState, type ReactNode } from 'react';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /** `drawer` entra desde la derecha (escritorio) o desde abajo (móvil). */
  variant?: 'modal' | 'drawer';
  footer?: ReactNode;
  className?: string;
}

/**
 * Diálogo nativo (<dialog>): foco atrapado, Escape y fondo inerte gratis.
 * Mantiene el elemento montado lo justo para animar la salida.
 */
export function Dialog({ open, onClose, title, children, variant = 'modal', footer, className = '' }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const [mounted, setMounted] = useState(open);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (open) {
      setMounted(true);
      setClosing(false);
    } else if (mounted) {
      setClosing(true);
      const t = setTimeout(() => {
        ref.current?.close();
        setMounted(false);
        setClosing(false);
      }, 200);
      return () => clearTimeout(t);
    }
  }, [open, mounted]);

  useEffect(() => {
    const el = ref.current;
    if (mounted && el && !el.open) el.showModal();
  }, [mounted]);

  if (!mounted) return null;
  return (
    <dialog
      ref={ref}
      className={`dialog dialog--${variant} ${className}`}
      data-closing={closing ? '' : undefined}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        // Clic en el fondo (fuera de la caja) cierra.
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="dialog__box">
        <header className="dialog__head">
          <h2 id="dialog-title" className="dialog__title">{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Cerrar">
            <svg viewBox="0 0 10 10" width="14" height="14" shapeRendering="crispEdges" aria-hidden="true">
              <path d="M1 1h2v1h1v1h2V2h1V1h2v2H8v1H7v2h1v1h1v2H7V8H6V7H4v1H3v1H1V7h1V6h1V4H2V3H1z" fill="currentColor" />
            </svg>
          </button>
        </header>
        <div className="dialog__body">{children}</div>
        {footer && <footer className="dialog__foot">{footer}</footer>}
      </div>
    </dialog>
  );
}
