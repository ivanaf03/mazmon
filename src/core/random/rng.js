const FNV_OFFSET = 2166136261;
const FNV_PRIME = 16777619;
const MULBERRY_INCREMENT = 0x6d2b79f5;
const UINT32_RANGE = 4294967296;
const FLOOR_CHANNELS = [
  'map',
  'encounters',
  'allies',
  'boss',
  'specials',
  'secret',
  'legend',
  'champion',
];

function hashChannel(seed, name) {
  let hash = (FNV_OFFSET ^ seed) >>> 0;
  for (const character of name) {
    hash = Math.imul(hash ^ character.charCodeAt(0), FNV_PRIME);
  }
  return hash >>> 0;
}

function mulberry32(initialState) {
  let state = initialState;
  const roll = () => {
    state = (state + MULBERRY_INCREMENT) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / UINT32_RANGE;
  };
  return { roll, state: () => state };
}

export function createRandom(seed, savedStates = {}) {
  const channels = new Map();

  function open(name) {
    const generator = mulberry32(savedStates[name] ?? hashChannel(seed, name));
    channels.set(name, generator);
    return generator;
  }

  return {
    channel: (name) => (channels.get(name) ?? open(name)).roll,
    states: () => ({
      ...savedStates,
      ...Object.fromEntries([...channels].map(([name, generator]) => [name, generator.state()])),
    }),
  };
}

export function floorRandom(seed, floor) {
  const random = createRandom(seed);
  return Object.fromEntries(
    FLOOR_CHANNELS.map((name) => [name, random.channel(`${name}/${floor}`)]),
  );
}

export function roomRandom(seed, floor, cell) {
  return createRandom(seed).channel(`room/${floor}/${cell}`);
}
