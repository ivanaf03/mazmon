import { usesReducedEffects } from './reducedEffects.js';
import { AMBIENT_LOOPS, DURATIONS, FILLS, HUD_DEPTHS } from './theme.js';

const LIGHT = { dim: 0.12, bright: 0.45 };
const RIM = { inset: 1, width: 1, dim: 0.35, bright: 1 };
const GLINT = { width: 3, alpha: 0.7 };
const PULSE_EASE = 'Sine.easeInOut';

export function createSlotGlow(scene, { slot, portrait }) {
  const light = scene.add
    .rectangle(slot.x, slot.y, slot.width, slot.height, FILLS.placeholder)
    .setOrigin(0);
  const rim = scene.add
    .rectangle(
      slot.x + RIM.inset,
      slot.y + RIM.inset,
      slot.width - RIM.inset * 2,
      slot.height - RIM.inset * 2,
    )
    .setOrigin(0);
  const glint = scene.add
    .rectangle(portrait.x, portrait.y, GLINT.width, portrait.size, FILLS.placeholder)
    .setOrigin(0)
    .setDepth(HUD_DEPTHS.glint);
  const parts = [light, rim, glint];
  let shown = null;

  function pulse(target, { dim, bright }) {
    scene.tweens.add({
      targets: target,
      alpha: { from: dim, to: bright },
      duration: AMBIENT_LOOPS.evolutionGlow / 2,
      ease: PULSE_EASE,
      yoyo: true,
      repeat: -1,
    });
  }

  function sweep() {
    scene.tweens.add({
      targets: glint,
      x: { from: portrait.x, to: portrait.x + portrait.size - GLINT.width },
      alpha: { from: GLINT.alpha, to: 0 },
      duration: DURATIONS.slow,
      repeat: -1,
      repeatDelay: AMBIENT_LOOPS.evolutionGlow,
    });
  }

  function start(color) {
    light.setFillStyle(color);
    rim.setStrokeStyle(RIM.width, color);
    if (usesReducedEffects(scene)) {
      light.setAlpha(LIGHT.bright);
      rim.setAlpha(RIM.bright);
      glint.setVisible(false);
      return;
    }
    pulse(light, LIGHT);
    pulse(rim, RIM);
    sweep();
  }

  function show(color) {
    if (color === shown) return;
    shown = color;
    scene.tweens.killTweensOf(parts);
    parts.forEach((part) => part.setVisible(color !== null));
    if (color !== null) start(color);
  }

  parts.forEach((part) => part.setVisible(false));
  return { show };
}
