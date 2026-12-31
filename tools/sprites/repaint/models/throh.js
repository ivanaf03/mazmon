const SAWK = 539;

const HEADS = {
  0: {
    left: -7,
    top: -8,
    rows: [
      '...kkkkkkkk...',
      '..kbccccbbbk..',
      '.kbccccccbbbk.',
      '.kbcccccccbbk.',
      'kbbnnccccnnbbk',
      'kbbbnnccnnbbbk',
      'kbwwkcnnckwwbk',
      'kbbbbcnncbbbbk',
      '.kbbbcnncbbbk.',
    ],
  },
  1: {
    left: -8,
    top: -8,
    rows: [
      '....kkkkkkk....',
      '..kkbcccbbbkk..',
      '.kbbccccccbbbk.',
      '.kbcccccccbbbk.',
      'kbbccccnncccnnk',
      'kbbbbbbbnncnnbk',
      'kbbbbwwkcnnkwwk',
      'kbbbbbbccnncbbk',
      '.kbbbbbccnncbk.',
      '.kkbbbbbbbbbkk.',
    ],
  },
  2: {
    left: -10,
    top: -8,
    rows: [
      '...kkkkkkkk...',
      '.kkbccccbbbkk.',
      '.kbccccccbbbk.',
      'kbbccccccccbbk',
      'kbbcccccccnnnk',
      'kbbbccccbbnnbk',
      'kbbbbbbbwwknnk',
      'kbbbbbbbbbcnnk',
      '.kbbbbbbbbcnk.',
      '.kkkbbbbbbbkk.',
    ],
  },
  3: {
    left: -9,
    top: -4,
    rows: [
      '....kkkkkkk....',
      '..kkbccccbbkk..',
      '..kbcccccccbbk.',
      '.kbbccccccccbbk',
      '.kbbbccccccbbbk',
      '.kbbbbbbbbbbbbk',
      '.kabbbbbbbbbbak',
      '.knaabbbbbbaank',
      '..nnnnnnnnnnnnk',
    ],
  },
  4: {
    left: -7,
    top: -4,
    rows: [
      '...kkkkkkkk...',
      '..kbccccbbbk..',
      '.kbccccccbbbk.',
      '.kbcccccccbbk.',
      'kbbccccccbbbbk',
      'kbbbbbbbbbbbbk',
      'kabbbbbbbbbbak',
      '.knnnnnnnnnnk.',
    ],
  },
};

const TORSOS = {
  0: {
    left: -7,
    top: 1,
    rows: [
      'knkbbbbbbbbknk',
      'hnnkaaaaaaknnh',
      'hhnnkaaaaknnhh',
      'hhhnnaaaannhhh',
      'ghhhnnaannhhhg',
      'gghhhnnnnhhhgg',
      'kgghhhnnhhhggk',
      'knnnnnnnnnnnnk',
      'khhhhgnnghhhhk',
    ],
  },
  1: {
    left: -8,
    top: 2,
    rows: [
      'hhnkkaaaaaaknnh',
      'hhhnnkaaaaknnhh',
      'hhhhnnaaaannhhh',
      'ghhhhnnaannhhhg',
      'gghhhhnnnnhhhgk',
      'kgnnnnnnnnnnnnk',
      'kghhhhhhnnhhhhk',
    ],
  },
  3: {
    left: -9,
    top: 5,
    rows: [
      '.hhhhhhhhhhhggk',
      '.hhhhhghhhhhggk',
      '.hhhhhhghhhhggk',
      '.ghhhhhhhhhhggk',
      '.nnnnnnnnnnnnnk',
      '.hhhhhhhhhhhggk',
    ],
  },
  4: {
    left: -7,
    top: 4,
    rows: [
      'hhhhhhhhhhhhhh',
      'hhhhghhhhghhhh',
      'hhhhhghhghhhhh',
      'ghhhhhgghhhhhg',
      'gghhhhgghhhhgg',
      'kghhhhhhhhhhgk',
      'knnnnnnnnnnnnk',
    ],
  },
};

const UPRIGHT_ACTIONS = ['idle', 'walk', 'attack', 'hurt'];
const SHORT_LEGS = [7, 9, 11];

export const throh = {
  baseId: SAWK,
  keptColors: ['ffffff'],
  palette: {
    k: '000000',
    a: '8c3032',
    b: 'bf4a42',
    c: 'e07a66',
    n: '35313c',
    w: 'ffffff',
    h: 'eae6dc',
    g: 'b8b2a6',
  },
  recolors: [
    {
      colors: {
        '67a7c7': 'e07a66',
        '1f77af': 'bf4a42',
        '174f76': 'bf4a42',
        afd7ff: 'e07a66',
        a4ccc0: 'eae6dc',
        c1f7ef: 'eae6dc',
        '679f8f': 'b8b2a6',
        '47676f': 'b8b2a6',
        '2d353a': '35313c',
      },
    },
  ],
  seams: {
    0: { columns: [-3, -2, 1, 2], removedRows: SHORT_LEGS },
    1: { columns: [-3, -2, 1, 2], removedRows: SHORT_LEGS },
    2: { columns: [-2, -1, 0, 1], removedRows: SHORT_LEGS },
    3: { columns: [1, 2, 3, 4], removedRows: SHORT_LEGS },
    4: { columns: [-3, -2, 1, 2], removedRows: SHORT_LEGS },
  },
  tones: {
    eae6dc: { light: 'fdfbf4', dark: 'b8b2a6' },
    b8b2a6: { dark: '8b857a' },
    bf4a42: { dark: '8c3032' },
    e07a66: { light: 'f09984' },
  },
  pieces: [
    { mark: 'head', directions: TORSOS, actions: UPRIGHT_ACTIONS },
    { mark: 'head', directions: HEADS },
  ],
};
