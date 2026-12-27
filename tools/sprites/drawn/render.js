import { apply, chain, invertRows, rotate, scale, translate } from './affine.js';
import { inkSurface } from './inking.js';
import { markColor, tonesOf } from './palette.js';
import { posePart, poseRoot } from './pose.js';

export const CANVAS_SIZE = 112;
export const CENTER = CANVAS_SIZE / 2;
const GROUND = CENTER + 7;
const CAMERA_PITCH = 0.42;
const DIRECTION_ANGLE = Math.PI / 4;
const LIGHT = [-0.28, 0.8, 0.53];
const LIGHT_LEVEL = 0.9;
const DARK_LEVEL = 0.08;
const MARK_DEPTH = 1.6;
const MARK_FACING = 0.12;
const OPAQUE = 255;

function dot(first, second) {
  return first[0] * second[0] + first[1] * second[1] + first[2] * second[2];
}

function colorAt({ color, paint }, local) {
  const match = paint.find(([axis, from, to]) => local[axis] >= from && local[axis] <= to);
  return match ? match[3] : color;
}

function toneAt(normal) {
  const level = dot(normal, LIGHT) / Math.hypot(...normal);
  if (level > LIGHT_LEVEL) return 'light';
  return level < DARK_LEVEL ? 'dark' : 'base';
}

function hitSphere(inverse, dx, dy) {
  const start = inverse.map((row) => row[0] * dx + row[1] * dy);
  const ray = inverse.map((row) => row[2]);
  const a = dot(ray, ray);
  const b = dot(start, ray);
  const discriminant = b * b - a * (dot(start, start) - 1);
  if (discriminant < 0) return null;
  const depth = (-b + Math.sqrt(discriminant)) / a;
  return { depth, local: start.map((value, axis) => value + ray[axis] * depth) };
}

function hitBox(inverse, dx, dy) {
  const start = inverse.map((row) => row[0] * dx + row[1] * dy);
  const ray = inverse.map((row) => row[2]);
  const spans = start.map((value, axis) => {
    const ends = [(1 - value) / ray[axis], (-1 - value) / ray[axis]];
    return { near: Math.min(...ends), far: Math.max(...ends) };
  });
  const depth = Math.min(...spans.map(({ far }) => far));
  if (depth < Math.max(...spans.map(({ near }) => near))) return null;
  return { depth, local: start.map((value, axis) => value + ray[axis] * depth) };
}

function faceOf(local) {
  const reach = Math.max(...local.map(Math.abs));
  return local.map((value) => (Math.abs(value) === reach ? Math.sign(value) : 0));
}

function normalOf(inverse, local) {
  return [0, 1, 2].map((column) =>
    dot(
      inverse.map((row) => row[column]),
      local,
    ),
  );
}

function drawPart(surface, part, transform) {
  const inverse = invertRows(transform.rows);
  const hitShape = part.isBox ? hitBox : hitSphere;
  const limb = `${part.group}${part.side}`;
  const [x, y, z] = transform.offset;
  const [reachX, reachY] = transform.rows.map((row) => Math.hypot(...row));
  const centerX = CENTER + x;
  const centerY = GROUND - y;
  for (let row = Math.floor(centerY - reachY); row <= centerY + reachY; row += 1) {
    for (let column = Math.floor(centerX - reachX); column <= centerX + reachX; column += 1) {
      const hit = hitShape(inverse, column + 0.5 - centerX, centerY - row - 0.5);
      const index = row * CANVAS_SIZE + column;
      if (!hit || hit.depth + z <= (surface[index]?.depth ?? -Infinity)) continue;
      const tones = tonesOf(colorAt(part, hit.local));
      const tone = toneAt(normalOf(inverse, part.isBox ? faceOf(hit.local) : hit.local));
      surface[index] = { depth: hit.depth + z, tones, tone, limb, piece: part.piece };
    }
  }
}

function drawMark(image, surface, { mark, transform }) {
  const [x, y, depth] = apply(transform, mark.center);
  const facing = transform.rows[2];
  if (dot(facing, mark.outward) / Math.hypot(...mark.outward) < MARK_FACING) return;
  const left = Math.round(CENTER + x - mark.rows[0].length / 2);
  const top = Math.round(GROUND - y - mark.rows.length / 2);
  mark.rows.forEach((letters, dy) =>
    [...letters].forEach((letter, dx) => {
      const index = (top + dy) * CANVAS_SIZE + left + dx;
      const color = markColor(letter);
      if (!color || !surface[index] || surface[index].depth > depth + MARK_DEPTH) return;
      image.data.set([...color, OPAQUE], index * 4);
    }),
  );
}

function shapeOf({ center, turn, radii }) {
  return chain(translate(center), rotate(turn), scale(radii));
}

export function renderFrame(model, direction, motion) {
  const { parts, hover = 0 } = model;
  const view = chain(rotate([CAMERA_PITCH, 0, 0]), rotate([0, direction * DIRECTION_ANGLE, 0]));
  const root = chain(view, poseRoot(motion, hover));
  const poseOf = (part) => chain(root, posePart(parts, part, motion));
  const surface = [];
  const solids = parts.filter((part) => part.radii);
  solids.forEach((part) => drawPart(surface, part, chain(poseOf(part), shapeOf(part))));
  const image = inkSurface(surface, CANVAS_SIZE);
  parts
    .filter((part) => part.rows)
    .forEach((mark) => drawMark(image, surface, { mark, transform: poseOf(mark) }));
  return image;
}
