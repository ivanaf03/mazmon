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
  slotName: 'slot',
  roomClasses: ['combat', 'start', 'rest', 'guardian', 'boss'],
  combatClass: 'combat',
  enemySpawns: { min: 10, max: 14 },
  slots: {
    min: 6,
    max: 9,
    sizes: [
      { width: 3, height: 3 },
      { width: 5, height: 3 },
      { width: 5, height: 5 },
    ],
  },
  pieceTags: ['cover', 'block', 'hazard', 'breakable', 'decoration'],
  pieceLegend: {
    r: { layer: 'obstacles', pieces: [24], solid: true },
    b: { layer: 'obstacles', pieces: [25], solid: true },
    '[': { layer: 'obstacles', pieces: [26], solid: false },
    ']': { layer: 'obstacles', pieces: [27], solid: false },
    '{': { layer: 'obstacles', pieces: [32], solid: true },
    '}': { layer: 'obstacles', pieces: [33], solid: true },
    d: { layer: 'obstacles', pieces: [28], solid: false },
    '~': { layer: 'floor', pieces: [29, 30], solid: true },
    '#': { layer: 'walls', pieces: [8], solid: true },
  },
  pathPieces: [4, 5, 7, 22],
  decorationPiece: 28,
  emptyCell: '.',
  mirrorSwaps: {
    horizontal: { '[': ']', ']': '[', '{': '}', '}': '{' },
    vertical: { '[': '{', '{': '[', ']': '}', '}': ']' },
  },
  treeParts: { topLeft: '[', topRight: ']', bottomLeft: '{', bottomRight: '}' },
  wallTiles: { fill: 8, top: 12, left: 11, right: 10, front: [16, 17] },
  pathWidth: 2,
  interior: { left: 1, top: 2, right: 33, bottom: 19 },
  doorClearance: 2,
  spawnDoorDistance: 3,
  previewPieces: [0, 24, 29],
  backdropPieces: {
    floors: [0, 1, 2],
    decoratedFloor: 3,
    path: 4,
    shadow: 6,
    wall: 16,
    wallBase: 17,
    decoratedWall: 18,
    obstacle: 24,
    decoration: 28,
  },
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
