import { isTouchDevice } from './touchMode.js';

const SAFE_AREA_ID = 'safe-area';

export function landscapeAspect() {
  if (!isTouchDevice) return null;
  const { width, height } = window.screen;
  const notch = document.getElementById(SAFE_AREA_ID).offsetWidth;
  return (Math.max(width, height) - notch * 2) / Math.min(width, height);
}
