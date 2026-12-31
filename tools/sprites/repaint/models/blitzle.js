const MUDBRAY = 749;
const COAT = ['4e4e57', '3a3a42', '2b2b31'];

const BOLT = [
  '...k.....',
  '..kwk....',
  '..kwk....',
  '..kwwk...',
  '..kwwk.k.',
  '..kwwwkwk',
  '..kwwwwsk',
  '..kswwwsk',
  '...kswksk',
  '....kk.k.',
];

const BOLTS = {
  0: { left: -4, top: -18, rows: BOLT },
  1: { left: -3, top: -17, rows: BOLT },
  2: { left: -5, top: -16, rows: BOLT },
  3: { left: -6, top: -17, rows: BOLT },
  4: { left: -4, top: -15, rows: BOLT },
};

const EYES = {
  0: {
    left: -4,
    top: -6,
    rows: ['.yy...yy.', 'yek...key', 'yek...key', '.yy...yy.'],
  },
  1: { left: -5, top: -6, rows: ['.yy.', 'yeey', 'yeky', '.yy.'] },
  2: { left: -6, top: -5, rows: ['.yy.', 'yeey', 'yeky', '.yy.'] },
  3: { left: -2, top: -5, rows: ['yy', 'ek', 'yy'] },
};

const STRIPES = {
  0: { left: -3, top: 2, onlyOver: COAT, rows: ['ww...ww', '.wwwww.'] },
  1: {
    left: -4,
    top: -2,
    onlyOver: COAT,
    rows: ['.ww...w.', '.www..ww', '..ww.www', '..w.www.'],
  },
  2: {
    left: -5,
    top: -2,
    onlyOver: COAT,
    rows: ['..ww......w.', '..www....ww.', '...ww...www.', '...w...www..', '......ww....'],
  },
  3: {
    left: -4,
    top: -2,
    onlyOver: COAT,
    rows: ['.ww.....', '.www..w.', '..ww.ww.', '..w.www.', '....ww..'],
  },
  4: {
    left: -4,
    top: -2,
    onlyOver: COAT,
    rows: ['ww.....ww', '.ww...ww.', '.........', 'ww.....ww', '.w.....w.'],
  },
};

const SOCKS = {
  mark: 'center',
  within: { left: -30, top: 5, right: 30, bottom: 30 },
  colors: {
    '9f5f3f': 'f4f0ec',
    e7c7a7: 'f4f0ec',
    ffffff: 'f4f0ec',
    bf8f5f: 'd2cbc6',
    '8a6b4d': 'd2cbc6',
    804928: 'd2cbc6',
    '5c3d16': '2b2b31',
    '3f3737': '2b2b31',
    242222: '2b2b31',
  },
};

export const blitzle = {
  baseId: MUDBRAY,
  keptColors: ['f2d23c', '3f9fdc'],
  materials: { '4e4e57': 'smooth' },
  palette: { k: '000000', w: 'f4f0ec', s: 'd2cbc6', y: 'f2d23c', e: '3f9fdc' },
  recolors: [
    SOCKS,
    {
      colors: {
        '9f5f3f': '4e4e57',
        804928: '3a3a42',
        '5c3d16': '2b2b31',
        e46e42: '3f9fdc',
        '674f47': 'f4f0ec',
        '3f3737': 'd2cbc6',
        242222: 'b3aba6',
        '9f9f9f': '4e4e57',
        ffffff: '4e4e57',
        e7c7a7: '3a3a42',
        bf8f5f: '2b2b31',
        '8a6b4d': '3a3a42',
      },
    },
  ],
  tones: {
    '4e4e57': { light: '6a6a75', dark: '3a3a42' },
    f4f0ec: { dark: 'd2cbc6' },
  },
  pieces: [
    { mark: 'center', directions: STRIPES },
    { mark: 'head', directions: EYES },
    { mark: 'head', directions: BOLTS },
  ],
};
