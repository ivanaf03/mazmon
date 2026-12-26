import { FILLS } from './theme.js';

const CELL = { width: 7, height: 5, gap: 1 };
const MARKER = { size: 3, offsetY: 1, aloneX: 2, pairedX: [0, 4] };
const PANEL_PADDING = 2;
const PANEL_ALPHA = 0.6;

export function minimapSize(grid) {
  return {
    width: grid.width * (CELL.width + CELL.gap) - CELL.gap + 2 * PANEL_PADDING,
    height: grid.height * (CELL.height + CELL.gap) - CELL.gap + 2 * PANEL_PADDING,
  };
}

function drawMarkers(graphics, { x, y }, markers) {
  const offsets = markers.length > 1 ? MARKER.pairedX : [MARKER.aloneX];
  offsets
    .slice(0, markers.length)
    .forEach((offsetX, index) =>
      graphics
        .fillStyle(FILLS.minimap.markers[markers[index]])
        .fillRect(x + offsetX, y + MARKER.offsetY, MARKER.size, MARKER.size),
    );
}

function drawCell(graphics, origin, cell) {
  const x = origin.x + PANEL_PADDING + cell.x * (CELL.width + CELL.gap);
  const y = origin.y + PANEL_PADDING + cell.y * (CELL.height + CELL.gap);
  graphics.fillStyle(FILLS.minimap.states[cell.state]).fillRect(x, y, CELL.width, CELL.height);
  drawMarkers(graphics, { x, y }, cell.markers);
}

export function drawMinimap(graphics, { grid, cells }, origin) {
  const size = minimapSize(grid);
  graphics.clear();
  graphics
    .fillStyle(FILLS.panel, PANEL_ALPHA)
    .fillRect(origin.x, origin.y, size.width, size.height);
  cells.forEach((cell) => drawCell(graphics, origin, cell));
}
