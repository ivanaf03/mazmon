import { isRangedRole } from '../combat/roles.js';
import { pickWeighted } from '../random/pick.js';
import { centerTile, nearestWalkable, reachableTiles } from './reach.js';

const FULL_TURN = Math.PI * 2;
export const SCATTER = 'scatter';

function distance(first, second) {
  return Math.hypot(first.x - second.x, first.y - second.y);
}

function clampInside({ x, y }, { left, right, top, bottom }) {
  return { x: Math.min(right, Math.max(left, x)), y: Math.min(bottom, Math.max(top, y)) };
}

function centeredIndex(index, count) {
  return index - (count - 1) / 2;
}

function ring({ player, count, rules }, roll) {
  const start = roll() * FULL_TURN;
  return Array.from({ length: count }, (_, index) => {
    const angle = start + (FULL_TURN * index) / count;
    return {
      x: player.x + Math.cos(angle) * rules.ringRadius,
      y: player.y + Math.sin(angle) * rules.ringRadius,
    };
  });
}

function pincer({ player, count, rules }, roll) {
  const isHorizontal = roll() < 1 / 2;
  return Array.from({ length: count }, (_, index) => {
    const reach = index % 2 === 0 ? rules.pincerReach : -rules.pincerReach;
    const row = centeredIndex(Math.floor(index / 2), Math.ceil(count / 2)) * rules.line.gap;
    return isHorizontal
      ? { x: player.x + reach, y: player.y + row }
      : { x: player.x + row, y: player.y + reach };
  });
}

function headingFrom(player, center) {
  const length = distance(player, center);
  if (length === 0) return { x: 1, y: 0 };
  return { x: (center.x - player.x) / length, y: (center.y - player.y) / length };
}

function line({ player, center, roles, rules }) {
  const heading = headingFrom(player, center);
  const { front, back, gap } = rules.line;
  const ranks = [roles.filter((role) => !isRangedRole(role)), roles.filter(isRangedRole)];
  const placedInRank = [0, 0];
  return roles.map((role) => {
    const rank = isRangedRole(role) ? 1 : 0;
    const offset = centeredIndex(placedInRank[rank], ranks[rank].length) * gap;
    placedInRank[rank] += 1;
    const reach = rank === 1 ? back : front;
    return {
      x: player.x + heading.x * reach - heading.y * offset,
      y: player.y + heading.y * reach + heading.x * offset,
    };
  });
}

function corners({ player, count, interior, rules }) {
  const { cornerInset: inset } = rules;
  const { left, right, top, bottom } = interior;
  const spots = [left + inset, right - inset]
    .flatMap((x) => [top + inset, bottom - inset].map((y) => ({ x, y })))
    .sort((first, second) => distance(second, player) - distance(first, player));
  return Array.from({ length: count }, (_, index) => spots[index % spots.length]);
}

const SHAPES = { ring, pincer, line, corners };

function closestFree(ideal, free, taken, spacing) {
  const apart = free.filter((tile) => taken.every((other) => distance(tile, other) >= spacing));
  const options = apart.length > 0 ? apart : free;
  return options.reduce((best, tile) =>
    distance(tile, ideal) < distance(best, ideal) ? tile : best,
  );
}

function tilesFrom(room, player, minimumDistance) {
  const tiles = [...reachableTiles(room, [nearestWalkable(room, player)])].map((key) => ({
    x: key % room.width,
    y: Math.floor(key / room.width),
  }));
  const safe = tiles.filter((tile) => distance(tile, player) >= minimumDistance);
  return safe.length > 0 ? safe : tiles;
}

export function pickFormation(weights, roll) {
  return pickWeighted(Object.keys(weights), (name) => weights[name], roll);
}

export function formationTiles(room, { formation, player, roles, minimumDistance, rules }, roll) {
  const { interior } = room.rules;
  const context = {
    player,
    roles,
    rules,
    interior,
    count: roles.length,
    center: centerTile(room),
  };
  const free = tilesFrom(room, player, minimumDistance);
  return SHAPES[formation](context, roll).reduce((taken, ideal) => {
    const tile = closestFree(clampInside(ideal, interior), free, taken, rules.spacing);
    return [...taken, tile];
  }, []);
}
