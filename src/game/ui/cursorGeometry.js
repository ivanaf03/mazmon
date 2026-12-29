export const CURSOR_FOLDER = 'assets/ui/cursors/';
export const CURSOR_SCALE = 2;
export const CURSOR_STATES = Object.freeze({ idle: 'idle', use: 'use' });
export const SYSTEM_CURSOR = 'system';

export const CURSOR_TIPS = Object.freeze({
  hand: { x: 5, y: 0 },
  arrow: { x: 0, y: 0 },
  crosshair: { x: 7, y: 7 },
  dot: { x: 3, y: 3 },
  sword: { x: 1, y: 1 },
  ball: { x: 6, y: 6 },
  ring: { x: 7, y: 7 },
});

export const CURSOR_IDS = Object.freeze([...Object.keys(CURSOR_TIPS), SYSTEM_CURSOR]);

export const cursorFile = (id, state) => `${CURSOR_FOLDER}${id}-${state}.png`;
