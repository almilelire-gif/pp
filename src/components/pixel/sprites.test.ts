import { describe, expect, it } from 'vitest';
import { REAL_PLAYERS } from '../../data/fundadores';
import { headCrop } from './PixelSprite';
import { POKEMON_SPRITES, POSE_SPRITES, TRAINER_SPRITES, pokemonSprite, postSprite } from './sprites';

describe('sprites de la Game Boy', () => {
  const all = { ...TRAINER_SPRITES, ...POKEMON_SPRITES, ...POSE_SPRITES };

  it.each(Object.entries(all))('%s es una rejilla rectangular de 4 tonos', (_, s) => {
    expect(s.rows).toHaveLength(s.h);
    for (const row of s.rows) {
      expect(row).toHaveLength(s.w);
      expect(row).toMatch(/^[.wldk]+$/);
    }
  });

  it('los cinco de la pandilla tienen sprite propio, su Pokémon y cabeza para el avatar', () => {
    for (const p of REAL_PLAYERS) {
      const s = TRAINER_SPRITES[p.id];
      expect(s, p.name).toBeDefined();
      expect(s.head, p.name).toBeGreaterThan(0);
      expect(headCrop(s)).toMatchObject({ w: 20, h: 20 });
      expect(pokemonSprite(p.favoritePokemon), p.favoritePokemon).not.toBeNull();
    }
  });

  it('las novedades encuentran tanto entrenadores como poses', () => {
    expect(postSprite('p-mile')).toBe(TRAINER_SPRITES['p-mile']);
    expect(postSprite('prego-llorando')).toBe(POSE_SPRITES['prego-llorando']);
    expect(postSprite('nadie')).toBeNull();
  });
});
