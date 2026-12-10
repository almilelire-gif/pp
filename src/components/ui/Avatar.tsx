import { initials } from '../../lib/format';
import type { Player } from '../../data/types';

/** Avatar de entrenador: cuadrado con esquinas recortadas en escalón, a juego con el pixel art. */
export function Avatar({ player, size = 'm' }: { player?: Player | null; size?: 's' | 'm' | 'l' | 'xl' }) {
  return (
    <span
      className={`avatar avatar--${size}`}
      style={{ ['--avatar' as string]: player?.color ?? '#8A96A3' }}
      aria-hidden="true"
    >
      {initials(player?.name ?? '?')}
    </span>
  );
}

export function PlayerTag({ player, sub }: { player?: Player | null; sub?: string }) {
  return (
    <span className="player-tag">
      <Avatar player={player} size="s" />
      <span className="player-tag__text">
        <span className="player-tag__name">{player?.name ?? 'Desconocido'}</span>
        {sub && <span className="player-tag__sub">{sub}</span>}
      </span>
    </span>
  );
}
