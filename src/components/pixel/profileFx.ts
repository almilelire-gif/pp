/**
 * Lo que hace cada entrenador en su ficha (y solo ahí): una animación propia y la frase
 * del bocadillo. La frase es su lema, que cada uno cambia en «Editar mi ficha»; si no
 * tiene, sale la de aquí.
 */

export type ProfileFx = 'yawn' | 'laugh' | 'wink' | 'spark' | 'feather';

export const PROFILE_FX: Record<string, { fx: ProfileFx; line: string; label: string }> = {
  'p-andres': { fx: 'yawn', line: '', label: 'bosteza y se le escapan unas zetas' },
  'p-prego': { fx: 'laugh', line: '', label: 'da saltitos de la risa' },
  'p-frodo': { fx: 'wink', line: '', label: 'guiña un ojo con un destello' },
  'p-isma': { fx: 'spark', line: '', label: 'suelta chispas como Pikachu' },
  'p-mile': { fx: 'feather', line: '', label: 'deja caer una pluma de Skarmory' },
};

/** La frase del bocadillo: su lema o, si no tiene, la de serie. */
export function profileLine(player: { id: string; motto?: string }): string {
  return player.motto?.trim() || PROFILE_FX[player.id]?.line || '';
}
