import { isTouchDevice } from '../../platform/touchMode.js';
import { KIT_TEXTURE } from '../assets/kitArt.js';
import { dress } from '../ui/kit/skin.js';
import { DEPTHS, FILLS, HUD_STRIP, SIDE_PANEL_WIDTH } from '../ui/theme.js';
import { SCREEN } from '../ui/viewport.js';

const MARGIN_TILES = 24;
const STRIP_FRAME = 'strip';

function wallAreas({ x, y, width, height }, margin) {
  const outerWidth = width + margin * 2;
  return [
    { x: x - margin, y, width: margin, height },
    { x: x + width, y, width: margin, height },
    { x: x - margin, y: y - margin, width: outerWidth, height: margin },
    { x: x - margin, y: y + height, width: outerWidth, height: margin },
  ];
}

function addStrips(scene, { x, width }, margin) {
  const { height } = HUD_STRIP;
  const strip = (y) =>
    scene.add.tileSprite(x - margin, y, width + margin * 2, height, KIT_TEXTURE, STRIP_FRAME);
  return [strip(0), strip(SCREEN.height - height).setFlipY(true)];
}

function addSidePanel(scene, { x, y, height }) {
  return dress(scene, 'panel', { x: x - SIDE_PANEL_WIDTH, y, width: SIDE_PANEL_WIDTH, height });
}

function cover(scene, { x, y, width, height }) {
  return scene.add.rectangle(x, y, width, height, FILLS.background);
}

export function fillSurroundings(scene, { frame, layout, textureKey }) {
  const margin = MARGIN_TILES * layout.tileSize;
  const wallTiles = ({ x, y, width, height }) =>
    scene.add
      .tileSprite(x, y, width, height, textureKey, layout.wallTiles.fill)
      .setTint(FILLS.surroundings);
  const walls = wallAreas(frame, margin).map((area) =>
    isTouchDevice ? wallTiles(area) : cover(scene, area),
  );
  const woodwork = [addSidePanel(scene, frame), ...addStrips(scene, frame, margin)];
  [...walls, ...woodwork].forEach((part) => part.setOrigin(0).setDepth(DEPTHS.surroundings));
}
