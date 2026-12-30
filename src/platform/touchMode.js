const TOUCH_SCREEN = '(hover: none) and (pointer: coarse)';
const MOUSE = 'mouse';

export const isTouchDevice = window.matchMedia(TOUCH_SCREEN).matches;

const watchers = new Set();
let touching = isTouchDevice;

export const isTouching = () => touching;

function setTouching(next) {
  if (next === touching) return;
  touching = next;
  [...watchers].forEach((watcher) => watcher(touching));
}

export function watchTouching(watcher) {
  watchers.add(watcher);
  return () => watchers.delete(watcher);
}

export function startTouchMode(target) {
  target.addEventListener('pointerdown', ({ pointerType }) => setTouching(pointerType !== MOUSE), {
    capture: true,
  });
  target.addEventListener('keydown', () => setTouching(false));
}
