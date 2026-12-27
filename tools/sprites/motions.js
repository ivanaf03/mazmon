const REST = {
  side: 0,
  lift: 0,
  forward: 0,
  lean: 0,
  squash: 1,
  head: 0,
  arms: 0,
  stride: 0,
  flap: 0,
};

const CURVES = {
  idle: {
    durations: [500, 133, 200, 133],
    squash: [1, 0.98, 0.94, 0.98],
    arms: [0, 0.05, 0.1, 0.05],
    flap: [0, 0.4, 0, -0.4],
  },
  walk: {
    durations: [133, 100, 133, 100],
    lift: [0, 1, 0, 1],
    stride: [1, 0, -1, 0],
    flap: [0.5, 0, -0.5, 0],
  },
  attack: {
    durations: [67, 67, 33, 33, 67, 50, 50, 50],
    forward: [-1, -3, 4, 9, 10, 7, 3, 0],
    lift: [0, 0, 2, 2, 0, 0, 0, 0],
    lean: [-0.1, -0.22, 0.12, 0.3, 0.3, 0.18, 0.08, 0],
    arms: [0.3, 0.7, -0.6, -1.4, -1.5, -0.9, -0.4, 0],
    flap: [0.3, 0.7, 0, -0.6, -0.6, -0.3, 0, 0],
  },
  shoot: {
    durations: [83, 83, 50, 100, 67, 50],
    forward: [-1, -2, 1, 2, 1, 0],
    lean: [-0.08, -0.15, 0.08, 0.12, 0.05, 0],
    squash: [0.97, 0.94, 1.03, 1.03, 1, 1],
    head: [-0.2, -0.35, 0.15, 0.2, 0.1, 0],
    arms: [0.2, 0.4, -0.8, -0.9, -0.5, 0],
  },
  charge: {
    durations: [33, 33, 33, 33, 33, 33, 33, 33, 33, 33],
    side: [0, 1, 0, -1, 0, 1, 0, -1, 0, 1],
    squash: [0.96, 0.94, 0.92, 0.92, 0.92, 0.92, 0.92, 0.92, 0.94, 0.96],
    arms: [0.2, 0.3, 0.4, 0.4, 0.4, 0.4, 0.4, 0.4, 0.3, 0.2],
    head: [0.1, 0.15, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.15, 0.1],
  },
  hurt: {
    durations: [33, 133],
    forward: [-2, -4],
    lift: [1, 0],
    lean: [-0.15, -0.28],
    head: [-0.1, -0.2],
    arms: [-0.5, -0.8],
    flap: [0.5, 0.8],
  },
};

export const ACTIONS = Object.keys(CURVES);

export function durationsOf(action) {
  return CURVES[action].durations;
}

export function motionFrames(action) {
  const { durations, ...curves } = CURVES[action];
  return durations.map((unused, frame) => {
    const values = Object.entries(curves).map(([name, curve]) => [name, curve[frame]]);
    return { ...REST, ...Object.fromEntries(values) };
  });
}
