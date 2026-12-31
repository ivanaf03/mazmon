const STYLES = {
  idle: {
    breathe: [
      { duration: 500 },
      { duration: 150, squash: 0.97 },
      { duration: 300, squash: 0.94, accent: 'idle' },
      { duration: 150, squash: 0.97 },
    ],
    float: [
      { duration: 250 },
      { duration: 250, lift: 1 },
      { duration: 250, lift: 2, accent: 'idle' },
      { duration: 250, lift: 1 },
    ],
  },
  walk: {
    step: [
      { duration: 133, step: 0 },
      { duration: 100, step: 1 },
      { duration: 133, step: 2 },
      { duration: 100, step: 3 },
    ],
  },
  attack: {
    lunge: [
      { duration: 67, forward: -2 },
      { duration: 83, forward: -3, squash: 0.94 },
      { duration: 33, forward: 4, accent: 'attack', amount: 0.5 },
      { duration: 33, forward: 9, accent: 'attack' },
      { duration: 117, forward: 11, accent: 'attack' },
      { duration: 67, forward: 7, accent: 'attack', amount: 0.5 },
      { duration: 50, forward: 3 },
      { duration: 50 },
    ],
    slam: [
      { duration: 67, squash: 0.9 },
      { duration: 67, lift: 5, squash: 1.05 },
      { duration: 67, lift: 9, forward: 3, accent: 'attack' },
      { duration: 50, lift: 6, forward: 6, accent: 'attack' },
      { duration: 33, forward: 8, squash: 0.86, accent: 'attack' },
      { duration: 117, forward: 8, squash: 0.92, accent: 'attack' },
      { duration: 67, forward: 4 },
      { duration: 50 },
    ],
    peck: [
      { duration: 67, forward: -1, lift: 1 },
      { duration: 67, forward: -3, lift: 2 },
      { duration: 33, forward: 5, squash: 0.94, accent: 'attack' },
      { duration: 117, forward: 7, squash: 0.9, accent: 'attack' },
      { duration: 67, forward: 3, accent: 'attack' },
      { duration: 50 },
    ],
    spin: [
      { duration: 67, squash: 0.94 },
      { duration: 50, forward: 2, accent: 'attack', direction: 2 },
      { duration: 50, forward: 5, accent: 'attack', direction: 4 },
      { duration: 50, forward: 8, accent: 'attack', direction: 6 },
      { duration: 83, forward: 9, accent: 'attack' },
      { duration: 67, forward: 5 },
      { duration: 50 },
    ],
  },
  shoot: {
    recoil: [
      { duration: 83, squash: 0.96 },
      { duration: 83, forward: -1, squash: 0.93 },
      { duration: 50, forward: 2, squash: 1.04, accent: 'shoot' },
      { duration: 117, forward: -2, accent: 'shoot' },
      { duration: 67, forward: -1, accent: 'shoot' },
      { duration: 50 },
    ],
    hover: [
      { duration: 83, lift: 1 },
      { duration: 83, lift: 3, forward: -1 },
      { duration: 50, lift: 2, forward: 2, accent: 'shoot' },
      { duration: 117, lift: 2, forward: -2, accent: 'shoot' },
      { duration: 67, lift: 1, accent: 'shoot' },
      { duration: 50 },
    ],
  },
  charge: {
    crouch: [0, 1, 0, -1, 0, 1, 0, -1, 0, 1].map((side, frame) => ({
      duration: 33,
      side,
      squash: frame === 0 || frame === 9 ? 0.96 : 0.92,
      accent: 'charge',
    })),
    rise: [0, 1, 0, -1, 0, 1, 0, -1, 0, 1].map((side, frame) => ({
      duration: 33,
      side,
      lift: frame === 0 || frame === 9 ? 1 : 3,
      accent: 'charge',
    })),
  },
  hurt: {
    flinch: [
      { duration: 33, forward: -2, lift: 1, accent: 'hurt' },
      { duration: 133, forward: -4, squash: 0.96, accent: 'hurt' },
    ],
  },
};

export const ACTIONS = Object.keys(STYLES);

export const DEFAULT_STYLES = {
  idle: 'breathe',
  walk: 'step',
  attack: 'lunge',
  shoot: 'recoil',
  charge: 'crouch',
  hurt: 'flinch',
};

export function posesFor(model, action) {
  const chosen = model.actions?.[action] ?? DEFAULT_STYLES[action];
  if (Array.isArray(chosen)) return chosen;
  const poses = STYLES[action][chosen];
  if (!poses) throw new Error(`overworld model ${model.id}: unknown ${action} style "${chosen}"`);
  return poses;
}
