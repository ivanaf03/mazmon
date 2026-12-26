import { usesReducedEffects } from '../../ui/reducedEffects.js';
import { AMBIENT_LOOPS, DURATIONS, EFFECT_LIGHT, FILLS } from '../../ui/theme.js';
import { centerOfArea, coverOf, layoutOf } from '../../ui/viewport.js';
import { SPEECH_BAR_HEIGHT, TOP_BAR_HEIGHT } from './frame.js';

const TILT_DEGREES = -5;
const BAND = { height: 156, overflow: 1.2, tintAlpha: 0.45, edgeHeight: 4 };
const LINES = {
  count: 28,
  height: { min: 1, spread: 2 },
  width: { min: 40, spread: 140 },
  alpha: { min: 0.15, spread: 0.45 },
  paceSpread: 0.8,
};
const OPEN_EASE = 'Back.easeOut';
const CLOSE_EASE = 'Cubic.easeIn';

export function stageCenter(scene) {
  const layout = layoutOf(scene);
  const stageHeight = layout.height - TOP_BAR_HEIGHT - SPEECH_BAR_HEIGHT;
  return { x: centerOfArea(layout).x, y: layout.y + TOP_BAR_HEIGHT + stageHeight / 2 };
}

function createBand(scene, { width, color }) {
  const edge = BAND.height / 2;
  return [
    scene.add.rectangle(0, 0, width, BAND.height, FILLS.bossIntro.band),
    scene.add.rectangle(0, 0, width, BAND.height, color, BAND.tintAlpha),
    scene.add.rectangle(0, -edge, width, BAND.edgeHeight, color),
    scene.add.rectangle(0, edge, width, BAND.edgeHeight, color),
  ];
}

function createSpeedLine(scene, { width, color, roll, pace }) {
  const pick = ({ min, spread }) => min + roll() * spread;
  const length = pick(LINES.width);
  const travel = (width + length) / 2;
  const room = BAND.height / 2 - BAND.edgeHeight;
  const line = scene.add.rectangle(
    travel,
    (roll() * 2 - 1) * room,
    length,
    Math.round(pick(LINES.height)),
    roll() < 0.5 ? color : EFFECT_LIGHT.highlight,
    pick(LINES.alpha),
  );
  const duration = (AMBIENT_LOOPS.speedLine * (1 + roll() * LINES.paceSpread)) / pace;
  scene.tweens.add({
    targets: line,
    x: { from: travel, to: -travel },
    delay: roll() * duration,
    duration,
    repeat: -1,
  });
  return line;
}

export function createSlash(scene, { color, pace, roll }) {
  const width = coverOf(scene).width * BAND.overflow;
  const lineCount = pace === 0 || usesReducedEffects(scene) ? 0 : LINES.count;
  const lines = Array.from({ length: lineCount }, () =>
    createSpeedLine(scene, { width, color, roll, pace }),
  );
  const { x, y } = stageCenter(scene);
  const container = scene.add
    .container(x, y, [...createBand(scene, { width, color }), ...lines])
    .setAngle(TILT_DEGREES);
  scene.tweens.add({
    targets: container,
    scaleY: { from: 0, to: 1 },
    duration: DURATIONS.medium,
    ease: OPEN_EASE,
  });

  return {
    close() {
      scene.tweens.killTweensOf(container);
      scene.tweens.add({
        targets: container,
        scaleY: 0,
        duration: DURATIONS.medium,
        ease: CLOSE_EASE,
        onComplete: () => container.destroy(),
      });
    },
  };
}
