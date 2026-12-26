import { MAP_STATES } from '../../core/run/minimap.js';
import { fillTemplate } from './format.js';
import { createMapLegend } from './mapLegend.js';
import { PIXEL_ICON_SIZE, drawPixelIcon } from './pixelIcons.js';
import { AMBIENT_LOOPS, DURATIONS, FILLS, HUD_DEPTHS, TEXT_STYLES } from './theme.js';
import { usesReducedEffects } from './reducedEffects.js';
import { centerOfArea, playAreaOf } from './viewport.js';

const ROOM = { width: 56, height: 27, gapX: 6, gapY: 6 };
const ROOMS_TOP = 54;
const TITLE = { x: 8, y: 16 };
const LEGEND_BOTTOM = 26;
const LINK_WIDTH = 6;
const BORDER_WIDTH = 1;
const MARKER = { pixel: 2, gap: 1 };
const PORTRAIT = { scale: 0.6, size: 24 };
const EMPTY_TEXTURE = '__DEFAULT';
const PULSE = { alpha: 0.25, ease: 'Sine.easeInOut' };
const HERE = [MAP_STATES.current, MAP_STATES.combat];

const isHere = ({ state }) => HERE.includes(state);
const markerSize = PIXEL_ICON_SIZE * MARKER.pixel;

function markersWidth({ length }) {
  return length === 0 ? 0 : length * (markerSize + MARKER.gap) - MARKER.gap;
}

export function createFullMap(scene, { text, portraits }) {
  const area = playAreaOf(scene);
  const center = centerOfArea(area);
  const veil = scene.add
    .rectangle(area.x, area.y, area.width, area.height, FILLS.map.veil.color, FILLS.map.veil.alpha)
    .setOrigin(0);
  const rooms = scene.add.graphics({ cleanAlpha: true }).setAlpha(FILLS.map.roomAlpha);
  const title = scene.add.text(area.x + TITLE.x, area.y + TITLE.y, '', TEXT_STYLES.plate);
  const portrait = scene.add.image(0, 0, EMPTY_TEXTURE).setOrigin(0).setScale(PORTRAIT.scale);
  const outline = scene.add
    .rectangle(0, 0, ROOM.width, ROOM.height)
    .setOrigin(0)
    .setStrokeStyle(BORDER_WIDTH, FILLS.selection);
  const legend = createMapLegend(scene, {
    centerX: center.x,
    bottom: area.y + area.height - LEGEND_BOTTOM,
    text,
  });
  const container = scene.add
    .container(0, 0, [veil, rooms, title, portrait, outline, ...legend])
    .setDepth(HUD_DEPTHS.map)
    .setVisible(false);
  let view = null;
  let leader = null;

  function cornerOf({ x, y }) {
    const width = view.grid.width * (ROOM.width + ROOM.gapX) - ROOM.gapX;
    return {
      x: center.x - width / 2 + x * (ROOM.width + ROOM.gapX),
      y: ROOMS_TOP + y * (ROOM.height + ROOM.gapY),
    };
  }

  function middleOf(position) {
    const corner = cornerOf(position);
    return { x: corner.x + ROOM.width / 2, y: corner.y + ROOM.height / 2 };
  }

  function drawLink({ from, to }) {
    const start = middleOf(from);
    const end = middleOf(to);
    rooms
      .fillStyle(FILLS.map.link)
      .fillRect(
        Math.min(start.x, end.x) - LINK_WIDTH / 2,
        Math.min(start.y, end.y) - LINK_WIDTH / 2,
        Math.abs(end.x - start.x) + LINK_WIDTH,
        Math.abs(end.y - start.y) + LINK_WIDTH,
      );
  }

  function drawMarkers(cell, corner) {
    const reserved = isHere(cell) ? PORTRAIT.size + BORDER_WIDTH : 0;
    const free = ROOM.width - reserved - markersWidth(cell.markers);
    const left = corner.x + reserved + Math.floor(free / 2);
    const y = corner.y + Math.floor((ROOM.height - markerSize) / 2);
    cell.markers.forEach((marker, index) =>
      drawPixelIcon(rooms, marker, {
        x: left + index * (markerSize + MARKER.gap),
        y,
        pixel: MARKER.pixel,
        color: FILLS.minimap.markers[marker],
      }),
    );
  }

  function drawRoom(cell) {
    const corner = cornerOf(cell);
    rooms
      .fillStyle(FILLS.map.rooms[cell.state])
      .fillRect(corner.x, corner.y, ROOM.width, ROOM.height)
      .lineStyle(BORDER_WIDTH, FILLS.minimap.states[cell.state])
      .strokeRect(corner.x, corner.y, ROOM.width, ROOM.height);
    drawMarkers(cell, corner);
    if (!isHere(cell)) return;
    outline.setPosition(corner.x, corner.y);
    const inset = Math.floor((ROOM.height - PORTRAIT.size) / 2);
    portrait.setPosition(corner.x + inset, corner.y + inset);
  }

  function redraw() {
    if (!view || !container.visible) return;
    rooms.clear();
    view.links.forEach(drawLink);
    view.cells.forEach(drawRoom);
    title.setText(fillTemplate(text.title, view.progress));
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
