const GIRAFARIG = 203;
const COAT = ['4e4e57', '43434c', '34343b'];
const CALM_ACTIONS = ['idle', 'walk', 'attack', 'charge', 'shoot'];
const LEG_RING = 'w'.repeat(32);

const WHITENED = {
  '773f00': 'd2cbc6',
  a75f1f: 'f4f0ec',
  dfb700: 'f4f0ec',
  fff700: 'f4f0ec',
  a76f00: 'd2cbc6',
  d7bf67: 'f4f0ec',
  b78727: 'd2cbc6',
  fff79f: 'f4f0ec',
  ffffff: 'f4f0ec',
};

const DARKENED = {
  ff8faf: '43434c',
  e73f67: '34343b',
  ffc7d7: '4e4e57',
};

const HORNS = {
  0: {
    left: -7,
    top: -19,
    clears: [{ left: -3, top: -24, right: 9, bottom: -11 }],
    rows: [
      '.k..........k.',
      '.kk........kk.',
      '.kwk......kwk.',
      '.kwwk....kwwk.',
      '.kwwk....kwwk.',
      '.kwwwk..kwwwk.',
      '..kkwwkkwwkk..',
      '.kwwwwkkwwwwk.',
      '.kkwwwwwwwwkk.',
      '...kwwwwwwk...',
      '....kkwwkk....',
    ],
  },
  1: {
    left: -7,
    top: -18,
    clears: [{ left: -6, top: -14, right: 4, bottom: -9 }],
    rows: [
      '.k....k....',
      '.kk...kk...',
      '.kwk..kwk..',
      '.kwwk.kwwk.',
      '.kwwk.kwwk.',
      '.kwwwkkwwwk',
      '..kkwwkkwwk',
      '.kwwwwwwwk.',
      '..kwwwwwwk.',
      '...kwwwwk..',
      '....kkkk...',
    ],
  },
  2: {
    left: -9,
    top: -17,
    clears: [{ left: -8, top: -14, right: 3, bottom: -9 }],
    rows: [
      '.k....k....',
      '.kk...kk...',
      '.kwk..kwk..',
      '.kwwk.kwwk.',
      '.kwwk.kwwk.',
      '.kwwwkkwwwk',
      '..kkwwkkwwk',
      '.kwwwwwwwk.',
      '..kwwwwwwk.',
      '...kwwwwk..',
      '....kkkk...',
    ],
  },
  3: {
    left: -6,
    top: -15,
    clears: [{ left: -6, top: -12, right: 4, bottom: -7 }],
    rows: [
      '.k....k....',
      '.kk...kk...',
      '.kwk..kwk..',
      '.kwwk.kwwk.',
      '.kwwk.kwwk.',
      '.kwwwkkwwwk',
      '..kkwwkkwwk',
      '.kwwwwwwwk.',
      '..kwwwwwwk.',
      '...kwwwwk..',
      '....kkkk...',
    ],
  },
  4: {
    left: -7,
    top: -16,
    clears: [{ left: -7, top: -10, right: 7, bottom: -5 }],
    rows: [
      '.k..........k.',
      '.kk........kk.',
      '.kwk......kwk.',
      '.kwwk....kwwk.',
      '.kwwk....kwwk.',
      '.kwwwk..kwwwk.',
      '..kkwwkkwwkk..',
      '.kwwwwkkwwwwk.',
      '.kkwwwwwwwwkk.',
      '...kwwwwwwk...',
      '....kkwwkk....',
    ],
  },
};

const EYES = {
  0: { left: -4, top: -7, rows: ['kk....kk', 'yek..key', '.yk..ky.'] },
  1: { left: -3, top: -7, rows: ['kkk..k', '.yekke', '..yy.y'] },
  2: { left: -6, top: -6, rows: ['kkk', 'yek', '.yy'] },
};

const MANES = {
  4: {
    left: -1,
    top: -5,
    rows: ['ww', 'ww', 'sw', 'ww', 'ws', 'ww', 'sw', 'ww', 'ws', 'ww', 'ww'],
  },
};

