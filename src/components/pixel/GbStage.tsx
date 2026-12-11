import type { Player } from '../../data/types';
import { PixelSprite } from './PixelSprite';
import { POKE_BALL, pokemonSprite, trainerSprite } from './sprites';

/**
 * Entrenador y Pokémon favorito, cada uno con su nombre debajo, como en la presentación
 * de un combate de Game Boy. Va dentro de una pantalla `.lcd` (portada y fichas).
 */
export function GbStage({ player, scale = 1, animate = true }: { player: Player; scale?: number; animate?: boolean }) {
  const trainer = trainerSprite(player.id);
  const mon = player.favoritePokemon ? pokemonSprite(player.favoritePokemon) : null;
  const monName = player.favoritePokemon?.trim() || '???';
  return (
    <div
      className={`lcd__stage${animate ? ' is-animated' : ''}`}
      role="img"
      aria-label={`${player.name}${player.favoritePokemon ? ` con su Pokémon favorito, ${player.favoritePokemon}` : ''}`}
      style={{ ['--gb-scale' as string]: scale }}
    >
      <div className="lcd__actor lcd__actor--trainer">
        <PixelSprite sprite={trainer} scale={2 * scale} />
        <span className="lcd__name" aria-hidden="true">{player.name}</span>
      </div>
      <div className={`lcd__actor lcd__actor--mon${mon?.idle === 'sleep' ? ' is-sleepy' : ''}`}>
        {mon?.idle === 'sleep' && (
          <span className="lcd__zzz" aria-hidden="true"><i>z</i><i>z</i><i>Z</i></span>
        )}
        <PixelSprite sprite={mon ?? POKE_BALL} scale={(mon?.scale ?? 2) * scale} className="lcd__mon" />
        <span className="lcd__name" aria-hidden="true">{monName}</span>
      </div>
    </div>
  );
}
