import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router';
import { withViewTransition } from '../motion/viewTransition';

/**
 * Actualiza la query string dentro de una View Transition sin perder cambios.
 * La transición aplica el estado de forma asíncrona, así que dos cambios seguidos
 * (pestaña + selector, por ejemplo) leerían la URL antigua y el segundo borraría
 * el primero. Aquí cada cambio parte del último pendiente, no de la URL renderizada.
 */
export function useParamsUpdater() {
  const [params, setParams] = useSearchParams();
  const latest = useRef(params);
  useEffect(() => {
    latest.current = params;
  }, [params]);

  return function update(mutate: (draft: URLSearchParams) => void, { animate = true } = {}) {
    const next = new URLSearchParams(latest.current);
    mutate(next);
    latest.current = next;
    const run = () => setParams(next, { replace: true });
    if (animate) withViewTransition(run);
    else run();
  };
}
