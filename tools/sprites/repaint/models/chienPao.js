const ABSOL = 359;

const HEADS = {
  0: {
    left: -9,
    top: -11,
    clears: [{ left: -16, top: -24, right: 12, bottom: -1 }],
    rows: [
      '...........kkk.....',
      '..........kebek....',
      '..........kdkak....',
      '...kkk...kek.kkk...',
      '..kebekkkkkkkebek..',
      '..kbeeeeeeeeeeebk..',
      '..keeeeeaeaeeeeek..',
      'kk.keeeeeeeeeeek.kk',
      'kiikkyyeeeeeyykkiik',
      '.kaiekyweeewykeiak.',
      '..kkkeeeeaeeeekkk..',
      '....kdsteketsdk....',
      '.....kstk.kstk.....',
      '.....kstk.kstk.....',
      '.....kstk.kstk.....',
      '.....kiik.kiik.....',
      '.....kiik.kiik.....',
      '......kk...kk......',
    ],
  },
  1: {
    left: -10,
    top: -9,
    clears: [{ left: -14, top: -14, right: 8, bottom: -1 }],
    rows: [
      '...kkk......kkk...',
      '..kebek....kebek..',
      '..kbeekkkkkkeebk..',
      '..keeeeeeeeeeeek..',
      '..keeeeeeaeaeeek..',
      'kkkeeeeeeeeeeeek..',
      'kiikeekyyeeeeyyk..',
      '.kiieekwyeeeewyk..',
      '..kkeeeeeeeeaeekik',
      '...kdeesteeestekk.',
      '....kkkstkkkstk...',
      '......kstk.kstk...',
      '......kstk.kstk...',
      '......kstk.kstk...',
      '......kiik.kiik...',
      '......kiik.kiik...',
      '.......kk...kk....',
    ],
  },
  2: {
    left: -9,
    top: -10,
    clears: [{ left: -9, top: -10, right: 6, bottom: 1 }],
    rows: [
      '..kkk..........',
      '..kebk.kkk.....',
      '.kkeekkebkk....',
      '.kbeeeeeeeek...',
      '.keeeeeeeeeekk.',
      '.keeeeeeakkeeek',
      'kkeeeeeekyweeak',
      'iikkeeeeeeeeeek',
      'kiiikeeeeeeeekk',
      '..kkkeeeekstkk.',
      '..keeeeeekstk..',
      '..keeeeeekstk..',
      '..eeeeeeekstk..',
      '...eeeeekkstk..',
      '.........kiik..',
      '.........kiik..',
      '..........kk...',
    ],
  },
  3: {
    left: -9,
    top: -9,
    clears: [{ left: -10, top: -10, right: 6, bottom: 0 }],
    rows: [
      '...kkk....kk..',
      '..kebek..kebk.',
      '..kbeekkkeebk.',
      '..keeeeeeeeek.',
      '..keeaeeaeeek.',
      '..keeeeeeeeekk',
      '..keeeaeeeekik',
      '..kdeeeeeekiik',
      '..kdeeeeedkkk.',
      '...keeeeeek...',
      '..keeeeeeek...',
      '..eeeeeeeek...',
      '...eeeeeeek...',
      '.eeeeeeeeee...',
    ],
  },
  4: {
    left: -8,
    top: -7,
    clears: [{ left: -14, top: -16, right: 14, bottom: 0 }],
    rows: [
      '...kkk.....kkk...',
      '..kebek...kebek..',
      '..kbeekkkkkeebk..',
      '..keeeeeeeeeeek..',
      '..keeeaeeeaeeek..',
      'kkkeeeeeeeeeeekkk',
      'kikeeeeeaeeeeekik',
      '.kkdeeeeeeeeedkk.',
      '...kkdeeeeedkk...',
      '..kdeeeeeeeeedk..',
      '..keeeekkkeeeek..',
      '..kaeekeeekeeak..',
      '..kaeekeaekeeak..',
      '..kdeekeeekeedk..',
      '..kdeeekekeeedk..',
      '..kdeeekekeeedk..',
    ],
  },
};

const TAIL_ROWS = [
  '...kkkk...',
  '..keebek..',
  '.kbekkeak.',
  '.keak.kk..',
  '.keek.....',
  '.kbeak....',
  '..keeekk..',
  '..kkbeeek.',
  '....kkeeae',
  '......kkee',
];

const TAILS = {
  1: {
    left: -15,
    top: -13,
    clears: [{ left: -24, top: -16, right: 24, bottom: -5 }],
    rows: TAIL_ROWS,
  },
  2: {
    left: -15,
    top: -11,
    clears: [
      { left: -24, top: -16, right: 24, bottom: -5 },
      { left: -24, top: -4, right: -9, bottom: -3 },
    ],
    rows: TAIL_ROWS,
  },
  3: {
    left: -15,
    top: -10,
    clears: [
      { left: -24, top: -16, right: 24, bottom: -6 },
      { left: -24, top: -5, right: -9, bottom: -2 },
    ],
    rows: TAIL_ROWS,
  },
};

const BACKS = {
  1: {
    left: -9,
    top: -4,
    rows: ['..kkkkkkkkkk', '.kbeeeeeeeee', 'kbeeeeeeeeee', 'keeeeeeeedde', 'keedeeeeeddd'],
  },
  3: { left: -6, top: -6, rows: ['...kkkkkkk', '.kkeeeeeee', 'kbeeeeeeee', '.eeeeeeeee'] },
};

const CROUCHED_BELLY = {
  1: { left: -6, top: 1, rows: ['eeeeeeeee', 'eeeeeeeee', 'ddddddddd', 'kkkkkkkkk'] },
};

const COAT = ['ffffff', 'd3e4f5'];
const DIAMOND_ROWS = ['.a...a.', 'aa..aa.', 'a...a..'];

const SPOTS = {
  1: { left: -7, top: -1, onlyOver: COAT, rows: ['..a..', '.aa..', '.a...'] },
  2: { left: -6, top: -1, onlyOver: COAT, rows: DIAMOND_ROWS },
  3: { left: -6, top: 0, onlyOver: COAT, rows: DIAMOND_ROWS },
};

export const chienPao = {
  baseId: ABSOL,
  keptColors: ['2f5fc0'],
  palette: {
    k: '000000',
    e: 'ffffff',
    d: 'd3e4f5',
    b: 'd3e4f5',
    a: '6f9fd6',
    y: '2f5fc0',
    w: 'cfe6ff',
    s: '1d4652',
    t: '3fa596',
    i: '9edcf5',
  },
  recolors: [
    {
      colors: {
        d7dfdf: 'ffffff',
        afb7bf: 'd3e4f5',
        '7f8f97': 'b4cdeb',
        '47676f': '9fbbe0',
        '9f0000': '2f5fc0',
        d73f00: '2f5fc0',
      },
    },
  ],
  tones: {
    ffffff: { dark: 'c6daf0' },
    d3e4f5: { dark: '9fbbe0' },
  },
  pieces: [
    { mark: 'center', directions: TAILS },
    { mark: 'center', directions: BACKS },
    { mark: 'center', directions: CROUCHED_BELLY, actions: ['charge'] },
    { mark: 'center', directions: SPOTS },
    { mark: 'head', directions: HEADS },
  ],
};
