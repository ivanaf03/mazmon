import { MAP_MARKERS, MAP_STATES } from '../../core/run/minimap.js';
import { PIXEL_ICON_SIZE, drawPixelIcon } from './pixelIcons.js';
import { FILLS, SPACING, TEXT_STYLES } from './theme.js';

const ROW_HEIGHT = 13;
const SWATCH = { width: 9, height: 7 };
const BORDER_WIDTH = 1;

function drawState(graphics, state, { x, y }) {
  graphics
    .fillStyle(FILLS.map.rooms[state])
    .fillRect(x, y, SWATCH.width, SWATCH.height)
    .lineStyle(BORDER_WIDTH, FILLS.minimap.states[state])
    .strokeRect(x, y, SWATCH.width, SWATCH.height);
}

function drawMarker(graphics, marker, { x, y }) {
  drawPixelIcon(graphics, marker, { x, y, color: FILLS.minimap.markers[marker] });
}

const ROWS = [
  { ids: Object.values(MAP_STATES), iconWidth: SWATCH.width, draw: drawState },
  { ids: Object.values(MAP_MARKERS), iconWidth: PIXEL_ICON_SIZE, draw: drawMarker },
];

function createRow(scene, graphics, { row, centerX, y, names }) {
  const labels = row.ids.map((id) =>
    scene.add.text(0, y, names[id], TEXT_STYLES.body).setOrigin(0, 0.5),
  );
  const entryWidth = (label) => row.iconWidth + SPACING.small + label.width;
  const total = labels.reduce((sum, label) => sum + entryWidth(label) + SPACING.large, 0);
  let x = Math.round(centerX - (total - SPACING.large) / 2);
  labels.forEach((label, index) => {
    row.draw(graphics, row.ids[index], { x, y: y - Math.floor(SWATCH.height / 2) });
    label.setX(x + row.iconWidth + SPACING.small);
    x += entryWidth(label) + SPACING.large;
  });
  return labels;
}

export function createMapLegend(scene, { centerX, bottom, text }) {
  const plate = scene.add
    .rectangle(centerX, bottom + ROW_HEIGHT / 2, 1, ROWS.length * ROW_HEIGHT, FILLS.plate.color)
    .setOrigin(0.5, 1)
    .setAlpha(FILLS.plate.alpha);
  const graphics = scene.add.graphics();
  const labels = ROWS.flatMap((row, index) =>
    createRow(scene, graphics, {
      row,
      centerX,
      y: bottom - (ROWS.length - 1 - index) * ROW_HEIGHT,
      names: text.legend,
    }),
  );
  const halfWidth = Math.max(...labels.map((label) => label.x + label.width - centerX));
  plate.setSize((halfWidth + SPACING.medium) * 2, plate.height);
  return [plate, graphics, ...labels];
}