const STRIPES = {
  0: {
    left: -5,
    top: -2,
    onlyOver: COAT,
    rows: [
      '.w......w.',
      '.ww....ww.',
      '..ww..ww..',
      '...wwww...',
      '.w..ww..w.',
      'ww......ww',
      '.w......w.',
    ],
  },
  1: {
    left: -7,
    top: -6,
    onlyOver: COAT,
    rows: [
      '........www..',
      '.........ww..',
      '.............',
      '.ww..ww..ww..',
      '..ww..ww..ww.',
      '.ww..ww..ww..',
      'ww..ww..ww...',
      '.ww..ww..ww..',
    ],
  },
  2: {
    left: -8,
    top: -8,
    onlyOver: COAT,
    rows: [
      '.........www..',
      '..........ww..',
      '..............',
      '.........www..',
      '..........ww..',
      '.ww...ww......',
      '..ww...ww..ww.',
      '.ww...ww..ww..',
      'ww...ww..ww...',
      '.ww...ww..ww..',
      '..w....w...w..',
    ],
  },
  3: {
    left: -6,
    top: -6,
    onlyOver: COAT,
    rows: [
      '.......www..',
      '........ww..',
      '............',
      '......www...',
      '.ww..ww.....',
      '..ww..ww..ww',
      '.ww..ww..ww.',
      'ww..ww..ww..',
      '.ww..ww..ww.',
    ],
  },
  4: {
    left: -6,
    top: -4,
    onlyOver: COAT,
    rows: [
      '..ww....ww..',
      '.ww......ww.',
      '............',
      'ww........ww',
      '.ww......ww.',
      '............',
      '.ww......ww.',
    ],
  },
};

const LEG_RINGS = {
  left: -16,
  top: 6,
  onlyOver: COAT,
  rows: [LEG_RING, '.', '.', LEG_RING],
};

export const zebstrika = {
  baseId: GIRAFARIG,
  keptColors: ['f2d23c', '3f9fdc'],
  materials: { '4e4e57': 'smooth' },
  palette: { k: '000000', w: 'f4f0ec', s: 'd2cbc6', y: 'f2d23c', e: '3f9fdc' },
  recolors: [
    {
      mark: 'center',
      directions: [1, 2],
      within: { left: -20, top: -20, right: -6, bottom: -4 },
      colors: WHITENED,
    },
    {
      mark: 'center',
      directions: [3],
      within: { left: -20, top: -8, right: -5, bottom: 3 },
      colors: WHITENED,
    },
    {
      mark: 'center',
      directions: [4],
      within: { left: -1, top: -1, right: 2, bottom: 5 },
      colors: WHITENED,
    },
    {
      directions: [0],
      within: { left: -1, top: -10, right: 0, bottom: -5 },
      colors: { ffffff: 'f4f0ec', fff79f: 'f4f0ec', d7bf67: 'f4f0ec' },
    },
    { directions: [0], within: { left: -4, top: -4, right: 4, bottom: 0 }, colors: DARKENED },
    { directions: [1, 2], within: { left: -1, top: -6, right: 6, bottom: 1 }, colors: DARKENED },
    {
      colors: {
        fff700: '4e4e57',
        dfb700: '43434c',
        a76f00: '34343b',
        d7bf67: '43434c',
        b78727: '34343b',
        fff79f: '4e4e57',
        ffffff: '4e4e57',
        '773f00': '34343b',
        a75f1f: '43434c',
        ff8faf: 'f4f0ec',
        ffc7d7: 'f4f0ec',
        e73f67: 'd2cbc6',
      },
    },
  ],
  tones: {
    '4e4e57': { light: '6a6a75', dark: '34343b' },
    f4f0ec: { dark: 'd2cbc6' },
  },
  markFixes: [
    { mark: 'head', action: 'attack', direction: 3, columns: [4, 5, 6, 7, 8], x: -2, y: 6 },
  ],
  pieces: [
    { mark: 'center', directions: STRIPES },
    {
      mark: 'center',
      directions: { 0: LEG_RINGS, 1: LEG_RINGS, 2: LEG_RINGS, 3: LEG_RINGS, 4: LEG_RINGS },
    },
    { mark: 'head', actions: CALM_ACTIONS, directions: MANES },
    { mark: 'head', actions: CALM_ACTIONS, directions: HORNS },
    { mark: 'head', actions: CALM_ACTIONS, directions: EYES },
  ],
};
