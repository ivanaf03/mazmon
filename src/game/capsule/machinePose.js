import { CAPSULE_LAYOUT } from './capsuleLayout.js';
import { machineParts } from './machineView.js';
import { DROPPING_LANTERN, LANTERN_FRAMES, MACHINE_PARTS as PARTS } from './machineGeometry.js';
import { REVEAL_LIGHT } from './stepAnimations.js';
import { DURATIONS } from '../ui/theme.js';

export function restMachine(view, rig) {
  const { x, y } = CAPSULE_LAYOUT.machine;
  machineParts(view).forEach((part) => part.setPosition(x, y));
  rig.reset();
  view.lanterns.falling.setVisible(false);
}

export function settleForReveal({ view, rig, pull }) {
  restMachine(view, rig);
  view.lanterns.hanging[DROPPING_LANTERN].setVisible(false);
  const { lantern, light } = view.tray;
  lantern.setPosition(PARTS.trayRest.x, PARTS.trayRest.y).setAlpha(1).setVisible(true);
  lantern.setFrame(LANTERN_FRAMES.open);
  light.setTint(pull.color).setScale(pull.rule.lightScale).setAlpha(REVEAL_LIGHT.rest);
}

export function resetToIdle(scene, { view, rig }) {
  restMachine(view, rig);
  view.tray.lantern.setVisible(false);
  scene.tweens.add({ targets: view.tray.light, alpha: 0, duration: DURATIONS.medium });
  const refill = view.lanterns.hanging[DROPPING_LANTERN];
  if (refill.visible) return;
  refill.setAlpha(0).setVisible(true);
  scene.tweens.add({ targets: refill, alpha: 1, duration: DURATIONS.slow });
}
