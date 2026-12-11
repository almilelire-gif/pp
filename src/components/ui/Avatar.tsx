import { useContext } from 'react';
import { initials } from '../../lib/format';
import type { Player } from '../../data/types';
import { LeagueContext } from '../../data/LeagueProvider';
import { ColorPixels } from '../pixel/ColorPixels';
import { medalFor, medalsOf } from '../pixel/medals';
import { headCrop, PixelSprite } from '../pixel/PixelSprite';
import { TRAINER_SPRITES } from '../pixel/sprites';

/** Píxeles de pantalla por píxel del sprite en cada tamaño: siempre múltiplos limpios. */
const SPRITE_SCALE = { s: 1, m: 1.5, l: 2, xl: 3 } as const;
/** Tamaño de la medalla que lleva prendida quien ha ganado un torneo (en los avatares pequeños no cabe). */
const MEDAL_SCALE = { s: 0, m: 1, l: 1, xl: 1.5 } as const;

type Size = 's' | 'm' | 'l' | 'xl';

/**
 * Avatar con la última medalla ganada prendida en la esquina. Fuera de la liga (sin datos)
 * se queda sin medalla en vez de fallar.
 */
export function Avatar({ player, size = 'm' }: { player?: Player | null; size?: Size }) {
  const league = useContext(LeagueContext);
  const won = player && MEDAL_SCALE[size] && league ? medalsOf(player.id, league.tournaments)[0] : undefined;
  if (!won) return <AvatarFace player={player} size={size} />;
  return (
    <span className={`avatar-wrap avatar-wrap--${size}`}>
      <AvatarFace player={player} size={size} />
      <span className="avatar-wrap__medal" aria-hidden="true">
        <ColorPixels sprite={medalFor(won).sprite} scale={MEDAL_SCALE[size]} />
      </span>
    </span>
  );
}

/**
 * Avatar de entrenador: cuadrado con esquinas recortadas en escalón, a juego con el pixel art.
 * Quien tiene sprite propio sale con su cabeza en pixel art sobre la pantalla de la Game Boy,
 * con una franja de su color; el resto, con sus iniciales.
 */
function AvatarFace({ player, size }: { player?: Player | null; size: Size }) {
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
