import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { PNG } from 'pngjs';

const PALETTE = {
  o: [11, 9, 8, 255],
  s: [58, 44, 32, 255],
  b: [160, 122, 69, 255],
  B: [217, 168, 101, 255],
  g: [255, 181, 77, 255],
  y: [255, 233, 168, 255],
  r: [255, 138, 60, 255],
  h: [255, 233, 168, 255],
  l: [255, 210, 122, 255],
  d: [255, 154, 60, 255],
};
const TRANSPARENT = [0, 0, 0, 0];
const EMPTY = '.';
const FILLED = '#';

const LANTERN_HALVES = [
  '......oo',
  '......ob',
  '.....oob',
  '..oooobB',
  '..obbBBB',
  '..oooooo',
  '...obgyy',
  '...obgyy',
  '...obyyy',
  '...obgyy',
  '...obrgg',
  '...obrrg',
  '..oooooo',
  '..obbBBB',
  '..oooooo',
  '........',
];

const GLYPHS = {
  M: ['##...##', '###.###', '#######', '##.#.##', '##...##', '##...##', '##...##', '##...##'],
  A: ['.#####.', '##...##', '##...##', '#######', '##...##', '##...##', '##...##', '##...##'],
  Z: ['#######', '.....##', '....##.', '...##..', '..##...', '.##....', '##.....', '#######'],
  O: ['.#####.', '##...##', '##...##', '##...##', '##...##', '##...##', '##...##', '.#####.'],
  N: ['##...##', '###..##', '####.##', '##.####', '##..###', '##...##', '##...##', '##...##'],
};
const WORD = 'MAZMON';
const GLYPH = { width: 7, height: 8, gap: 2 };
const FILL_ROWS = ['h', 'l', 'l', 'l', 'd', 'd', 'd', 'd'];
const BORDER = 1;
const SHADOW = 1;
const NEIGHBORS = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
];

const OUTPUTS = {
  favicons: [
    { path: 'public/favicon-16.png', scale: 1 },
    { path: 'public/favicon-32.png', scale: 2 },
  ],
  logo: 'public/assets/ui/logo.png',
};

function mirrorRows(halves) {
  return halves.map((half) => half + [...half].reverse().join(''));
}

function emptyGrid(width, height) {
  return Array.from({ length: height }, () => Array(width).fill(EMPTY));
}

function wordGrid() {
  const width = WORD.length * (GLYPH.width + GLYPH.gap) - GLYPH.gap + BORDER * 2 + SHADOW;
  const height = GLYPH.height + BORDER * 2 + SHADOW;
  const grid = emptyGrid(width, height);
  [...WORD].forEach((letter, index) => {
    const left = BORDER + index * (GLYPH.width + GLYPH.gap);
    GLYPHS[letter].forEach((row, y) =>
      [...row].forEach((cell, x) => {
        if (cell === FILLED) grid[BORDER + y][left + x] = FILL_ROWS[y];
      }),
    );
  });
  return grid;
}

function isLetter(grid, x, y) {
  const cell = grid[y]?.[x];
  return cell !== undefined && cell !== EMPTY && cell !== 'o' && cell !== 's';
}

function addOutline(grid) {
  return grid.map((row, y) =>
    row.map((cell, x) => {
      if (cell !== EMPTY) return cell;
      if (NEIGHBORS.some(([dx, dy]) => isLetter(grid, x + dx, y + dy))) return 'o';
      return cell;
    }),
  );
}

function addShadow(grid) {
  return grid.map((row, y) =>
    row.map((cell, x) => {
      if (cell !== EMPTY) return cell;
      return grid[y - SHADOW]?.[x - SHADOW] === 'o' ? 's' : cell;
    }),
  );
}

function writePng(path, rows, scale) {
  const png = new PNG({ width: rows[0].length * scale, height: rows.length * scale });
  rows.forEach((row, y) =>
    [...row].forEach((key, x) => {
      const color = PALETTE[key] ?? TRANSPARENT;
      for (let dy = 0; dy < scale; dy += 1) {
        for (let dx = 0; dx < scale; dx += 1) {
          const offset = ((y * scale + dy) * png.width + x * scale + dx) * 4;
          color.forEach((channel, index) => {
            png.data[offset + index] = channel;
          });
        }
      }
    }),
  );
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, PNG.sync.write(png));
  console.log(`${path}: ${png.width} x ${png.height}`);
}

const lantern = mirrorRows(LANTERN_HALVES);
OUTPUTS.favicons.forEach(({ path, scale }) => writePng(path, lantern, scale));
writePng(OUTPUTS.logo, addShadow(addOutline(wordGrid())), 1);
