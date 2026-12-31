import { KIT_TEXTURE } from '../../assets/kitArt.js';

const EDGES = {
  board: 16,
  panel: 8,
  'panel-raised': 8,
  slot: 3,
  plaque: 3,
  button: 5,
};
const TILED_FACES = new Set(['board', 'panel', 'panel-raised']);
const TILED_WIDTHS = new Set([...TILED_FACES, 'button']);

export const PLAQUE = 'plaque';
export const SLOT_LOOKS = Object.freeze({
  normal: 'slot-normal',
  lit: 'slot-lit',
  focus: 'slot-focus',
});

export function dress(scene, frame, { x, y, width, height }) {
  const family = frame in EDGES ? frame : frame.split('-')[0];
  const edges = Array(4).fill(EDGES[family]);
  const tiling = [TILED_WIDTHS.has(family), TILED_FACES.has(family)];
  return scene.add
    .nineslice(x, y, KIT_TEXTURE, frame, width, height, ...edges, ...tiling)
    .setOrigin(0);
}

export function wearLook(piece, look) {
  return piece.setFrame(look, false, false);
}

export function slotLook({ focused = false, hovered = false }) {
  if (focused) return SLOT_LOOKS.focus;
  return hovered ? SLOT_LOOKS.lit : SLOT_LOOKS.normal;
}
