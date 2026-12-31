import { MAP_STATES, currentCell, revealedBounds } from '../../core/run/minimap.js';
import { roomFrameOf } from '../rooms/roomFrame.js';
import { drawMapIcons, drawMapLinks, drawMapRoom, mapIconsOf } from './mapRoom.js';
import { DURATIONS, FILLS, HUD_MINIMAP } from './theme.js';

const CELL = { width: 11, height: 9, gap: 5 };
const PADDING = 3;
const LINK_WIDTH = 3;
const ENTRANCE_DEPTH = 3;
const OUTLINE = 1;
const HIDDEN = 0;
const VISIBLE = 1;

function plateSizeOf({ columns, rows }) {
  return {
    width: columns * (CELL.width + CELL.gap) - CELL.gap + 2 * PADDING,
    height: rows * (CELL.height + CELL.gap) - CELL.gap + 2 * PADDING,
  };
}

export function minimapArea(layout, cells) {
  const frame = roomFrameOf(layout);
  const size = plateSizeOf(revealedBounds(cells));
  return {
    x: frame.x + frame.width - HUD_MINIMAP.inset - size.width,
    y: frame.y + HUD_MINIMAP.inset,
    ...size,
  };
}

export function createMinimap(scene, layout) {
  const graphics = scene.add.graphics({ cleanAlpha: true }).setAlpha(HIDDEN);
  let here = null;
  let origin = null;
  let covered = false;
  let mapOpen = false;

  function boxOf({ x, y }) {
    return {
      x: origin.x + x * (CELL.width + CELL.gap),
      y: origin.y + y * (CELL.height + CELL.gap),
      width: CELL.width,
      height: CELL.height,
    };
  }

  function middleOf(position) {
    const box = boxOf(position);
    return { x: box.x + Math.floor(box.width / 2), y: box.y + Math.floor(box.height / 2) };
  }

  function drawPlate(cells) {
    const area = minimapArea(layout, cells);
    const bounds = revealedBounds(cells);
    origin = {
      x: area.x + PADDING - bounds.x * (CELL.width + CELL.gap),
      y: area.y + PADDING - bounds.y * (CELL.height + CELL.gap),
    };
    graphics
      .fillStyle(FILLS.plate.color, FILLS.plate.alpha)
      .fillRect(area.x, area.y, area.width, area.height)
      .lineStyle(OUTLINE, FILLS.frame)
      .strokeRect(area.x, area.y, area.width, area.height);
  }

  function drawOutline() {
    const box = boxOf(here);
    graphics
      .fillStyle(FILLS.selection)
      .fillRect(
        box.x - OUTLINE,
        box.y - OUTLINE,
        box.width + 2 * OUTLINE,
        box.height + 2 * OUTLINE,
      );
  }

  function drawCell(cell) {
    const box = boxOf(cell);
    drawMapRoom(graphics, cell.state, box);
    drawMapIcons(graphics, mapIconsOf(cell).slice(0, 1), box);
  }

  function targetAlpha() {
    const isCalm = here !== null && here.state !== MAP_STATES.combat;
    if (!isCalm || mapOpen) return HIDDEN;
    return covered ? HUD_MINIMAP.coveredAlpha : VISIBLE;
  }

  function refresh() {
    scene.tweens.killTweensOf(graphics);
    scene.tweens.add({
      targets: graphics,
      alpha: targetAlpha(),
      duration: DURATIONS.minimapFade,
    });
  }

  return {
    draw({ cells, links }) {
      here = currentCell(cells);
      graphics.clear();
      drawPlate(cells);
      drawMapLinks(graphics, links, {
        middleOf,
        thickness: LINK_WIDTH,
        depth: ENTRANCE_DEPTH,
      });
      drawOutline();
      cells.forEach(drawCell);
      refresh();
    },
    setCovered(isCovered) {
      covered = isCovered;
      refresh();
    },
    setMapOpen(isOpen) {
      mapOpen = isOpen;
      refresh();
    },
  };
}
