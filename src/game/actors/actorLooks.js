import Phaser from 'phaser';
import { ROOM_DEPTHS } from '../rooms/obstacleArt.js';
import { ROOM_SHADOW } from '../ui/theme.js';
import { createMotionFeel } from './motionFeel.js';

const OUTLINE_OFFSETS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const BEHIND = 0.01;
const ABOVE_FLOOR_SHADOWS = 1;

function createOutlines(scene, actor, color) {
  return OUTLINE_OFFSETS.map(() =>
    scene.add
      .sprite(actor.x, actor.y, actor.texture.key)
      .setTint(color)
      .setTintMode(Phaser.TintModes.FILL),
  );
}

function syncOutline(outline, actor, [dx, dy]) {
  outline
    .setTexture(actor.texture.key, actor.frame.name)
    .setFlipX(actor.flipX)
    .setPosition(actor.x + dx, actor.y + dy)
    .setScale(actor.scaleX, actor.scaleY)
    .setRotation(actor.rotation)
    .setAlpha(actor.alpha)
    .setVisible(actor.visible);
}

function dressActor(scene, actor, { config, outlineColor }) {
  const outlines = createOutlines(scene, actor, outlineColor ?? config.outlineColor);
  const { shadow: shape } = config.motion;
  const shadow = scene.add
    .ellipse(actor.x, actor.y, shape.width, shape.height, ROOM_SHADOW.color, shape.alpha)
    .setDepth(ROOM_DEPTHS.shadows + ABOVE_FLOOR_SHADOWS);
  const feel = createMotionFeel(scene, actor, config);
  const saved = { x: 0, y: 0 };

  function beforeRender() {
    saved.x = actor.x;
    saved.y = actor.y;
    actor.setPosition(Math.round(actor.x), Math.round(actor.y));
    const breath = feel.breath(scene.time.now);
    actor.setScale(feel.pose.scaleX / breath, feel.pose.scaleY * breath).setRotation(feel.pose.tilt);
    outlines.forEach((outline, index) => syncOutline(outline, actor, OUTLINE_OFFSETS[index]));
    shadow.setPosition(actor.x, actor.feetY()).setVisible(actor.visible);
  }

  function afterRender() {
    actor.setPosition(saved.x, saved.y).setScale(1).setRotation(0);
  }

  function placeAt(depth) {
    outlines.forEach((outline) => outline.setDepth(depth - BEHIND));
  }

  return {
    beforeRender,
    afterRender,
    placeAt,
    follow: feel.follow,
    react: feel.react,
    fall: feel.fall,
  };
}

export function createActorLooks(scene, config) {
  const looks = [];
  const before = () => looks.forEach((look) => look.beforeRender());
  const after = () => looks.forEach((look) => look.afterRender());
  scene.events.on(Phaser.Scenes.Events.PRE_RENDER, before);
  scene.events.on(Phaser.Scenes.Events.RENDER, after);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.events.off(Phaser.Scenes.Events.PRE_RENDER, before);
    scene.events.off(Phaser.Scenes.Events.RENDER, after);
  });
  return {
    dress(actor, outlineColor) {
      const look = dressActor(scene, actor, { config, outlineColor });
      looks.push(look);
      return look;
    },
  };
}
