import { mix } from './floorArt.js';
import { GROUND } from './chamberGround.js';
import { toRgb } from './tilesetPixels.js';

const CHANNELS = 4;
const OPAQUE = 255;
const NEIGHBORS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

export function shoreDistances(classes, { width, height }, { isWanted, reach }) {
  const distances = new Uint8Array(classes.length);
  let front = [];
  classes.forEach((kind, index) => {
    if (kind === GROUND.blocked || isWanted(kind)) return;
    distances[index] = 1;
    front.push(index);
  });
  for (let step = 2; step <= reach + 1; step += 1) {
    const next = [];
    for (const index of front) {
      const x = index % width;
      const y = Math.floor(index / width);
      for (const [dx, dy] of NEIGHBORS) {
        if (x + dx < 0 || y + dy < 0 || x + dx >= width || y + dy >= height) continue;
        const near = index + dy * width + dx;
        if (distances[near] > 0 || !isWanted(classes[near])) continue;
        distances[near] = step;
        next.push(near);
      }
    }
    front = next;
  }
  return distances.map((distance, index) => (isWanted(classes[index]) ? distance - 1 : 0));
}

function bankDepths(classes, width, bank) {
  const depths = new Uint8Array(classes.length);
  classes.forEach((kind, index) => {
    if (kind !== GROUND.hazard) return;
    const above = index - width;
    if (classes[above] !== GROUND.hazard) depths[index] = classes[above] === GROUND.blocked ? 0 : 1;
    else if (depths[above] > 0 && depths[above] < bank) depths[index] = depths[above] + 1;
  });
  return depths;
}

export function paintBorder(classes, image, { colors, width: band }) {
  const isLand = (kind) => kind === GROUND.floor || kind === GROUND.path;
  const distances = shoreDistances(classes, image, { isWanted: isLand, reach: band });
  const palette = colors.map(toRgb);
  distances.forEach((distance, index) => {
    if (distance === 0 || distance > band) return;
    const x = index % image.width;
    const y = Math.floor(index / image.width);
    const color = palette[Math.floor((x + y) / band) % palette.length];
    mix(image.data, index * CHANNELS, color, 1);
  });
}

export function createShore(classes, size, { hazard, art }) {
  const { foamReach, foamGap } = art.chamber;
  const isHazard = (kind) => kind === GROUND.hazard;
  return {
    banks: bankDepths(classes, size.width, hazard.bank),
    distances: shoreDistances(classes, size, { isWanted: isHazard, reach: foamReach + foamGap }),
  };
}

function isFoam({ banks, distances }, index, { foamReach, foamGap }) {
  const distance = distances[index];
  return banks[index] === 0 && distance > foamGap && distance <= foamGap + foamReach;
}

function paintShore(image, index, { shore, tones, hazard, art, isCrest }) {
  const { banks, distances } = shore;
  const at = index * CHANNELS;
  if (banks[index] > 0) {
    const share = 1 - (banks[index] - 1) / hazard.bank;
    mix(image.data, at, tones.outline, art.chamber.bankShade * (1 + share) * 0.5);
    if (banks[index] === 1) mix(image.data, at, tones.outline, 1);
  } else if (distances[index] === 1) {
    mix(image.data, at, tones.outline, 1);
  } else if (hazard.foam && isCrest && isFoam(shore, index, art.chamber)) {
    mix(image.data, at, toRgb(hazard.foam), 1 / (distances[index] - 1));
  }
}

function crestTest(source, average) {
  const drift = 7;
  return (x, y) => {
    const { width, height, data } = source;
    const px = (x + drift) % width;
    const py = (y + drift) % height;
    return data[(py * width + px) * CHANNELS + 1] >= average;
  };
}

function averageGreen({ data }) {
  let sum = 0;
  for (let index = 1; index < data.length; index += CHANNELS) sum += data[index];
  return (sum * CHANNELS) / data.length;
}

export function paintHazardFrame(image, classes, { source, shore, tones, hazard, art }) {
  const isCrestAt = crestTest(source, averageGreen(source));
  classes.forEach((kind, index) => {
    if (kind !== GROUND.hazard) return;
    const x = index % image.width;
    const y = Math.floor(index / image.width);
    const from = ((y % source.height) * source.width + (x % source.width)) * CHANNELS;
    image.data.set(source.data.subarray(from, from + CHANNELS - 1), index * CHANNELS);
    image.data[index * CHANNELS + CHANNELS - 1] = OPAQUE;
    paintShore(image, index, { shore, tones, hazard, art, isCrest: isCrestAt(x, y) });
  });
}
