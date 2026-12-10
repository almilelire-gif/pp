import { useRef, type CSSProperties, type ElementType, type ReactNode } from 'react';
import { useInView } from './hooks';

interface RevealProps {
  as?: ElementType;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  id?: string;
}

/**
 * Revela su contenido al entrar en pantalla. Los hijos con la clase `ri` entran
 * escalonados según su variable `--i`. Sin JS, o con movimiento reducido, todo se
 * ve desde el principio (ver base.css).
 */
export function Reveal({ as: Tag = 'div', children, className = '', style, id }: RevealProps) {
  const ref = useRef<HTMLElement>(null);
  const shown = useInView(ref);
  return (
    <Tag ref={ref} id={id} className={`reveal ${className}`} data-shown={shown ? '' : undefined} style={style}>
      {children}
    </Tag>
  );
}

/** Atajo para el índice de escalonado. */
export const stagger = (i: number): CSSProperties => ({ ['--i' as string]: i });
