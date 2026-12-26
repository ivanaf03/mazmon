import { spawnsNamed } from '../../core/rooms/spawns.js';
import { centerOf } from '../../core/rooms/tiles.js';
import { AMBIENT_LOOPS, DEPTHS, DURATIONS, FILLS, TEXT_STYLES } from '../ui/theme.js';
import { ROOM_DEPTHS } from './obstacleArt.js';

const HOLE = { heightRatio: 0.7, rimWidth: 2, glowScale: 1.8, glowAlpha: 0.35, pulseScale: 1.3 };
const PROMPT_GAP = 8;
const HOLE_DEPTH = ROOM_DEPTHS.walls + 1;
const OPEN_EASE = 'Back.easeOut';
const PULSE_EASE = 'Sine.easeInOut';

function holeParts(scene, center, size) {
  const height = size * HOLE.heightRatio;
  const glow = scene.add.ellipse(
    center.x,
    center.y,
    size * HOLE.glowScale,
    height * HOLE.glowScale,
    FILLS.exitGlow,
    HOLE.glowAlpha,
  );
  const hole = scene.add
    .ellipse(center.x, center.y, size, height, FILLS.exit)
    .setStrokeStyle(HOLE.rimWidth, FILLS.exitRim);
  return [glow, hole].map((part) => part.setDepth(HOLE_DEPTH).setVisible(false));
}

function openHole(scene, [glow, hole]) {
  [glow, hole].forEach((part) => part.setVisible(true));
  scene.tweens.add({
    targets: [glow, hole],
    scale: { from: 0, to: 1 },
    duration: DURATIONS.slow,
    ease: OPEN_EASE,
  });
  scene.tweens.add({
    targets: glow,
    scale: HOLE.pulseScale,
    alpha: { from: HOLE.glowAlpha, to: 0 },
    delay: DURATIONS.slow,
    duration: AMBIENT_LOOPS.exitPulse,
    ease: PULSE_EASE,
    repeat: -1,
  });
}

export function placeExit(scene, room, layout) {
  const [spawn] = spawnsNamed(room.model.spawns, layout.spawnNames.exit);
  const tile = { x: spawn.tileX, y: spawn.tileY };
  const center = room.toWorld(centerOf(room.model, tile));
  const parts = holeParts(scene, center, room.model.tileSize);
  const prompt = scene.add
    .text(center.x, center.y + PROMPT_GAP, '', { ...TEXT_STYLES.plate, align: 'center' })
    .setOrigin(0.5, 0)
    .setDepth(DEPTHS.interface)
    .setVisible(false);
  let shown = false;
  return {
    tile,
    setPrompt(message) {
      prompt.setVisible(message !== null);
      if (message !== null) prompt.setText(message);
    },
    show() {
      if (shown) return;
      shown = true;
      openHole(scene, parts);
    },
  };
}
