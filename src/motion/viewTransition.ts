import { flushSync } from 'react-dom';
import { prefersReducedMotion } from './hooks';

type VT = { ready: Promise<void>; finished: Promise<void>; updateCallbackDone: Promise<void> };
type DocWithVT = Document & { startViewTransition?: (cb: () => void) => VT };

/**
 * Envuelve un cambio de estado en una View Transition: al ordenar o filtrar, las filas
 * se deslizan a su nueva posición. Sin soporte o con movimiento reducido, cambia sin más.
 */
export function withViewTransition(update: () => void) {
  const doc = document as DocWithVT;
  if (!doc.startViewTransition || prefersReducedMotion()) {
    update();
    return;
  }
  const vt = doc.startViewTransition(() => flushSync(update));
  // Si llega otro cambio antes de terminar, el navegador salta la animación anterior
  // (el estado sí se aplica). No es un error: se silencia el rechazo.
  const ignore = () => {};
  vt.ready.catch(ignore);
  vt.finished.catch(ignore);
  vt.updateCallbackDone.catch(ignore);
}
