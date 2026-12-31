import { EMPTY_PIECE, isInside, pieceAt, propertiesAt } from '../../core/rooms/tiles.js';
import { isOpaqueAt, pixelIndex } from './tilesetPixels.js';

const TERRAIN = Object.freeze({ floor: 0, path: 1, hazard: 2, blocked: 3 });
const CHANNELS = 4;
const OPAQUE = 255;
const HALF_PIXEL = 0.5;
const FLOOR_LAYER = 'floor';
const FLOOR_ART_KEY = 'room-floor-art';
const NEIGHBORS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

function terrainAt(model, layout, x, y) {
  if (!isInside(model, x, y)) return TERRAIN.blocked;
  if (pieceAt(model, layout.outerLayer, x, y) !== EMPTY_PIECE) return TERRAIN.blocked;
  if (propertiesAt(model, FLOOR_LAYER, x, y).collides) return TERRAIN.hazard;
  if (layout.pathPieces.includes(pieceAt(model, FLOOR_LAYER, x, y))) return TERRAIN.path;
  return TERRAIN.floor;
}

function cornerOffset(local, radius, tileSize) {
  if (local < radius) return -1;
  if (local >= tileSize - radius) return 1;
  return 0;
}

function isOutsideCorner(local, offset, radius, tileSize) {
  const center = {
    x: offset.x < 0 ? radius : tileSize - radius,
    y: offset.y < 0 ? radius : tileSize - radius,
  };
  const dx = center.x - (local.x + HALF_PIXEL);
  const dy = center.y - (local.y + HALF_PIXEL);
  return dx * dx + dy * dy > radius * radius;
}

function sourceCell(grid, cell, local) {
  const { radius, tileSize } = grid;
  const own = grid.terrainOf(cell.x, cell.y);
  const offset = {
    x: cornerOffset(local.x, radius, tileSize),
    y: cornerOffset(local.y, radius, tileSize),
  };
  if (own === TERRAIN.blocked || offset.x === 0 || offset.y === 0) return cell;
  const side = { x: cell.x + offset.x, y: cell.y };
  const vertical = { x: cell.x, y: cell.y + offset.y };
  const differs = (other) => ![own, TERRAIN.blocked].includes(grid.terrainOf(other.x, other.y));
  if (!differs(side) || !differs(vertical)) return cell;
  return isOutsideCorner(local, offset, radius, tileSize) ? side : cell;
}

function createGrid(model, layout, radius) {
  const terrain = [];
  for (let y = 0; y < model.height; y += 1) {
    for (let x = 0; x < model.width; x += 1) terrain.push(terrainAt(model, layout, x, y));
  }
  const terrainOf = (x, y) =>
    isInside(model, x, y) ? terrain[y * model.width + x] : TERRAIN.blocked;
  return { model, terrainOf, radius, tileSize: model.tileSize };
}

function copyColor(pixels, from, image, to) {
  image.data[to] = pixels.data[from];
  image.data[to + 1] = pixels.data[from + 1];
  image.data[to + 2] = pixels.data[from + 2];
  image.data[to + 3] = OPAQUE;
}

function paintCell(grid, pixels, { image, classes, cell }) {
  const { model, tileSize, radius } = grid;
  const lookOf = ({ x, y }) => ({
    piece: pieceAt(model, FLOOR_LAYER, x, y),
    terrain: grid.terrainOf(x, y),
  });
  const own = lookOf(cell);
  const isNearEdge = (local) => cornerOffset(local, radius, tileSize) !== 0;
  for (let y = 0; y < tileSize; y += 1) {
    for (let x = 0; x < tileSize; x += 1) {
      const isCorner = isNearEdge(x) && isNearEdge(y);
      const look = isCorner ? lookOf(sourceCell(grid, cell, { x, y })) : own;
      const target = (cell.y * tileSize + y) * image.width + cell.x * tileSize + x;
      copyColor(pixels, pixelIndex(pixels, look.piece, x, y), image, target * CHANNELS);
      classes[target] = look.terrain;
    }
  }
}

