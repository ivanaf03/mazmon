import { roomFrameOf } from '../rooms/roomFrame.js';
import { drawMinimap, minimapSize } from './minimap.js';
import { DURATIONS, HUD_BADGE, TEXT_STYLES } from './theme.js';

const TOP_RIGHT = [1, 0];
const LABEL_HEIGHT = 14;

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

export function createFloorBadge(scene, layout) {
  const label = scene.add.text(0, 0, '', TEXT_STYLES.chip).setOrigin(...TOP_RIGHT);
  const minimap = scene.add.graphics();
  const parts = [label, minimap];
  let covered = false;

  function draw(room, title) {
    const area = floorBadgeArea(layout, room.grid);
    const right = area.x + area.width;
    label.setPosition(right, area.y).setText(title);
    const size = minimapSize(room.grid);
    drawMinimap(minimap, room, { x: right - size.width, y: area.y + LABEL_HEIGHT });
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

  return { draw, setCovered };
}
