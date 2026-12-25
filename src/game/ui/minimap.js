import { MINIMAP_STATES } from '../../core/run/minimap.js';
import { FILLS } from './theme.js';

const CELL = { width: 7, height: 5, gap: 1 };
const ICON = { size: 3, offsetX: 2, offsetY: 1 };
const PANEL_PADDING = 2;
const PANEL_ALPHA = 0.6;

const STATE_FILLS = {
  [MINIMAP_STATES.current]: FILLS.minimap.current,
  [MINIMAP_STATES.visited]: FILLS.minimap.visited,
  [MINIMAP_STATES.seen]: FILLS.minimap.seen,
};

export function minimapSize(grid) {
  return {
    width: grid.width * (CELL.width + CELL.gap) - CELL.gap + 2 * PANEL_PADDING,
    height: grid.height * (CELL.height + CELL.gap) - CELL.gap + 2 * PANEL_PADDING,
  };
}

function drawCell(graphics, origin, cell) {
  const x = origin.x + PANEL_PADDING + cell.x * (CELL.width + CELL.gap);
  const y = origin.y + PANEL_PADDING + cell.y * (CELL.height + CELL.gap);
  graphics.fillStyle(STATE_FILLS[cell.state]).fillRect(x, y, CELL.width, CELL.height);
  const icon = FILLS.minimap.icons[cell.roomClass];
  if (icon === undefined) return;
  graphics.fillStyle(icon).fillRect(x + ICON.offsetX, y + ICON.offsetY, ICON.size, ICON.size);
}

export function drawMinimap(graphics, { grid, cells }, origin) {
  const size = minimapSize(grid);
  graphics.clear();
  graphics
    .fillStyle(FILLS.panel, PANEL_ALPHA)
    .fillRect(origin.x, origin.y, size.width, size.height);
  cells.forEach((cell) => drawCell(graphics, origin, cell));
}
