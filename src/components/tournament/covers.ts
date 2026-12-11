import copaFundadores from '../../assets/covers/copa-fundadores.webp';

/**
 * Portadas de los torneos, por id. Cada una es una imagen de 720 px de ancho con el
 * fondo transparente, en `src/assets/covers/`. Un torneo sin portada recibe una hecha
 * con su paisaje.
 */
export const COVERS: Record<string, { src: string; width: number; height: number }> = {
  'copa-fundadores': { src: copaFundadores, width: 720, height: 660 },
};
