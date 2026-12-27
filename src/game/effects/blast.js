import { pointAt } from '../../core/combat/geometry.js';
import { DURATIONS } from '../ui/theme.js';
import { flashCamera, shakeCamera } from './cameraEffects.js';
import { playSlowMotion } from './slowMotion.js';

const FULL_TURN = Math.PI * 2;

function burstAround(scene, { effects, center, color, victory }) {
  for (let index = 0; index < victory.bursts; index += 1) {
    const angle = (FULL_TURN * index) / victory.bursts;
    const position = pointAt(center, angle, victory.burstSpread);
    scene.time.delayedCall(DURATIONS.fast * (index + 1), () => effects.defeat(position, color));
  }
}

export function playBlast(scene, { target, color, effects, rules, onDone }) {
  const { victory, visuals } = rules;
  const center = { x: target.x, y: target.y };
  flashCamera(scene, DURATIONS.slow);
  shakeCamera(scene, DURATIONS.slow, visuals.shakeIntensity);
  burstAround(scene, { effects, center, color, victory });
  playSlowMotion(scene, victory, onDone);
}