function paintBase(grid, pixels, image) {
  const { model } = grid;
  const classes = new Uint8Array(image.width * image.height);
  for (let y = 0; y < model.height; y += 1) {
    for (let x = 0; x < model.width; x += 1) {
      paintCell(grid, pixels, { image, classes, cell: { x, y } });
    }
  }
  return classes;
}

function paintDecorations(grid, pixels, { image, decorationPiece, obstacleLayer }) {
  const { model, tileSize } = grid;
  for (let y = 0; y < model.height; y += 1) {
    for (let x = 0; x < model.width; x += 1) {
      if (pieceAt(model, obstacleLayer, x, y) !== decorationPiece) continue;
      for (let ly = 0; ly < tileSize; ly += 1) {
        for (let lx = 0; lx < tileSize; lx += 1) {
          const from = pixelIndex(pixels, decorationPiece, lx, ly);
          if (!isOpaqueAt(pixels, from)) continue;
          const to = ((y * tileSize + ly) * image.width + x * tileSize + lx) * CHANNELS;
          image.data.set(pixels.data.subarray(from, from + CHANNELS - 1), to);
        }
      }
    }
  }
}

export function mix(data, index, color, amount) {
  for (let channel = 0; channel < color.length; channel += 1) {
    data[index + channel] = Math.round(
      data[index + channel] * (1 - amount) + color[channel] * amount,
    );
  }
}

function neighborClass(classes, image, px, py) {
  if (px < 0 || py < 0 || px >= image.width || py >= image.height) return TERRAIN.blocked;
  return classes[py * image.width + px];
}

function edgeNeighbor(classes, image, px, py) {
  const own = classes[py * image.width + px];
  for (const [dx, dy] of NEIGHBORS) {
    const other = neighborClass(classes, image, px + dx, py + dy);
    if (other !== own && other !== TERRAIN.blocked && other !== TERRAIN.hazard) {
      return ((py + dy) * image.width + px + dx) * CHANNELS;
    }
  }
  return null;
}

function colorAt(data, index) {
  return [data[index], data[index + 1], data[index + 2]];
}

function paintEdges(classes, image, { tones, pathEdgeBlend }) {
  const base = image.data.slice();
  for (let py = 0; py < image.height; py += 1) {
    for (let px = 0; px < image.width; px += 1) {
      const own = classes[py * image.width + px];
      if (own !== TERRAIN.hazard && own !== TERRAIN.path) continue;
      const neighbor = edgeNeighbor(classes, image, px, py);
      if (neighbor === null) continue;
      const index = (py * image.width + px) * CHANNELS;
      if (own === TERRAIN.hazard) mix(image.data, index, tones.outline, 1);
      else mix(image.data, index, colorAt(base, neighbor), pathEdgeBlend);
    }
  }
}

function shadowAt(grid, cell, local, shadow) {
  const isWall = (x, y) => grid.terrainOf(x, y) === TERRAIN.blocked;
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
      if (grid.terrainOf(cell.x, cell.y) === TERRAIN.blocked) continue;
      const strength = shadowAt(grid, cell, { x: px % tileSize, y: py % tileSize }, wallShadow);
      if (strength > 0) mix(image.data, (py * image.width + px) * CHANNELS, tones.shadow, strength);
    }
  }
}

export function bakeFloor(scene, { model, layout, pixels, tones, art }) {
  const width = model.width * model.tileSize;
  const height = model.height * model.tileSize;
  if (scene.textures.exists(FLOOR_ART_KEY)) scene.textures.remove(FLOOR_ART_KEY);
  const texture = scene.textures.createCanvas(FLOOR_ART_KEY, width, height);
  const image = texture.getContext().createImageData(width, height);
  const grid = createGrid(model, layout, art.cornerRadius);
  const classes = paintBase(grid, pixels, image);
  paintEdges(classes, image, { tones, pathEdgeBlend: art.pathEdgeBlend });
  paintDecorations(grid, pixels, {
    image,
    decorationPiece: layout.decorationPiece,
    obstacleLayer: layout.breakableLayer,
  });
  paintWallShadows(grid, image, { tones, wallShadow: art.wallShadow });
  texture.putData(image, 0, 0);
  texture.refresh();
  return FLOOR_ART_KEY;
}
