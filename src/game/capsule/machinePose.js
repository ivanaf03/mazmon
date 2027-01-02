import { CAPSULE_LAYOUT } from './capsuleLayout.js';
import { machineParts, trayBallPoint } from './machineView.js';
import { DROPPING_BALL, RARITY_BALLS, ballFrame } from './machineGeometry.js';
import { REVEAL_LIGHT } from './stepAnimations.js';
import { DURATIONS } from '../ui/theme.js';

export function restMachine(view, rig) {
  const { x, y } = CAPSULE_LAYOUT.machine;
  machineParts(view).forEach((part) => part.setPosition(x, y));
  rig.reset();
  view.balls.falling.setVisible(false);
}

export function settleForReveal({ view, rig, pull }) {
  restMachine(view, rig);
  view.balls.piled[DROPPING_BALL].setVisible(false);
  const { ball, light } = view.tray;
  const rest = trayBallPoint();
  ball.setPosition(rest.x, rest.y).setRotation(0).setAlpha(1).setVisible(true);
  ball.setFrame(ballFrame(RARITY_BALLS[pull.pokemon.rarity], 'open'));
  light.setTint(pull.color).setScale(pull.rule.lightScale).setAlpha(REVEAL_LIGHT.rest);
}

export function resetToIdle(scene, { view, rig }) {
  restMachine(view, rig);
  view.tray.ball.setVisible(false);
  scene.tweens.add({ targets: view.tray.light, alpha: 0, duration: DURATIONS.medium });
  const refill = view.balls.piled[DROPPING_BALL];
  if (refill.visible) return;
  refill.setAlpha(0).setVisible(true);
  scene.tweens.add({ targets: refill, alpha: 1, duration: DURATIONS.slow });
}
