import { pointAt } from '../../core/combat/geometry.js';
import { NEST_KEEPSAKES, STRAW_BED, nestKeyFor } from '../assets/nestArt.js';
import { ROOM_DEPTHS } from '../rooms/obstacleArt.js';
import { centerPosition, openPositionsNear } from '../rooms/placement.js';

const FULL_TURN = Math.PI * 2;
const DEPTHS = { bed: ROOM_DEPTHS.walls + 1, keepsakes: ROOM_DEPTHS.walls + 2 };

export function decorateNest(scene, { room, balance }) {
  const { feet } = balance.actor;
  const { keepsakes, keepsakeRadius } = balance.specialRooms.nest;
  const center = centerPosition(room, feet);
  const ring = Array.from({ length: keepsakes }, (_, index) =>
    pointAt(center, (FULL_TURN * (index + 0.5)) / keepsakes, keepsakeRadius),
  );
  scene.add
    .image(center.x, center.y + feet.belowCenter, nestKeyFor(STRAW_BED))
    .setDepth(DEPTHS.bed);
  openPositionsNear(room, ring, feet).forEach(({ x, y }, index) =>
    scene.add
      .image(
        Math.round(x),
        Math.round(y),
        nestKeyFor(NEST_KEEPSAKES[index % NEST_KEEPSAKES.length]),
      )
      .setDepth(DEPTHS.keepsakes),
  );
}
