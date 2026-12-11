import type { Player } from '../../data/types';
import { PixelSprite } from './PixelSprite';
import type { ProfileFx } from './profileFx';
import { FX_SPRITES, POKE_BALL, TRAINER_FRAMES, pokemonSprite, trainerSprite } from './sprites';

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
        {fx ? (
          <span className="fx__body">
            <PixelSprite sprite={trainer} scale={px} className="lcd__trainer" />
            <TrainerFx fx={fx} px={px} />
          </span>
        ) : (
          <PixelSprite sprite={trainer} scale={px} className="lcd__trainer" />
        )}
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
  const frame = (name: keyof typeof TRAINER_FRAMES) => (
    <PixelSprite sprite={TRAINER_FRAMES[name]} scale={px} className={`fx__frame fx__frame--${name}`} />
  );
  const bit = (name: keyof typeof FX_SPRITES, cls: string) => (
    <span className={`fx__bit ${cls}`}><PixelSprite sprite={FX_SPRITES[name]} scale={px} /></span>
  );
  switch (fx) {
    case 'dragon':
      return (
        <span aria-hidden="true">
          {frame('andresAwake')}
          <span className="fx__bit fx__zzz"><i>z</i><i>z</i><i>Z</i></span>
          {bit('bang', 'fx__bang')}
          {bit('flame', 'fx__flame fx__flame--1')}
          {bit('flame', 'fx__flame fx__flame--2')}
          {bit('flame', 'fx__flame fx__flame--3')}
        </span>
      );
    case 'dance':
      return (
        <span aria-hidden="true">
          {bit('note', 'fx__note fx__note--1')}
          {bit('note', 'fx__note fx__note--2')}
        </span>
      );
    case 'cap':
      return (
        <span aria-hidden="true">
          {frame('frodoCapSide')}
          {frame('frodoCapFront')}
          {bit('sparkle', 'fx__sparkle')}
        </span>
      );
    case 'zap':
      return (
        <span aria-hidden="true">
          {frame('ismaZap')}
          {bit('bolt', 'fx__bolt fx__bolt--1')}
          {bit('bolt', 'fx__bolt fx__bolt--2')}
          {bit('bolt', 'fx__bolt fx__bolt--3')}
        </span>
      );
    case 'hood':
      return (
        <span aria-hidden="true">
          {frame('mileHoodDown')}
          {frame('mileSquint')}
          {bit('feather', 'fx__feather')}
        </span>
      );
  }
}
