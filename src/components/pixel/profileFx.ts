/**
 * Lo que hace cada entrenador en su ficha (y solo ahí): una animación propia y la frase
 * del bocadillo. La frase es su lema, que cada uno cambia en «Editar mi ficha»; si no
 * tiene, sale la de aquí (o ninguna).
 */

export type ProfileFx = 'dragon' | 'dance' | 'cap' | 'zap' | 'hood';

export const PROFILE_FX: Record<string, { fx: ProfileFx; line: string }> = {
  // Dormita en modo Slaking hasta que se despierta de golpe envuelto en llamas de Hydreigon.
  'p-andres': { fx: 'dragon', line: '¡Hay techo en el Rocket League!' },
  // Bailecito de victoria: pasitos a un lado y a otro, con notas.
  'p-prego': { fx: 'dance', line: '¿Cuántos dedos te caben en...?' },
  // Se gira la gorra de un manotazo y la vuelve a dejar hacia atrás.
  'p-frodo': { fx: 'cap', line: 'أنا قبيحٌ للغاية.' },
  // Carga eléctrica: pelo de punta y chispas, como Pikachu.
  'p-isma': { fx: 'zap', line: 'Le preguntaré a mi novia' },
  // Se pone la capucha de golpe y entrecierra los ojos.
  'p-mile': { fx: 'hood', line: '¿Habéis visto el vídeo de la Ruth?' },
};

/** La frase del bocadillo: su lema o, si no tiene, la de serie. */
export function profileLine(player: { id: string; motto?: string }): string {
  return player.motto?.trim() || PROFILE_FX[player.id]?.line || '';
}

/** Idioma de la frase, para que se lea y se pronuncie bien (alguna va en árabe). */
export function lineLang(text: string): string | undefined {
  return /[؀-ۿ]/.test(text) ? 'ar' : undefined;
}
