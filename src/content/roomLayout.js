function doorTiles(positions, wallPieces) {
  return positions.map(([x, y], index) => ({ x, y, wall: wallPieces[index] }));
}

export const roomLayout = {
  widthInTiles: 35,
  heightInTiles: 21,
  tileSize: 16,
  tilesetName: 'room-template',
  tileLayers: ['floor', 'walls', 'obstacles'],
  spawnLayer: 'spawns',
  attackLayers: ['walls', 'obstacles'],
  outerLayer: 'walls',
  breakableLayer: 'obstacles',
  spawnNames: { enemy: 'enemy', boss: 'boss', exit: 'exit' },
  roomClasses: [
    'combat',
    'start',
    'rest',
    'boss',
    'treasure',
    'trade',
    'altar',
    'secret',
    'stone',
    'lookout',
    'dojo',
    'champion',
    'garden',
    'nest',
    'legend',
  ],
  combatClass: 'combat',
  bossClass: 'boss',
  legendClass: 'legend',
  enemySpawns: { min: 10, max: 14 },
  wallTiles: { fill: 8 },
  chamber: {
    floorBlock: 40,
    pathBlock: 56,
    blockTiles: 4,
    tileCount: 72,
    breakablePiece: 25,
    hazardPieces: [29, 30],
    propPiece: 34,
    underpassPiece: 35,
    cells: { wall: '#', floor: '.', path: ':', hazard: '~', breakable: 'o', enemy: 'e', door: 'D' },
    fixedSpawns: {
      boss: [
        { name: 'boss', x: 17, y: 9 },
        { name: 'exit', x: 17, y: 15 },
      ],
    },
  },
  pathWidth: 2,
  interior: { left: 1, top: 2, right: 33, bottom: 19 },
  doorClearance: 2,
  spawnDoorDistance: 3,
  previewPieces: [0, 4, 29],
  tonePieces: { floors: [0, 1, 2], path: 4 },
  entryOrder: ['south', 'west', 'east', 'north'],
  doors: {
    north: {
      tiles: doorTiles(
        [
          [16, 1],
          [17, 1],
          [18, 1],
        ],
        [16, 17, 16],
      ),
      open: 20,
      closed: 21,
      inward: { x: 0, y: 1 },
    },
    east: {
      tiles: doorTiles(
        [
          [34, 9],
          [34, 10],
          [34, 11],
        ],
        [11, 11, 11],
      ),
      open: 22,
      closed: 23,
      inward: { x: -1, y: 0 },
    },
    south: {
      tiles: doorTiles(
        [
          [16, 20],
          [17, 20],
          [18, 20],
        ],
        [12, 12, 12],
      ),
      open: 22,
      closed: 21,
      inward: { x: 0, y: -1 },
    },
    west: {
      tiles: doorTiles(
        [
          [0, 9],
          [0, 10],
          [0, 11],
        ],
        [10, 10, 10],
      ),
      open: 22,
      closed: 23,
      inward: { x: 1, y: 0 },
    },
  },
};
