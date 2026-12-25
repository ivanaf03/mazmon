function firstBoundary(start, delta, step, tileSize) {
  if (delta === 0) return Infinity;
  const tile = Math.floor(start / tileSize);
  const boundary = step > 0 ? (tile + 1) * tileSize : tile * tileSize;
  return Math.abs((boundary - start) / delta);
}

function createWalker(from, to, tileSize) {
  const delta = { x: to.x - from.x, y: to.y - from.y };
  const step = { x: Math.sign(delta.x), y: Math.sign(delta.y) };
  return {
    delta,
    step,
    tile: { x: Math.floor(from.x / tileSize), y: Math.floor(from.y / tileSize) },
    end: { x: Math.floor(to.x / tileSize), y: Math.floor(to.y / tileSize) },
    next: {
      x: firstBoundary(from.x, delta.x, step.x, tileSize),
      y: firstBoundary(from.y, delta.y, step.y, tileSize),
    },
    stride: {
      x: delta.x === 0 ? Infinity : tileSize / Math.abs(delta.x),
      y: delta.y === 0 ? Infinity : tileSize / Math.abs(delta.y),
    },
  };
}

function advance(walker) {
  const axis = walker.next.x < walker.next.y ? 'x' : 'y';
  const progress = walker.next[axis];
  walker.next[axis] += walker.stride[axis];
  walker.tile[axis] += walker.step[axis];
  return progress;
}

function hasArrived(walker) {
  return walker.tile.x === walker.end.x && walker.tile.y === walker.end.y;
}

export function castRay(room, { from, to }, stops) {
  const walker = createWalker(from, to, room.tileSize);
  while (!hasArrived(walker)) {
    const progress = advance(walker);
    if (progress > 1) return null;
    if (!stops(room, walker.tile.x, walker.tile.y)) continue;
    return {
      tile: { ...walker.tile },
      point: { x: from.x + walker.delta.x * progress, y: from.y + walker.delta.y * progress },
    };
  }
  return null;
}
