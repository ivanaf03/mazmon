export const MACHINE_SIZE = Object.freeze({ width: 128, height: 184 });

export const MACHINE_PARTS = Object.freeze({
  roof: { x: 0, y: 0, width: 128, height: 26 },
  glass: { x: 20, y: 24, width: 88, height: 70 },
  rack: { y: 30, rowGap: 26 },
  chute: { x: 56, y: 86, width: 16, height: 8 },
  body: { x: 14, y: 94, width: 100, height: 82 },
  feet: { y: 176, height: 8, width: 12, inset: 4 },
  face: { x: 30, y: 98, width: 68, height: 34 },
  eyes: [
    { x: 48, y: 110 },
    { x: 80, y: 110 },
  ],
  eye: { width: 13, height: 9, pupil: 3 },
  mouth: { x: 46, y: 120, width: 36, height: 7 },
  slot: { x: 20, y: 135, width: 18, height: 30 },
  slit: { x: 27, y: 142, width: 4, height: 16 },
  tray: { x: 47, y: 140, width: 34, height: 28, lip: 9 },
  trayRest: { x: 64, y: 162 },
  gearWindow: { x: 102, y: 150, radius: 10 },
  gears: [
    { x: 102, y: 150, radius: 7, teeth: 8 },
    { x: 94, y: 157, radius: 4, teeth: 6 },
  ],
  crank: { x: 102, y: 150, length: 18, hub: 4, knob: 4, size: 45, reach: 25 },
});

export const LANTERN_SIZE = Object.freeze({ width: 12, height: 16, string: 3 });

export const LANTERN_FRAMES = Object.freeze({ off: 0, pulsing: 1, lit: 2, open: 3 });

export const LIGHT_SIZE = 48;

export const HANGING_LANTERNS = Object.freeze([
  { x: 37, row: 0 },
  { x: 55, row: 0 },
  { x: 73, row: 0 },
  { x: 91, row: 0 },
  { x: 46, row: 1 },
  { x: 64, row: 1 },
  { x: 82, row: 1 },
]);

export const DROPPING_LANTERN = 5;

export const MINI_MACHINE = Object.freeze({ width: 26, height: 34, frames: 2 });

export const HELP_ICON_SIZE = 16;

export const HELP_POINTS = Object.freeze(['coin', 'crank', 'lantern', 'collection', 'earn']);

export const HELP_ICONS = Object.freeze([...HELP_POINTS, 'done']);

export const COIN_DISH = Object.freeze({ width: 36, height: 9, x: 166, y: 211 });

export const LARGE_COIN = Object.freeze({ radius: 6, x: 166, y: 188 });

export const WORKSHOP_SIZE = Object.freeze({ width: 480, height: 270 });

export const WORKSHOP_LAMPS = Object.freeze([
  { x: 160, y: 46 },
  { x: 320, y: 46 },
]);

export const CAPSULE_TEXTURES = Object.freeze({
  layers: ['glass-back', 'roof', 'body', 'face', 'slot', 'tray', 'glass-front'],
  parts: [
    'crank-arm',
    'crank-knob',
    'crank-cue',
    'gear-large',
    'gear-small',
    'eye',
    'pupil',
    'slot-glow',
    'coin',
    'coin-large',
    'coin-dish',
    'coin-cue',
  ],
  lantern: 'lantern',
  light: 'lantern-light',
  workshop: 'workshop',
  mini: 'mini-machine',
  helpIcons: 'help-icons',
  folder: 'assets/capsule/',
});
