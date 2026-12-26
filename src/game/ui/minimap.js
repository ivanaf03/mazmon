import { MAP_STATES, currentCell, revealedBounds } from '../../core/run/minimap.js';
import { roomFrameOf } from '../rooms/roomFrame.js';
import { drawMapIcons, drawMapLink, drawMapRoom, mapIconsOf } from './mapRoom.js';
import { DURATIONS, FILLS, HUD_MINIMAP } from './theme.js';

const CELL = { width: 11, height: 9, gap: 2 };
const REACH = 2;
const CELLS_PER_SIDE = 2 * REACH + 1;
const PADDING = 3;
const LINK_WIDTH = 3;
const OUTLINE = 1;
const HIDDEN = 0;
const VISIBLE = 1;

function plateSizeOf({ columns, rows }) {
  return {
    width: columns * (CELL.width + CELL.gap) - CELL.gap + 2 * PADDING,
    height: rows * (CELL.height + CELL.gap) - CELL.gap + 2 * PADDING,
  };
}

export function minimapArea(layout) {
  const frame = roomFrameOf(layout);
  const size = plateSizeOf({ columns: CELLS_PER_SIDE, rows: CELLS_PER_SIDE });
  return {
    x: frame.x + frame.width - HUD_MINIMAP.inset - size.width,
    y: frame.y + HUD_MINIMAP.inset,
    ...size,
  };
}

export function createMinimap(scene, layout) {
  const area = minimapArea(layout);
  const graphics = scene.add.graphics({ cleanAlpha: true }).setAlpha(HIDDEN);
  let here = null;
  let origin = null;
  let covered = false;
  let mapOpen = false;

  const isInReach = ({ x, y }) => Math.abs(x - here.x) <= REACH && Math.abs(y - here.y) <= REACH;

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

  function drawPlate(shownCells) {
    const bounds = revealedBounds(shownCells);
    const { width, height } = plateSizeOf(bounds);
    const left = area.x + area.width - width;
    origin = {
      x: left + PADDING - bounds.x * (CELL.width + CELL.gap),
      y: area.y + PADDING - bounds.y * (CELL.height + CELL.gap),
    };
    graphics.fillStyle(FILLS.plate.color, FILLS.plate.alpha).fillRect(left, area.y, width, height);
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
      const shownCells = cells.filter(isInReach);
      graphics.clear();
      drawPlate(shownCells);
      links
        .filter(({ from, to }) => isInReach(from) && isInReach(to))
        .forEach(({ from, to }) =>
          drawMapLink(graphics, {
            start: middleOf(from),
            end: middleOf(to),
            thickness: LINK_WIDTH,
          }),
        );
      drawOutline();
      shownCells.forEach(drawCell);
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
