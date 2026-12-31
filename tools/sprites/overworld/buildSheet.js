import { packSheets } from '../packSheet.js';
import { ACTIONS, posesFor } from './actionStyles.js';
import { DIRECTIONS, buildDirectionFrames } from './directions.js';
import { blankImage } from './frameImage.js';
import { drawPose, posedFrame } from './poseRenderer.js';

const ATTACK_CELL = { width: 64, height: 72 };
const USUAL_CELL = { width: 48, height: 64 };

function actionImage(model, frames, action) {
  const poses = posesFor(model, action);
  const size = action === 'attack' ? ATTACK_CELL : USUAL_CELL;
  const image = blankImage(size.width * poses.length, size.height * DIRECTIONS.length);
  DIRECTIONS.forEach((direction, row) => {
    poses.forEach((pose, column) => {
      const cell = { left: column * size.width, top: row * size.height, ...size };
      const source = posedFrame(model, frames, { direction, pose });
      drawPose(source, image, { pose, direction, cell });
    });
  });
  const anim = {
    frameWidth: size.width,
    frameHeight: size.height,
    durations: poses.map((pose) => pose.duration),
  };
  return { image, anim };
}

export function buildOverworldSheet(model) {
  const frames = buildDirectionFrames(model);
  const built = ACTIONS.map((action) => [action, actionImage(model, frames, action)]);
  const sheet = packSheets(new Map(built.map(([action, { image }]) => [action, image])));
  const animations = built.map(([action, { anim }]) => [
    action,
    { ...sheet.offsets.get(action), ...anim },
  ]);
  return { buffer: sheet.buffer, animations: Object.fromEntries(animations) };
}
