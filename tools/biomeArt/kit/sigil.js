import { createCanvas } from '../../capsuleArt/pixelCanvas.js';
import { eachPixel, hash, toneAt } from '../brush.js';

const SIZE = 112;
const GLYPH_SCALE = 5;
const PULSE = [0, 1, 2, 1];
const MARKS = 24;

export const GLYPHS = {
  normal: [
    '...###...',
    '.##...##.',
    '.#.....#.',
    '#.......#',
    '#...#...#',
    '#.......#',
    '.#.....#.',
    '.##...##.',
    '...###...',
  ],
  grass: [
    '......###',
    '...#####.',
    '..######.',
    '.######..',
    '.####.#..',
    '.##.##...',
    '.#.##....',
    '..#......',
    '.#.......',
  ],
  water: [
    '....#....',
    '....#....',
    '...###...',
    '..#####..',
    '..#####..',
    '.#######.',
    '.##.####.',
    '..#..##..',
    '...###...',
  ],
  fire: [
    '....#....',
    '...##....',
    '...###.#.',
    '.#.#####.',
    '.#######.',
    '.###.###.',
    '.##...##.',
    '.##...##.',
    '..#####..',
  ],
  electric: [
    '.....###.',
    '....###..',
    '...###...',
    '..######.',
    '...####..',
    '....##...',
    '...##....',
    '..##.....',
    '..#......',
  ],
  ice: [
    '....#....',
    '.#..#..#.',
    '..#.#.#..',
    '...###...',
    '#########',
    '...###...',
    '..#.#.#..',
    '.#..#..#.',
    '....#....',
  ],
  ground: [
    '.........',
    '...##....',
    '..####...',
    '..####.#.',
    '.########',
    '.########',
    '#########',
    '.........',
    '#########',
  ],
  rock: [
    '...####..',
    '..##..##.',
    '.##..####',
    '##..###.#',
    '#######.#',
    '##.##..##',
    '.##.####.',
    '..#####..',
    '.........',
  ],
  poison: [
    '..#####..',
    '.#######.',
    '##.###.##',
    '##..#..##',
    '.#######.',
    '..##.##..',
    '...###...',
    '.#.....#.',
    '..#####..',
  ],
  bug: [
    '.#.....#.',
    '..#...#..',
    '...###...',
    '.#.###.#.',
    '..#####..',
    '#.#####.#',
    '..#####..',
    '.#.###.#.',
    '#...#...#',
  ],
  flying: [
    '.......##',
    '....####.',
    '..######.',
    '.####.##.',
    '###.####.',
    '#.#####..',
    '..###.#..',
    '.#####...',
    '.##......',
  ],
  fighting: [
    '.##.##...',
    '.##.##.##',
    '.##.##.##',
    '.########',
    '.########',
    '########.',
    '########.',
    '.######..',
    '..#####..',
  ],
  ghost: [
    '..#####..',
    '.#######.',
    '.##.#.##.',
    '.##.#.##.',
    '.#######.',
    '.#######.',
    '.#######.',
    '.##.#.##.',
    '.#..#..#.',
  ],
  psychic: [
    '..#####..',
    '.#.....#.',
    '#..###..#',
    '#.#...#.#',
    '#.#.#.#.#',
    '#.#..##.#',
    '#..#...#.',
    '.#..###..',
    '..##.....',
  ],
  fairy: [
    '....#....',
    '....#....',
    '...###...',
    '#..###..#',
    '.#######.',
    '..#####..',
    '..#####..',
    '.###.###.',
    '.#.....#.',
  ],
  dark: [
    '...####..',
    '..####...',
    '.####....',
    '.###.....',
    '.###.....',
    '.###.....',
    '.####...#',
    '..######.',
    '...####..',
  ],
  dragon: [
    '#.......#',
    '##.....##',
    '.##.#.##.',
    '.#######.',
    '..#.#.#..',
    '..#####..',
    '...###...',
    '...###...',
    '....#....',
  ],
  steel: [
    '...###...',
    '.##.#.##.',
    '.#.###.#.',
    '#.#...#.#',
    '###...###',
    '#.#...#.#',
    '.#.###.#.',
    '.##.#.##.',
    '...###...',
  ],
  origin: [
    '....#....',
    '..#.#.#..',
    '...###...',
    '.##...##.',
    '####.####',
    '.##...##.',
    '...###...',
    '..#.#.#..',
    '....#....',
  ],
};

function isInGlyph(rows, dx, dy) {
  const half = (rows.length * GLYPH_SCALE) / 2;
  const row = Math.floor((dy + half) / GLYPH_SCALE);
  const column = Math.floor((dx + half) / GLYPH_SCALE);
  return rows[row]?.[column] === '#';
}

function ringTone({ reach, angle }, { stone, glow, lit }) {
  if (reach > 0.965) return stone[0];
  if (reach > 0.93) return glow[lit];
  if (reach > 0.8) {
    const mark = (angle * MARKS) % 1;
    const isLong = Math.floor(angle * MARKS) % 2 === 0;
    if (mark > 0.4 && mark < 0.6 && reach > (isLong ? 0.82 : 0.86) && reach < 0.91) return glow[1];
    return null;
  }
  return reach > 0.775 ? glow[lit] : null;
}

export function drawSigil(frame, { type, stone, glow }) {
  const canvas = createCanvas(SIZE, SIZE);
  const middle = (SIZE - 1) / 2;
  const lit = PULSE[frame % PULSE.length];
  const rows = GLYPHS[type];
  eachPixel({ width: SIZE, height: SIZE }, (x, y) => {
    const dx = x - middle;
    const dy = y - middle;
    const reach = Math.hypot(dx, dy) / middle;
    if (reach > 1) return;
    const angle = Math.atan2(dy, dx) / (Math.PI * 2) + 0.5;
    const ring = ringTone({ reach, angle }, { stone, glow, lit });
    if (ring) return canvas.set(x, y, ring);
    if (isInGlyph(rows, dx, dy)) {
      const isRim = !isInGlyph(rows, dx - 1, dy) || !isInGlyph(rows, dx, dy - 1);
      return canvas.set(x, y, isRim ? glow[Math.min(glow.length - 1, lit + 1)] : glow[lit]);
    }
    const isCarved = isInGlyph(rows, dx - 1, dy - 1);
    const grain = (hash(x, y, 9) - 0.5) * 0.12;
    const slab = (hash(Math.floor(angle * 12), reach > 0.5 ? 1 : 0, 4) - 0.5) * 0.14;
    canvas.set(x, y, isCarved ? stone[0] : toneAt(stone, 0.45 + grain + slab));
  });
  return canvas;
}
