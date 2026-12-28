const QUARTER_TURN = Math.PI / 2;

export const TURNS = 7;
export const TURN_STEP = QUARTER_TURN / (TURNS - 1);

export function turnOf(angle) {
  const forward = Math.cos(angle);
  const down = Math.sin(angle);
  return {
    turn: Math.round(Math.atan2(Math.abs(down), Math.abs(forward)) / TURN_STEP),
    flipX: forward < 0,
    flipY: down < 0,
  };
}
