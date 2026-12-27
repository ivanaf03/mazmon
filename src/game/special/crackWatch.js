import { distanceBetween, distanceToSegment, pointAt } from '../../core/combat/geometry.js';
import { COMBAT_EVENTS } from '../../core/combat/events.js';
import { angleBetween } from '../../core/movement/direction.js';
import { frontTiles } from '../../core/rooms/doors.js';
import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { shakeCamera } from '../effects/cameraEffects.js';
import { doorCenter } from '../rooms/doors.js';
import { ROOM_DEPTHS } from '../rooms/obstacleArt.js';
import { showNotice } from '../ui/notice.js';
import { PIXEL_ICON_SIZE, drawPixelIcon } from '../ui/pixelIcons.js';
import { DURATIONS, FILLS } from '../ui/theme.js';

const PIXEL = 2;
const CRACK_ICON = 'crack';
const SHAKE_INTENSITY = 0.004;
const MS_PER_SECOND = 1000;

function drawCrack(scene, center) {
  const { dark, light, lightAlpha } = FILLS.crack;
  const half = (PIXEL_ICON_SIZE * PIXEL) / 2;
  const at = (offset) => ({
    x: Math.round(center.x - half) + offset,
    y: Math.round(center.y - half) + offset,
    pixel: PIXEL,
  });
  const draw = (offset, color, alpha) => {
    const graphics = scene.add
      .graphics()
      .setDepth(ROOM_DEPTHS.walls + 1)
      .setAlpha(alpha);
    drawPixelIcon(graphics, CRACK_ICON, { ...at(offset), color });
    return graphics;
  };
  return [draw(1, light, lightAlpha), draw(0, dark, 1)];
}

function travelMs({ settings }, distance) {
  return settings.speed ? (distance / settings.speed) * MS_PER_SECOND : 0;
}

export function watchCrack(scene, context) {
  const { flow, squad, room, layout, terrain, balance, effects, audio, text, events } = context;
  const side = flow.crackSide();
  if (side === null) return;
  const { tolerance } = balance.specialRooms.crack;
  const door = layout.doors[side];
  const center = doorCenter(room, door.tiles);
  const front = doorCenter(room, frontTiles(door, 1));
  const marks = drawCrack(scene, center);

  function reaches({ actor }, aim, attack) {
    const from = { x: actor.x, y: actor.y };
    const end = pointAt(from, angleBetween(from, aim), attack.range + tolerance);
    return (
      distanceToSegment(center, from, end) <= tolerance &&
      terrain.hasClearShot(from, front, attack.obstacles)
    );
  }

  function breakOpen() {
    if (flow.crackSide() === null || !flow.isCalm()) return;
    flow.openCrack();
    marks.forEach((mark) => mark.destroy());
    effects.defeat(center, room.tones.dustColor);
    audio.play(SOUND_EVENTS.door);
    shakeCamera(scene, DURATIONS.medium, SHAKE_INTENSITY);
    showNotice(scene, text.run.secretFound);
  }

  events.on(COMBAT_EVENTS.fire, ({ attacker, attack }) => {
    if (attacker !== squad.fighter || !flow.isCalm()) return;
    if (!reaches(attacker, attacker.aim, attack)) return;
    const delay = travelMs(attack, distanceBetween(attacker.actor, center));
    scene.time.delayedCall(delay, breakOpen);
  });
}
