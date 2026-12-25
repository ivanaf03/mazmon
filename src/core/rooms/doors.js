export const DOOR_STATES = Object.freeze({ wall: 'wall', open: 'open', closed: 'closed' });

export function frontTiles(door, depth) {
  const tiles = [];
  for (let step = 1; step <= depth; step += 1) {
    for (const tile of door.tiles) {
      tiles.push({ x: tile.x + door.inward.x * step, y: tile.y + door.inward.y * step });
    }
  }
  return tiles;
}

export function middleTile(door) {
  return door.tiles[Math.floor(door.tiles.length / 2)];
}

export function sidesFromNeighbors(sideNames, neighbors) {
  return Object.fromEntries(
    sideNames.map((side) => [side, side in neighbors ? DOOR_STATES.open : DOOR_STATES.wall]),
  );
}

export function doorSideAt(doors, sides, tile) {
  const isOnDoor = (side) => doors[side].tiles.some(({ x, y }) => x === tile.x && y === tile.y);
  return (
    Object.keys(doors).find((side) => sides[side] !== DOOR_STATES.wall && isOnDoor(side)) ?? null
  );
}

export function sidesFromMask(sideNames, mask) {
  return Object.fromEntries(
    sideNames.map((side, index) => [
      side,
      mask & (1 << index) ? DOOR_STATES.open : DOOR_STATES.wall,
    ]),
  );
}

export function doorStates(sides, locked) {
  return Object.fromEntries(
    Object.entries(sides).map(([side, state]) => {
      if (state === DOOR_STATES.wall) return [side, DOOR_STATES.wall];
      return [side, locked ? DOOR_STATES.closed : DOOR_STATES.open];
    }),
  );
}

function pieceFor(door, tile, state) {
  if (state === DOOR_STATES.wall) return tile.wall;
  return door[state];
}

export function doorChanges(doors, states) {
  return Object.entries(states).flatMap(([side, state]) =>
    doors[side].tiles.map((tile) => ({
      x: tile.x,
      y: tile.y,
      piece: pieceFor(doors[side], tile, state),
    })),
  );
}
