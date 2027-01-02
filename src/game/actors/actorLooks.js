import Phaser from 'phaser';
import { ROOM_DEPTHS } from '../rooms/obstacleArt.js';
import { FOOT_LIGHTS, ROOM_SHADOW, TEAM_OUTLINES, TEAM_RINGS } from '../ui/theme.js';
import { createMotionFeel } from './motionFeel.js';

const OUTLINE_OFFSETS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const BEHIND = 0.01;
const LIGHT_ABOVE_FLOOR_SHADOWS = 0.5;
const RING_ABOVE_FLOOR_SHADOWS = 1;
const ABOVE_FLOOR_SHADOWS = 2;
const FULL_TURN = Math.PI * 2;
const TRANSPARENT = 0;
const ADDITIVE = 'ADD';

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

function createRing(scene, actor, shape) {
  return scene.add
    .ellipse(actor.x, actor.y, shape.width, shape.height)
    .setDepth(ROOM_DEPTHS.shadows + RING_ABOVE_FLOOR_SHADOWS);
}

function createFootLight(scene, actor, { radius, squash }) {
  return scene.add
    .circle(actor.x, actor.y, radius)
    .setScale(1, squash)
    .setBlendMode(ADDITIVE)
    .setDepth(ROOM_DEPTHS.shadows + LIGHT_ABOVE_FLOOR_SHADOWS);
}

function lightUp(light, { color, rules }) {
  const { radius, alpha } = rules;
  light.setFillRadialGradient(radius, radius, 0, radius, [
    { color, alpha, offset: 0 },
    { color, alpha: TRANSPARENT, offset: 1 },
  ]);
}

function dressActor(scene, actor, { config }) {
  const outlines = createOutlines(scene, actor, config.outlineColor);
  const ring = createRing(scene, actor, config.motion.ring);
  const light = createFootLight(scene, actor, config.motion.footLight);
  const { shadow: shape } = config.motion;
  const shadow = scene.add
    .ellipse(actor.x, actor.y, shape.width, shape.height, ROOM_SHADOW.color, shape.alpha)
    .setDepth(ROOM_DEPTHS.shadows + ABOVE_FLOOR_SHADOWS);
  const feel = createMotionFeel(scene, actor, config);
  const saved = { x: 0, y: 0 };
  const { hover } = config.motion;
  let hovering = false;
  let isLit = false;

  function lift() {
    if (!hovering) return 0;
    const phase = (scene.time.now % hover.periodMs) / hover.periodMs;
    return hover.height + Math.sin(phase * FULL_TURN) * hover.amplitude;
  }

  function beforeRender() {
    saved.x = actor.x;
    saved.y = actor.y;
    const groundY = Math.round(actor.feetY());
    actor.setPosition(Math.round(actor.x), Math.round(actor.y - lift()));
    const breath = feel.breath(scene.time.now);
    actor
      .setScale(feel.pose.scaleX / breath, feel.pose.scaleY * breath)
      .setRotation(feel.pose.tilt);
    outlines.forEach((outline, index) => syncOutline(outline, actor, OUTLINE_OFFSETS[index]));
    shadow.setPosition(actor.x, groundY).setVisible(actor.visible);
    ring.setPosition(actor.x, groundY).setAlpha(actor.alpha).setVisible(actor.visible);
    light
      .setPosition(actor.x, groundY)
      .setAlpha(actor.alpha)
      .setVisible(isLit && actor.visible);
  }

  function afterRender() {
    actor.setPosition(saved.x, saved.y).setScale(1).setRotation(0);
  }

  function placeAt(depth) {
    outlines.forEach((outline) => outline.setDepth(depth - BEHIND));
  }

  function setOutlineColor(color) {
    outlines.forEach((outline) => outline.setTint(color));
  }

  return {
    beforeRender,
    afterRender,
    placeAt,
    setOutlineColor,
    markTeam(team) {
      const { fillAlpha, strokeAlpha, lineWidth } = config.motion.ring;
      const color = TEAM_RINGS[team];
      ring.setFillStyle(color, fillAlpha).setStrokeStyle(lineWidth, color, strokeAlpha);
      setOutlineColor(TEAM_OUTLINES[team]);
      lightUp(light, { color: FOOT_LIGHTS[team], rules: config.motion.footLight });
      isLit = true;
    },
    setHovering(value) {
      hovering = value;
    },
    rise: () => (hovering ? hover.height : 0),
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
    dress(actor) {
      const look = dressActor(scene, actor, { config });
      looks.push(look);
      return look;
    },
  };
}
