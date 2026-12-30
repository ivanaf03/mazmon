import { isTouching } from '../../platform/touchMode.js';
import { MAP_MARKERS, MAP_STATES, currentCell } from '../../core/run/minimap.js';
import { fitText } from './fitText.js';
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
  const statsKey = createKeyCap(scene, { y: MIDDLE_Y, key: text.stats.key });
  const bagKey = createKeyCap(scene, { y: MIDDLE_Y, key: text.bag.key });
  const addItem = (badge) => createStripItem(scene, { y: TEXT_Y, badge });
  const progress = addItem(null);
  const map = addItem(mapKey);
  const stats = addItem(statsKey);
  const bag = addItem(bagKey);
  const coins = addItem(createCoinBadge(scene));
  const fromTheRight = [coins, bag, stats, map, progress];
  const keyboardOnly = [stats, map];
  const container = scene.add.container(0, 0, [
    title,
    ...fromTheRight.flatMap(({ parts }) => parts),
  ]);
  const shownCounts = new Map();
  let titleText = '';

  function layOut() {
    const isHidden = (item) => isTouching() && keyboardOnly.includes(item);
    fromTheRight.forEach((item) => item.parts.forEach((part) => part.setVisible(!isHidden(item))));
    const right = fromTheRight
      .filter((item) => !isHidden(item))
      .reduce((edge, item) => item.placeBefore(edge) - SPACING.large, RIGHT);
    fitText(title, titleText, right - LEFT);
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

  function setStatsOpen(isOpen) {
    statsKey.setLit(isOpen);
    stats.setText(isOpen ? text.stats.closeLabel : text.stats.openLabel);
    layOut();
  }

  setMapOpen(false);
  setStatsOpen(false);
  return {
    setMapOpen,
    setStatsOpen,
    refreshKeys() {
      mapKey.setKey(text.map.key);
      statsKey.setKey(text.stats.key);
      bagKey.setKey(text.bag.key);
      layOut();
    },
    draw(room) {
      const floor = fillTemplate(text.floor, room);
      titleText = fillTemplate(text.title, { floor, room: room.name });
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
