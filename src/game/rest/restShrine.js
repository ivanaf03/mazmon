import { distanceBetween } from '../../core/combat/geometry.js';
import { centerTile, nearestWalkable } from '../../core/rooms/reach.js';
import { centerOf } from '../../core/rooms/tiles.js';
import { REST_TEXTURES, shrineAnimation } from '../assets/restArt.js';
import { ROOM_DEPTHS } from '../rooms/obstacleArt.js';
import { AMBIENT_LOOPS, DEPTHS, DURATIONS, TEXT_STYLES } from '../ui/theme.js';
import { usesReducedEffects } from '../ui/reducedEffects.js';
import { CRYSTAL_CENTER, SHRINE_FRAME } from './shrineGeometry.js';

const OFF = 'off';
const BASE = { width: 18, height: 10 };
const FLOOR_LIGHT_FLATNESS = 0.5;
const PULSE_SCALE = 1.12;
const PULSE_EASE = 'Sine.easeInOut';
const PROMPT_GAP = 4;
const MOTES = { spread: 24, speed: 6, lifeMs: 2400 };

function addLights(scene, { base, crystal, look }) {
  const { scale, alpha } = look.room;
  const addLight = (point, depth, scaleY) =>
    scene.add
      .image(point.x, point.y, REST_TEXTURES.light)
      .setTint(look.color)
      .setAlpha(alpha)
      .setScale(scale, scaleY)
      .setDepth(depth);
  return [
    addLight(base, ROOM_DEPTHS.walls + 1, scale * FLOOR_LIGHT_FLATNESS),
    addLight(crystal, base.y - 1, scale),
  ];
}

function pulse(scene, lights) {
  lights.forEach((light) =>
    scene.tweens.add({
      targets: light,
      scaleX: light.scaleX * PULSE_SCALE,
      scaleY: light.scaleY * PULSE_SCALE,
      duration: AMBIENT_LOOPS.shrinePulse,
      ease: PULSE_EASE,
      yoyo: true,
      repeat: -1,
    }),
  );
}

function addMotes(effects, { crystal, look }) {
  const { spread, speed, lifeMs } = MOTES;
  const area = {
    x: crystal.x - spread,
    y: crystal.y - spread,
    width: spread * 2,
    height: spread * 2,
  };
  return effects.dust(area, {
    color: look.color,
    count: look.room.motes,
    speed,
    lifeMs,
    depth: DEPTHS.effects,
  });
}

function addSolidBase(scene, { base, visitor }) {
  const zone = scene.add.zone(base.x, base.y - BASE.height / 2, BASE.width, BASE.height);
  scene.physics.add.existing(zone, true);
  scene.physics.add.collider(visitor, zone);
}

function baseOf(room) {
  const tile = nearestWalkable(room.model, centerTile(room.model));
  const center = room.toWorld(centerOf(room.model, tile));
  return { x: center.x, y: center.y + BASE.height / 2 };
}

export function createRestShrine(scene, context) {
  const { room, visitor, light, look, effects, describe, interactDistance } = context;
  const base = baseOf(room);
  const crystal = { x: base.x, y: base.y - SHRINE_FRAME.height + CRYSTAL_CENTER.y };
  let glow = null;
  addSolidBase(scene, { base, visitor });
  const sprite = scene.add
    .sprite(base.x, base.y, REST_TEXTURES.shrine)
    .setOrigin(0.5, 1)
    .setDepth(base.y)
    .play(shrineAnimation(OFF));
  const prompt = scene.add
    .text(base.x, base.y + PROMPT_GAP, '', { ...TEXT_STYLES.plate, align: 'center' })
    .setOrigin(0.5, 0)
    .setDepth(DEPTHS.interface)
    .setVisible(false);

  function isNear(actor) {
    return glow !== null && distanceBetween(actor, base) <= interactDistance;
  }

  return {
    isNear,
    update(actor) {
      const isVisible = isNear(actor);
      if (isVisible) prompt.setText(describe());
      prompt.setVisible(isVisible);
    },
    turnOn() {
      sprite.play(shrineAnimation(light.id));
      const lights = addLights(scene, { base, crystal, look });
      glow = { lights, motes: addMotes(effects, { crystal, look }) };
      if (!usesReducedEffects(scene)) pulse(scene, lights);
    },
    turnOff() {
      const { lights, motes } = glow;
      glow = null;
      prompt.setVisible(false);
      sprite.play(shrineAnimation(OFF));
      motes.destroy();
      scene.tweens.killTweensOf(lights);
      scene.tweens.add({
        targets: lights,
        alpha: 0,
        duration: DURATIONS.slow,
        onComplete: () => lights.forEach((image) => image.destroy()),
      });
    },
  };
}
