import { pickOne } from '../random/pick.js';

const MIRRORS = ['horizontal', 'vertical', 'both'];

function flipSpan(start, size, first, last) {
  return first + last + 1 - start - size;
}

function mirroredSlot(slot, mirror, { left, right, top, bottom }) {
  const flipsColumns = mirror !== 'vertical';
  const flipsRows = mirror !== 'horizontal';
  return {
    ...slot,
    x: flipsColumns ? flipSpan(slot.x, slot.width, left, right) : slot.x,
    y: flipsRows ? flipSpan(slot.y, slot.height, top, bottom) : slot.y,
  };
}

function isSameSlot(first, second) {
  return ['x', 'y', 'width', 'height'].every((key) => first[key] === second[key]);
}

export function twinOf(slot, slots, { mirror, interior }) {
  const target = mirroredSlot(slot, mirror, interior);
  const twin = slots.find((candidate) => isSameSlot(candidate, target));
  return twin && twin !== slot ? twin : null;
}

export function pickMirror(slots, interior, roll) {
  const paired = MIRRORS.map((mirror) => ({
    mirror,
    twins: slots.filter((slot) => twinOf(slot, slots, { mirror, interior })).length,
  }));
  const most = Math.max(...paired.map(({ twins }) => twins));
  return pickOne(
    paired.filter(({ twins }) => twins === most),
    roll,
  ).mirror;
}

export function mirroredPiece(piece, mirror) {
  return { ...piece, rows: piece.flips[mirror] };
}
