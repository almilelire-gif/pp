import { isFirebaseConfigured } from '../../lib/firebase';
import type { Backend } from './types';

let pending: Promise<Backend> | null = null;

/**
 * Elige el backend en tiempo de ejecución. El SDK de Firebase se carga con import()
 * dinámico, así que el modo demo no descarga ni un byte de Firebase.
 *
 * Se crea una sola vez por pestaña: Firebase no admite inicializarse dos veces, y en
 * desarrollo StrictMode monta los efectos por duplicado.
 */
export function loadBackend(): Promise<Backend> {
  pending ??= (async () => {
    if (isFirebaseConfigured()) {
      const { createFirestoreBackend } = await import('./firestoreRepo');
      return createFirestoreBackend();
    }
    const { createDemoBackend } = await import('./demoRepo');
    return createDemoBackend();
  })();
  // Si falla (red caída al cargar el chunk), el siguiente intento vuelve a probar.
  pending.catch(() => {
    pending = null;
  });
  return pending;
}
