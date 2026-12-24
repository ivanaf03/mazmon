const FULL_TURN = Math.PI * 2;
const DEGREES_PER_TURN = 360;

export function ringPositions(center, count, { radius, startDegrees }) {
  const start = (startDegrees / DEGREES_PER_TURN) * FULL_TURN;
  return Array.from({ length: count }, (unused, index) => {
    const angle = start + (FULL_TURN * index) / count;
    return { x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius };
  });
}
