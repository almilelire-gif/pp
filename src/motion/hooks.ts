import { useEffect, useState, useSyncExternalStore, type RefObject } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

function subscribeReduced(cb: () => void) {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
}

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia(QUERY).matches;
}

/** Preferencia del sistema, reactiva: si el usuario la cambia, la web responde al momento. */
export function useReducedMotion() {
  return useSyncExternalStore(subscribeReduced, prefersReducedMotion, () => false);
}

/**
 * Pausa las animaciones ambientales (nubes, hierba, nieve) cuando la escena sale de
 * pantalla, para no gastar batería en algo que nadie ve.
 */
export function usePauseOffscreen(ref: RefObject<HTMLElement | null>, enabled = true) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(([e]) => el.toggleAttribute('data-paused', !e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, [ref, enabled]);
}

/** Parallax suave: escribe el desplazamiento en una variable CSS y cada capa lo multiplica por su profundidad. */
export function useParallax(ref: RefObject<HTMLElement | null>, enabled: boolean) {
  const reduced = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled || reduced) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) return;
      const offset = Math.max(0, Math.min(rect.height, -rect.top));
      el.style.setProperty('--py', offset.toFixed(1));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
      el.style.removeProperty('--py');
    };
  }, [ref, enabled, reduced]);
}

/**
 * `true` cuando el elemento entra en pantalla (una sola vez). Si ya estaba por encima del
 * viewport (al volver atrás o saltar a un ancla) también cuenta, para no dejar nada oculto.
 */
export function useInView<T extends Element>(ref: RefObject<T | null>, rootMargin = '0px 0px -8% 0px') {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || inView) return;
    if (!('IntersectionObserver' in window)) {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting || e.boundingClientRect.top < 0) {
          setInView(true);
          io.disconnect();
        }
      },
      { rootMargin, threshold: 0 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin, inView]);
  return inView;
}
