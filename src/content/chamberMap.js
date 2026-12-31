import { roomLayout } from './roomLayout.js';

const { widthInTiles, heightInTiles, tileSize, tilesetName, tileLayers, spawnLayer } = roomLayout;
const { chamber, doors, wallTiles, spawnNames } = roomLayout;
const { cells, breakablePiece, hazardPieces, fixedSpawns } = chamber;
const FIRST_GID = 1;
const EMPTY_GID = 0;
const HALF = 2;
const PATH_CELLS = [cells.path, cells.door];
const GROUND_CELLS = [...PATH_CELLS, cells.floor, cells.hazard, cells.wall];
const WALL_PIECES = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19];
const CLOSED_DOORS = [...new Set(Object.values(doors).map(({ closed }) => closed))];
const SOLID_PIECES = [
  ...WALL_PIECES,
  ...CLOSED_DOORS,
  breakablePiece,
  ...hazardPieces,
  chamber.propPiece,
];

function pieceProperties(id) {
  const names = id === breakablePiece ? ['breakable', 'collides'] : ['collides'];
  return { id, properties: names.map((name) => ({ name, type: 'bool', value: true })) };
}

function blockPiece(firstPiece, x, y) {
  const { blockTiles } = chamber;
  return firstPiece + (y % blockTiles) * blockTiles + (x % blockTiles);
}

function doorPieceAt(x, y) {
  const door = Object.values(doors).find(({ tiles }) =>
    tiles.some((tile) => tile.x === x && tile.y === y),
  );
  return door?.open ?? wallTiles.fill;
}

function floorPieceAt(cell, prop, { x, y, rows }) {
  if (cell === cells.hazard) return hazardPieces[(x + y) % hazardPieces.length];
  if (prop?.spansHazard) return chamber.underpassPiece;
  const isPath = GROUND_CELLS.includes(cell)
    ? PATH_CELLS.includes(cell)
    : liesOnPath(rows, { x, y });
  return blockPiece(isPath ? chamber.pathBlock : chamber.floorBlock, x, y);
}

function groundCell(rows, { x, y }, step) {
  let [column, row] = [x + step.x, y + step.y];
  while (!GROUND_CELLS.includes(rows[row]?.[column] ?? cells.wall)) {
    column += step.x;
    row += step.y;
  }
  return rows[row]?.[column];
}

function liesOnPath(rows, tile) {
  const isPath = (step) => PATH_CELLS.includes(groundCell(rows, tile, step));
  const isBetween = ({ x, y }) => isPath({ x, y }) && isPath({ x: -x, y: -y });
  return isBetween({ x: 1, y: 0 }) || isBetween({ x: 0, y: 1 });
}

function wallPieceAt(cell, prop, { x, y }) {
  if (cell === cells.door) return doorPieceAt(x, y);
  return cell === cells.wall || prop?.layer === 'wall' ? wallTiles.fill : null;
}

function obstaclePieceAt(cell, prop) {
  if (cell === cells.breakable) return breakablePiece;
  return prop?.layer === 'tall' ? chamber.propPiece : null;
}

const PIECE_READERS = { floor: floorPieceAt, walls: wallPieceAt, obstacles: obstaclePieceAt };

function gridOf(rows) {
  return rows.flatMap((row, y) => [...row].map((cell, x) => ({ cell, x, y })));
}

function tileLayer(name, id, { rows, propOf }) {
  const read = PIECE_READERS[name];
  const data = gridOf(rows).map(({ cell, x, y }) => {
    const piece = read(cell, propOf(cell), { x, y, rows });
    return piece === null ? EMPTY_GID : piece + FIRST_GID;
  });
  return {
    id,
    name,
    type: 'tilelayer',
    width: widthInTiles,
    height: heightInTiles,
    x: 0,
    y: 0,
    opacity: 1,
    visible: true,
    data,
  };
}

function spawnTiles({ rows, class: roomClass }) {
  const foes = gridOf(rows)
    .filter(({ cell }) => cell === cells.enemy)
    .map(({ x, y }) => ({ name: spawnNames.enemy, x, y }));
  return [...foes, ...(fixedSpawns[roomClass] ?? [])];
}

function spawnObjects(sheet) {
  const center = tileSize / HALF;
  return spawnTiles(sheet).map(({ name, x, y }, index) => ({
    id: index + 1,
    name,
    type: '',
    point: true,
    x: x * tileSize + center,
    y: y * tileSize + center,
    width: 0,
    height: 0,
    rotation: 0,
    visible: true,
  }));
}

function tilesetOf({ tileCount }) {
  const columns = 8;
  return {
    name: tilesetName,
    firstgid: FIRST_GID,
    image: tilesetName,
    columns,
    tilecount: tileCount,
    imagewidth: columns * tileSize,
    imageheight: (tileCount / columns) * tileSize,
    tilewidth: tileSize,
    tileheight: tileSize,
    margin: 0,
    spacing: 0,
    tiles: SOLID_PIECES.map(pieceProperties),
  };
}

export function chamberMap(sheet, propOf) {
  const { name, rows } = sheet;
  const layers = tileLayers.map((layer, index) => tileLayer(layer, index + 1, { rows, propOf }));
  const spawns = {
    id: layers.length + 1,
    name: spawnLayer,
    type: 'objectgroup',
    draworder: 'topdown',
    x: 0,
    y: 0,
    opacity: 1,
    visible: true,
    objects: spawnObjects(sheet),
  };
  return {
    type: 'map',
    version: '1.10',
    orientation: 'orthogonal',
    renderorder: 'right-down',
    infinite: false,
    width: widthInTiles,
    height: heightInTiles,
    tilewidth: tileSize,
    tileheight: tileSize,
    properties: [
      { name: 'class', type: 'string', value: sheet.class },
      { name: 'name', type: 'string', value: name },
    ],
    tilesets: [tilesetOf(chamber)],
    layers: [...layers, spawns],
  };
}
