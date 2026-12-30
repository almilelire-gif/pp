import copaFundadores from '../../assets/covers/copa-fundadores.webp';
import plusUltra from '../../assets/covers/plus-ultra.webp';

/**
 * Portadas de los torneos, por id. Cada una es una imagen de unos 1000 px de ancho con el
 * fondo transparente, en `src/assets/covers/`. Un torneo sin portada recibe una hecha
 * con su paisaje.
 */
export const COVERS: Record<string, { src: string; width: number; height: number }> = {
  'copa-fundadores': { src: copaFundadores, width: 1012, height: 929 },
  'plus-ultra': { src: plusUltra, width: 1048, height: 958 },
};
