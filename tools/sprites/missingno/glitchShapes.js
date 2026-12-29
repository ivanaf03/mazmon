const DIAGONAL = Math.SQRT1_2;

export const DIRECTIONS = [
  { x: 0, y: 1, column: 5 },
  { x: DIAGONAL, y: DIAGONAL, column: 8 },
  { x: 1, y: 0, column: 10 },
  { x: DIAGONAL, y: -DIAGONAL, column: 8 },
  { x: 0, y: -1, column: 5 },
  { x: -DIAGONAL, y: -DIAGONAL, column: 2 },
  { x: -1, y: 0, column: 0 },
  { x: -DIAGONAL, y: DIAGONAL, column: 2 },
];

export const BODY = {
  width: 24,
  height: 28,
  column: { width: 14, height: 14 },
  feetBelowCenter: 7,
  cell: 2,
};

export const COLORS = {
  noise: ['#f6eefc', '#cdb4e6', '#9a78c4', '#5b3f86', '#241534'],
  weights: [3, 4, 4, 3, 3],
  strays: ['#ff8f6b', '#6be0d6'],
  edge: '#ffffff',
  backdrop: '#241534',
  backdropBand: '#3a2358',
};

export const FRAME_SIZES = {
  idle: { width: 48, height: 56 },
  walk: { width: 48, height: 56 },
  attack: { width: 88, height: 88 },
  shoot: { width: 88, height: 88 },
  charge: { width: 72, height: 72 },
  hurt: { width: 56, height: 64 },
};

const CALM = { tear: 0, holes: 0, scatter: 0, inverted: false };

const GLITCHES = {
  idle: [{}, { tear: 1 }, {}, { tear: 2 }],
  walk: [{ tear: 2 }, {}, { tear: 2 }, {}],
  attack: [
    { tear: 1 },
    { tear: 3, holes: 0.1 },
    { tear: 5, holes: 0.3, scatter: 5 },
    { tear: 7, holes: 0.45, scatter: 9 },
    { tear: 7, holes: 0.45, scatter: 11 },
    { tear: 5, holes: 0.3, scatter: 6 },
    { tear: 2, holes: 0.1, scatter: 2 },
    {},
  ],
  shoot: [
    { tear: 1 },
    { tear: 2, holes: 0.1 },
    { tear: 3, holes: 0.2, scatter: 8 },
    { tear: 3, holes: 0.25, scatter: 14 },
    { tear: 2, holes: 0.15, scatter: 18 },
    {},
  ],
  charge: Array.from({ length: 10 }, (unused, frame) => ({
    tear: 1 + (frame % 3),
    holes: 0.12,
    scatter: 14 - frame,
  })),
  hurt: [
    { tear: 4, inverted: true },
    { tear: 6, holes: 0.2, inverted: true },
  ],
};

export function glitchesOf(action) {
  return GLITCHES[action].map((glitch) => ({ ...CALM, ...glitch }));
}
