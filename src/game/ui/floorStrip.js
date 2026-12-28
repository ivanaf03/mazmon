import { MAP_MARKERS, MAP_STATES, currentCell } from '../../core/run/minimap.js';
import { fillTemplate } from './format.js';
import { createKeyCap } from './keyCap.js';
import { PIXEL_ICON_SIZE, drawPixelIcon } from './pixelIcons.js';
import { createStripItem } from './stripItem.js';
import { FILLS, HUD_STRIP, SIDE_PANEL_WIDTH, SPACING, TEXT_STYLES } from './theme.js';
import { SCREEN } from './viewport.js';

const LEFT = SIDE_PANEL_WIDTH + SPACING.small;
const RIGHT = SCREEN.width - SPACING.small;
const TOP = SCREEN.height - HUD_STRIP.height;
const TEXT_Y = TOP + HUD_STRIP.textY;
const MIDDLE_Y = TOP + HUD_STRIP.height / 2;
const MARKERS_WITH_HEALTH_BAR = [
  MAP_MARKERS.boss,
  MAP_MARKERS.guardian,
  MAP_MARKERS.dojo,
  MAP_MARKERS.champion,
];

export const COIN_ANCHOR = Object.freeze({ x: RIGHT, y: MIDDLE_Y });

function sharesStripWithHealthBar({ cells }) {
  const { state, markers } = currentCell(cells);
  const hasBar = markers.some((marker) => MARKERS_WITH_HEALTH_BAR.includes(marker));
  return hasBar && state === MAP_STATES.combat;
}

function createCoinBadge(scene) {
  const view = scene.add.graphics();
  drawPixelIcon(view, 'coin', {
    x: 0,
    y: MIDDLE_Y - Math.ceil(PIXEL_ICON_SIZE / 2),
    color: FILLS.coin,
  });
  return { view, width: PIXEL_ICON_SIZE };
}

export function createFloorStrip(scene, { text }) {
  const title = scene.add.text(LEFT, TEXT_Y, '', TEXT_STYLES.body).setOrigin(0, 0.5);
  const mapKey = createKeyCap(scene, { y: MIDDLE_Y, key: text.map.key });
  const bagKey = createKeyCap(scene, { y: MIDDLE_Y, key: text.bag.key });
  const addItem = (badge) => createStripItem(scene, { y: TEXT_Y, badge });
  const progress = addItem(null);
  const map = addItem(mapKey);
  const bag = addItem(bagKey);
  const coins = addItem(createCoinBadge(scene));
  const fromTheRight = [coins, bag, map, progress];
  const container = scene.add.container(0, 0, [
    title,
    ...fromTheRight.flatMap(({ parts }) => parts),
  ]);
  const shownCounts = new Map();

  function layOut() {
    fromTheRight.reduce((right, item) => item.placeBefore(right) - SPACING.large, RIGHT);
  }

  function showCount(item, { count, label }) {
    const before = shownCounts.get(item);
    item.setText(label);
    if (before !== undefined && count > before) item.celebrate();
    shownCounts.set(item, count);
    layOut();
  }

  function setMapOpen(isOpen) {
    mapKey.setLit(isOpen);
    map.setText(isOpen ? text.map.closeLabel : text.map.openLabel);
    layOut();
  }

  setMapOpen(false);
  return {
    setMapOpen,
    draw(room) {
      const floor = fillTemplate(text.floor, room);
      title.setText(fillTemplate(text.title, { floor, room: room.name }));
      container.setVisible(!sharesStripWithHealthBar(room));
      showCount(progress, {
        count: room.progress.cleared,
        label: fillTemplate(text.map.shortProgress, room.progress),
      });
    },
    showBag: (count) =>
      showCount(bag, { count, label: fillTemplate(text.bag.label, { count: count ?? 0 }) }),
    showCoins: (count) => showCount(coins, { count, label: String(count) }),
  };
}
