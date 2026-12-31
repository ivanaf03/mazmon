import { balance } from '../../../src/content/balance.js';
import { DIRECTIONS, projectForward } from './directions.js';
import { copyImage, copyPixel } from './frameImage.js';
import { applyAccent } from './partMoves.js';
import { SOURCE_SIZE } from './sourceFrames.js';

const FEET_ROW = SOURCE_SIZE - 1;
const { belowCenter } = balance.actor.feet;

function turnedDirection(direction, turn = 0) {
  const index = DIRECTIONS.indexOf(direction) + turn;
  return DIRECTIONS[index % DIRECTIONS.length];
}

export function posedFrame(model, frames, { direction, pose }) {
  const turned = turnedDirection(direction, pose.direction);
  const base = copyImage(frames.get(turned)[pose.step ?? 0]);
  if (!pose.accent) return base;
  return applyAccent(model, base, { name: pose.accent, direction: turned, amount: pose.amount });
}

function offsetOf(pose, direction) {
  const forward = projectForward(direction, pose.forward ?? 0);
  return {
    x: Math.round((pose.side ?? 0) + forward.x),
    y: Math.round(forward.y - (pose.lift ?? 0)),
  };
}

function copyRow(source, target, { sourceY, targetY, cell, left }) {
  for (let x = 0; x < SOURCE_SIZE; x += 1) {
    const targetX = left + x;
    if (targetX < cell.left || targetX >= cell.left + cell.width) continue;
    copyPixel(source, target, { from: { x, y: sourceY }, to: { x: targetX, y: targetY } });
  }
}

export function drawPose(source, target, { pose, direction, cell }) {
  const offset = offsetOf(pose, direction);
  const squash = pose.squash ?? 1;
  const left = cell.left + (cell.width - SOURCE_SIZE) / 2 + offset.x;
  const feetY = cell.top + cell.height / 2 + belowCenter + offset.y;
  for (let targetY = cell.top; targetY < cell.top + cell.height; targetY += 1) {
    const sourceY = Math.round(FEET_ROW - (feetY - targetY) / squash);
    if (sourceY < 0 || sourceY > FEET_ROW) continue;
    copyRow(source, target, { sourceY, targetY, cell, left });
  }
}
