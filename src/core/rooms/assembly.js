import { pickWeighted, shuffle } from '../random/pick.js';
import { blockedShare, joinsAll, pathTargets } from './clearance.js';
import { mirroredPiece, pickMirror, twinOf } from './symmetry.js';
import { EMPTY_PIECE, pieceAt, withPieces } from './tiles.js';

const WALL_LAYER = 'walls';
const HALF = 2;

function interpolate(early, late, progress) {
  return early + (late - early) * progress;
}

function coverageGoal(coverage, progress, roll) {
  const center = interpolate(coverage.early, coverage.late, progress);
  const goal = center + (roll() * HALF - 1) * coverage.jitter;
  return Math.min(coverage.max, Math.max(coverage.min, goal));
}

function weightsAt(tagWeights, progress) {
  return Object.fromEntries(
    Object.keys(tagWeights.early).map((tag) => [
      tag,
      interpolate(tagWeights.early[tag], tagWeights.late[tag], progress),
    ]),
  );
}

function withTheme(weights, { fillerTag, themeBoost }, roll) {
  const tags = Object.keys(weights).filter((tag) => tag !== fillerTag);
  const theme = pickWeighted(tags, (tag) => weights[tag], roll);
  return { ...weights, [theme]: weights[theme] * themeBoost };
}

function fits(piece, slot) {
  return piece.width <= slot.width && piece.height <= slot.height;
}

function cellsOf(piece, slot, legend) {
  const left = slot.x + Math.floor((slot.width - piece.width) / HALF);
  const top = slot.y + Math.floor((slot.height - piece.height) / HALF);
  return piece.rows.flatMap((row, rowIndex) =>
    [...row].flatMap((character, columnIndex) => {
      const entry = legend[character];
      if (!entry) return [];
      const x = left + columnIndex;
      const y = top + rowIndex;
      return [{ layer: entry.layer, x, y, piece: entry.pieces[(x + y) % entry.pieces.length] }];
    }),
  );
}

function wallPieceAt(room, wallTiles, { x, y }) {
  const isWall = (column, row) => pieceAt(room, WALL_LAYER, column, row) !== EMPTY_PIECE;
  if (!isWall(x, y + 1)) return wallTiles.front[x % wallTiles.front.length];
  if (!isWall(x, y - 1)) return wallTiles.top;
  if (!isWall(x - 1, y)) return wallTiles.left;
  if (!isWall(x + 1, y)) return wallTiles.right;
  return wallTiles.fill;
}

function applyCells(room, cells) {
  const layers = [...new Set(cells.map((cell) => cell.layer))];
  return layers.reduce(
    (current, layer) =>
      withPieces(
        current,
        layer,
        cells.filter((cell) => cell.layer === layer),
      ),
    room,
  );
}

function placePiece(room, cells, wallTiles) {
  const placed = applyCells(room, cells);
  const tiled = cells.map((cell) =>
    cell.layer === WALL_LAYER ? { ...cell, piece: wallPieceAt(placed, wallTiles, cell) } : cell,
  );
  return { room: applyCells(placed, tiled), cells: tiled };
}

function solidCount(piece, legend) {
  return piece.rows
    .join('')
    .split('')
    .filter((character) => legend[character]?.solid).length;
}

function candidatesFor(slot, { pieces, weights, allowedTags, rules }) {
  const fitting = pieces.filter(
    (piece) => allowedTags.includes(piece.tag) && weights[piece.tag] > 0 && fits(piece, slot),
  );
  const solidByTag = new Map();
  const solids = new Map(fitting.map((piece) => [piece, solidCount(piece, rules.legend)]));
  fitting.forEach((piece) =>
    solidByTag.set(piece.tag, (solidByTag.get(piece.tag) ?? 0) + solids.get(piece)),
  );
  return fitting.map((piece) => ({
    piece,
    weight: (weights[piece.tag] * solids.get(piece)) / solidByTag.get(piece.tag),
  }));
}

function tryPiece(room, piece, { slot, rules, targets }) {
  const placement = placePiece(room, cellsOf(piece, slot, rules.legend), rules.wallTiles);
  if (blockedShare(placement.room, rules.interior) > rules.coverage.max) return null;
  if (!joinsAll(placement.room, targets, rules.pathWidth)) return null;
  return placement;
}

function tryPair(room, piece, { slot, twin, mirror, ...context }) {
  const first = tryPiece(room, piece, { ...context, slot });
  if (!first || !twin) return first;
  const second = tryPiece(first.room, mirroredPiece(piece, mirror), { ...context, slot: twin });
  return second && { room: second.room, cells: [...first.cells, ...second.cells] };
}

function fillSlots(room, { slot, twin }, context, roll) {
  let candidates = candidatesFor(slot, context);
  const { attemptsPerSlot } = context.rules;
  for (let attempt = 0; attempt < attemptsPerSlot && candidates.length > 0; attempt += 1) {
    const choice = pickWeighted(candidates, (candidate) => candidate.weight, roll);
    const placement = tryPair(room, choice.piece, { ...context, slot, twin });
    if (placement) return placement;
    candidates = candidates.filter((candidate) => candidate !== choice);
  }
  return null;
}

function fillerContext(context) {
  const { fillerTag } = context.rules;
  return { ...context, weights: { [fillerTag]: 1 } };
}

function fillRoom(template, context, { goal, roll }) {
  let room = template;
  const changes = [];
  const filled = new Set();
  const filler = fillerContext(context);
  for (const slot of shuffle(template.slots, roll)) {
    if (filled.has(slot)) continue;
    const twin = twinOf(slot, template.slots, context);
    filled.add(slot).add(twin);
    const reached = blockedShare(room, context.rules.interior) >= goal;
    if (reached && roll() >= context.rules.fillerChance) continue;
    const settings = reached ? filler : context;
    const placement =
      fillSlots(room, { slot, twin }, settings, roll) ??
      fillSlots(room, { slot, twin: null }, settings, roll);
    if (!placement) continue;
    room = placement.room;
    changes.push(...placement.cells);
  }
  return { room, changes };
}

function shareOf(result, rules) {
  return blockedShare(result.room, rules.interior);
}

export function assembleRoom(template, { pieces, rules, progress }, roll) {
  const context = {
    pieces,
    rules,
    interior: rules.interior,
    mirror: pickMirror(template.slots, rules.interior, roll),
    weights: withTheme(weightsAt(rules.tagWeights, progress), rules, roll),
    allowedTags: rules.classTags[template.roomClass] ?? [],
    targets: pathTargets(template, rules.doors),
  };
  let best = null;
  for (let attempt = 0; attempt < rules.assemblyAttempts; attempt += 1) {
    const goal = coverageGoal(rules.coverage, progress, roll);
    const result = fillRoom(template, context, { goal, roll });
    if (shareOf(result, rules) >= rules.coverage.min) return result;
    if (!best || shareOf(result, rules) > shareOf(best, rules)) best = result;
  }
  return best;
}
