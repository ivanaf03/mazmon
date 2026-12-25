import { CAPSULE_MACHINE, DURATIONS, FILLS } from '../ui/theme.js';
import { MACHINE } from './machineArt.js';

const COIN = { radius: 4, startOffsetX: 120 };
const LEVER_TURN = 0.9;
const OPEN_DISTANCE = 10;
const HALF_TURN_DEGREES = 180;

function machinePoint(x, y) {
  return { x: MACHINE.x + x, y: MACHINE.y + y };
}

function createPieces(scene, color) {
  const slot = machinePoint(MACHINE.slot.x, MACHINE.slot.y);
  const top = machinePoint(0, MACHINE.domeY + MACHINE.domeRadius / 2);
  const radius = MACHINE.capsuleRadius;
  return {
    coin: scene.add.circle(slot.x + COIN.startOffsetX, slot.y, COIN.radius, FILLS.coin),
    upper: scene.add.arc(top.x, top.y, radius, -HALF_TURN_DEGREES, 0, false, color),
    lower: scene.add.arc(top.x, top.y, radius, 0, HALF_TURN_DEGREES, false, CAPSULE_MACHINE.capsuleShell),
    slot,
    tray: machinePoint(0, MACHINE.tray.y + MACHINE.tray.height / 2),
  };
}

function sequence(pieces, lever) {
  const { coin, upper, lower, slot, tray } = pieces;
  return [
    { targets: coin, x: slot.x, duration: DURATIONS.medium, ease: 'Quad.easeIn' },
    { targets: coin, alpha: 0, duration: DURATIONS.fast },
    { targets: lever, rotation: LEVER_TURN, duration: DURATIONS.medium, yoyo: true },
    { targets: [upper, lower], y: tray.y, duration: DURATIONS.slow, ease: 'Bounce.easeOut' },
    { targets: upper, y: tray.y - OPEN_DISTANCE, alpha: 0, duration: DURATIONS.medium },
    { targets: lower, y: tray.y + OPEN_DISTANCE, alpha: 0, duration: DURATIONS.medium },
  ];
}

export function playPull(scene, { lever, color, onReveal }) {
  const pieces = createPieces(scene, color);
  const temporary = [pieces.coin, pieces.upper, pieces.lower];
  let revealed = false;

  function finish() {
    if (revealed) return;
    revealed = true;
    chain.stop();
    lever.setRotation(0);
    temporary.forEach((part) => part.destroy());
    onReveal(pieces.tray);
  }

  const chain = scene.tweens.chain({ tweens: sequence(pieces, lever), onComplete: finish });
  return { skip: finish };
}
