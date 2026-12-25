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
  slot: { x: 88, y: 136, width: 12, height: 16 },
  slit: { x: 93, y: 139, width: 3, height: 10 },
  tray: { x: 44, y: 140, width: 40, height: 28, lip: 9 },
  trayRest: { x: 64, y: 162 },
  gearWindow: { x: 30, y: 150, radius: 9 },
  gears: [
    { x: 28, y: 148, radius: 7, teeth: 8 },
    { x: 36, y: 156, radius: 4, teeth: 6 },
  ],
  crank: { x: 114, y: 128, length: 10, knob: 3, size: 27 },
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

export const HELP_ICONS = Object.freeze([
  'coin',
  'crank',
  'lantern',
  'pulse',
  'collection',
  'save',
]);

export const WORKSHOP_SIZE = Object.freeze({ width: 480, height: 270 });

export const WORKSHOP_LAMPS = Object.freeze([
  { x: 150, y: 22 },
  { x: 330, y: 22 },
]);

export const CAPSULE_TEXTURES = Object.freeze({
  layers: ['glass-back', 'roof', 'body', 'face', 'slot', 'tray', 'glass-front'],
  parts: ['crank', 'gear-large', 'gear-small', 'eye', 'pupil', 'slot-glow', 'coin'],
  lantern: 'lantern',
  light: 'lantern-light',
  workshop: 'workshop',
  mini: 'mini-machine',
  helpIcons: 'help-icons',
  folder: 'assets/capsule/',
});
