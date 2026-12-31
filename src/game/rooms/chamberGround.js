import { EMPTY_PIECE, isInside, pieceAt, propertiesAt } from '../../core/rooms/tiles.js';
import { GROUND } from './groundKinds.js';
import { mix } from './pixelMix.js';
import { createShoreline } from './shoreline.js';
import { paintWallShadows } from './wallShadows.js';
import { averageColor, pixelIndex } from './tilesetPixels.js';

const FLOOR_LAYER = 'floor';
const ORGANIC = 'organic';
const CHANNELS = 4;
const OPAQUE = 255;
const HALF = 0.5;
const GREEN = 1;

function groundAt(model, layout, x, y) {
  const { pathBlock, tileCount, underpassPiece } = layout.chamber;
  if (pieceAt(model, layout.outerLayer, x, y) !== EMPTY_PIECE) return GROUND.blocked;
  const piece = pieceAt(model, FLOOR_LAYER, x, y);
  if (piece === underpassPiece || propertiesAt(model, FLOOR_LAYER, x, y).collides) {
    return GROUND.hazard;
  }
  return piece >= pathBlock && piece < tileCount ? GROUND.path : GROUND.floor;
}

export function createGround(model, layout) {
  const { left, right, top, bottom } = layout.interior;
  const cells = [];
  for (let y = 0; y < model.height; y += 1) {
    for (let x = 0; x < model.width; x += 1) cells.push(groundAt(model, layout, x, y));
  }
  const terrainOf = (x, y) => (isInside(model, x, y) ? cells[y * model.width + x] : GROUND.blocked);
  const nearest = (x, y) =>
    terrainOf(Math.min(right, Math.max(left, x)), Math.min(bottom, Math.max(top, y)));
  return { terrainOf, nearest, tileSize: model.tileSize, model };
}

function shareOf(ground, kind, px, py) {
  const x = (px + HALF) / ground.tileSize - HALF;
  const y = (py + HALF) / ground.tileSize - HALF;
  const left = Math.floor(x);
  const top = Math.floor(y);
  const across = x - left;
  const down = y - top;
  const at = (dx, dy) => (ground.nearest(left + dx, top + dy) === kind ? 1 : 0);
  const upper = at(0, 0) * (1 - across) + at(1, 0) * across;
  const lower = at(0, 1) * (1 - across) + at(1, 1) * across;
  return upper * (1 - down) + lower * down;
}

function landBeside(ground, { x, y }) {
  const isPath = [
    [x - 1, y],
    [x + 1, y],
    [x, y - 1],
    [x, y + 1],
  ].some((cell) => ground.nearest(...cell) === GROUND.path);
  return isPath ? GROUND.path : GROUND.floor;
}

function blockColor(pixels, layout, block, { px, py }) {
  const { blockTiles } = layout.chamber;
  const { tileSize } = pixels;
  const column = Math.floor(px / tileSize) % blockTiles;
  const row = Math.floor(py / tileSize) % blockTiles;
  return pixelIndex(pixels, block + row * blockTiles + column, px % tileSize, py % tileSize);
}

function createClassifier(ground, { pixels, layout, edges, roughness, isHazard }) {
  const [, average] = averageColor(pixels, [layout.chamber.floorBlock]);
  const texture = (px, py) =>
    pixels.data[blockColor(pixels, layout, layout.chamber.floorBlock, { px, py }) + GREEN];
  return (px, py) => {
    const tile = { x: Math.floor(px / ground.tileSize), y: Math.floor(py / ground.tileSize) };
    const own = ground.terrainOf(tile.x, tile.y);
    if (own === GROUND.blocked) return own;
    if (isHazard(px, py)) return GROUND.hazard;
    if (edges !== ORGANIC) return own === GROUND.hazard ? landBeside(ground, tile) : own;
    const threshold = HALF + ((texture(px, py) - average) / OPAQUE) * roughness;
    return shareOf(ground, GROUND.path, px, py) > threshold ? GROUND.path : GROUND.floor;
  };
}

function paintGround(classes, image, { pixels, layout }) {
  const { floorBlock, pathBlock } = layout.chamber;
  for (let index = 0; index < classes.length; index += 1) {
    const spot = { px: index % image.width, py: Math.floor(index / image.width) };
    const block = classes[index] === GROUND.path ? pathBlock : floorBlock;
    const from = blockColor(pixels, layout, block, spot);
    image.data.set(pixels.data.subarray(from, from + CHANNELS - 1), index * CHANNELS);
    image.data[index * CHANNELS + CHANNELS - 1] = OPAQUE;
  }
}

function paintPathRim(classes, image, { tones, strength }) {
  const { width } = image;
  classes.forEach((kind, index) => {
    if (kind !== GROUND.path) return;
    const isUnderGrass = classes[index - width] === GROUND.floor;
    const isBeside = [index - 1, index + 1, index + width].some(
      (near) => classes[near] === GROUND.floor,
    );
    if (isUnderGrass) mix(image.data, index * CHANNELS, tones.shadow, strength * 2);
    else if (isBeside) mix(image.data, index * CHANNELS, tones.shadow, strength);
  });
}

function classify(ground, size, settings) {
  const kindAt = createClassifier(ground, settings);
  const classes = new Uint8Array(size.width * size.height);
  for (let index = 0; index < classes.length; index += 1) {
    classes[index] = kindAt(index % size.width, Math.floor(index / size.width));
  }
  return classes;
}

export function paintChamberGround(image, { model, layout, pixels, tones, art, edges, shores }) {
  const { roughness, pathRim } = art.chamber;
  const ground = createGround(model, layout);
  const isHazard = createShoreline(ground, image, art.shores[shores]);
  const classes = classify(ground, image, { pixels, layout, edges, roughness, isHazard });
  paintGround(classes, image, { pixels, layout });
  if (edges === ORGANIC) paintPathRim(classes, image, { tones, strength: pathRim });
  paintWallShadows(ground, image, { tones, wallShadow: art.wallShadow });
  return classes;
}
