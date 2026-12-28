export const MOTIF_CELL = Object.freeze({ width: 24, height: 32 });

export const MOTIF_BASE_Y = 27;

export const MOTIF_FRAMES = Object.freeze({ burst: 5, loop: 3 });

export const MOTIF_TYPES = Object.freeze([
  'normal',
  'fire',
  'water',
  'grass',
  'electric',
  'ice',
  'fighting',
  'poison',
  'ground',
  'flying',
  'psychic',
  'bug',
  'rock',
  'ghost',
  'dragon',
  'dark',
  'steel',
  'fairy',
]);

export const MOTIF_COLUMNS = MOTIF_FRAMES.burst + MOTIF_FRAMES.loop;
