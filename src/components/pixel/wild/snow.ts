import type { WildSpecies } from './types';

/* Pokémon salvajes de la nieve. Cada carácter es un píxel de la escena; '.' es transparente. */

export const SNORUNT: WildSpecies = {
  id: 'snorunt',
  name: 'Snorunt',
  palette: { k: '#3a2a1a', o: '#e09a3a', O: '#f2c06a', f: '#2a2a2a', w: '#ffffff', W: '#e8eef6' },
  frames: {
    peek: [
      '.....k.....',
      '....kok....',
      '...kooOk...',
      '..kooooOk..',
      '.koOOOOOOk.',
      'kofffffffok',
      'kofwfffwfok',
      'kofwfffwfok',
      '.kfffffffk.',
      '..kkoookk..',
      '.kok...kok.',
      '..k.....k..',
    ],
  },
};

export const SWINUB: WildSpecies = {
  id: 'swinub',
  name: 'Swinub',
  palette: { k: '#2e1e14', b: '#8a5a36', B: '#b07a4a', d: '#5e3a22', p: '#e8b49a', c: '#d9c6a0' },
  frames: {
    a: [
      '...kkkkkk....',
      '..kBBbBbBkk..',
      '.kBbbBbbBbbk.',
      'kbBbbbbbBbbbk',
      'kbbBbdbbbbkpk',
      'kbbbbbbbbkppk',
      '.kbdbbbbdbkkk',
      '..kk.kk.kk.k.',
    ],
    b: [
      '...kkkkkk....',
      '..kBBbBbBkk..',
      '.kBbbBbbBbbk.',
      'kbBbbbbbBbbbk',
      'kbbBbdbbbbbbk',
      'kbbbbbbbbbkpk',
      '.kbdbbbbdbkpp',
      '..kk.kk.kk.kk',
    ],
  },
};

export const SPHEAL: WildSpecies = {
  id: 'spheal',
  name: 'Spheal',
  palette: { k: '#1e2e4a', b: '#5a8ed8', B: '#9cc4f2', c: '#f2e6c8', w: '#ffffff' },
  frames: {
    a: [
      '...kkkkk...',
      '..kBBbbbk..',
      '.kBBbbbbbk.',
      'kBbwkbbwkbk',
      'kbbbbccbbbk',
      'kbbbccccbbk',
      'kbbbbccbbbk',
      '.kbbbbbbbk.',
      '..kbbbbbk..',
      '...kkkkk...',
    ],
  },
};

export const DELIBIRD: WildSpecies = {
  id: 'delibird',
  name: 'Delibird',
  palette: { k: '#2a1414', r: '#d8453a', R: '#f07a6a', w: '#ffffff', W: '#e6e6ee', y: '#f2c84b', s: '#efe4cc', S: '#c9b894' },
  frames: {
    stand: [
      '....kkk.....',
      '...kRrrk....',
      '..kRrwkrk...',
      '..krrrrryk..',
      'kk.kwwwwkk..',
      'ksskwWWWwk..',
      'ksSskwWWwrk.',
      'kssSkwwwrrk.',
      '.kssSkkkrk..',
      '..kkk.yk.yk.',
    ],
    blink: [
      '....kkk.....',
      '...kRrrk....',
      '..kRrkkrk...',
      '..krrrrryk..',
      'kk.kwwwwkk..',
      'ksskwWWWwk..',
      'ksSskwWWwrk.',
      'kssSkwwwrrk.',
      '.kssSkkkrk..',
      '..kkk.yk.yk.',
    ],
  },
};

export const SNEASEL: WildSpecies = {
  id: 'sneasel',
  name: 'Sneasel',
  palette: { k: '#101820', d: '#283848', D: '#3c5468', r: '#e5404a', y: '#ffd84a', w: '#ffffff' },
  frames: {
    open: [
      '..r......',
      '.rrk..k..',
      '.rkdk.kdk',
      '..kdddddk',
      '..kdywdyw',
      '..kdddddk',
      '...kDDDk.',
      '...kdddk.',
      '..kdddddk',
      '..kkk.kkk',
    ],
    closed: [
      '..r......',
      '.rrk..k..',
      '.rkdk.kdk',
      '..kdddddk',
      '..kdkkdkk',
      '..kdddddk',
      '...kDDDk.',
      '...kdddk.',
      '..kdddddk',
      '..kkk.kkk',
    ],
  },
};
