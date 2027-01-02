export const MACHINE_SIZE = Object.freeze({ width: 128, height: 184 });

export const MACHINE_PARTS = Object.freeze({
  roof: { x: 0, y: 0, width: 128, height: 26 },
  glass: { x: 20, y: 24, width: 88, height: 70 },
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

export const BALL_SIZE = Object.freeze({ width: 13, height: 16, centerY: 9, radius: 5 });

export const BALL_KINDS = Object.freeze(['poke', 'great', 'ultra', 'luxury', 'beast', 'master']);

export const BALL_FRAMES = Object.freeze({ closed: 0, lit: 1, open: 2 });

export const RARITY_BALLS = Object.freeze({
  common: 'poke',
  uncommon: 'great',
  rare: 'ultra',
  veryRare: 'luxury',
  epic: 'beast',
  legendary: 'master',
});

const FRAMES_PER_KIND = Object.keys(BALL_FRAMES).length;

export function ballFrame(kind, state) {
  return BALL_KINDS.indexOf(kind) * FRAMES_PER_KIND + BALL_FRAMES[state];
}

export const BALL_PIVOT = Object.freeze({
  x: 0.5,
  y: (BALL_SIZE.centerY + 0.5) / BALL_SIZE.height,
});

export const LIGHT_SIZE = 48;

export const PILED_BALLS = Object.freeze([
  { x: 28, y: 80, kind: 'poke' },
  { x: 40, y: 80, kind: 'great' },
  { x: 52, y: 80, kind: 'poke' },
  { x: 64, y: 80, kind: 'poke' },
  { x: 76, y: 80, kind: 'ultra' },
  { x: 88, y: 80, kind: 'poke' },
  { x: 100, y: 80, kind: 'great' },
  { x: 34, y: 70, kind: 'poke' },
  { x: 46, y: 70, kind: 'luxury' },
  { x: 58, y: 70, kind: 'poke' },
  { x: 70, y: 70, kind: 'great' },
  { x: 82, y: 70, kind: 'poke' },
  { x: 94, y: 70, kind: 'beast' },
  { x: 40, y: 60, kind: 'ultra' },
  { x: 52, y: 60, kind: 'poke' },
  { x: 64, y: 60, kind: 'master' },
  { x: 76, y: 60, kind: 'poke' },
  { x: 88, y: 60, kind: 'great' },
]);

export const DROPPING_BALL = 3;

export const MINI_MACHINE = Object.freeze({ width: 26, height: 34, frames: 2 });

export const HELP_ICON_SIZE = 16;

export const HELP_POINTS = Object.freeze(['coin', 'crank', 'ball', 'collection', 'earn']);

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
  balls: 'poke-balls',
  light: 'ball-light',
  workshop: 'workshop',
  mini: 'mini-machine',
  helpIcons: 'help-icons',
  folder: 'assets/capsule/',
});
