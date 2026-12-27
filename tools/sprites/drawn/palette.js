const BLACK = [0, 0, 0];
const LIGHT_LIFT = 0.45;
const SHADE_SCALE = [0.66, 0.58, 0.7];
const INK_SCALE = [0.3, 0.24, 0.32];
const MARK_COLORS = {
  k: '#000000',
  w: '#ffffff',
  r: '#e02828',
  y: '#ffd820',
  b: '#2868e8',
  c: '#40d8f0',
  p: '#f86898',
  o: '#f88020',
  g: '#50c840',
  m: '#701828',
};

function hexToRgb(hex) {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function lift(color) {
  return color.map((value) => Math.round(value + (255 - value) * LIGHT_LIFT));
}

function multiply(color, factors) {
  return color.map((value, channel) => Math.round(value * factors[channel]));
}

const tonesByColor = new Map();

export function tonesOf(hex) {
  if (!tonesByColor.has(hex)) {
    const base = hexToRgb(hex);
    tonesByColor.set(hex, {
      light: lift(base),
      base,
      dark: multiply(base, SHADE_SCALE),
      ink: multiply(base, INK_SCALE),
      outline: BLACK,
    });
  }
  return tonesByColor.get(hex);
}

export function markColor(letter) {
  return MARK_COLORS[letter] ? hexToRgb(MARK_COLORS[letter]) : null;
}
