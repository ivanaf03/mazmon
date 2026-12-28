import { SHOT_SHEET } from './shotGeometry.js';
import { turnOf } from './turns.js';

export const SHOT_TEXTURE = 'attack-shots';

function indexCells(cells) {
  const looks = {};
  for (const { name, type, radius, turn, frame } of cells) {
    looks[type] ??= [];
    let look = looks[type].find((candidate) => candidate.radius === radius);
    if (!look) {
      look = { radius, turns: [] };
      looks[type].push(look);
    }
    look.turns[turn] ??= [];
    look.turns[turn][frame] = name;
  }
  return looks;
}

const LOOKS = indexCells(SHOT_SHEET.cells);

function closestLook(type, radius) {
  return LOOKS[type].reduce((best, look) =>
    Math.abs(look.radius - radius) < Math.abs(best.radius - radius) ? look : best,
  );
}

export function wearShot(image, { type, radius, angle }, step) {
  const { turns } = closestLook(type, radius);
  const { turn, flipX, flipY } = turnOf(angle);
  const isTurned = turns.length > 1;
  const frames = turns[isTurned ? turn : 0];
  const name = frames[step % frames.length];
  if (image.frame.name !== name) image.setFrame(name);
  image.setFlip(isTurned && flipX, isTurned && flipY);
}
