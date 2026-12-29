import { flashCamera, shakeCamera } from '../../effects/cameraEffects.js';
import { DURATIONS } from '../../ui/theme.js';

export const PACES = Object.freeze({ still: 0, calm: 1, furious: 2.2 });
export const FOREVER = -1;
export const EASES = Object.freeze({
  pop: 'Back.easeOut',
  hop: 'Quad.easeOut',
  float: 'Sine.easeInOut',
});
const HOP = { height: 18, repeat: 2 };

export function impact({ scene, visuals }) {
  shakeCamera(scene, visuals.shakeMs, visuals.shakeIntensity);
  flashCamera(scene, DURATIONS.medium);
}

export function hop({ scene, performer }) {
  scene.tweens.add({
    targets: performer.body,
    y: performer.spot.y - HOP.height,
    duration: DURATIONS.fast,
    ease: EASES.hop,
    yoyo: true,
    repeat: HOP.repeat,
  });
}

export function tremble({ scene, performer }, reach) {
  const { body, spot } = performer;
  scene.tweens.add({
    targets: body,
    x: { from: spot.x - reach, to: spot.x + reach },
    duration: DURATIONS.fast / 2,
    yoyo: true,
    repeat: FOREVER,
  });
}

export function gatherThreads({ performer, effects, color }, { count, radius }) {
  return effects.threads(performer.spot, { count, radius, color, lifeMs: DURATIONS.slow });
}
