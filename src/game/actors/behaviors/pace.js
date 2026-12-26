export const STILL = Object.freeze({ x: 0, y: 0 });

export function atPace(move, pace) {
  return { x: move.x * pace, y: move.y * pace };
}
