import type { WildSpecies } from './types';

/* Pokémon salvajes del volcán. Cada carácter es un píxel de la escena; '.' es transparente. */

export const CHARMANDER: WildSpecies = {
  id: 'charmander',
  name: 'Charmander',
  palette: { k: '#3a1a0e', o: '#ec7a3a', O: '#f6a66a', c: '#f6e0a0', y: '#ffd84a', r: '#ff5a2a', w: '#ffffff' },
  frames: {
    a: [
      '...kkkk.......',
      '..kOoook......',
      '.kOowkok......',
      '.kooookk...y..',
      '..kkoook..yr..',
      '...kccokk.kr..',
      '..kocccokkok..',
      '..kocccooook..',
      '...kccookkk...',
      '...kkk.kk.....',
    ],
    b: [
      '...kkkk.......',
      '..kOoook......',
      '.kOowkok......',
      '.kooookk..y...',
      '..kkoook..ry..',
      '...kccokk.kr..',
      '..kocccokkok..',
      '..kocccooook..',
      '...kccookkk...',
      '...kkk.kk.....',
    ],
  },
};

export const SLUGMA: WildSpecies = {
  id: 'slugma',
  name: 'Slugma',
  palette: { k: '#4a140a', r: '#e5401e', o: '#ff8a2a', y: '#ffd84a', w: '#ffffff' },
  frames: {
    peek: [
      '...kkkk....',
      '..kooook...',
      '.kooywyok..',
      '.koooookk..',
      '.kroooork..',
      '..krrooork.',
      '..kroooork.',
      '.krroooorrk',
      'krrrroorrrk',
      'kkkkkkkkkkk',
    ],
  },
};

export const PONYTA: WildSpecies = {
  id: 'ponyta',
  name: 'Ponyta',
  palette: { k: '#3a2a1a', c: '#f6ecd0', C: '#d9c6a0', y: '#ffd84a', o: '#ff8a2a', r: '#ff5a2a', g: '#8a8a9a' },
  frames: {
    a: [
      '..........yo..',
      '........yorry.',
      '.yo....kyookk.',
      'yorr..kccckwk.',
      'yrok.kccccccck',
      '.kkkccccccckk.',
      '..kcCcccccCk..',
      '..kcCkkkkcCk..',
      '.kk.k...k.kk..',
      '.gk......kg...',
    ],
    b: [
      '..........yo..',
      '........yorry.',
      '.yo....kyookk.',
      'yorr..kccckwk.',
      'yrok.kccccccck',
      '.kkkccccccckk.',
      '..kcCcccccCk..',
      '...kCkkkkCk...',
      '..kk.k..k.kk..',
      '..gk......kg..',
    ],
  },
};

export const TORKOAL: WildSpecies = {
  id: 'torkoal',
  name: 'Torkoal',
  palette: { k: '#24140e', o: '#e0662a', O: '#f29a5a', s: '#4a3a34', S: '#6e5a50', g: '#9a9aa6', w: '#ffffff' },
  frames: {
    a: [
      '...kkkkkkk.....',
      '..kSsSsSsSk....',
      '.kSsSkksSsSk...',
      'kSsskggkssSsk..',
      'ksSsskksSsSskkk',
      'kooooooooookwOk',
      'kOoOoOoOoOokkok',
      '.kkokkkkokkkkk.',
    ],
    b: [
      '...kkkkkkk.....',
      '..kSsSsSsSk....',
      '.kSsSkksSsSk...',
      'kSsskSSkssSsk..',
      'ksSsskksSsSskkk',
      'kooooooooookwOk',
      'kOoOoOoOoOokkok',
      '.kkokkkkokkkkk.',
    ],
  },
};

export const NUMEL: WildSpecies = {
  id: 'numel',
  name: 'Numel',
  palette: { k: '#2a1e10', y: '#e8c46a', Y: '#f6e0a0', g: '#5aa85a', G: '#8ad08a', w: '#ffffff' },
  frames: {
    a: [
      '....kkkk.......',
      '...kGgGgk......',
      '..kkyyyykk.kk..',
      '.kYyyyyyyykYyk.',
      'kYyyyyyyyyyywk.',
      'kyyyyyyyyyyykk.',
      '.kyyykkkkyyk...',
      '.kyk.....kyk...',
      '.kk.......kk...',
    ],
    b: [
      '....kkkk.......',
      '...kGgGgk......',
      '..kkyyyykk.kk..',
      '.kYyyyyyyykYyk.',
      'kYyyyyyyyyyywk.',
      'kyyyyyyyyyyykk.',
      '.kyyykkkkyyk...',
      '..kyk...kyk....',
      '..kk.....kk....',
    ],
  },
};
