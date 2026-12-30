export const STICKS = Object.freeze({ move: 'move', aim: 'aim' });

const RESTING = Object.freeze({ x: 0, y: 0, strength: 0 });

export function createTouchSticks({ deadZone, aimReach }) {
  const holds = new Map();
  let attackSlot = 0;

  function holdOf(stick) {
    const hold = holds.get(stick);
    if (!hold) return null;
    if (hold.pointer.isDown && hold.pointer.downTime === hold.downTime) return hold;
    holds.delete(stick);
    return null;
  }

  function read(stick) {
    const hold = holdOf(stick);
    if (!hold) return RESTING;
    const x = hold.pointer.x - hold.x;
    const y = hold.pointer.y - hold.y;
    const length = Math.hypot(x, y);
    const strength = Math.min(1, length / hold.reach);
    if (strength < deadZone) return RESTING;
    return { x: x / length, y: y / length, strength };
  }

  return {
    aimReach,
    holdOf,
    read,
    hold(stick, pointer, reach) {
      const { x, y, downTime } = pointer;
      holds.set(stick, { pointer, downTime, x, y, reach });
    },
    attackSlot: () => attackSlot,
    chooseAttack(slot) {
      attackSlot = slot;
    },
  };
}
