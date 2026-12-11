import type { Player } from '../../data/types';
import { PixelSprite } from './PixelSprite';
import type { ProfileFx } from './profileFx';
import { FX_SPRITES, POKE_BALL, pokemonSprite, trainerSprite } from './sprites';

/**
 * Entrenador y Pokémon favorito, cada uno con su nombre debajo, como en la presentación
 * de un combate de Game Boy. Va dentro de una pantalla `.lcd` (portada y fichas).
 * `fx` es la animación propia del entrenador, que solo se usa en su ficha.
 */
export function GbStage({ player, scale = 1, animate = true, fx }: { player: Player; scale?: number; animate?: boolean; fx?: ProfileFx }) {
  const trainer = trainerSprite(player.id);
  const mon = player.favoritePokemon ? pokemonSprite(player.favoritePokemon) : null;
  const monName = player.favoritePokemon?.trim() || '???';
  const px = 2 * scale;
  return (
    <div
      className={`lcd__stage${animate ? ' is-animated' : ''}`}
      role="img"
      aria-label={`${player.name}${player.favoritePokemon ? ` con su Pokémon favorito, ${player.favoritePokemon}` : ''}`}
      style={{ ['--gb-scale' as string]: scale, ['--px' as string]: `${px}px` }}
    >
      <div className={`lcd__actor lcd__actor--trainer${fx ? ` fx fx--${fx}` : ''}`}>
        {fx && <TrainerFx fx={fx} px={px} />}
        <PixelSprite sprite={trainer} scale={px} className="lcd__trainer" />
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

function TrainerFx({ fx, px }: { fx: ProfileFx; px: number }) {
  switch (fx) {
    case 'yawn':
      return <span className="fx__zzz" aria-hidden="true"><i>z</i><i>z</i><i>Z</i></span>;
    case 'laugh':
      return <span className="fx__ja" aria-hidden="true"><i>JA</i><i>JA</i></span>;
    case 'wink':
      return <span className="fx__sparkle" aria-hidden="true"><PixelSprite sprite={FX_SPRITES.sparkle} scale={px} /></span>;
    case 'spark':
      return (
        <>
          <span className="fx__bolt fx__bolt--l" aria-hidden="true"><PixelSprite sprite={FX_SPRITES.bolt} scale={px} /></span>
          <span className="fx__bolt fx__bolt--r" aria-hidden="true"><PixelSprite sprite={FX_SPRITES.bolt} scale={px} /></span>
        </>
      );
    case 'feather':
      return <span className="fx__feather" aria-hidden="true"><PixelSprite sprite={FX_SPRITES.feather} scale={px} /></span>;
  }
}
