export const ELEMENT_TYPES = Object.freeze(['fire', 'flying']);

export const ERUPTION_SHAPES = Object.freeze({
  fire: Object.freeze(['circle', 'band']),
  flying: Object.freeze(['circle']),
});

export const ELEMENT_TILE = 64;
export const ELEMENT_BLOCK = 128;
export const ELEMENT_BODY_FRAMES = 4;
export const ELEMENT_CELLS = Object.freeze({ warning: 0, body: 1 });
export const ELEMENT_COLUMNS = ELEMENT_CELLS.body + ELEMENT_BODY_FRAMES;

export const ELEMENT_SHEET = Object.freeze({
  width: ELEMENT_COLUMNS * ELEMENT_BLOCK,
  height: ELEMENT_TYPES.length * ELEMENT_BLOCK,
});

export const ERUPTION = Object.freeze({
  cell: Object.freeze({ width: 56, height: 72 }),
  baseY: 62,
  burst: 8,
  loop: 4,
});

export const ERUPTION_COLUMNS = ERUPTION.burst + ERUPTION.loop;
