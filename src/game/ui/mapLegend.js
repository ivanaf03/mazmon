import { MAP_MARKERS, MAP_STATES } from '../../core/run/minimap.js';
import { drawMapEntrance, drawMapIcons, drawMapRoom, mapIconsOf } from './mapRoom.js';
import { SPACING, TEXT_STYLES } from './theme.js';

const ROW_HEIGHT = 13;
const ICON = { width: 11, height: 9 };
const TEXT_OFFSET_Y = -1;
const ENTRANCE_ID = 'entrance';
const ENTRANCE_DEPTH = 5;

function drawEntrance(graphics, { x, y, width, height }) {
  const middleY = y + Math.floor(height / 2);
  drawMapEntrance(graphics, {
    start: { x, y: middleY },
    end: { x: x + width - 1, y: middleY },
    depth: ENTRANCE_DEPTH,
  });
}

function drawState(graphics, state, box) {
  drawMapRoom(graphics, state, box);
  drawMapIcons(graphics, mapIconsOf({ state, markers: [] }), box);
}

function drawPlace(graphics, id, box) {
  if (id === ENTRANCE_ID) drawEntrance(graphics, box);
  else drawState(graphics, id, box);
}

function drawMarker(graphics, marker, box) {
  drawMapIcons(graphics, [marker], box);
}

const SURPRISE_MARKERS = [MAP_MARKERS.champion];
const LISTED_MARKERS = Object.values(MAP_MARKERS).filter(
  (marker) => !SURPRISE_MARKERS.includes(marker),
);
const MARKERS_PER_ROW = Math.ceil(LISTED_MARKERS.length / 2);

const ROWS = [
  { ids: [...Object.values(MAP_STATES), ENTRANCE_ID], draw: drawPlace },
  { ids: LISTED_MARKERS.slice(0, MARKERS_PER_ROW), draw: drawMarker },
  { ids: LISTED_MARKERS.slice(MARKERS_PER_ROW), draw: drawMarker },
];

function createRow(scene, graphics, { row, middleY, names }) {
  const labels = row.ids.map((id) =>
    scene.add.text(0, middleY + TEXT_OFFSET_Y, names[id], TEXT_STYLES.body).setOrigin(0, 0.5),
  );
  const entryWidth = (label) => ICON.width + SPACING.small + label.width;
  const width = labels.reduce(
    (sum, label) => sum + entryWidth(label) + SPACING.large,
    -SPACING.large,
  );
  let x = -Math.round(width / 2);
  labels.forEach((label, index) => {
    row.draw(graphics, row.ids[index], { x, y: Math.floor(middleY - ICON.height / 2), ...ICON });
    label.setX(x + ICON.width + SPACING.small);
    x += entryWidth(label) + SPACING.large;
  });
  return { labels, width };
}

export function createMapLegend(scene, names) {
  const graphics = scene.add.graphics();
  const rows = ROWS.map((row, index) =>
    createRow(scene, graphics, { row, middleY: (index + 0.5) * ROW_HEIGHT, names }),
  );
  return {
    container: scene.add.container(0, 0, [graphics, ...rows.flatMap(({ labels }) => labels)]),
    width: Math.max(...rows.map(({ width }) => width)),
    height: ROWS.length * ROW_HEIGHT,
  };
}
