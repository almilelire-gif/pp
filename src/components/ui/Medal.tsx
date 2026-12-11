import { ColorPixels } from '../pixel/ColorPixels';
import { medalFor } from '../pixel/medals';
import type { Tournament } from '../../data/types';

const SCALE = { xs: 1, s: 1, m: 2, l: 4 } as const;

/**
 * La medalla de un torneo. `locked` la enseña en silueta (aún sin dueño o no ganada).
 * Con `label` se anuncia a los lectores de pantalla; sin él es decoración.
 */
export function Medal({ tournament, size = 'm', locked = false, label }: { tournament: Tournament; size?: keyof typeof SCALE; locked?: boolean; label?: string }) {
  const medal = medalFor(tournament);
  return (
    <span
      className={`medal medal--${size}${locked ? ' medal--locked' : ''}`}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
      title={label ?? medal.name}
    >
      <ColorPixels sprite={medal.sprite} scale={SCALE[size]} />
    </span>
  );
}
