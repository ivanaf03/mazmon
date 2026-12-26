import { distanceBetween, pointAt } from '../../core/combat/geometry.js';
import { stoneKeyFor } from '../assets/stones.js';
import { SOUND_EVENTS } from '../audio/soundEvents.js';
import { centerPosition } from '../rooms/placement.js';
import { fillTemplate } from '../ui/format.js';
import { showNotice } from '../ui/notice.js';
import { AMBIENT_LOOPS, DURATIONS } from '../ui/theme.js';
import { typeFillOf } from '../ui/typeChip.js';

const FULL_TURN = Math.PI * 2;
const DIRECTIONS = 8;
const FLOAT_HEIGHT = 3;
const APPEAR_EASE = 'Back.easeOut';
const FLOAT_EASE = 'Sine.easeInOut';

function spotBeside(center, { terrain, feet, distance }) {
  const from = { x: center.x, y: center.y + feet.belowCenter };
  const angles = Array.from({ length: DIRECTIONS }, (_, index) => (FULL_TURN * index) / DIRECTIONS);
  const free = angles.find((angle) => terrain.hasWalkingLine(from, pointAt(from, angle, distance)));
  return free === undefined ? center : pointAt(center, free, distance);
}

function floatForever(scene, sprite) {
  scene.tweens.add({
    targets: sprite,
    y: sprite.y - FLOAT_HEIGHT,
    duration: AMBIENT_LOOPS.titleFloat / 2,
    ease: FLOAT_EASE,
    yoyo: true,
    repeat: -1,
  });
}

export function createStoneDrop(scene, context) {
  const { flow, pokedex, balance, room, terrain, effects, audio, text } = context;
  const { scale, distance, pickupDistance } = balance.stones.drop;
  let sprite = null;
  let armed = false;

  function show(animated) {
    const type = flow.pendingStone();
    if (type === null || sprite) return;
    const { feet } = balance.actor;
    const spot = spotBeside(centerPosition(room, feet), { terrain, feet, distance });
    sprite = scene.add.image(spot.x, spot.y, stoneKeyFor(type)).setScale(scale).setDepth(spot.y);
    if (!animated) {
      armed = true;
      floatForever(scene, sprite);
      return;
    }
    effects.reward(spot, typeFillOf(pokedex.typeChart, type));
    scene.tweens.add({
      targets: sprite,
      scale: { from: 0, to: scale },
      duration: DURATIONS.slow,
      ease: APPEAR_EASE,
      onComplete: () => {
        armed = true;
        floatForever(scene, sprite);
      },
    });
  }

  function pickUp() {
    const type = flow.pendingStone();
    const spot = { x: sprite.x, y: sprite.y };
    flow.takeStone();
    armed = false;
    scene.tweens.killTweensOf(sprite);
    sprite.destroy();
    sprite = null;
    effects.reward(spot, typeFillOf(pokedex.typeChart, type));
    audio.play(SOUND_EVENTS.stoneFound);
    const values = {
      stone: pokedex.stoneForType(type).name,
      type: pokedex.typeChart[type].name,
    };
    showNotice(scene, fillTemplate(text.run.stoneFound, values));
  }

  show(false);
  return {
    onCleared: () => show(true),
    update(actor) {
      if (armed && distanceBetween(actor, sprite) <= pickupDistance) pickUp();
    },
  };
}
