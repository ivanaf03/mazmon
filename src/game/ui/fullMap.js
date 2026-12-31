import { currentCell, revealedBounds } from '../../core/run/minimap.js';
import { fillTemplate } from './format.js';
import { createPanel, placePanel } from './kit/panel.js';
import { createMapLegend } from './mapLegend.js';
import { drawMapIcons, drawMapLinks, drawMapRoom, mapIconsOf } from './mapRoom.js';
import {
  AMBIENT_LOOPS,
  DURATIONS,
  FILLS,
  HUD_DEPTHS,
  HUD_STRIP,
  SPACING,
  TEXT_STYLES,
} from './theme.js';
import { usesReducedEffects } from './reducedEffects.js';
import { centerOfArea, playAreaOf } from './viewport.js';

const ROOM = { width: 56, height: 27, gap: 12 };
const HEADER_HEIGHT = 14;
const LINK_WIDTH = 6;
const ENTRANCE_DEPTH = 5;
const OUTLINE_WIDTH = 2;
const NO_AREA = { x: 0, y: 0, width: 0, height: 0 };
const PANEL_ALPHA = 0.94;
const ICON_PIXEL = 2;
const PORTRAIT = { scale: 0.6, size: 24 };
const EMPTY_TEXTURE = '__DEFAULT';
const PULSE = { alpha: 0.25, ease: 'Sine.easeInOut' };

function createHeader(scene) {
  const addLabel = (originX, style) => scene.add.text(0, 0, '', style).setOrigin(originX, 0);
  const title = addLabel(0, TEXT_STYLES.accent);
  const progress = addLabel(0.5, TEXT_STYLES.body);
  const close = addLabel(1, TEXT_STYLES.muted);
  const labels = [title, progress, close];
  return {
    labels,
    show(texts) {
      labels.forEach((label, index) => label.setText(texts[index]));
    },
    width: () => progress.width + 2 * (Math.max(title.width, close.width) + SPACING.large),
    place({ left, right, y }) {
      title.setPosition(left, y);
      progress.setPosition(Math.round((left + right) / 2), y);
      close.setPosition(right, y);
    },
  };
}

function gapFor(count, size, available) {
  if (count === 1) return ROOM.gap;
  return Math.min(ROOM.gap, Math.floor((available - count * size) / (count - 1)));
}

export function createFullMap(scene, { text, portraits }) {
  const playArea = playAreaOf(scene);
  const center = centerOfArea(playArea);
  const panel = createPanel(scene, NO_AREA).setAlpha(PANEL_ALPHA);
  const rooms = scene.add.graphics();
  const header = createHeader(scene);
  const portrait = scene.add.image(0, 0, EMPTY_TEXTURE).setOrigin(0).setScale(PORTRAIT.scale);
  const outline = scene.add
    .rectangle(0, 0, ROOM.width, ROOM.height)
    .setOrigin(0)
    .setStrokeStyle(OUTLINE_WIDTH, FILLS.selection);
  const legend = createMapLegend(scene, text.legend);
  const container = scene.add
    .container(0, 0, [panel, rooms, ...header.labels, portrait, outline, legend.container])
    .setDepth(HUD_DEPTHS.map)
    .setVisible(false);
  let view = null;
  let leader = null;
  let origin = null;
  let step = null;

  function boxOf({ x, y }) {
    return {
      x: origin.x + x * step.x,
      y: origin.y + y * step.y,
      width: ROOM.width,
      height: ROOM.height,
    };
  }

  function middleOf(position) {
    const box = boxOf(position);
    return { x: box.x + box.width / 2, y: box.y + Math.floor(box.height / 2) };
  }

  function measureGrid({ columns, rows }) {
    const frame = HEADER_HEIGHT + legend.height + 4 * SPACING.medium + 2 * HUD_STRIP.height;
    const gapX = gapFor(columns, ROOM.width, playArea.width - 2 * SPACING.medium);
    const gapY = gapFor(rows, ROOM.height, playArea.height - frame);
    step = { x: ROOM.width + gapX, y: ROOM.height + gapY };
    return { width: columns * step.x - gapX, height: rows * step.y - gapY };
  }

  function layOut() {
    const bounds = revealedBounds(view.cells);
    const grid = measureGrid(bounds);
    const width = Math.max(grid.width, legend.width, header.width()) + 2 * SPACING.medium;
    const height = HEADER_HEIGHT + grid.height + legend.height + 4 * SPACING.medium;
    const left = Math.round(center.x - width / 2);
    const top = Math.round(center.y - height / 2);
    const gridTop = top + HEADER_HEIGHT + 2 * SPACING.medium;
    placePanel(panel, { x: left, y: top, width, height });
    header.place({
      left: left + SPACING.medium,
      right: left + width - SPACING.medium,
      y: top + SPACING.small,
    });
    legend.container.setPosition(center.x, gridTop + grid.height + SPACING.medium);
    origin = {
      x: Math.round(center.x - grid.width / 2) - bounds.x * step.x,
      y: gridTop - bounds.y * step.y,
    };
  }

  function drawRoom(cell) {
    const box = boxOf(cell);
    drawMapRoom(rooms, cell.state, box);
    const reserved = cell === currentCell(view.cells) ? PORTRAIT.size : 0;
    drawMapIcons(rooms, mapIconsOf(cell), {
      ...box,
      x: box.x + reserved,
      width: box.width - reserved,
      pixel: ICON_PIXEL,
    });
  }

  function placeLeader() {
    const box = boxOf(currentCell(view.cells));
    const inset = Math.floor((ROOM.height - PORTRAIT.size) / 2);
    outline.setPosition(box.x, box.y);
    portrait.setPosition(box.x + inset, box.y + inset);
  }

  function redraw() {
    if (!view || !container.visible) return;
    header.show([
      fillTemplate(text.title, view),
      fillTemplate(text.progress, view.progress),
      text.closeHint,
    ]);
    layOut();
    rooms.clear();
    drawMapLinks(rooms, view.links, {
      middleOf,
      thickness: LINK_WIDTH,
      depth: ENTRANCE_DEPTH,
    });
    view.cells.forEach(drawRoom);
    placeLeader();
  }

  function pulseOutline() {
    scene.tweens.killTweensOf(outline);
    outline.setAlpha(1);
    if (usesReducedEffects(scene)) return;
    scene.tweens.add({
      targets: outline,
      alpha: PULSE.alpha,
      duration: AMBIENT_LOOPS.mapPulse / 2,
      ease: PULSE.ease,
      yoyo: true,
      repeat: -1,
    });
  }

  function setOpen(isOpen) {
    if (isOpen === container.visible) return;
    scene.tweens.killTweensOf([container, outline]);
    container.setVisible(isOpen);
    if (!isOpen) return;
    redraw();
    pulseOutline();
    scene.tweens.add({ targets: container, alpha: { from: 0, to: 1 }, duration: DURATIONS.fast });
  }

  return {
    setOpen,
    refreshKeys: redraw,
    draw(nextView) {
      view = nextView;
      redraw();
    },
    showLeader(pokemon) {
      if (pokemon === leader) return;
      leader = pokemon;
      portraits.request(pokemon, (textureKey) => {
        if (leader === pokemon) portrait.setTexture(textureKey);
      });
    },
  };
}
