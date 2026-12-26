import { roomFrameOf } from '../rooms/roomFrame.js';
import { drawMinimap, minimapSize } from './minimap.js';
import { DURATIONS, FILLS, HUD_BADGE, SPACING, TEXT_STYLES } from './theme.js';

const TOP_RIGHT = [1, 0];
const LABEL_HEIGHT = 14;
const COIN_OFFSET = 2;

export function floorBadgeArea(layout, grid) {
  const frame = roomFrameOf(layout);
  const size = minimapSize(grid);
  const width = Math.max(size.width, HUD_BADGE.minimumWidth);
  return {
    x: frame.x + frame.width - HUD_BADGE.inset - width,
    y: frame.y + HUD_BADGE.inset,
    width,
    height: LABEL_HEIGHT + size.height,
  };
}

export function coinAnchor(layout, grid) {
  const area = floorBadgeArea(layout, grid);
  return { x: area.x + area.width, y: area.y + area.height + COIN_OFFSET + LABEL_HEIGHT / 2 };
}

export function createFloorBadge(scene, layout) {
  const plate = scene.add
    .rectangle(0, 0, 1, 1, FILLS.plate.color, FILLS.plate.alpha)
    .setOrigin(...TOP_RIGHT);
  const label = scene.add.text(0, 0, '', TEXT_STYLES.body).setOrigin(...TOP_RIGHT);
  const minimap = scene.add.graphics();
  const coins = scene.add.text(0, 0, '', TEXT_STYLES.body).setOrigin(...TOP_RIGHT);
  const parts = [plate, label, minimap, coins];
  let covered = false;
  let minimapWidth = 0;

  function fitPlate() {
    const width = Math.max(label.width, minimapWidth, coins.width) + SPACING.small * 2;
    plate.setPosition(label.x + SPACING.small, label.y);
    plate.setSize(width, coins.y + coins.height - label.y);
  }

  function draw(room, title) {
    const area = floorBadgeArea(layout, room.grid);
    const right = area.x + area.width;
    label.setPosition(right, area.y).setText(title);
    const size = minimapSize(room.grid);
    minimapWidth = size.width;
    drawMinimap(minimap, room, { x: right - size.width, y: area.y + LABEL_HEIGHT });
    coins.setPosition(right, area.y + area.height + COIN_OFFSET);
    fitPlate();
  }

  function showCoins(text) {
    coins.setText(text);
    fitPlate();
  }

  function setCovered(next) {
    if (next === covered) return;
    covered = next;
    scene.tweens.killTweensOf(parts);
    scene.tweens.add({
      targets: parts,
      alpha: covered ? HUD_BADGE.coveredAlpha : 1,
      duration: DURATIONS.badgeFade,
    });
  }

  return { draw, setCovered, showCoins };
}
