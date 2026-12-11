import { initials } from '../../lib/format';
import type { Player } from '../../data/types';
import { headCrop, PixelSprite } from '../pixel/PixelSprite';
import { TRAINER_SPRITES } from '../pixel/sprites';

/** Píxeles de pantalla por píxel del sprite en cada tamaño: siempre múltiplos limpios. */
const SPRITE_SCALE = { s: 1, m: 1.5, l: 2, xl: 3 } as const;

/**
 * Avatar de entrenador: cuadrado con esquinas recortadas en escalón, a juego con el pixel art.
 * Quien tiene sprite propio sale con su cabeza en pixel art sobre la pantalla de la Game Boy,
 * con una franja de su color; el resto, con sus iniciales.
 */
export function Avatar({ player, size = 'm' }: { player?: Player | null; size?: 's' | 'm' | 'l' | 'xl' }) {
  const sprite = player ? TRAINER_SPRITES[player.id] : undefined;
  if (sprite) {
    return (
      <span className={`avatar avatar--${size} avatar--sprite`} style={{ ['--avatar' as string]: player!.color }} aria-hidden="true">
        <PixelSprite sprite={sprite} crop={headCrop(sprite)} scale={SPRITE_SCALE[size]} />
      </span>
    );
  }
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
