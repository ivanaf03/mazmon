import { CAPSULE_LAYOUT } from './capsuleLayout.js';
import { machineParts, setCrankRotation } from './machineView.js';
import { DROPPING_LANTERN, LANTERN_FRAMES, MACHINE_PARTS as PARTS } from './machineGeometry.js';
import { REVEAL_LIGHT } from './stepAnimations.js';
import { DURATIONS } from '../ui/theme.js';

function restMechanics(view) {
  machineParts(view).forEach((part) => part.setX(CAPSULE_LAYOUT.machine.x));
  setCrankRotation(view, 0);
  view.slot.coin.setVisible(false);
  view.lanterns.falling.setVisible(false);
}

export function settleForReveal(view, pull) {
  restMechanics(view);
  view.lanterns.hanging[DROPPING_LANTERN].setVisible(false);
  const { lantern, light } = view.tray;
  lantern.setPosition(PARTS.trayRest.x, PARTS.trayRest.y).setAlpha(1).setVisible(true);
  lantern.setFrame(LANTERN_FRAMES.open);
  light.setTint(pull.color).setScale(pull.rule.lightScale).setAlpha(REVEAL_LIGHT.rest);
}

export function resetToIdle(scene, view) {
  restMechanics(view);
  view.tray.lantern.setVisible(false);
  scene.tweens.add({ targets: view.tray.light, alpha: 0, duration: DURATIONS.medium });
  const refill = view.lanterns.hanging[DROPPING_LANTERN];
  if (refill.visible) return;
  refill.setAlpha(0).setVisible(true);
  scene.tweens.add({ targets: refill, alpha: 1, duration: DURATIONS.slow });
}
