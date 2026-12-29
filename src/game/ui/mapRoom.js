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
  return FILLS.minimap.markers[icon] ?? FILLS.minimap.unknown;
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

function drawMapLink(graphics, { start, end, thickness }) {
  graphics
    .fillStyle(FILLS.minimap.link)
    .fillRect(
      Math.min(start.x, end.x) - Math.floor(thickness / 2),
      Math.min(start.y, end.y) - Math.floor(thickness / 2),
      Math.abs(end.x - start.x) + thickness,
      Math.abs(end.y - start.y) + thickness,
    );
}

export function drawMapEntrance(graphics, { start, end, depth }) {
  const isHorizontal = start.y === end.y;
  const direction = isHorizontal ? Math.sign(end.x - start.x) : Math.sign(end.y - start.y);
  const middle = {
    x: Math.floor((start.x + end.x) / 2),
    y: Math.floor((start.y + end.y) / 2),
  };
  graphics.fillStyle(FILLS.minimap.entrance);
  for (let step = 0; step < depth; step += 1) {
    const along = direction * (step - Math.floor(depth / 2));
    const reach = depth - 1 - step;
    const breadth = 2 * reach + 1;
    if (isHorizontal) graphics.fillRect(middle.x + along, middle.y - reach, 1, breadth);
    else graphics.fillRect(middle.x - reach, middle.y + along, breadth, 1);
  }
}

export function drawMapLinks(graphics, links, { middleOf, thickness, depth }) {
  links.forEach(({ from, to, isEntrance }) => {
    const ends = { start: middleOf(from), end: middleOf(to) };
    if (isEntrance) drawMapEntrance(graphics, { ...ends, depth });
    else drawMapLink(graphics, { ...ends, thickness });
  });
}
