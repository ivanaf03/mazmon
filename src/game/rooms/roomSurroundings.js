import { isTouchDevice } from '../../platform/touchMode.js';
import { DEPTHS, FILLS, HUD_STRIP } from '../ui/theme.js';
import { SCREEN } from '../ui/viewport.js';

const MARGIN_TILES = 24;

function wallAreas({ x, y, width, height }, margin) {
  const outerWidth = width + margin * 2;
  return [
    { x: x - margin, y, width: margin, height },
    { x: x + width, y, width: margin, height },
    { x: x - margin, y: y - margin, width: outerWidth, height: margin },
    { x: x - margin, y: y + height, width: outerWidth, height: margin },
  ];
}

function stripAreas({ x, width }, margin) {
  const { height } = HUD_STRIP;
  const span = { x: x - margin, width: width + margin * 2, height };
  return [
    { ...span, y: 0 },
    { ...span, y: SCREEN.height - height },
  ];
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
  const strips = isTouchDevice ? stripAreas(frame, margin).map((area) => cover(scene, area)) : [];
  [...walls, ...strips].forEach((part) => part.setOrigin(0).setDepth(DEPTHS.surroundings));
}
