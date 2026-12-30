import { pickOne } from '../../core/random/pick.js';
import { biomeTextureKey } from '../assets/biomeTiles.js';
import { createLantern } from '../ui/lantern.js';
import { AMBIENT_LOOPS, FILLS } from '../ui/theme.js';
import { coverOf } from '../ui/viewport.js';

const PERIOD_COLUMNS = 8;
const LANTERN_COLUMN = 3;
const PATH_ROW = 9;
const FIRST_FLOOR_ROW = 3;
const BOTTOM_WALL_ROWS = 2;
const DECORATION_CHANCE = 0.08;
const OBSTACLE_CHANCE = 0.04;
const TILESET_NAME = 'backdrop';
const FOREVER = -1;
const EMPTY_CELL = -1;
const VIGNETTE_ALPHA = { center: 0.35, edge: 0.85 };
const VIGNETTE_REACH = 0.75;

function floorPiece(pieces, roll) {
  const chance = roll();
  if (chance < OBSTACLE_CHANCE) return pieces.obstacle;
  if (chance < OBSTACLE_CHANCE + DECORATION_CHANCE) return pieces.decoration;
  return pickOne([...pieces.floors, pieces.decoratedFloor], roll);
}

function rowPattern(row, rows, pieces, roll) {
  const columns = Array.from({ length: PERIOD_COLUMNS }, (unused, column) => column);
  if (row === 0 || row >= rows - BOTTOM_WALL_ROWS) return columns.map(() => pieces.wall);
  if (row === 1)
    return columns.map((column) =>
      column === LANTERN_COLUMN ? pieces.decoratedWall : pieces.wallBase,
    );
  if (row < FIRST_FLOOR_ROW) return columns.map(() => pieces.shadow);
  if (row === PATH_ROW) return columns.map(() => pieces.path);
  return columns.map(() => floorPiece(pieces, roll));
}

function repeatPattern(pattern, columns) {
  return Array.from({ length: columns }, (unused, column) => pattern[column % PERIOD_COLUMNS]);
}

function backdropData({ columns, rows, pieces, roll }) {
  const isProp = (piece) => piece === pieces.obstacle || piece === pieces.decoration;
  const patterns = Array.from({ length: rows }, (unused, row) =>
    rowPattern(row, rows, pieces, roll),
  );
  const layerOf = (choosePiece) =>
    patterns.map((pattern) => repeatPattern(pattern.map(choosePiece), columns));
  return {
    ground: layerOf((piece) => (isProp(piece) ? pickOne(pieces.floors, roll) : piece)),
    props: layerOf((piece) => (isProp(piece) ? piece : EMPTY_CELL)),
  };
}

function addTileLayer(scene, { data, tileSize, environment, cover }) {
  const map = scene.make.tilemap({ data, tileWidth: tileSize, tileHeight: tileSize });
  const texture = biomeTextureKey(environment);
  const tileset = map.addTilesetImage(TILESET_NAME, texture, tileSize, tileSize);
  return map.createLayer(0, tileset, cover.x, cover.y);
}

function addLanterns(scene, { tileSize, columns, cover }) {
  const lanternCount = Math.ceil(columns / PERIOD_COLUMNS);
  return Array.from({ length: lanternCount }, (unused, index) =>
    createLantern(scene, {
      x: cover.x + (index * PERIOD_COLUMNS + LANTERN_COLUMN) * tileSize + tileSize / 2,
      y: cover.y + tileSize + tileSize / 2,
      delay: (index * AMBIENT_LOOPS.lanternFlicker) / lanternCount,
    }),
  ).flat();
}

function addVignette(scene, cover) {
  const vignette = scene.add.graphics();
  const centerX = cover.x + cover.width / 2;
  const centerY = cover.y + cover.height / 2;
  vignette.fillRadialGradient(centerX, centerY, 0, cover.width * VIGNETTE_REACH, [
    { color: FILLS.background, alpha: VIGNETTE_ALPHA.center, offset: 0 },
    { color: FILLS.background, alpha: VIGNETTE_ALPHA.edge, offset: 1 },
  ]);
  vignette.fillRect(cover.x, cover.y, cover.width, cover.height);
}

export function createDungeonBackdrop(scene, { environment, layout, roll }) {
  const { tileSize, backdropPieces } = layout;
  const cover = coverOf(scene);
  const columns = Math.ceil(cover.width / tileSize) + PERIOD_COLUMNS;
  const rows = Math.ceil(cover.height / tileSize);
  const { ground, props } = backdropData({ columns, rows, pieces: backdropPieces, roll });
  const layers = [ground, props].map((data) =>
    addTileLayer(scene, { data, tileSize, environment, cover }),
  );
  const drifting = [...layers, ...addLanterns(scene, { tileSize, columns, cover })];
  scene.tweens.add({
    targets: drifting,
    x: `-=${PERIOD_COLUMNS * tileSize}`,
    duration: AMBIENT_LOOPS.backgroundDrift,
    repeat: FOREVER,
  });
  addVignette(scene, cover);
}
