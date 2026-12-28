export const CAP_COLORS = {
  K: [0, 0, 0],
  R: [216, 40, 42],
  D: [152, 24, 32],
  W: [255, 255, 255],
  G: [47, 158, 68],
  Y: [255, 247, 0],
  S: [167, 111, 0],
};

const FRONT = {
  left: -7,
  top: -11,
  rows: [
    '....KKKKK....',
    '...KWWWWWK...',
    '..KWWGGGWWK..',
    '..KRWWGWWRK..',
    '.KRRRWWWRRRK.',
    'KRRRRRRRRRRRK',
    'KDDDDDDDDDDDK',
    '.KSSSSSSSSSK.',
  ],
};

const FRONT_SIDE = {
  left: -8,
  top: -12,
  rows: [
    '.....KKKKK....',
    '...KKRWWWWK...',
    '..KRRRWWWWWK..',
    '.KRRRRWGGGWK..',
    'KRRRRRWWGWWRK.',
    'KRRRRRRWWWRRRK',
    'KRRRRRRRRRRRRK',
    'KDRRRRRRRDDDK.',
    '.KDDDDDDDKK...',
    '..KKKKKKK.....',
  ],
};

const SIDE = {
  left: -9,
  top: -12,
  earsAbove: -9,
  rows: [
    '.....KKKK......',
    '...KKRRWWK.....',
    '..KRRRRWWWK....',
    '.KRRRRRWGGWK...',
    '.KRRRRRWWGWK...',
    '.KRRRRRRWWWKK..',
    '.KDRRRRRRRRRRK.',
    '.KDDDRRRDDDDDDK',
    '..KKKDDDKKKKKK.',
  ],
};

const BACK_SIDE = {
  left: -9,
  top: -9,
  rows: [
    '...KKKKK......',
    '.KKRRRRRKK....',
    'KRRRRRRRWWK...',
    'KRRRRRRRRWWK..',
    'KRRRRRRRRWWK..',
    'KRRRRRRRRRRKK.',
    'KDRRRRRRRRRRRK',
    '.KDDRRRRRRDDK.',
    '..KKDDDDDKKK..',
  ],
};

const BACK = {
  left: -6,
  top: -9,
  rows: [
    '....KKKK....',
    '..KKRRRRKK..',
    '.KRRRRRRRRK.',
    'KRRRRRRRRRRK',
    'KRRRRRRRRRRK',
    'KRRRRKKRRRRK',
    'KRRRKYYKRRRK',
    'KDDDDDDDDDDK',
    '.KKKKKKKKKK.',
  ],
};

export const CAPS_BY_DIRECTION = [
  { shape: FRONT },
  { shape: FRONT_SIDE },
  { shape: SIDE },
  { shape: BACK_SIDE },
  { shape: BACK },
  { shape: BACK_SIDE, isMirrored: true },
  { shape: SIDE, isMirrored: true },
  { shape: FRONT_SIDE, isMirrored: true },
];

const POSES = {
  still: 0,
  lunge: 1,
  leftStep: 2,
  rightStep: 3,
  tense: 4,
  hurt: 5,
};

const STAY = [0, 0];

const SHIFTS_BY_SHAPE = new Map([
  [FRONT, [STAY, [0, -1], STAY, STAY, STAY, STAY]],
  [FRONT_SIDE, [STAY, STAY, STAY, STAY, STAY, STAY]],
  [SIDE, [STAY, STAY, STAY, STAY, STAY, [0, -1]]],
  [BACK_SIDE, [STAY, [-2, 0], [2, 0], [2, 1], [2, 0], [1, 1]]],
  [BACK, [STAY, STAY, STAY, [1, 0], [0, 1], STAY]],
]);

export function shiftOf(shape, pose) {
  const [x, y] = SHIFTS_BY_SHAPE.get(shape)[pose];
  return { x, y };
}

const { still, lunge, leftStep, rightStep, tense, hurt } = POSES;

export const POSES_BY_ACTION = {
  idle: [still, ...Array(5).fill(lunge)],
  walk: [still, leftStep, still, rightStep],
  attack: [still, still, leftStep, ...Array(6).fill(lunge), still],
  shoot: [...Array(4).fill(still), ...Array(7).fill(tense)],
  charge: Array(10).fill(tense),
  hurt: [hurt, hurt],
};
