import { wearShot } from './art/shotArt.js';

export function dressShot(kit, shot) {
  const { attack, radius, angle, elapsedMs } = shot.flight;
  const step = Math.floor(elapsedMs / kit.visuals.shotFrameMs);
  wearShot(shot, { type: attack.type, radius, angle }, step);
}

export function fitBody(shot) {
  const { radius } = shot.flight;
  shot.body.setCircle(radius, shot.width / 2 - radius, shot.height / 2 - radius);
}
