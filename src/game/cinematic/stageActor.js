import Phaser from 'phaser';
import { usesReducedEffects } from '../ui/reducedEffects.js';
import { DURATIONS } from '../ui/theme.js';
import { layoutOf } from '../ui/viewport.js';
import { stageCenter } from './slash.js';

const SPOT_RATIO = 0.27;
const ECHOES = [
  { offset: -44, alpha: 0.18 },
  { offset: -22, alpha: 0.35 },
];
const ECHO_START_OFFSET = -160;
const ENTER_EASE = 'Cubic.easeOut';
const LEAVE_EASE = 'Cubic.easeIn';

export function createStageActor(scene, { addCopy, color }) {
  const { width } = layoutOf(scene);
  const spot = { x: Math.round(width * SPOT_RATIO), y: stageCenter(scene).y };
  const echoes = (usesReducedEffects(scene) ? [] : ECHOES).map((style) => ({
    ...style,
    sprite: addCopy().setTint(color).setTintMode(Phaser.TintModes.FILL).setAlpha(style.alpha),
  }));
  const echoSprites = echoes.map((echo) => echo.sprite);
  const sprite = addCopy();
  const copies = [...echoSprites, sprite];
  const body = scene.add.container(-width / 2, spot.y, copies);

  return {
    body,
    spot,
    sprite,
    copies,
    enter(onLanded) {
      scene.tweens.add({
        targets: body,
        x: spot.x,
        duration: DURATIONS.slow,
        ease: ENTER_EASE,
        onComplete: onLanded,
      });
      echoes.forEach((echo) =>
        scene.tweens.add({
          targets: echo.sprite,
          x: { from: ECHO_START_OFFSET, to: echo.offset },
          duration: DURATIONS.slow,
          delay: DURATIONS.fast,
          ease: ENTER_EASE,
        }),
      );
    },
    leave() {
      scene.tweens.killTweensOf(body);
      scene.tweens.add({
        targets: body,
        x: -width / 2,
        alpha: 0,
        duration: DURATIONS.medium,
        ease: LEAVE_EASE,
        onComplete: () => body.destroy(),
      });
    },
    hideEchoes: () =>
      scene.tweens.add({ targets: echoSprites, alpha: 0, duration: DURATIONS.medium }),
  };
}
