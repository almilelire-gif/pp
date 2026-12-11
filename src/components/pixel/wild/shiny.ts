import type { WildSpecies } from './types';

/** Algunos variocolor conocidos; el resto se calcula girando el tono de sus colores. */
const KNOWN: Record<string, Record<string, string>> = {
  magikarp: { r: '#f0b429', R: '#f8d878', Y: '#fff6d8' },
  rattata: { p: '#a3b84a', P: '#cfdb7a' },
  ponyta: { y: '#d8f0ff', o: '#6ab4ff', r: '#2f6fd8' },
  psyduck: { y: '#6fb0e8', Y: '#a8d4f6' },
  charmander: { o: '#f2c84b', O: '#f8de8a' },
  butterfree: { W: '#f6c8e0', w: '#fff0f8' },
  caterpie: { g: '#e8c43a', G: '#f6e07a' },
  bulbasaur: { t: '#8cc84a', T: '#b8e07a', d: '#5e9a32', g: '#c88a3a', G: '#e6b862' },
};

function hexToHsl(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

function hslToHex(h: number, s: number, l: number): string {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return `#${[f(0), f(8), f(4)].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}`;
}

/** Gira el tono de los colores vivos; contornos, blancos y grises se quedan como están. */
export function rotateHue(hex: string, deg: number): string {
  const [h, s, l] = hexToHsl(hex);
  if (s < 0.2 || l < 0.2 || l > 0.9) return hex;
  return hslToHex((h + deg + 360) % 360, s, l);
}

const cache = new Map<string, Readonly<Record<string, string>>>();

/** La paleta variocolor de un Pokémon. */
export function shinyPalette(s: WildSpecies): Readonly<Record<string, string>> {
  let p = cache.get(s.id);
  if (!p) {
    const known = KNOWN[s.id];
    p = known
      ? { ...s.palette, ...known }
      : Object.fromEntries(Object.entries(s.palette).map(([k, v]) => [k, rotateHue(v, 150)]));
    cache.set(s.id, p);
  }
  return p;
}
