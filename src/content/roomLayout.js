function doorTiles(positions, wallPieces) {
  return positions.map(([x, y], index) => ({ x, y, wall: wallPieces[index] }));
}

export const roomLayout = {
  widthInTiles: 25,
  heightInTiles: 15,
  tileSize: 16,
  tilesetName: 'room-template',
  tileLayers: ['floor', 'walls', 'obstacles'],
  spawnLayer: 'spawns',
  attackLayers: ['walls', 'obstacles'],
  outerLayer: 'walls',
  breakableLayer: 'obstacles',
  spawnNames: { enemy: 'enemy', boss: 'boss', exit: 'exit' },
  roomClasses: ['combat', 'start', 'rest', 'boss'],
  combatClass: 'combat',
  enemySpawns: { min: 6, max: 8 },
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
          [11, 1],
          [12, 1],
          [13, 1],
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
          [24, 6],
          [24, 7],
          [24, 8],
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
          [11, 14],
          [12, 14],
          [13, 14],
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
          [0, 6],
          [0, 7],
          [0, 8],
        ],
        [10, 10, 10],
      ),
      open: 22,
      closed: 23,
      inward: { x: 1, y: 0 },
    },
  },
};
