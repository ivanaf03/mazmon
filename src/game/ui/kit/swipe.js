export const SWIPE_DISTANCE = 6;

export function isSwipe(pointer) {
  return pointer.wasTouch && pointer.getDistance() >= SWIPE_DISTANCE;
}

export function isVerticalSwipe(pointer) {
  const { x, y, downX, downY } = pointer;
  return isSwipe(pointer) && Math.abs(y - downY) > Math.abs(x - downX);
}
