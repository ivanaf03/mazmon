import { GROUND } from './groundKinds.js';
import { mix } from './pixelMix.js';

const CHANNELS = 4;

function shadowAt(grid, cell, local, shadow) {
  const isWall = (x, y) => grid.terrainOf(x, y) === GROUND.blocked;
  const below =
    isWall(cell.x, cell.y - 1) && local.y < shadow.depth ? 1 - local.y / shadow.depth : 0;
  const beside =
    isWall(cell.x - 1, cell.y) && local.x < shadow.side ? 1 - local.x / shadow.side : 0;
  return Math.max(below, beside) * shadow.strength;
}

export function paintWallShadows(grid, image, { tones, wallShadow }) {
  const { tileSize } = grid;
  for (let py = 0; py < image.height; py += 1) {
    for (let px = 0; px < image.width; px += 1) {
      const cell = { x: Math.floor(px / tileSize), y: Math.floor(py / tileSize) };
      if (grid.terrainOf(cell.x, cell.y) === GROUND.blocked) continue;
      const strength = shadowAt(grid, cell, { x: px % tileSize, y: py % tileSize }, wallShadow);
      if (strength > 0) mix(image.data, (py * image.width + px) * CHANNELS, tones.shadow, strength);
    }
  }
}
