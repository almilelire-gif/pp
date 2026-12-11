import type { WildSpecies } from './types';

/* Pokémon salvajes de la costa. Cada carácter es un píxel de la escena; '.' es transparente. */

export const MAGIKARP: WildSpecies = {
  id: 'magikarp',
  name: 'Magikarp',
  palette: { k: '#4a1510', r: '#e5533a', R: '#f59a6a', Y: '#f6d55a', w: '#ffffff', W: '#fbe3d0' },
  frames: {
    a: [
      '....k.k.k....',
      '...kYkYkYk...',
      'k..kkrrrrrkk.',
      'kk.krrrrrrwwk',
      'kYkrrrrrrrwkk',
      'kYYkrrrrrrrRk',
      'kk.kRrrrrrrkk',
      'k...kRRYYkk.k',
      '.....kkkk....',
    ],
    b: [
      '....k.k.k....',
      '...kYkYkYk...',
      '...kkrrrrrkk.',
      'k..krrrrrrwwk',
      'kkkrrrrrrrwkk',
      'kYYkrrrrrrrRk',
      'kYkkRrrrrrrkk',
      'kk..kRRYYkk.k',
      '.....kkkk....',
    ],
  },
};

export const KRABBY: WildSpecies = {
  id: 'krabby',
  name: 'Krabby',
  palette: { k: '#3a1410', r: '#d8553a', R: '#f08a5d', W: '#f5e6c8', w: '#ffffff' },
  frames: {
    a: [
      '.kk........kk.',
      'kWwk......kwWk',
      'kWWk.k..k.kWWk',
      '.kRkkwkkwkkRk.',
      '..kRrrrrrrRk..',
      '.krrrRRRRrrrk.',
      '.kWWWWWWWWWWk.',
      'k.kkkkkkkkkk.k',
      'kk.k.k..k.k.kk',
    ],
    b: [
      '.kk........kk.',
      'kWwk......kwWk',
      'kWWk.k..k.kWWk',
      '.kRkkwkkwkkRk.',
      '..kRrrrrrrRk..',
      '.krrrRRRRrrrk.',
      '.kWWWWWWWWWWk.',
      '.kkkkkkkkkkkk.',
      '.kk.k.kk.k.kk.',
    ],
  },
};

export const PSYDUCK: WildSpecies = {
  id: 'psyduck',
  name: 'Psyduck',
  palette: { k: '#3d2a10', y: '#f2c84b', Y: '#fbe38a', c: '#f3e6c4', w: '#ffffff' },
  frames: {
    stand: [
      '....k.k....',
      '....kkk....',
      '..kkyyykk..',
      '.kyyyyyyyk.',
      '.kywkyywkk.',
      '.kyyccccyk.',
      '.kkycccykk.',
      'kyykkkkkyyk',
      'kyykYYYkyyk',
      '.kkyYYYykk.',
      '..kkk.kkk..',
    ],
    head: [
      '.k..k.k..k.',
      'kyk.kkk.kyk',
      'kykkyyykkyk',
      '.kyyyyyyyk.',
      '.kywkyywkk.',
      '.kyyccccyk.',
      '..kycccyk..',
      '..kkkkkkk..',
      '..kyYYYyk..',
      '..kyYYYyk..',
      '..kkk.kkk..',
    ],
  },
};

export const WINGULL: WildSpecies = {
  id: 'wingull',
  name: 'Wingull',
  palette: { k: '#24324a', w: '#ffffff', W: '#d8e2ee', b: '#3c7fc4', B: '#7ab2e6', y: '#f2c84b' },
  frames: {
    a: [
      'kk...........kk',
      'kBkk.......kkBk',
      '.kbBkk...kkBbk.',
      '..kbBWkkkWBbk..',
      '...kkWwwwykk...',
      '.....kWWWkk....',
      '......kkk......',
    ],
    b: [
      '...............',
      '...............',
      '.....kk.kk.....',
      'kkkkkWwwwykkkkk',
      'kBBbbWWWWbbbBBk',
      '.kkkkkkkkkkkkk.',
      '...............',
    ],
  },
};

export const STARYU: WildSpecies = {
  id: 'staryu',
  name: 'Staryu',
  palette: { k: '#4a2a12', o: '#d9893a', O: '#f2b464', y: '#f6d55a', r: '#e5404a', R: '#ff8a8a' },
  frames: {
    a: [
      '.....k.....',
      '....kOk....',
      '....kOk....',
      'kk.kkokk.kk',
      'kOOkyyykOOk',
      '.kOoyrryOk.',
      '..koyrryok.',
      '..kooyyook.',
      '.kOok.kooOk',
      '.kOk...kOk.',
      '.kk.....kk.',
    ],
    b: [
      '.....k.....',
      '....kOk....',
      '....kOk....',
      'kk.kkokk.kk',
      'kOOkyyykOOk',
      '.kOoyRRyOk.',
      '..koyRRyok.',
      '..kooyyook.',
      '.kOok.kooOk',
      '.kOk...kOk.',
      '.kk.....kk.',
    ],
  },
};
