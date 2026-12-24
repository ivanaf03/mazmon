import { PNG } from 'pngjs';
import { readPng, writePng } from './packSheet.js';

const TOKEN_SIZE = 26;
const RING_WIDTH = 1.5;
const STILL_FRAME_MS = 1000;
const OPAQUE = 255;

function hexToRgb(hex) {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function averageArea(portrait, column, row) {
  const scale = portrait.width / TOKEN_SIZE;
  const total = [0, 0, 0];
  let count = 0;
  for (let y = Math.floor(row * scale); y < Math.floor((row + 1) * scale); y += 1) {
    for (let x = Math.floor(column * scale); x < Math.floor((column + 1) * scale); x += 1) {
      const index = (y * portrait.width + x) * 4;
      total.forEach((value, channel) => (total[channel] += portrait.data[index + channel]));
      count += 1;
    }
  }
  return total.map((value) => Math.round(value / count));
}

function tokenPixel(portrait, column, row, ring) {
  const radius = TOKEN_SIZE / 2;
  const distance = Math.hypot(column + 0.5 - radius, row + 0.5 - radius);
  if (distance > radius) return null;
  if (distance > radius - RING_WIDTH) return ring;
  return averageArea(portrait, column, row);
}

export function buildTokenSheet(portraitBuffer, ringHex) {
  const portrait = readPng(portraitBuffer);
  const ring = hexToRgb(ringHex);
  const sheet = new PNG({ width: TOKEN_SIZE, height: TOKEN_SIZE });
  for (let row = 0; row < TOKEN_SIZE; row += 1) {
    for (let column = 0; column < TOKEN_SIZE; column += 1) {
      const color = tokenPixel(portrait, column, row, ring);
      if (color) sheet.data.set([...color, OPAQUE], (row * TOKEN_SIZE + column) * 4);
    }
  }
  return writePng(sheet);
}

export function tokenAnimations() {
  const frame = { x: 0, y: 0, frameWidth: TOKEN_SIZE, frameHeight: TOKEN_SIZE };
  return { idle: { ...frame, durations: [STILL_FRAME_MS] } };
}
