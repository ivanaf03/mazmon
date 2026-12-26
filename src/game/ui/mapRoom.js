import { MAP_STATES } from '../../core/run/minimap.js';
import { PIXEL_ICON_SIZE, drawPixelIcon } from './pixelIcons.js';
import { FILLS } from './theme.js';

const BORDER = 1;
const ICON_GAP = 1;
const UNKNOWN_ICON = 'unknown';

export function mapIconsOf({ state, markers }) {
  if (markers.length > 0) return markers;
  return state === MAP_STATES.unexplored ? [UNKNOWN_ICON] : [];
}

function iconColorOf(icon) {
  return FILLS.minimap.markers[icon] ?? FILLS.minimap.states.unexplored;
}

export function drawMapRoom(graphics, state, { x, y, width, height }) {
  graphics
    .fillStyle(FILLS.minimap.states[state])
    .fillRect(x, y, width, height)
    .fillStyle(FILLS.minimap.rooms[state])
    .fillRect(x + BORDER, y + BORDER, width - 2 * BORDER, height - 2 * BORDER);
}

export function drawMapIcons(graphics, icons, { x, y, width, height, pixel = 1 }) {
  const size = PIXEL_ICON_SIZE * pixel;
  const step = size + ICON_GAP;
  const left = x + Math.floor((width - icons.length * step + ICON_GAP) / 2);
  const top = y + Math.floor((height - size) / 2);
  icons.forEach((icon, index) =>
    drawPixelIcon(graphics, icon, {
      x: left + index * step,
      y: top,
      pixel,
      color: iconColorOf(icon),
    }),
  );
}

export function drawMapLink(graphics, { start, end, thickness }) {
  graphics
    .fillStyle(FILLS.minimap.link)
    .fillRect(
      Math.min(start.x, end.x) - Math.floor(thickness / 2),
      Math.min(start.y, end.y) - Math.floor(thickness / 2),
      Math.abs(end.x - start.x) + thickness,
      Math.abs(end.y - start.y) + thickness,
    );
}
